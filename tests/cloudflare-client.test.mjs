import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCloudflareLiveClient } from '../dist/lib/cloudflare-sync.js';
import { createLiveClient, discoverSyncBase, readOwner, saveOwner, readActiveOwner, saveActiveOwner, clearActiveOwner, readBackupRevision, saveBackupRevision } from '../dist/lib/live-sync.js';

const config = { provider: 'cloudflare', url: 'https://palette-sync.example.workers.dev', legacySupabaseUrl: 'https://old.supabase.co' };
const storage = () => { const values = new Map(); return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }; };

test('Cloudflare adapter keeps the existing create/read/update/backup contract', async () => {
  const calls = [], local = storage();
  const fetcher = async (url, options = {}) => { calls.push({ url, ...options }); return { ok: true, json: async () => ({ id: 'a'.repeat(32), revision: 1 }) }; };
  const client = createCloudflareLiveClient(config, { fetcher, storage: local });
  await client.create({ theme: 'light' }, 'a'.repeat(64));
  await client.get('a'.repeat(32));
  await client.update('a'.repeat(32), 'a'.repeat(64), 1, { theme: 'dark' });
  await client.saveBackup('a'.repeat(32), 'a'.repeat(64), 0, { saved: [] });
  await client.readBackup('a'.repeat(32));
  assert.equal(calls.length, 5);
  const created = JSON.parse(calls[0].body);
  assert.match(created.clientId, /^[a-f0-9]{32}$/);
  assert.equal(calls[0].url, config.url + '/api/sessions');
  assert.deepEqual(JSON.parse(calls[2].body), { revision: 1, snapshot: { theme: 'dark' } });
  assert.equal(calls[2].headers.Authorization, 'Bearer ' + 'a'.repeat(64));
  assert.equal(calls[4].url, config.url + '/api/sessions/' + 'a'.repeat(32) + '/backup');
  await client.create({}, 'b'.repeat(64));
  assert.equal(JSON.parse(calls[5].body).clientId, created.clientId);
});

test('Cloudflare config is HTTPS and old browser owner credentials remain usable', async () => {
  const base = await discoverSyncBase(new URL('https://xin-deep.github.io/ainvest-chart-color-lab/aime.html'), async () => ({ ok: true, json: async () => config }));
  assert.deepEqual(base, config);
  assert.equal(typeof createLiveClient(base).create, 'function');
  await assert.rejects(discoverSyncBase(new URL('https://example.com'), async () => ({ ok: true, json: async () => ({ ...config, url: 'http://unsafe.example' }) })), /HTTPS/);
  const local = storage(), old = { provider: 'supabase', url: config.legacySupabaseUrl };
  const id = 'a'.repeat(32), token = 'b'.repeat(64);
  saveOwner(local, old, id, token);
  saveActiveOwner(local, old, id);
  saveBackupRevision(local, old, id, 4);
  assert.equal(readOwner(local, base, id), token);
  assert.equal(readActiveOwner(local, base), id);
  assert.equal(readBackupRevision(local, base, id), 4);
  clearActiveOwner(local, base);
  assert.equal(readActiveOwner(local, base), null);
});

test('Cloudflare adapter translates API errors into the status used by the editor', async () => {
  const client = createCloudflareLiveClient(config, { fetcher: async () => ({ ok: false, status: 409, json: async () => ({ error: '版本已变化' }) }), storage: storage() });
  await assert.rejects(client.update('a'.repeat(32), 'b'.repeat(64), 1, {}), error => error.status === 409 && error.message === '版本已变化');
});
