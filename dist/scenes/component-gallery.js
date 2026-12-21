import { standard } from '../assets/components/standard/catalog.js';
import { openUI } from '../assets/components/openui.js';
import { compact } from '../assets/components/compact.js';

const assets = new URL('../assets/components/', import.meta.url);
const families = new Map();
const frames = new WeakMap();

window.addEventListener('message', ({ source, data }) => {
  const frame = frames.get(source);
  if (data?.channel === 'terminal-component-gallery' && data.type === 'size' &&
      frame?.isConnected && Number.isFinite(data.height))
    frame.style.height = Math.max(1, Math.min(12000, data.height)) + 'px';
  if (frame?.isConnected && Number.isFinite(data?.sceneHeight))
    frame.style.height = Math.max(1, Math.min(12000, data.sceneHeight)) + 'px';
});

function sourceFor(family) {
  if (!families.has(family)) {
    const request = fetch(new URL(family + '.json', assets))
      .then((response) => response.json())
      .catch((error) => {
        families.delete(family);
        throw error;
      });
    families.set(family, request);
  }
  return families.get(family);
}

function renderScene(host, root, key) {
  const frame = document.createElement('iframe');
  frame.title = (standard[key] || openUI[key])[0];
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.setAttribute('scrolling', 'no');
  frame.style.cssText = 'display:block;border:0;width:100%;height:80px';
  if (!host.closest('.nf-component-preview')) {
    frame.style.pointerEvents = 'none';
    frame.tabIndex = -1;
  }
  root.append(frame);
  const family = key.split('-')[0];
  let previous;
  async function load() {
    if (!host.isConnected) return;
    frames.set(frame.contentWindow, frame);
    const theme = host.dataset.appearance === 'dark' ? 'dark' : 'light';
    const device = host.closest('#boards.web') ? 'pc' : 'app';
    const variant = family === 'instant' ? family : theme + device;
    if (variant === previous) return;
    previous = variant;
    if (standard[key]) {
      const url = new URL('standard/index.html', assets);
      url.searchParams.set('key', standard[key][1]);
      url.searchParams.set('mode', theme);
      frame.src = url.href;
      return;
    }
    if (family === 'instant') {
      frame.src = new URL('instant.html#' + openUI[key][3], assets);
      return;
    }
    try {
      const [shared, scenes] = await sourceFor(family);
      if (!host.isConnected) return;
      frame.srcdoc = scenes[key]
        .map((part) => (typeof part === 'number' ? shared[part] : part))
        .join('')
        // The gallery renderer requires absolute HTTP(S) image URLs.
        .replaceAll('./assets/components/images/', new URL('images/', assets).href)
        .replace(
          'new URLSearchParams(location.search)',
          'new URLSearchParams("theme=' + theme + '&device=' + device + '")'
        );
    } catch {
      root.textContent = '组件加载失败，请重新选择';
    }
  }
  new MutationObserver(load).observe(host, {
    attributes: true,
    attributeFilter: ['data-appearance'],
  });
  queueMicrotask(load);
  frame.onload = () => {
    if (frame.contentWindow) frames.set(frame.contentWindow, frame);
  };
}

export function renderGallery(host, root, key) {
  if (standard[key] || openUI[key]) {
    host.dataset.label = (standard[key] || openUI[key])[0];
    renderScene(host, root, key);
    return true;
  }
  if (!compact[key]) return false;
  host.dataset.label = compact[key][0];
  import('../assets/components/compact-data.js').then(({ specimens }) => {
    const [html, css] = specimens[key];
    const style = document.createElement('style');
    style.textContent = `
      :host {display:block;min-width:0;font:400 12px/16px 'Ainvest Sans',sans-serif;}
      * {box-sizing:border-box;min-width:0;padding:0;margin:0;border:none;background:transparent;font:inherit;}
      svg,img {display:block;max-width:100%}
      .example {padding:2px;overflow:auto;background:white;color:#000}
      .example > * {margin-inline:auto}
      ${css}
    `;
    const example = document.createElement('div');
    example.className = 'example';
    example.inert = true;
    example.innerHTML = html;
    // The captured slide offset and pagination position depend on the original demo width.
    if (key === 'ai-Carousel')
      style.textContent += `
      .s0 {position:relative}
      .s2 {transform:translateX(-100%)}
      .s3 {flex:0 0 100%}
      .s5 {left:50%; transform:translateX(-50%)}
    `;
    if (key === 'ai-Dialog' || key === 'ai-MarketingDialog')
      style.textContent += 'button {outline:none}';
    root.replaceChildren(style, example);
  });
  return true;
}
