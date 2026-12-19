import { newsFrame } from './scenes/news-frame.js';
import { webConversation } from './scenes/type-web.js';
import { icon } from './lib/lab-icons.js';
import {
  defaults as typeDefaults,
  appRoles,
  appRoleGroups,
  webRoles,
  webRoleGroups,
  upgradePlan as upgradeTypography,
  fields,
  validType as validTypography,
  validSharedType as validSharedTypography,
} from './lib/typography.js';
import {
  identify,
  mergePlans,
  typographyStorage,
  exportSession,
  parseTypeImport,
  addImported,
} from './lib/typography-state.js';
import {
  LIVE_ID_PATTERN,
  createEditToken,
  createLiveClient,
  discoverSyncBase,
  readOwner,
  saveOwner,
  readBackupRevision,
  saveBackupRevision,
} from './lib/live-sync.js';

import * as library from './lib/component.js';
import { openUiExamples } from './scenes/type-openui.js';
import { thumbnails } from './scenes/component-editor.js';

const components = document.body.classList.contains('component-lab');
const kind = components ? 'component' : 'typography';
const subject = components ? '组件' : '字号';
const defaults = components ? library.defaults : typeDefaults;
const validType = components ? library.validComponent : validTypography;
const validSharedType = components ? library.validSharedComponent : validSharedTypography;
const upgradePlan = components ? (plan) => plan : upgradeTypography;
const firstRole = components ? library.slots[0] : 'body';

const VERSION = '0.29.2';

const $ = (id) => document.getElementById(id);
const key = 'ainvest:' + kind + ':v1';
const params = new URLSearchParams(location.search);
const edit = params.get('edit');
const live = params.get('live');
const snapshotHash = location.hash.startsWith('#snapshot=')
  ? location.hash.slice(10)
  : null;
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
  importTab: 'upload',
  undo: 'undo',
  redo: 'redo',
  dropIcon: 'upload',
}))
  $(id).insertAdjacentHTML('afterbegin', icon(name));
if (viewer) $('title').textContent = `查看${subject}`;
function collapse(value) {
  document.querySelector('main').classList.toggle('panel-collapsed', value);
  $('open').hidden = !value;
}
$('collapse').onclick = () => collapse(true);
$('open').onclick = () => collapse(false);
const tabs = { editor: 'editTab', imports: 'importTab', backups: 'backupTab' };
function tab(shown) {
  for (const [panel, button] of Object.entries(tabs)) {
    $(panel).hidden = panel !== shown;
    $(button).classList.toggle('active', panel === shown);
  }
}
for (const [panel, button] of Object.entries(tabs))
  $(button).onclick = () => tab(panel);
let toastTimer;
function toast(message, action) {
  const el = $('toast');
  el.textContent = message;
  el.classList.toggle('actionable', !!action);
  if (action) {
    const button = document.createElement('button');
    button.className = 'toast-undo';
    button.textContent = action.label;
    button.onclick = () => {
      el.classList.remove('visible');
      action.run();
    };
    el.append(button);
  }
  el.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(
    () => el.classList.remove('visible'),
    action ? 8000 : 3000
  );
}
function ask(title, initial, message = '', readOnly = false) {
  const modal = $('modal');
  $('heading').textContent = title;
  $('message').textContent = message;
  $('name').readOnly = readOnly;
  $('name').hidden = initial === undefined;
  $('name').value = initial ?? '';
  modal.returnValue = '';
  $('cancel').onclick = () => modal.close('cancel');
  $('modalClose').onclick = () => modal.close('cancel');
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
let plans = saved?.plans?.map(identify) || [identify(defaults())],
  active = saved?.active || 0,
  session = saved?.session;
let device = 'web',
  role = firstRole,
  comparison = null,
  client,
  base,
  timer,
  busy = false,
  pending = false;
let generation = 0,
  retryTimer,
  backupTimer,
  backupBusy = false,
  backupPending = false,
  backupState = session ? 'ok' : '',
  backupJSON = '',
  connecting = false,
  connected = false,
  paused = false;
const owners = typographyStorage(localStorage, kind);
let writeTask = Promise.resolve();
const current = () => plans[active];
const sharedSnapshot = () => {
  const visible = plans.filter((plan) => !plan.hidden);
  const selected = visible.indexOf(current());
  return {
    kind,
    name: current().name,
    plans: structuredClone(visible),
    active: Math.max(0, selected),
  };
};
const status = (message, ok = false) => {
  $('status').textContent = message;
  $('status').classList.toggle('ok', ok);
};
// Same three states as the palette lab; hidden while the page has no fixed link.
const dotLabels = {
  pending: '正在连接',
  connected: '已连接',
  disconnected: '连接已断开',
};
function dot(state) {
  for (const el of document.querySelectorAll('.live-dot')) {
    el.hidden = !state;
    for (const name of Object.keys(dotLabels))
      el.classList.toggle('is-' + name, name === state);
    el.title = dotLabels[state] || '';
    el.setAttribute('aria-label', el.title);
  }
}
// Undo covers the open plan's text styles; opening another plan starts over.
let undoStack = [],
  redoStack = [],
  historyId = null;
const planStyles = (plan) =>
  structuredClone({ app: plan.app, web: plan.web });
function remember() {
  undoStack.push(planStyles(current()));
  if (undoStack.length > 60) undoStack.shift();
  redoStack = [];
}
function travel(from, to) {
  if (!from.length || current().locked) return;
  to.push(planStyles(current()));
  Object.assign(current(), from.pop());
  controls();
  changed();
}
function historyState() {
  if (historyId !== current().id) {
    historyId = current().id;
    undoStack = [];
    redoStack = [];
  }
  const locked = !!current().locked,
    { app, web } = defaults();
  $('undo').disabled = locked || !undoStack.length;
  $('redo').disabled = locked || !redoStack.length;
  $('resetAll').disabled =
    locked ||
    JSON.stringify(planStyles(current())) === JSON.stringify({ app, web });
}

const frame = newsFrame();
const chat = frame.querySelector('.nf-chat');
const originalNews = frame.querySelector('.nf-point');
const newsSlot = document.createElement('div');
if (components) {
  originalNews.replaceWith(newsSlot);
  newsSlot.dataset.slot = 'News';
  newsSlot.className = 'component-news';
}
function renderNews() {
  const name = current().web.News;
  newsSlot.replaceChildren();
  newsSlot.dataset.component = name === 'News' ? 'Contradiction Point' : name;
  if (name === 'News') newsSlot.append(originalNews);
  else {
    openUiExamples(newsSlot, [name]);
    newsSlot.firstElementChild.dataset.appearance = $('boards').dataset.aimeTheme || 'light';
  }
  if (!viewer) bindSlot(newsSlot);
}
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
    if (components) renderNews();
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
    webConversation(article, side, components ? plan[side] : null);
    const nativeComponents = [...article.querySelectorAll('.openui-block')];
    const nativeText = nativeComponents.flatMap((component) => {
      component.dataset.appearance = $('boards').dataset.aimeTheme || 'light';
      if (components) {
        if (editable) bindSlot(component);
        return [];
      }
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
    const base = typeDefaults()[side];
    const styles = components ? base : plan[side];
    for (const p of [
      ...article.querySelectorAll('[data-role]'),
      ...nativeText,
    ]) {
      const native = p.getRootNode() instanceof ShadowRoot;
      const id = native
        ? p.getRootNode().host.dataset.component + '.' + p.dataset.role
        : p.dataset.role;
      if (!styles[id]) continue;
      for (const [k, n] of Object.entries(styles[id])) {
        if (native && n === base[id][k]) continue;
        p.style[k] = k === 'fontWeight' ? n : n + 'px';
      }
      if (editable && !components) {
        p.tabIndex = 0;
        p.onclick = (event) => {
          if (event.target.closest('a')) return;
          event.stopPropagation();
          role = id;
          collapse(false);
          tab('editor');
          controls();
          markSelection();
          $('fontSize').focus({ preventScroll: true });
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
  markSelection();
}
function bindSlot(block) {
  block.tabIndex = 0;
  block.setAttribute('role', 'button');
  block.setAttribute('aria-label', '替换 ' + block.dataset.component);
  block.onclick = event => {
    event.preventDefault();
    role = block.dataset.slot;
    collapse(false);
    tab('editor');
    controls();
    markSelection();
    $('roles').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  };
  block.onkeydown = event => {
    if (['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      block.click();
    }
  };
}
function replaceComponent(name, side = device) {
  if (viewer || current().locked || current()[side][role] === name) return;
  remember();
  current()[side][role] = name;
  controls();
  changed();
  if (side === device) markSelection(true);
}
function componentControls() {
  const name = current()[device][role];
  $('selected').textContent = name === 'News' ? 'Contradiction Point' : name;
  if (!$('roles').childElementCount)
    thumbnails($('roles'), replaceComponent, $('boards').dataset.aimeTheme || 'light');
  for (const button of $('roles').children) {
    button.disabled = !!current().locked;
    button.setAttribute('aria-pressed', button.dataset.choice === name);
  }
  syncState();
  historyState();
  $('reset').disabled = current().locked || name === role;
  $('rename').disabled = !!current().locked;
}
// Outline the component that owns the selected role, and the matching text inside it.
function markSelection(scroll = false) {
  const article = $('boards').querySelector('article.editable');
  if (!article) return;
  if (components) {
    newsSlot.classList.toggle('type-selected', role === 'News');
    for (const block of article.querySelectorAll('[data-slot]')) {
      const selected = block.dataset.slot === role;
      block.classList.toggle('type-selected', selected);
      if (scroll && selected) block.scrollIntoView({block:'nearest'});
    }
    return;
  }
  const [component, part] = role.includes('.')
    ? role.split('.')
    : [null, role];
  let target;
  for (const block of article.querySelectorAll('.openui-block')) {
    const on = block.dataset.component === component;
    block.classList.toggle('type-selected', on);
    for (const node of block.shadowRoot.querySelectorAll('[data-role]'))
      node.classList.toggle('type-role-selected', on && node.dataset.role === part);
    if (on) target ||= block;
  }
  for (const node of article.querySelectorAll('[data-role]')) {
    const on = !component && node.dataset.role === part;
    node.classList.toggle('type-role-selected', on);
    if (on) target ||= node;
  }
  if (scroll && target)
    target.scrollIntoView({ block: 'center', behavior: 'smooth' });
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
    button.title =
      p.name +
      (p.locked ? '（已锁定）' : '') +
      (p.hidden ? '（分享页隐藏）' : '');
    if (!viewer)
      button.oncontextmenu = (event) => {
        event.preventDefault();
        openPlanMenu(i, event.clientX, event.clientY);
      };
    button.setAttribute('aria-pressed', active === i);
    button.onclick = () => {
      active = i;
      controls();
      if (viewer) {
        localStorage.setItem(kind + '-viewer:' + live, current().id);
        preview();
      } else changed();
    };
    if (!viewer) {
      button.draggable = true;
      button.ondragstart = (event) =>
        event.dataTransfer.setData('text/plain', p.id);
      button.ondragover = (event) => event.preventDefault();
      button.ondrop = (event) => {
        event.preventDefault();
        movePlan(event.dataTransfer.getData('text/plain'), i);
      };
      button.onkeydown = (event) => {
        if (event.altKey && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
          event.preventDefault();
          movePlan(p.id, i + (event.key === 'ArrowLeft' ? -1 : 1));
        }
      };
    }
    item.append(button);
    $('plan').append(item);
  });
  if (viewer) return;
  if (components) return componentControls();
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
        markSelection(true);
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
    // One drag or one typed value is one undo step.
    let recorded = false;
    input.oninput = () => {
      if (!input.validity.valid || input.valueAsNumber === style[k]) return;
      if (!recorded) remember();
      recorded = true;
      style[k] = input.valueAsNumber;
      range.value = input.value;
      syncState();
      historyState();
      if (k === 'fontSize')
        $('roles').querySelector(
          '[aria-pressed=true] .color-value'
        ).textContent = style[k] + ' px';
      changed();
    };
    input.onchange = range.onchange = () => {
      recorded = false;
      input.value = style[k];
    };
    number.append(input, k === 'fontWeight' ? '' : 'px');
    row.append(label, range, number);
    input.disabled = range.disabled = !!current().locked;
    $('fields').append(row);
  }
  syncState();
  historyState();
  $('reset').disabled = $('rename').disabled = !!current().locked;
  $('share').textContent = '分享预览';
}
function movePlan(id, target) {
  const index = plans.findIndex((plan) => plan.id === id);
  if (index < 0 || target < 0 || target >= plans.length) return;
  const selected = current().id;
  const [plan] = plans.splice(index, 1);
  plans.splice(target, 0, plan);
  active = plans.findIndex((plan) => plan.id === selected);
  controls();
  changed();
}
function deletePlan(index) {
  const selected = current().id;
  const [plan] = plans.splice(index, 1);
  const removed = { plan, index };
  if (plan.id === selected) removed.history = [undoStack, redoStack];
  if (!plans.length) {
    plans = [identify(defaults())];
    removed.placeholder = JSON.stringify(plans[0]);
  }
  if (plans.every((p) => p.hidden)) {
    plans[0].hidden = false;
    removed.shown = plans[0].id;
  }
  active = Math.max(
    0,
    plans.findIndex((p) => p.id === selected)
  );
  toast('已删除方案', { label: '撤销删除', run: () => undoDelete(removed) });
}
function undoDelete({ plan, index, history, placeholder, shown }) {
  if (paused || plans.some((p) => p.id === plan.id)) return;
  let selected = current().id;
  if (plans.length === 1 && JSON.stringify(plans[0]) === placeholder) plans = [];
  const revealed = plans.find((p) => p.id === shown);
  if (revealed && !plan.hidden) revealed.hidden = true;
  plans.splice(Math.min(index, plans.length), 0, plan);
  if (history) {
    selected = plan.id;
    historyId = plan.id;
    [undoStack, redoStack] = history;
  }
  active = Math.max(
    0,
    plans.findIndex((p) => p.id === selected)
  );
  controls();
  changed();
  toast('已恢复方案');
}
let planMenu;
function openPlanMenu(index, x, y) {
  planMenu?.remove();
  const plan = plans[index];
  const menu = document.createElement('div');
  planMenu = menu;
  menu.className = 'palette-menu';
  menu.setAttribute('role', 'menu');
  const action = (label, run, disabled = false) => {
    const button = document.createElement('button');
    button.setAttribute('role', 'menuitem');
    button.textContent = label;
    button.disabled = disabled;
    button.onclick = async () => {
      menu.remove();
      await run();
      controls();
      changed();
    };
    menu.append(button);
  };
  action(plan.locked ? '解锁' : '锁定', () => {
    plan.locked = !plan.locked;
  });
  action(plan.hidden ? '在分享页显示' : '在分享页隐藏', () => {
    if (!plan.hidden && plans.filter((p) => !p.hidden).length === 1) {
      status('至少保留一个方案给查看者');
      return;
    }
    plan.hidden = !plan.hidden;
  });
  action(
    '重命名',
    async () => {
      const name = await chooseName(plan.name);
      if (name) plan.name = name;
    },
    !!plan.locked
  );
  action(
    '删除',
    () => deletePlan(index),
    !!plan.locked
  );
  document.body.append(menu);
  menu.style.left =
    Math.max(8, Math.min(x, innerWidth - menu.offsetWidth - 8)) + 'px';
  menu.style.top =
    Math.max(8, Math.min(y, innerHeight - menu.offsetHeight - 8)) + 'px';
}
document.addEventListener('pointerdown', (event) => {
  if (planMenu && !planMenu.contains(event.target)) planMenu.remove();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') planMenu?.remove();
});
function store() {
  checkTab();
  const next = JSON.stringify({ plans, active, session });
  localStorage.setItem(key, next);
  lastSaved = next;
}
function changed() {
  if (session) session.dirty = true;
  store();
  preview();
  status('已保存到本机', true);
  if (session) {
    pending = true;
    clearTimeout(timer);
    timer = setTimeout(() => sync().catch(() => {}), 350);
  }
}
function recovery(message) {
  paused = true;
  dot('disconnected');
  status(message);
  const footer = $('status').parentElement;
  footer.querySelectorAll('button').forEach((button) => button.remove());
  const add = (label, action) => {
    const button = document.createElement('button');
    button.className = 'text-button';
    button.textContent = label;
    button.onclick = action;
    footer.append(button);
  };
  add('重新载入', () => {
    // Choosing to reload accepts the cloud version.
    if (session) session.dirty = false;
    try {
      store();
    } catch {}
    location.reload();
  });
  add('复制为新方案', async () => {
    await detachSession();
    plans = plans.map((plan) => ({
      ...plan,
      id: crypto.randomUUID().replaceAll('-', ''),
    }));
    active = Math.min(active, plans.length - 1);
    paused = false;
    store();
    controls();
    preview();
  });
}
async function detachSession() {
  clearTimeout(timer);
  clearTimeout(retryTimer);
  clearTimeout(backupTimer);
  generation++;
  pending = false;
  backupPending = false;
  await writeTask.catch(() => {});
  while (backupBusy) await new Promise((resolve) => setTimeout(resolve, 20));
  session = null;
  backupState = backupJSON = '';
  dot('');
}
const backupNote = () =>
  ({
    ok: '已备份到云端。清空本地或换电脑后，打开编辑链接就能找回，所以编辑链接不要外传。',
    retrying: '备份暂时失败，正在重试。',
    conflict: '另一个页面更新了备份，这里已暂停备份，刷新后会合并。',
    rejected: '最近的修改还没有备份到云端，目前只存在这个浏览器里。',
    off: `云端备份还没开启，${subject}方案目前只存在这个浏览器里。`,
  })[backupState] || `云端备份暂不可用，${subject}方案目前只存在这个浏览器里。`;
const canBackup = () => ['ok', 'retrying', 'rejected'].includes(backupState);
// Sending the same data again cannot help here; the next edit tries once more.
const rejectedNote =
  '同步服务不接受当前方案格式，修改已保存在本机。需要先更新同步服务（Worker）。';
function queueBackup() {
  if (!session || paused || !canBackup()) return;
  backupPending = true;
  clearTimeout(backupTimer);
  backupTimer = setTimeout(flushBackup, 1000);
}
async function flushBackup() {
  backupTimer = null;
  if (!session || paused || backupBusy || !backupPending || !canBackup())
    return;
  const owner = session,
    epoch = generation,
    json = JSON.stringify(components ? { plans, active } : { plans, active, editToken: owner.token });
  backupPending = false;
  if (json === backupJSON) {
    backupState = 'ok';
    return;
  }
  backupBusy = true;
  try {
    const result = await client.saveBackup(
      owner.id,
      owner.token,
      owner.backup || 0,
      JSON.parse(json)
    );
    if (epoch !== generation) return;
    owner.backup = result.revision;
    backupJSON = json;
    backupState = 'ok';
    saveBackupRevision(owners, base, owner.id, result.revision);
    store();
    status('已同步 · 已自动备份', true);
  } catch (error) {
    if (epoch !== generation || document.querySelector('main').inert) return;
    // Backups pause on their own; the fixed link keeps syncing.
    if (error.status === 409) {
      backupState = 'conflict';
      toast('另一个页面更新了备份，这里已暂停备份；刷新后会合并');
    } else if (error.status === 503) backupState = 'off';
    else if (error.status === 400) backupState = 'rejected';
    else {
      backupState = 'retrying';
      backupPending = true;
      backupTimer = setTimeout(flushBackup, 5000);
    }
    status(backupState === 'rejected' ? rejectedNote : backupNote());
  } finally {
    backupBusy = false;
    if (backupPending && !paused && !backupTimer) queueBackup();
  }
}
async function sync() {
  if (paused) throw Error('同步已暂停，请重新载入或复制方案');
  if (busy) {
    await writeTask;
    if (pending) return sync();
    return;
  }
  if (!session || !client || !pending || connecting) return;
  busy = true;
  const owner = session,
    epoch = generation;
  writeTask = (async () => {
    try {
      while (pending && epoch === generation) {
        checkTab();
        pending = false;
        const result = await client.update(
          owner.id,
          owner.token,
          owner.revision,
          sharedSnapshot()
        );
        if (epoch !== generation) return;
        owner.revision = result.revision;
        owner.dirty = pending;
        store();
      }
      if (epoch === generation) {
        dot('connected');
        status('已同步 · 查看页面自动更新', true);
        queueBackup();
      }
    } catch (error) {
      if (epoch !== generation) return;
      pending = true;
      if ([403, 409].includes(error.status)) recovery('同步冲突，已暂停同步');
      else if (error.status === 400) {
        backupState = 'rejected';
        dot('disconnected');
        status(rejectedNote);
        error.message = rejectedNote;
      }
      else {
        dot('disconnected');
        status('暂未同步，正在重试');
        clearTimeout(retryTimer);
        retryTimer = setTimeout(() => sync().catch(() => {}), 2000);
      }
      throw error;
    } finally {
      busy = false;
    }
  })();
  await writeTask;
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
  plans.push({
    ...structuredClone(current()),
    name,
    id: crypto.randomUUID().replaceAll('-', ''),
    locked: false,
    hidden: false,
  });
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
  if (components && role === 'News') {
    role = firstRole;
    controls();
  }
  comparison = comparison ? null : structuredClone(current());
  $('compare').textContent = comparison ? '结束对比' : '对比方案';
  preview();
  status(comparison ? '左侧已固定，可切换或编辑右侧方案' : '已结束对比', true);
};
// App and Web keep separate component styles; copying one role across is explicit.
function otherDevice() {
  return device === 'web' ? 'app' : 'web';
}
function deviceName(d) {
  return d === 'app' ? 'App' : 'Web';
}
function syncState() {
  const component = components ? role !== 'News' : role.includes('.');
  $('deviceSync').hidden = !component;
  if (!component) return;
  const other = otherDevice();
  const same = components ? current()[device][role] === current()[other][role] : Object.keys(fields).every(
    (k) => current()[device][role][k] === current()[other][role][k]
  );
  $('syncDevice').textContent = '同步到 ' + deviceName(other);
  $('syncDevice').disabled = same || !!current().locked;
  $('syncNote').textContent = same
    ? '与 ' + deviceName(other) + ' 一致'
    : '与 ' + deviceName(other) + ' 不同';
}
$('syncDevice').onclick = () => {
  const other = otherDevice();
  if (components) return replaceComponent(current()[device][role], other);
  remember();
  current()[other][role] = { ...current()[device][role] };
  syncState();
  historyState();
  changed();
  status(
    '已同步到 ' +
      deviceName(other) +
      '：' +
      role.split('.')[0] +
      ' / ' +
      (device === 'web' ? webRoles : appRoles)[role],
    true
  );
};
$('reset').onclick = () => {
  if (components) return replaceComponent(role);
  const original = defaults()[device][role];
  if (Object.keys(fields).every((k) => current()[device][role][k] === original[k]))
    return;
  remember();
  current()[device][role] = original;
  controls();
  changed();
};
$('resetAll').onclick = () => {
  remember();
  const { app, web } = defaults();
  Object.assign(current(), { app, web });
  controls();
  changed();
  toast(`已恢复全部原始${subject}，可撤销此操作`);
};
$('undo').onclick = () => travel(undoStack, redoStack);
$('redo').onclick = () => travel(redoStack, undoStack);
document.addEventListener('keydown', (event) => {
  if (
    viewer ||
    !(event.metaKey || event.ctrlKey) ||
    event.key.toLowerCase() !== 'z' ||
    document.querySelector('dialog[open]')
  )
    return;
  // Size fields take focus on every selection, so undo has to work from them too.
  const field = event.target.closest?.('#fields');
  if (!field && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  event.preventDefault();
  const id = event.target.id;
  $(event.shiftKey ? 'redo' : 'undo').click();
  if (field && id) $(id).focus({ preventScroll: true });
});

let imported = null;
function showImport(error = '') {
  $('importError').textContent = error;
  $('importError').hidden = !error;
  $('importPreview').hidden = !imported;
  if (!imported) return;
  $('importSummary').textContent =
    '已识别 ' +
    imported.length +
    ` 个${subject}方案：` +
    imported.map((plan) => plan.name).join('、');
}
function parseImport() {
  imported = null;
  try {
    imported = parseTypeImport($('importText').value, kind);
    showImport();
  } catch (error) {
    showImport(error.message);
  }
}
async function readFile(file) {
  if (!file) return;
  imported = null;
  if (!file.name.toLowerCase().endsWith('.json'))
    return showImport('请选择 JSON 文件');
  if (file.size > 500000) return showImport('文件大小不能超过 500 KB');
  $('importText').value = await file.text();
  parseImport();
}
$('importFile').onchange = (event) => {
  readFile(event.target.files[0]);
  event.target.value = '';
};
$('dropZone').ondragover = (event) => {
  event.preventDefault();
  $('dropZone').classList.add('dragging');
};
$('dropZone').ondragleave = () => $('dropZone').classList.remove('dragging');
$('dropZone').ondrop = (event) => {
  event.preventDefault();
  $('dropZone').classList.remove('dragging');
  readFile(event.dataTransfer.files[0]);
};
$('importText').oninput = () => {
  imported = null;
  showImport();
};
$('parseImport').onclick = parseImport;
$('applyImport').onclick = () => {
  const first = plans.length,
    count = imported.length;
  try {
    plans = addImported(plans, imported, $('importName').value.slice(0, 60));
  } catch (error) {
    return showImport(error.message);
  }
  active = first;
  imported = null;
  $('importText').value = $('importName').value = '';
  showImport();
  tab('editor');
  controls();
  changed();
  toast('已导入 ' + count + ' 个方案');
};
function download(value, name) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$('exportPlan').onclick = () => {
  download(current(), kind + '-lab-plan.json');
  toast('已导出当前方案');
};
$('exportAll').onclick = () => {
  download(exportSession(plans, active, VERSION), kind + '-lab-experiment.json');
  toast('已导出全部方案');
};
for (const d of ['app', 'web'])
  $(d).onclick = () => {
    device = d;
    if (!components || role === 'News') role = firstRole;
    if (!viewer) controls();
    preview();
  };
for (const t of ['light', 'dark'])
  $(t).onclick = () => {
    $('boards').dataset.aimeTheme = t;
    for (const component of document.querySelectorAll('#boards .openui-block, #roles .openui-block'))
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
  if (connecting) throw Error('正在连接共享方案，请稍后再试');
  const token = createEditToken();
  // Make sure the edit credential can be kept before creating a server record.
  localStorage.setItem('typography-storage-test', '1');
  localStorage.removeItem('typography-storage-test');
  const { id, revision, snapshot } = await client.create(
    sharedSnapshot(),
    token
  );
  saveOwner(owners, base, id, token);
  session = { id, revision, token, backup: 0, dirty: true };
  backupState = 'ok';
  backupJSON = '';
  connected = true;
  store();
  pending = true;
  await sync();
  controls();
  if (JSON.stringify(sharedSnapshot()) !== JSON.stringify(snapshot)) changed();
}
function shareDialog(title, description) {
  const dialog = document.createElement('dialog');
  const heading = document.createElement('h2');
  heading.textContent = title;
  const paragraph = document.createElement('p');
  paragraph.textContent = description;
  const header = document.createElement('div');
  header.className = 'modal-heading';
  const close = document.createElement('button');
  close.className = 'icon-button';
  close.setAttribute('aria-label', '关闭');
  close.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  close.onclick = () => dialog.close();
  header.append(heading, close);
  dialog.append(header, paragraph);
  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    )
      dialog.close();
  });
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
function shareNote(dialog, text) {
  const note = document.createElement('p');
  note.className = 'editor-footnote';
  note.textContent = text;
  dialog.append(note);
}
function shareButton(parent, label, action, primary = false) {
  const button = document.createElement('button');
  button.className = 'button' + (primary ? ' primary' : '');
  button.textContent = label;
  button.onclick = async () => {
    const dialog = button.closest('dialog');
    dialog.querySelector('.inline-error')?.remove();
    button.disabled = true;
    try {
      await action();
    } catch (error) {
      const message = document.createElement('div');
      message.className = 'inline-error';
      message.setAttribute('role', 'alert');
      message.textContent = error.message;
      button.after(message);
    } finally {
      button.disabled = false;
    }
  };
  parent.append(button);
}
function showShareUrl(title, description, url) {
  const dialog = shareDialog(title, description);
  const field = document.createElement('textarea');
  field.className = 'code-area';
  field.readOnly = true;
  field.value = url;
  field.setAttribute('aria-label', '预览链接');
  dialog.append(field);
  if (session && !url.includes('#snapshot=')) {
    const editUrl = new URL(location.pathname, location.origin);
    editUrl.searchParams.set('edit', session.id);
    if (components) editUrl.hash = 'token=' + session.token;
    shareNote(
      dialog,
      '编辑链接可恢复全部方案（含隐藏方案）及编辑权限，请勿外传。'
    );
    const editField = document.createElement('textarea');
    editField.className = 'code-area';
    editField.readOnly = true;
    editField.value = editUrl.href;
    editField.setAttribute('aria-label', '编辑链接');
    dialog.append(editField);
  }
  const buttons = document.createElement('div');
  buttons.className = 'modal-actions';
  dialog.append(buttons);
  shareButton(buttons, '关闭', () => dialog.close());
  shareButton(
    buttons,
    '复制链接',
    async () => {
      try {
        await navigator.clipboard.writeText(field.value);
        toast('链接已复制');
        dialog.close();
      } catch {
        field.focus();
        field.select();
        status('请复制已选中的链接');
      }
    },
    true
  );
  field.focus();
  field.select();
}
function openShare() {
  const dialog = shareDialog(
    '分享预览',
    `固定链接只读，未隐藏的${subject}方案都会自动同步。手机打开只看 App，可以切换${subject}方案；电脑打开还能切换 App 和 Web。查看者都不能编辑。`
  );
  shareButton(
    dialog,
    session ? '复制固定链接' : '获取固定链接',
    async () => {
      if (!client) throw Error('同步服务未就绪');
      await ensureLink();
      await sync();
      const url = new URL(location.pathname, location.origin);
      url.searchParams.set('live', session.id);
      dialog.close();
      showShareUrl(
        '固定只读链接',
        `发给其他人，手机和电脑都能打开。当前浏览器调整${subject}后，查看页面会自动更新。`,
        url.href
      );
    },
    true
  );
  shareNote(
    dialog,
    session
      ? backupNote()
      : `同一浏览器会复用上次创建的链接；首次使用才新建。创建后全部${subject}方案会自动备份到云端。`
  );
  shareButton(dialog, '分享静态快照', () => {
    const bytes = new TextEncoder().encode(JSON.stringify(current()));
    const url = new URL(location.pathname, location.origin);
    url.hash =
      'snapshot=' +
      btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
    dialog.close();
    showShareUrl(
      '静态快照链接',
      `这是分享时的${subject}快照，后续修改请重新分享。`,
      url.href
    );
  });
  shareNote(dialog, `静态快照只包含当前${subject}方案；后续修改仍需重新分享。`);
  if (session) {
    shareButton(dialog, '复制为新方案', async () => {
      await detachSession();
      plans.push({
        ...structuredClone(current()),
        name: current().name + ' · 副本',
        id: crypto.randomUUID().replaceAll('-', ''),
        locked: false,
        hidden: false,
      });
      active = plans.length - 1;
      session = null;
      comparison = null;
      store();
      controls();
      preview();
      dialog.close();
      toast('已生成独立副本，可创建新的固定链接');
    });
    shareNote(
      dialog,
      '生成独立副本，之后可创建新的固定链接，不影响当前链接。'
    );
  }
}
const actions = {
  async share() {
    openShare();
  },
  async backup() {
    await ensureLink();
    while (backupBusy) await new Promise((resolve) => setTimeout(resolve, 20));
    if (backupState === 'conflict') throw Error(backupNote());
    clearTimeout(backupTimer);
    backupState = 'ok';
    backupJSON = '';
    backupPending = true;
    await flushBackup();
    if (backupState !== 'ok') throw Error(backupNote());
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
        `合并云端备份到本机${subject}方案，同名身份的方案使用云端版本？`
      ))
    )
      return;
    session.backup = result.revision;
    backupState = 'ok';
    saveBackupRevision(owners, base, session.id, result.revision);
    const merged = new Map(plans.map((plan) => [plan.id, plan]));
    for (const plan of list.map(identify)) merged.set(plan.id, plan);
    plans = [...merged.values()];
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
// Opening an edit link and reopening this browser's own link follow the same steps.
async function connectOwner(id) {
  const same = session?.id === id,
    epoch = generation;
  connecting = true;
  dot('pending');
  try {
    const record = await client.get(id);
    if (!validSharedType(record.snapshot)) throw Error(`此链接不是${subject}方案`);
    let backup = null,
      backupError = null;
    const credential = (same && session.token) || readOwner(owners, base, id) ||
      (components && edit === id && new URLSearchParams(location.hash.slice(1)).get('token'));
    try {
      backup = await client.readBackup(id, components ? credential : undefined);
    } catch (error) {
      backupError = error;
    }
    if (epoch !== generation) return;
    if (components && backupError && backupError.status !== 403) throw backupError;
    const token = components ? (backupError ? null : credential) : credential || backup?.data?.editToken;
    if (!/^[a-f0-9]{64}$/.test(token || '')) {
      location.replace(location.pathname + '?live=' + id);
      return;
    }
    const known = same
      ? session.backup || 0
      : readBackupRevision(owners, base, id);
    const backupPlans = backup?.data?.plans?.every?.(validType)
      ? backup.data.plans
      : null;
    const backupChanged = !!backupPlans && backup.revision !== known;
    const recordChanged =
      same &&
      record.revision !== session.revision &&
      JSON.stringify(record.snapshot) !== JSON.stringify(sharedSnapshot());
    const unsynced = same && session.dirty !== false;
    if (recordChanged && unsynced)
      return recovery('云端版本已变化，请重新载入或复制方案');
    if (!same || recordChanged || backupChanged) {
      const selected = same
        ? current().id
        : record.snapshot.plans?.[record.snapshot.active]?.id;
      // Plans already in this browser win only while they hold newer edits.
      plans = mergePlans(
        same || saved ? plans : [],
        backupPlans,
        record.snapshot.plans || [record.snapshot],
        { cloudWins: !unsynced && (recordChanged || backupChanged) }
      );
      active = Math.max(
        0,
        plans.findIndex((plan) => plan.id === selected)
      );
    }
    session = {
      id,
      token,
      revision: record.revision,
      backup: backup ? backup.revision : known,
      dirty: unsynced,
    };
    backupState = !backupError
      ? 'ok'
      : backupError.status === 503
        ? 'off'
        : 'retrying';
    backupJSON = backup?.data ? JSON.stringify(backup.data) : '';
    saveOwner(owners, base, id, token);
    saveBackupRevision(owners, base, id, session.backup);
    pending =
      JSON.stringify(record.snapshot) !== JSON.stringify(sharedSnapshot());
    if (!pending) session.dirty = false;
    store();
    controls();
    preview();
    connected = true;
    if (edit) window.history.replaceState(null, '', location.pathname);
    dot('connected');
    status(
      !same && backupPlans ? '已恢复云端备份' : '已连接 · 自动同步',
      true
    );
  } finally {
    connecting = false;
  }
  if (pending) await sync();
  else queueBackup();
}
async function start() {
  if (snapshotHash !== null) {
    const snapshot = JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(atob(snapshotHash), (c) => c.charCodeAt(0))
      )
    );
    if (!validType(snapshot)) throw Error(`无效的${subject}快照`);
    plans = [upgradePlan(snapshot)];
    active = 0;
    received = true;
    controls();
    preview();
    status('静态快照 · 只读', true);
    return;
  }
  if (!viewer) {
    controls();
    preview();
    status(components ? '自动保存到本机 · 选中组件后点击缩略图替换' : '自动保存到本机 · 点击样例文字调整样式', true);
  } else status('正在加载分享方案…');
  // Local typography work stays on the local Worker, never on production data.
  base = ['127.0.0.1', 'localhost'].includes(location.hostname)
    ? { provider: 'cloudflare', url: 'http://127.0.0.1:8787' }
    : await discoverSyncBase();
  client = createLiveClient(base);
  if (edit && !viewer) {
    if (!LIVE_ID_PATTERN.test(edit)) throw Error('无效的编辑链接');
    return connectOwner(edit);
  }
  if (viewer) {
    if (!LIVE_ID_PATTERN.test(live)) throw Error('分享地址无效');
    dot('pending');
    const display = (record) => {
      if (!validSharedType(record.snapshot)) throw Error(`此链接不是${subject}方案`);
      const previousId = received
        ? current()?.id
        : localStorage.getItem(kind + '-viewer:' + live);
      plans = (record.snapshot.plans || [record.snapshot]).map(identify);
      const chosen = previousId
        ? plans.findIndex((plan) => plan.id === previousId)
        : -1;
      active = chosen >= 0 ? chosen : record.snapshot.active || 0;
      controls();
      received = true;
      preview();
      dot('connected');
      status('只读预览', true);
    };
    display(await client.get(live));
    client.subscribe(live, display, (msg) => {
      const ok = msg.includes('已连接');
      dot(ok ? 'connected' : 'disconnected');
      status(msg, ok);
    });
  } else if (session) {
    pending = true;
    await connectOwner(session.id);
  }
}
function connectionFailed(error) {
  if (viewer ? snapshotHash === null : session || edit) dot('disconnected');
  status(error.message);
}
start().catch(connectionFailed);
window.addEventListener('online', () => {
  if (session && client && !connected && !connecting && !paused) {
    connectOwner(session.id).catch(connectionFailed);
    return;
  }
  sync().catch(() => {});
  queueBackup();
});
