// Start `npm run dev:cloudflare` first. This creates one disposable local Durable Object.
import assert from 'node:assert/strict';
import { presets } from '../dist/data/presets.js';

const base = process.env.CLOUDFLARE_WORKER_URL || 'http://127.0.0.1:8787';
const token = 'a'.repeat(64);
const snapshot = { baseline: structuredClone(presets[0]), draft: structuredClone(presets[0]), aimeBoard: { modules: [{ id: 'chart-one', type: 'line-multi' }] }, theme: 'light' };
async function api(path, method = 'GET', body, credential) {
  const response = await fetch(base + '/api/sessions' + path, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(credential ? { Authorization: 'Bearer ' + credential } : {}) }, body: body && JSON.stringify(body) });
  return { status: response.status, data: await response.json() };
}
const created = await api('', 'POST', { clientId: crypto.randomUUID().replaceAll('-', ''), editToken: token, snapshot });
assert.equal(created.status, 201, JSON.stringify(created.data));
const { id } = created.data;
assert.match(id, /^[a-f0-9]{32}$/);
assert.equal((await api('/' + id)).data.revision, 1);
assert.equal((await api('/' + id, 'PUT', { revision: 1, snapshot })).status, 403);
const backup = { ...snapshot, editToken: token };
assert.equal((await api('/' + id + '/backup', 'PUT', { revision: 0, data: backup }, token)).data.revision, 1);
assert.equal((await api('/' + id + '/backup')).data.data.editToken, token);
const socket = new WebSocket(base.replace(/^http/, 'ws') + '/api/sessions/' + id + '/events');
const first = await new Promise((resolve, reject) => { socket.onmessage = event => resolve(JSON.parse(event.data)); socket.onerror = reject; });
assert.equal(first.revision, 1);
const received = new Promise((resolve, reject) => { socket.onmessage = event => resolve(JSON.parse(event.data)); socket.onerror = reject; });
const edited = structuredClone(snapshot); edited.theme = 'dark';
assert.equal((await api('/' + id, 'PUT', { revision: 1, snapshot: edited }, token)).data.revision, 2);
assert.equal((await received).snapshot.theme, 'dark');
assert.equal((await api('/' + id, 'PUT', { revision: 1, snapshot }, token)).status, 409);
socket.close();
if (process.env.CLOUDFLARE_MIGRATION_SECRET) {
  const editHash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))), byte => byte.toString(16).padStart(2, '0')).join('');
  const old = { id: crypto.randomUUID().replaceAll('-', ''), revision: 3, snapshot, editHash, backup: { revision: 2, data: backup, updatedAt: new Date().toISOString() } };
  const importRecord = async record => {
    const response = await fetch(base + '/api/admin/import', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.CLOUDFLARE_MIGRATION_SECRET }, body: JSON.stringify(record) });
    return { status: response.status, data: await response.json() };
  };
  assert.equal((await importRecord(old)).status, 201);
  assert.equal((await importRecord(old)).data.imported, false);
  assert.equal((await api('/' + old.id)).data.revision, 3);
  assert.equal((await api('/' + old.id + '/backup')).data.data.editToken, token);
  const newer = { ...old, revision: 4, snapshot: { ...snapshot, theme: 'dark' } };
  assert.equal((await importRecord(newer)).status, 200);
  assert.equal((await api('/' + old.id, 'PUT', { revision: 4, snapshot }, token)).status, 200);
  assert.equal((await importRecord({ ...newer, revision: 5 })).status, 409);
}
console.log('Cloudflare 本地验证通过：创建、只读、备份、实时推送、版本冲突和可重复导入。');

const { defaults } = await import('../dist/lib/typography.js');
const type = defaults();
const result = await api('', 'POST', { clientId: crypto.randomUUID().replaceAll('-', ''), editToken: token, snapshot: type });
assert.equal(result.status, 201, JSON.stringify(result.data));
const path = '/' + result.data.id;
assert.equal((await api(path, 'PUT', {revision:1,snapshot}, token)).status,400);
assert.equal((await api(path + '/backup','PUT',{revision:0,data:{plans:[type]}},token)).status,200);
assert.equal((await api(path + '/backup')).status,403);
assert.deepEqual((await api(path + '/backup','GET',null,token)).data.data.plans,[type]);
type.app.h1.fontSize = 99;
assert.equal((await api(path,'PUT',{revision:1,snapshot:type},token)).status,400);
type.app.h1.fontSize = 27;
type.web['MetricGrid.uiValue'].fontSize = 30;
assert.equal((await api(path,'PUT',{revision:1,snapshot:type},token)).status,200);
assert.deepEqual((await api(path)).data.snapshot,type);
console.log('Typography sync and backup verified');
