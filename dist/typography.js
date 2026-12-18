import { newsFrame } from './scenes/news-frame.js';
import { webConversation } from './scenes/type-web.js';
import { icon } from './lib/lab-icons.js';
import {
  defaults,
  appRoles,
  appRoleGroups,
  webRoles,
  webRoleGroups,
  upgradePlan,
  fields,
  validType,
  validSharedType,
} from './lib/typography.js';
import { createCloudflareLiveClient } from './lib/cloudflare-sync.js';

const $ = (id) => document.getElementById(id);
const key = 'ainvest:typography:v1';
const live = new URLSearchParams(location.search).get('live');
const snapshotHash = location.hash.startsWith('#snapshot=') ? location.hash.slice(10) : null;
const viewer = live !== null || snapshotHash !== null;
const mobile = matchMedia(
  '(max-width:760px),(pointer:coarse) and (max-height:500px)'
);
document.body.classList.toggle('viewer', viewer);
for (const [id, name] of Object.entries({
  light: 'sun',
  dark: 'moon',
  copy: 'save',
  collapse: 'panel',
  open: 'panel',
  editTab: 'sliders',
}))
  $(id).insertAdjacentHTML('afterbegin', icon(name));
if (viewer) $('title').textContent = '查看字号';
function collapse(value) {
  document.querySelector('main').classList.toggle('panel-collapsed', value);
  $('open').hidden = !value;
}
$('collapse').onclick = () => collapse(true);
$('open').onclick = () => collapse(false);
function tab(edit) {
  $('editor').hidden = !edit;
  $('backups').hidden = edit;
  $('editTab').classList.toggle('active', edit);
  $('backupTab').classList.toggle('active', !edit);
}
$('editTab').onclick = () => tab(true);
$('backupTab').onclick = () => tab(false);
function ask(title, initial, message = '', readOnly = false) {
  const modal = $('modal');
  $('heading').textContent = title;
  $('message').textContent = message;
  $('name').readOnly = readOnly;
  $('name').hidden = initial === undefined;
  $('name').value = initial ?? '';
  modal.returnValue = '';
  $('cancel').onclick = () => modal.close('cancel');
  modal.showModal();
  if (initial !== undefined) $('name').select();
  return new Promise(
    (resolve) =>
      (modal.onclose = () =>
        resolve(
          modal.returnValue === 'ok'
            ? initial === undefined
              ? true
              : $('name').value.trim()
            : null
        ))
  );
}
let lastSaved = viewer ? null : localStorage.getItem(key);
const saved = JSON.parse(lastSaved);
function checkTab() {
  if (localStorage.getItem(key) !== lastSaved) {
    clearTimeout(timer);
    document.querySelector('main').inert = true;
    $('share').disabled = true;
    const message = '另一个标签页已保存修改，请刷新后继续';
    status(message);
    throw Error(message);
  }
}
if (!viewer)
  window.addEventListener('storage', (e) => {
    if (e.key === key) {
      try {
        checkTab();
      } catch {}
    }
  });
let plans = saved?.plans?.map(upgradePlan) || [defaults()],
  active = saved?.active || 0,
  session = saved?.session;
let device = 'web',
  role = 'body',
  comparison = null,
  client,
  timer,
  busy = false,
  pending = false;
const current = () => plans[active];
const sharedSnapshot = () => ({kind:'typography',name:current().name,plans:structuredClone(plans),active});
const status = (message, ok = false) => {
  $('status').textContent = message;
  $('status').classList.toggle('ok', ok);
};

const frame = newsFrame();
const chat = frame.querySelector('.nf-chat');
let fit = true;
const minWebWidth = 1440;
function scaleWeb() {
  if (!frame.isConnected) return;
  const { clientWidth, clientHeight } = $('boards');
  const zoom = fit ? Math.min(1, clientWidth / minWebWidth) : 1;
  frame.style.zoom = zoom;
  frame.style.width = Math.max(minWebWidth, clientWidth / zoom) + 'px';
  frame.style.height = Math.max(540, clientHeight / zoom) + 'px';
  $('fit').textContent = '适应窗口 ' + Math.round(zoom * 100) + '%';
  for (const id of ['fit', 'actual']) {
    $(id).classList.toggle('active', fit === (id === 'fit'));
    $(id).setAttribute('aria-pressed', fit === (id === 'fit'));
  }
}
new ResizeObserver(scaleWeb).observe($('boards'));
for (const mode of ['fit', 'actual'])
  $(mode).onclick = () => {
    fit = mode === 'fit';
    scaleWeb();
    $('boards').scrollLeft = fit
      ? 0
      : Math.min(228, Math.max(0, minWebWidth - $('boards').clientWidth));
  };
function preview() {
  const side = mobile.matches ? 'app' : device;
  const full = side === 'web' && !comparison;
  const offsets = [...$('boards').querySelectorAll('.aime-page')].map(
    (f) => f.scrollTop
  );
  $('webScale').hidden = !full;
  $('boards').classList.toggle('web', side === 'web');
  $('boards').classList.toggle('full-news', full);
  if (full) {
    if (!frame.isConnected) $('boards').replaceChildren(frame);
    chat.querySelector('figure')?.remove();
    scaleWeb();
  } else $('boards').replaceChildren();
  const target = full ? chat : $('boards');
  for (const d of ['app', 'web']) {
    $(d).setAttribute('aria-pressed', side === d);
    $(d).classList.toggle('active', side === d);
  }
  function board(plan, editable) {
    const figure = document.createElement('figure');
    figure.className = 'aime-page';
    const caption = document.createElement('figcaption');
    caption.textContent = plan.name + ' · ' + (side === 'app' ? 'App' : 'Web');
    const article = document.createElement('article');
    if (editable) article.className = 'editable';
    webConversation(article, side);
    const nativeComponents = [...article.querySelectorAll('.openui-block')];
    const nativeText = nativeComponents.flatMap((component) => {
      component.dataset.appearance = $('boards').dataset.aimeTheme || 'light';
      const text = [...component.shadowRoot.querySelectorAll('[data-role]')];
      if (editable && text.length) {
        component.onclick = (event) => {
          if (
            event
              .composedPath()
              .some((node) => node instanceof Element && node.closest('a'))
          )
            return;
          text[0].click();
        };
      }
      return text;
    });
    const base = defaults()[side];
    for (const p of [
      ...article.querySelectorAll('[data-role]'),
      ...nativeText,
    ]) {
      const native = p.getRootNode() instanceof ShadowRoot;
      const id = native
        ? p.getRootNode().host.dataset.component + '.' + p.dataset.role
        : p.dataset.role;
      if (!plan[side][id]) continue;
      for (const [k, n] of Object.entries(plan[side][id])) {
        if (native && n === base[id][k]) continue;
        p.style[k] = k === 'fontWeight' ? n : n + 'px';
      }
      if (editable) {
        p.tabIndex = 0;
        p.onclick = (event) => {
          if (event.target.closest('a')) return;
          event.stopPropagation();
          role = id;
          collapse(false);
          tab(true);
          controls();
          $('fontSize').focus();
        };
        p.onkeydown = (e) => {
          if (e.key === 'Enter' && !e.target.closest('a')) p.click();
        };
      }
    }
    if (comparison && !mobile.matches) figure.append(caption);
    figure.append(article);
    target.append(figure);
    figure.scrollTop = offsets[full ? 0 : target.children.length - 1] || 0;
  }
  if (comparison && !mobile.matches) board(comparison, false);
  board(current(), !viewer && !mobile.matches);
}
function controls() {
  $('plan').replaceChildren();
  plans.forEach((p, i) => {
    const item = document.createElement('div'),
      button = document.createElement('button'),
      span = document.createElement('span');
    item.className = 'palette-tab-item';
    button.className = 'palette-tab' + (i === active ? ' active' : '');
    span.textContent = p.name;
    button.append(span);
    button.title = p.name;
    button.setAttribute('aria-pressed', active === i);
    button.onclick = () => {
        active = i;
        controls();
        if (viewer) preview(); else changed();
      };
    item.append(button);
    $('plan').append(item);
  });
  if (viewer) return;
  const roles = device === 'web' ? webRoles : appRoles;
  $('selected').textContent = role.includes('.')
    ? role.split('.')[0] + ' / ' + roles[role]
    : roles[role];
  $('roles').replaceChildren();
  const groups = device === 'web' ? webRoleGroups : appRoleGroups;
  for (const [label, keys] of groups) {
    const component = keys[0].includes('.');
    const group = document.createElement(component ? 'details' : 'div');
    group.className = 'type-role-group';
    if (component) group.open = keys.includes(role);
    if (label) {
      const heading = document.createElement(component ? 'summary' : 'div');
      heading.className = 'section-label type-role-heading';
      heading.textContent = label;
      group.append(heading);
    }
    for (const id of keys) {
      const name = roles[id];
      const b = document.createElement('button'),
        info = document.createElement('span');
      b.className = 'color-row' + (role === id ? ' selected' : '');
      const text = document.createElement('span');
      text.className = 'color-name';
      text.textContent = name;
      b.append(text);
      info.className = 'color-value mono';
      b.setAttribute('aria-pressed', role === id);
      info.textContent = current()[device][id].fontSize + ' px';
      b.append(info);
      b.onclick = () => {
        role = id;
        controls();
      };
      group.append(b);
    }
    $('roles').append(group);
  }
  $('fields').replaceChildren();
  for (const [k, [title, min, max, step]] of Object.entries(fields)) {
    const label = document.createElement('label'),
      input = document.createElement('input');
    label.textContent = title.split(' ')[0];
    label.htmlFor = k;
    const row = document.createElement('div'),
      range = document.createElement('input'),
      number = document.createElement('div');
    row.className = 'slider-row';
    number.className = 'hsv-number mono';
    Object.assign(range, {
      type: 'range',
      min,
      max,
      step,
      value: current()[device][role][k],
    });
    range.setAttribute('aria-label', title);
    range.oninput = () => {
      input.value = range.value;
      input.oninput();
    };
    const style = current()[device][role];
    Object.assign(input, {
      type: 'number',
      id: k,
      min,
      max,
      step,
      value: style[k],
      required: true,
    });
    input.oninput = () => {
      if (!input.validity.valid) return;
      style[k] = input.valueAsNumber;
      range.value = input.value;
      if (k === 'fontSize')
        $('roles').querySelector(
          '[aria-pressed=true] .color-value'
        ).textContent = style[k] + ' px';
      changed();
    };
    input.onchange = () => {
      input.value = style[k];
    };
    number.append(input, k === 'fontWeight' ? '' : 'px');
    row.append(label, range, number);
    $('fields').append(row);
  }
  $('share').textContent = '分享预览';
}
function store() {
  checkTab();
  const next = JSON.stringify({ plans, active, session });
  localStorage.setItem(key, next);
  lastSaved = next;
}
function changed() {
  store();
  preview();
  status('已保存到本机', true);
  if (session) {
    pending = true;
    clearTimeout(timer);
    timer = setTimeout(sync, 350);
  }
}
async function sync() {
  if (busy || !session || !client || !pending) return;
  busy = true;
  try {
    while (pending) {
      checkTab();
      pending = false;
      const result = await client.update(
        session.id,
        session.token,
        session.revision,
        sharedSnapshot()
      );
      session.revision = result.revision;
      store();
    }
    status('已同步 · 分享页只读', true);
  } catch (e) {
    pending = true;
    status('仅本机保存 · ' + e.message);
  } finally {
    busy = false;
  }
}
async function chooseName(initial) {
  const name = await ask('方案名称', initial);
  if (!name) return;
  if (name.length > 60 || plans.some((p) => p.name === name)) {
    status('名称重复或超过 60 字');
    return;
  }
  return name;
}
$('copy').onclick = async () => {
  const name = await chooseName('方案 ' + (plans.length + 1));
  if (!name) return;
  plans.push({ ...structuredClone(current()), name });
  active = plans.length - 1;
  controls();
  changed();
};
$('rename').onclick = async () => {
  const name = await chooseName(current().name);
  if (name) {
    current().name = name;
    controls();
    changed();
  }
};
$('compare').onclick = () => {
  comparison = comparison ? null : structuredClone(current());
  $('compare').textContent = comparison ? '结束对比' : '对比方案';
  preview();
  status(comparison ? '左侧已固定，可切换或编辑右侧方案' : '已结束对比', true);
};
$('reset').onclick = () => {
  current()[device][role] = defaults()[device][role];
  controls();
  changed();
};
for (const d of ['app', 'web'])
  $(d).onclick = () => {
    device = d;
    role = 'body';
    if (!viewer) controls();
    preview();
  };
for (const t of ['light', 'dark'])
  $(t).onclick = () => {
    $('boards').dataset.aimeTheme = t;
    for (const component of $('boards').querySelectorAll('.openui-block'))
      component.dataset.appearance = t;
    for (const id of ['light', 'dark']) {
      $(id).classList.toggle('active', id === t);
      $(id).setAttribute('aria-pressed', id === t);
    }
  };
mobile.onchange = () => {
  if (!viewer || received) preview();
};

async function ensureLink() {
  checkTab();
  if (session) return;
  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) =>
    x.toString(16).padStart(2, '0')
  ).join('');
  const { id, revision, snapshot } = await client.create(sharedSnapshot(), token);
  session = { id, revision, token, backup: 0 };
  store();
  controls();
  if (JSON.stringify(sharedSnapshot()) !== JSON.stringify(snapshot)) changed();
}
function shareDialog(title, description) {
  const dialog = document.createElement('dialog');
  const heading = document.createElement('h2');
  heading.textContent = title;
  const paragraph = document.createElement('p');
  paragraph.textContent = description;
  dialog.append(heading, paragraph);
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
function shareButton(dialog, label, action, primary = false) {
  const button = document.createElement('button');
  button.className = 'button' + (primary ? ' primary' : '');
  button.textContent = label;
  button.onclick = async () => {
    button.disabled = true;
    try { await action(); }
    catch (error) {
      let message = dialog.querySelector('[role=status]');
      if (!message) { message = document.createElement('p'); message.setAttribute('role','status'); dialog.append(message); }
      message.textContent = error.message;
    } finally { button.disabled = false; }
  };
  dialog.append(button);
}
function showShareUrl(title, description, url) {
  const dialog = shareDialog(title, description);
  const field = document.createElement('textarea');
  field.className = 'code-area';
  field.readOnly = true;
  field.value = url;
  field.setAttribute('aria-label','预览链接');
  dialog.append(field);
  shareButton(dialog, '关闭', () => dialog.close());
  shareButton(dialog, '复制链接', async () => {
    await navigator.clipboard.writeText(field.value);
    status('链接已复制');
  }, true);
  field.focus(); field.select();
}
function openShare() {
  const dialog = shareDialog('分享预览', '固定链接只读，当前字号方案的 App 和 Web 设置会自动同步。手机打开查看 App，电脑可以切换 App 和 Web。');
  shareButton(dialog, session ? '复制固定链接' : '获取固定链接', async () => {
    if (!client) throw Error('同步服务未就绪');
    await ensureLink();
    await sync();
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set('live',session.id);
    dialog.close();
    showShareUrl('固定只读链接', '发给其他人，手机和电脑都能打开。当前浏览器调整字号后，查看页面会自动更新。', url.href);
  }, true);
  const note = document.createElement('p');
  note.className = 'editor-footnote';
  note.textContent = '同一浏览器复用当前固定链接。全部字号方案可通过云端备份保存。';
  dialog.append(note);
  shareButton(dialog, '分享静态快照', () => {
    const bytes = new TextEncoder().encode(JSON.stringify(current()));
    const url = new URL(location.pathname,location.origin);
    url.hash = 'snapshot=' + btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
    dialog.close();
    showShareUrl('静态快照链接','这是分享时的字号快照，后续修改请重新分享。',url.href);
  });
  if (session) shareButton(dialog, '复制为新方案', () => {
    plans.push({...structuredClone(current()),name:current().name+' · 副本'});
    active=plans.length-1; session=null; comparison=null;
    store();controls();preview();dialog.close();
    status('已生成独立副本，可创建新的固定链接');
  });
  shareButton(dialog,'关闭',()=>dialog.close());
}
const actions = {
  async share() {
    openShare();
  },
  async backup() {
    await ensureLink();
    const result = await client.saveBackup(
      session.id,
      session.token,
      session.backup,
      { plans }
    );
    session.backup = result.revision;
    store();
    status('已备份全部方案');
  },
  async restore() {
    if (!session) return status('本机还没有关联的备份');
    const result = await client.readBackup(session.id, session.token);
    if (!result.data) return status('暂无云端备份');
    const list = result.data.plans;
    if (!list?.length || !list.every(validType)) throw Error('备份格式不正确');
    if (
      !(await ask(
        '恢复方案',
        undefined,
        '用云端备份替换本机所有字号方案，并同步第一套方案？'
      ))
    )
      return;
    session.backup = result.revision;
    plans = list.map(upgradePlan);
    active = 0;
    controls();
    changed();
  },
};
for (const [id, action] of Object.entries(actions))
  $(id).onclick = async () => {
    if (!client) return status('同步服务未就绪');
    const disable = (value) =>
      Object.keys(actions).forEach((k) => ($(k).disabled = value));
    disable(true);
    status(id === 'share' ? '正在创建或读取固定链接…' : '正在处理…');
    try {
      await action();
    } catch (e) {
      status(e.message);
      await ask('操作失败', undefined, e.message);
    } finally {
      disable(false);
    }
  };

let received = false;
async function start() {
  if (snapshotHash !== null) {
    const snapshot = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(snapshotHash), c => c.charCodeAt(0))));
    if (!validType(snapshot)) throw Error('无效的字号快照');
    plans=[upgradePlan(snapshot)];active=0;received=true;controls();preview();status('静态快照 · 只读',true);
    return;
  }
  if (!viewer) {
    controls();
    preview();
    status('自动保存到本机 · 点击样例文字调整样式', true);
  } else status('正在加载分享方案…');
  const config = await (await fetch('./sync-config.json')).json();
  if (['127.0.0.1', 'localhost'].includes(location.hostname))
    config.url = 'http://127.0.0.1:8787';
  client = createCloudflareLiveClient(config);
  if (viewer) {
    if (!/^[a-f0-9]{32}$/.test(live)) throw Error('分享地址无效');
    const display = (record) => {
      if (!validSharedType(record.snapshot)) throw Error('此链接不是字号方案');
      const previousName = received ? current()?.name : null;
      plans = (record.snapshot.plans || [record.snapshot]).map(upgradePlan);
      const chosen = previousName ? plans.findIndex(plan=>plan.name===previousName) : -1;
      active = chosen >= 0 ? chosen : record.snapshot.active || 0;
      controls();
      received = true;
      preview();
      status('只读预览', true);
    };
    display(await client.get(live));
    client.subscribe(live, display, (msg) =>
      status(msg, msg.includes('已连接'))
    );
  } else if (session) {
    pending = true;
    const remote = await client.get(session.id);
    if (remote.revision !== session.revision)
      return status('云端版本已变化，已暂停同步，请检查其他编辑页');
    pending = JSON.stringify(remote.snapshot) !== JSON.stringify(sharedSnapshot());
    if (pending) await sync();
    else status('已连接 · 自动同步', true);
  }
}
start().catch((e) => status(e.message));
window.addEventListener('online', sync);
