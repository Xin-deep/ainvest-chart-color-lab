import { validComponent, validSharedComponent } from '../dist/lib/component.js';
const labKind = snapshot => ['component', 'typography'].includes(snapshot?.kind) ? snapshot.kind : null;
import { validType, validSharedType } from '../dist/lib/typography.js';
// GitHub Pages stays the frontend. This Worker replaces the Supabase RPCs and Realtime channel.
const ID = /^[a-f0-9]{32}$/;
const TOKEN = /^[a-f0-9]{64}$/;
const CLIENT_ID = /^[a-f0-9]{32}$/;
const encoder = new TextEncoder();
const json = (value, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
const failure = (status, error) => json({ error }, status);
const publicRecord = record => ({ id: record.id, revision: record.revision, snapshot: record.snapshot, updatedAt: record.updatedAt });
const digest = async token => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(token))), byte => byte.toString(16).padStart(2, '0')).join('');

function validateSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot) || encoder.encode(JSON.stringify(snapshot)).length > 500000) throw new Error('无效或过大的方案');
  if (snapshot.kind === 'component') {
    if (!validSharedComponent(snapshot)) throw new Error('组件方案格式不正确');
    return snapshot;
  }
  if (snapshot.kind === 'typography') {
    if (!validSharedType(snapshot)) throw new Error('字号方案格式不正确');
    return snapshot;
  }
  if (!Array.isArray(snapshot.aimeBoard?.modules) || snapshot.aimeBoard.modules.length > 60 || snapshot.aimeBoard.modules.some(module => !module || !/^[A-Za-z0-9_-]{1,80}$/.test(module.id) || !/^[A-Za-z0-9_-]{1,80}$/.test(module.type))) throw new Error('无效的 Aime 图表');
  for (const name of ['baseline', 'draft']) {
    const palette = snapshot[name];
    if (!palette || typeof palette.name !== 'string' || palette.name.length < 1 || palette.name.length > 80) throw new Error('无效的色板');
    for (const theme of ['light', 'dark']) for (const role of ['categorical', 'semantic', 'surface']) {
      const colors = palette.themes?.[theme]?.[role];
      if (!Array.isArray(colors) || colors.length < 1 || colors.length > 64 || (role === 'semantic' && colors.length !== 2) || (role === 'surface' && colors.length !== 6) || colors.some(color => !/^#[0-9a-fA-F]{6}$/.test(color?.hex))) throw new Error('颜色数量或颜色值不正确');
    }
  }
  return snapshot;
}

async function readBody(request) {
  const size = Number(request.headers.get('content-length'));
  if (size > 2000000) throw Object.assign(new Error('数据过大'), { status: 413 });
  const text = await request.text();
  if (encoder.encode(text).length > 2000000) throw Object.assign(new Error('数据过大'), { status: 413 });
  try { return JSON.parse(text); } catch { throw new Error('无效的 JSON'); }
}

export class PaletteSession {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.queue = Promise.resolve(); }
  async index(record) {
    const type = labKind(record.snapshot);
    const table = (type || 'palette') + '_sessions';
    await this.env.INDEX_DB.prepare(`
      INSERT INTO ${table} (id, name, updated_at, revision, backup_revision, preview_url, snapshot_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET name = excluded.name, updated_at = excluded.updated_at,
        revision = excluded.revision, backup_revision = excluded.backup_revision, snapshot_json = excluded.snapshot_json
      WHERE excluded.revision >= ${table}.revision
        AND excluded.backup_revision >= ${table}.backup_revision
    `).bind(record.id, type ? record.snapshot.name : record.snapshot.draft.name, record.updatedAt, record.revision,
      record.backup?.revision || 0, 'https://xin-deep.github.io/ainvest-chart-color-lab/' + (type || 'aime') + '.html?live=' + record.id,
      JSON.stringify(record.snapshot)).run();
  }
  async save(record) {
    await this.ctx.storage.put('record', record);
    this.ctx.waitUntil(this.index(record).catch(() => console.error('Palette index update failed')));
  }
  serial(action) { const task = this.queue.then(action); this.queue = task.catch(() => {}); return task; }
  async fetch(request) {
    const url = new URL(request.url), method = request.method;
    try {
      if (url.pathname === '/internal/create' && method === 'POST') return await this.serial(async () => {
        if (await this.ctx.storage.get('record')) return failure(409, '方案已存在');
        const input = await readBody(request);
        if (!ID.test(input.id) || !TOKEN.test(input.editToken)) return failure(400, '无效的方案或编辑凭证');
        const record = { id: input.id, revision: 1, snapshot: validateSnapshot(input.snapshot), editHash: await digest(input.editToken), updatedAt: new Date().toISOString(), backup: null, origin: 'cloudflare' };
        await this.save(record);
        return json(publicRecord(record), 201);
      });
      if (url.pathname === '/internal/import' && method === 'POST') return await this.serial(async () => {
        const input = await readBody(request);
        if (!ID.test(input.id) || !TOKEN.test(input.editHash) || !Number.isSafeInteger(input.revision) || input.revision < 1) return failure(400, '导入记录无效');
        validateSnapshot(input.snapshot);
        if (input.backup && (!Number.isSafeInteger(input.backup.revision) || input.backup.revision < 1 || !input.backup.data || encoder.encode(JSON.stringify(input.backup.data)).length > 1000000)) return failure(400, '导入备份无效');
        const current = await this.ctx.storage.get('record');
        if (current) {
          if (current.revision === input.revision && current.editHash === input.editHash && JSON.stringify(current.snapshot) === JSON.stringify(input.snapshot) && JSON.stringify(current.backup) === JSON.stringify(input.backup || null)) return json({ id: input.id, imported: false });
          if (current.origin !== 'supabase' || current.editHash !== input.editHash || input.revision < current.revision || (input.revision === current.revision && JSON.stringify(current.snapshot) !== JSON.stringify(input.snapshot)) || (input.backup?.revision || 0) < (current.backup?.revision || 0)) return failure(409, '云端已有更新，禁止用旧数据覆盖');
          await this.save({ id: input.id, revision: input.revision, snapshot: input.snapshot, editHash: input.editHash, updatedAt: input.updatedAt || new Date().toISOString(), backup: input.backup || null, origin: 'supabase' });
          return json({ id: input.id, imported: true, updated: true });
        }
        await this.save({ id: input.id, revision: input.revision, snapshot: input.snapshot, editHash: input.editHash, updatedAt: input.updatedAt || new Date().toISOString(), backup: input.backup || null, origin: 'supabase' });
        return json({ id: input.id, imported: true }, 201);
      });
      const record = await this.ctx.storage.get('record');
      if (!record) return failure(404, '方案不存在');
      if (url.pathname === '/internal/index' && method === 'POST') {
        await this.index(record);
        return json({ ok: true });
      }
      if (url.pathname === '/record' && method === 'GET') return json(publicRecord(record));
      if (url.pathname === '/backup' && (record.snapshot.kind === 'component' || (method !== 'GET' && record.snapshot.kind === 'typography'))) {
        const token = request.headers.get('authorization')?.replace(/^Bearer /, '') || '';
        if (!TOKEN.test(token) || await digest(token) !== record.editHash) return failure(403, '仅编辑者可访问备份');
      }
      if (url.pathname === '/backup' && method === 'GET') return json(record.backup || { revision: 0, data: null });
      if (url.pathname === '/events' && method === 'GET') {
        if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return failure(426, '需要 WebSocket 连接');
        const pair = new WebSocketPair(), client = pair[0], server = pair[1];
        this.ctx.acceptWebSocket(server);
        server.send(JSON.stringify(publicRecord(record)));
        return new Response(null, { status: 101, webSocket: client });
      }
      if (url.pathname === '/record' && method === 'PUT') return await this.serial(async () => {
        const token = request.headers.get('authorization')?.replace(/^Bearer /, '') || '';
        if (!TOKEN.test(token) || await digest(token) !== record.editHash) return failure(403, '此链接只读，没有编辑权限');
        const input = await readBody(request), latest = await this.ctx.storage.get('record');
        if (input.revision !== latest.revision) return failure(409, '其他编辑页已更新方案，为避免覆盖已暂停同步');
        if (labKind(latest.snapshot) !== labKind(input.snapshot)) return failure(400, '方案类型不一致');
        latest.snapshot = validateSnapshot(input.snapshot); latest.revision++; latest.updatedAt = new Date().toISOString(); latest.origin = 'cloudflare';
        await this.save(latest);
        const payload = JSON.stringify(publicRecord(latest));
        for (const socket of this.ctx.getWebSockets()) { try { socket.send(payload); } catch { /* Disconnected viewers reconnect and fetch. */ } }
        return json(publicRecord(latest));
      });
      if (url.pathname === '/backup' && method === 'PUT') return await this.serial(async () => {
        const token = request.headers.get('authorization')?.replace(/^Bearer /, '') || '';
        if (!TOKEN.test(token) || await digest(token) !== record.editHash) return failure(403, '此链接只读，没有编辑权限');
        const input = await readBody(request), latest = await this.ctx.storage.get('record');
        if (input.revision !== (latest.backup?.revision || 0)) return failure(409, '备份已被其他页面更新');
        if (!input.data || typeof input.data !== 'object' || Array.isArray(input.data) || encoder.encode(JSON.stringify(input.data)).length > 1000000) return failure(400, '无效或过大的备份');
        if (record.snapshot.kind === 'component' && (!Array.isArray(input.data.plans) || !input.data.plans.length || input.data.plans.length > 100 || !input.data.plans.every(validComponent))) return failure(400, '无效的组件备份');
        if (record.snapshot.kind === 'typography' && (!Array.isArray(input.data.plans) || !input.data.plans.length || !input.data.plans.every(validType))) return failure(400, '无效的字号备份');
        latest.backup = { revision: input.revision + 1, data: input.data, updatedAt: new Date().toISOString() }; latest.origin = 'cloudflare';
        await this.save(latest);
        return json({ revision: latest.backup.revision, updatedAt: latest.backup.updatedAt });
      });
      return failure(405, '不支持此操作');
    } catch (error) { return failure(error.status || 400, error.message || '同步服务暂不可用'); }
  }
  webSocketMessage() { /* Viewers only receive snapshots. */ }
  webSocketClose() {}
  webSocketError() {}
}

export class PaletteRegistry {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.queue = Promise.resolve(); }
  serial(action) { const task = this.queue.then(action); this.queue = task.catch(() => {}); return task; }
  async fetch(request) {
    if (request.method !== 'POST') return failure(405, '不支持此操作');
    return await this.serial(async () => {
      try {
        if (new URL(request.url).pathname === '/imported') {
          await this.ctx.storage.put('total', (await this.ctx.storage.get('total') || 0) + 1);
          return json({ ok: true });
        }
        const input = await readBody(request);
        if (!CLIENT_ID.test(input.clientId) || !TOKEN.test(input.editToken)) return failure(400, '无效的浏览器或编辑凭证');
        const count = await this.ctx.storage.get('count:' + input.clientId) || 0;
        const total = await this.ctx.storage.get('total') || 0;
        if (count >= 100) return failure(429, '当前浏览器最多创建 100 个实时方案');
        if (total >= 5000) return failure(503, '方案数量已达上限');
        validateSnapshot(input.snapshot);
        const id = crypto.randomUUID().replaceAll('-', '');
        const stub = this.env.SESSIONS.getByName(id);
        const created = await stub.fetch('https://internal/internal/create', { method: 'POST', body: JSON.stringify({ id, editToken: input.editToken, snapshot: input.snapshot }) });
        if (!created.ok) return created;
        await this.ctx.storage.put('count:' + input.clientId, count + 1);
        await this.ctx.storage.put('total', total + 1);
        return created;
      } catch (error) { return failure(error.status || 400, error.message || '同步服务暂不可用'); }
    });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), origin = request.headers.get('origin');
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean);
    if (origin && !allowed.includes(origin)) return failure(403, '来源未获允许');
    const headers = origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin', 'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization' } : {};
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    let response;
    try {
      if (url.pathname === '/api/health' && request.method === 'GET') response = json({ ok: true });
      else if (url.pathname === '/api/sessions' && request.method === 'POST') response = await env.REGISTRY.getByName('global').fetch('https://internal/create', { method: 'POST', body: await request.text() });
      else if (url.pathname === '/api/admin/index' && request.method === 'POST') {
        if (!env.MIGRATION_SECRET || request.headers.get('authorization') !== 'Bearer ' + env.MIGRATION_SECRET) {
          response = failure(403, '没有索引管理权限');
        } else {
          const { objectId } = await readBody(request);
          response = TOKEN.test(objectId)
            ? await env.SESSIONS.get(env.SESSIONS.idFromString(objectId)).fetch('https://internal/internal/index', { method: 'POST' })
            : failure(400, '无效的对象 ID');
        }
      }
      else if (url.pathname === '/api/admin/import' && request.method === 'POST') {
        const secret = request.headers.get('authorization')?.replace(/^Bearer /, '');
        if (!env.MIGRATION_SECRET || !secret || secret !== env.MIGRATION_SECRET) response = failure(403, '没有导入权限');
        else {
          const input = await readBody(request);
          response = ID.test(input.id) ? await env.SESSIONS.getByName(input.id).fetch('https://internal/internal/import', { method: 'POST', body: JSON.stringify(input) }) : failure(400, '导入方案 ID 无效');
          if (response.status === 201) await env.REGISTRY.getByName('global').fetch('https://internal/imported', { method: 'POST', body: JSON.stringify({ imported: true }) });
        }
      } else {
        const match = url.pathname.match(/^\/api\/sessions\/([a-f0-9]{32})(\/backup|\/events)?$/);
        if (!match) response = failure(404, '方案不存在');
        else {
          const path = match[2] === '/backup' ? '/backup' : match[2] === '/events' ? '/events' : '/record';
          response = await env.SESSIONS.getByName(match[1]).fetch(new Request('https://internal' + path, request));
        }
      }
    } catch (error) { response = failure(error.status || 400, error.message || '同步服务暂不可用'); }
    if (!origin || response.status === 101) return response;
    const outgoing = new Response(response.body, response);
    for (const [key, value] of Object.entries(headers)) outgoing.headers.set(key, value);
    return outgoing;
  }
};
