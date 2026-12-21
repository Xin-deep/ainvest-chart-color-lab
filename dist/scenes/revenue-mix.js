// Revenue Mix from the AInvest company profile page, static content that fills the Markets position until it is replaced.
const parts = [
  ['iPhone', 50.3, '$57.58B'],
  ['Mac', 9.4, '$10.79B'],
  ['iPad', 5.4, '$6.23B'],
  ['Other Products', 7.3, '$8.30B'],
  ['Services', 27.6, '$31.57B'],
];
const css = `
  :host {display:block;min-width:0;container-type:inline-size;
    --ink:#000;--sub:#0009;--c1:#e76f51;--c2:#2a9d8f;--c3:#264653;--c4:#e9c46a;--c5:#f4a261;
    color:var(--ink);font:400 12px/16px 'Ainvest Sans',-apple-system,Arial,sans-serif;text-align:left}
  :host([data-appearance='dark']) {--ink:#eee;--sub:#fff9;--c3:#5b8798}
  * {box-sizing:border-box;margin:0;padding:0}
  header {display:flex;justify-content:space-between;gap:16px}
  strong, dt {font-weight:600}
  header span {display:inline-flex;align-items:center;gap:4px;flex:none}
  small {display:block;margin-top:2px;font-size:10px;line-height:12px;color:var(--sub)}
  .bar {display:flex;height:16px;margin:12px 0;border-radius:8px;overflow:hidden}
  dl {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px 24px}
  dl div {position:relative;padding-left:20px}
  i {position:absolute;left:0;top:2px;width:12px;height:12px;border-radius:50%}
  dd {margin-top:2px;color:var(--sub)}
  @container (max-width:511px) {dl {grid-template-columns:repeat(2,minmax(0,1fr))}}
  @container (max-width:279px) {dl {grid-template-columns:minmax(0,1fr)}}
`;
const color = (index) => `background:var(--c${index + 1})`;

export function revenueMix() {
  const block = document.createElement('section');
  block.className = 'openui-block';
  block.attachShadow({ mode: 'open' }).innerHTML = `<style>${css}</style>
  <header><strong>Revenue Mix</strong><span>View trends
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h14.2M13.1 18l6.1-6-6.1-6"/></svg></span></header>
  <small>Q4 · 2026</small>
  <div class="bar" role="img" aria-label="Revenue mix">${parts
    .map(([, share], i) => `<div style="${color(i)};width:${share}%"></div>`)
    .join('')}</div>
  <dl>${parts
    .map(
      ([name, share, value], i) =>
        `<div><i style="${color(i)}"></i><dt>${name}</dt><dd>${share}% · ${value}</dd></div>`
    )
    .join('')}</dl>`;
  return block;
}
