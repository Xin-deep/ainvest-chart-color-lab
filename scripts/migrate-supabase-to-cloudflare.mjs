// Run only on the owner's computer. The database password and Worker import secret stay in environment variables.
import pg from 'pg';
import { readFile } from 'node:fs/promises';

const { Client } = pg;
const apply = process.argv.includes('--apply');
const connectionString = process.env.SUPABASE_DATABASE_URL || (process.env.SUPABASE_DATABASE_URL_FILE ? (await readFile(process.env.SUPABASE_DATABASE_URL_FILE, 'utf8')).trim() : '');
const workerUrl = process.env.CLOUDFLARE_WORKER_URL?.replace(/\/$/, '');
const secret = process.env.CLOUDFLARE_MIGRATION_SECRET || (process.env.CLOUDFLARE_MIGRATION_SECRET_FILE ? (await readFile(process.env.CLOUDFLARE_MIGRATION_SECRET_FILE, 'utf8')).trim() : '');
if (!connectionString || !workerUrl || (apply && !secret)) {
  console.error('需要 SUPABASE_DATABASE_URL（或 *_FILE）、CLOUDFLARE_WORKER_URL；--apply 还需要 CLOUDFLARE_MIGRATION_SECRET（或 *_FILE）。');
  process.exit(1);
}
const target = new URL(workerUrl);
if (target.protocol !== 'https:' && !['127.0.0.1', 'localhost'].includes(target.hostname)) throw new Error('Worker 地址必须使用 HTTPS');

const database = new Client({ connectionString, ssl: true });
try {
  await database.connect();
  await database.query('begin transaction isolation level repeatable read read only');
  const result = await database.query(`
    select s.id, s.revision, s.snapshot, s.updated_at, encode(e.token_hash, 'hex') as edit_hash,
           b.revision as backup_revision, b.data as backup_data, b.updated_at as backup_updated_at
      from public.aime_live_sessions s
      join aime_private.edit_keys e on e.session_id = s.id
      left join aime_private.backups b on b.session_id = s.id
     order by s.id
  `);
  await database.query('commit');
  console.log(`从 Supabase 读取 ${result.rows.length} 个固定链接。${apply ? '开始导入 Cloudflare。' : '当前是预检查，未写入 Cloudflare。'}`);
  if (apply) {
    let imported = 0, alreadyCurrent = 0;
    for (const row of result.rows) {
      const record = {
        id: row.id, revision: Number(row.revision), snapshot: row.snapshot, editHash: row.edit_hash,
        updatedAt: row.updated_at.toISOString(),
        backup: row.backup_revision ? { revision: Number(row.backup_revision), data: row.backup_data, updatedAt: row.backup_updated_at.toISOString() } : null
      };
      const response = await fetch(workerUrl + '/api/admin/import', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + secret }, body: JSON.stringify(record)
      });
      const answer = await response.json();
      if (!response.ok) throw new Error(`${row.id} 导入失败 (${response.status}): ${answer.error || '未知错误'}`);
      if (answer.imported) imported++; else alreadyCurrent++;
      const check = await fetch(workerUrl + '/api/sessions/' + row.id);
      const visible = await check.json();
      if (!check.ok || visible.revision !== record.revision || JSON.stringify(visible.snapshot) !== JSON.stringify(record.snapshot)) throw new Error(`${row.id} 导入后核对失败`);
      const backupCheck = await fetch(workerUrl + '/api/sessions/' + row.id + '/backup');
      const backup = await backupCheck.json();
      if (!backupCheck.ok || backup.revision !== (record.backup?.revision || 0)) throw new Error(`${row.id} 备份版本核对失败`);
    }
    console.log(`完成：新建或更新 ${imported} 个，已一致 ${alreadyCurrent} 个。旧链接 ID 已保留。`);
  }
} catch (error) {
  try { await database.query('rollback'); } catch { /* A completed read-only transaction needs no rollback. */ }
  console.error(error.message);
  process.exitCode = 1;
} finally { await database.end(); }
