// The Worker exposes the same record/backup contract as the existing sync clients.
function createCloudflareLiveClient(config, { fetcher = fetch, WebSocketClass = globalThis.WebSocket, setTimeoutFn = setTimeout, clearTimeoutFn = clearTimeout, setIntervalFn = setInterval, clearIntervalFn = clearInterval, storage = globalThis.localStorage } = {}) {
  const base = config.url;
  const clientKey = 'ainvest-cloudflare-client:' + base;
  async function request(path, options = {}) {
    const response = await fetcher(base + '/api/sessions' + path, { ...options, cache: 'no-store', signal: options.signal || AbortSignal.timeout(15000) });
    let data;
    try { data = await response.json(); } catch { throw new Error('同步服务返回了无效的数据'); }
    if (!response.ok) { const error = new Error(data.error || '同步服务暂不可用'); error.status = response.status; throw error; }
    return data;
  }
  function clientId() {
    let id = storage.getItem(clientKey);
    if (!/^[a-f0-9]{32}$/.test(id || '')) {
      id = crypto.randomUUID().replaceAll('-', '');
      storage.setItem(clientKey, id);
    }
    return id;
  }
  const adapter = {
    create: (snapshot, token) => request('', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ snapshot, editToken: token, clientId: clientId() }) }),
    get: id => request('/' + id),
    update: (id, token, revision, snapshot) => request('/' + id, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ revision, snapshot }) }),
    readBackup: (id, token) => request('/' + id + '/backup', token ? { headers: { Authorization: 'Bearer ' + token } } : {}),
    saveBackup: (id, token, revision, data) => request('/' + id + '/backup', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ revision, data }) }),
    subscribe(id, onSnapshot, onStatus) {
      let stopped = false, socket, retry, timer, reading = false, lastRevision = 0;
      const deliver = record => { if (!stopped && Number.isSafeInteger(record?.revision) && record.revision > lastRevision) { lastRevision = record.revision; onSnapshot(record); } };
      const refresh = async () => {
        if (stopped || reading) return;
        reading = true;
        try { deliver(await adapter.get(id)); } catch { if (!stopped) onStatus('连接中断，正在重试'); }
        finally { reading = false; }
      };
      const connect = () => {
        if (stopped) return;
        try {
          socket = new WebSocketClass(base.replace(/^http/, 'ws') + '/api/sessions/' + id + '/events');
          socket.onopen = () => { if (!stopped) { onStatus('已连接 · 只读同步'); refresh(); } };
          socket.onmessage = event => { try { deliver(JSON.parse(event.data)); } catch { if (!stopped) { onStatus('收到无效更新，正在重新载入'); refresh(); } } };
          socket.onerror = () => { if (!stopped) onStatus('实时连接恢复中 · 自动检查更新'); };
          socket.onclose = () => { if (!stopped) { onStatus('实时连接恢复中 · 自动检查更新'); refresh(); retry = setTimeoutFn(connect, 2000); } };
        } catch { if (!stopped) { onStatus('实时连接恢复中 · 自动检查更新'); retry = setTimeoutFn(connect, 2000); } }
      };
      connect();
      timer = setIntervalFn(refresh, 15000);
      return () => { stopped = true; if (retry) clearTimeoutFn(retry); if (timer) clearIntervalFn(timer); if (socket) socket.close(); };
    }
  };
  return adapter;
}
export { createCloudflareLiveClient };
