// Layout and list values captured from ainvest.com/trading-studio/markets on 2026-12-21.
// The page draws its chart on a canvas, so the candles here follow its shape and are sample data.
const gainers = 'JUNS +219.68% 3.200 118.88M|BDRX +131.23% 2.270 45.14M|BGLC +96.72% 1.140 103.56M|EUDA +69.26% 3.910 766.79K|NWCL +61.36% 3.550 3.03M|LIS +54.82% 13.98 1.59M|TKLF +51.72% 2.200 54.18M|CABO +50.60% 3.780 8.35M|ZDGE +46.83% 3.010 7.44M|AIFC +46.67% 2.860 295.21K|NTH +44.69% 3.270 472.10K|MOBX +43.52% 1.550 25.12M|BGDE +43.00% 2.810 172.15K|CGTL +42.47% 2.080 12.48M';
const losers = 'HCAI -94.89% 0.1560 17.53M|FFTT -94.22% 0.4297 12.23M|TROO -83.40% 0.5800 14.54M|EJH -65.42% 0.2407 20.28M|MODD -45.93% 0.7300 706.35K|FVNNU -42.62% 355.00 12|NBTX -39.12% 19.70 551.00K|CSTE -37.72% 0.1354 5.28M|AEI -33.83% 1.330 132.07K|RZAI -32.09% 0.5164 5.45M|INAB -31.99% 0.2490 2.32M|IMCC -31.66% 0.3699 3.35M|BVC -31.33% 3.310 17.11K|ZSTK -31.03% 0.8000 174.87K';
const trending = 'MU -6.22% 806.37 70.19M|NKE -6.65% 31.75 73.81M|CCL +6.51% 31.25 75.44M|PANW +4.61% 487.45 15.45M|NVO -4.28% 38.49 20.18M|PLTR +4.86% 204.26 42.23M|BB +8.63% 12.72 66.84M|CRWD +5.82% 255.14 25.47M|DRI +5.99% 245.37 3.67M|OMSW +10.39% 0.5778 284.18M|RDDT +7.27% 107.84 12.64M|SNDK -4.38% 92.32 136.97M|CNEY 0.00% 2.780 3.69M|DGXX +12.75% 2.300 18.84M';
const svg = (path) =>
  `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="${path}"/></svg>`;
const close = svg('m4 4 8 8M12 4l-8 8');
const expand = svg('M9.5 2.5h4v4M13 3 9 7M6.500 13.500h-4v-4M3 13l4-4');
const filter = svg('M2.500 3h11L9.500 8v5l-3-1.500V8z');
const head = (title, extra = '', actions = expand + close) =>
  `<div class="nf-widget-head"><span>⠿</span><b>${title}</b><i></i>${extra}<div>${actions}</div></div>`;
const tone = (value) => (value[0] === '-' ? 'down' : value[0] === '+' ? 'up' : '');
function table(id, title, rows, lastFirst, note = '') {
  const order = lastFirst ? [0, 2, 1, 3] : [0, 1, 2, 3];
  const pick = (cells) => order.map((i) => cells[i]);
  return `<section class="nf-widget nf-list" data-block="${id}">${head(title, '', filter + expand + close)}
    <div class="nf-table" tabindex="0" role="region" aria-label="${title}"><table><thead><tr>${pick(['Symbol', 'Change %', 'Last', 'Volume'])
      .map((name) => `<th>${name}</th>`)
      .join('')}</tr></thead><tbody>${rows
      .split('|')
      .map((row) => `<tr>${pick(row.split(' ')).map((cell) => `<td class="${/%/.test(cell) ? tone(cell) : ''}">${cell}</td>`).join('')}</tr>`)
      .join('')}</tbody></table></div>${note}</section>`;
}
const tools = ['M8 2v12M2 8h12', 'm3 13 1-3 7-7 2 2-7 7z', 'M2 8h4m4 0h4M8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4', 'M2 3h12M2 6.300h12M2 9.600h12M2 13h12', 'm3 13 2-9 6 8 2-9M3 13l8-1', 'M2 5h12M2 11h12M5 5v6M11 5v6', 'M3 3h10v10H3zM6 6h4M8 6v5', 'M3 3v10M13 3v10M5 8h6', 'M4 3v5a4 4 0 0 0 8 0V3', 'M2 8s2-4 6-4 6 4 6 4-2 4-6 4-6-4-6-4M8 7v2', 'M3 5h10M6 5V3h4v2M4.500 5l.5 8h6l.5-8'];

export const tradingPage = `<div class="nf-story nf-trading" role="region" aria-label="Terminal" hidden>
  <div class="nf-desk">
    <div class="nf-desk-tabs">${expand}<span>Scanner</span><span class="active">Markets ${close}</span><span>＋</span><button class="nf-layout-reset" hidden>Reset layout</button></div>
    <div class="nf-widgets">
    <section class="nf-widget nf-chart" data-block="TerminalChart">
      ${head('Chart', '<span class="nf-symbol">NVDA</span><span>＋</span><span>D ▾</span><span>ƒx ▾</span>', '<span>Default layout ▾</span>' + expand + close)}
      <div class="nf-chart-body"><div class="nf-chart-tools">${tools.map(svg).join('')}</div>
        <svg class="nf-candles" role="img" aria-label="NVDA 日 K 线，示例数据"></svg></div>
      <div class="nf-ranges">${['1D', '5D', '1M', '3M', '6M', 'YTD', '1Y', '5Y', '10Y', 'All', 'Replay'].map((name) => `<span>${name}</span>`).join('')}<small>01:41:24 UTC-5</small></div>
    </section>
    <section class="nf-widget nf-quick" data-block="TerminalQuote">
      ${head('Quick Quote', '<span class="nf-symbol">NVDA</span>')}
      <div class="nf-quick-body"><strong>NVDA</strong><small>Nvidia · NASDAQ</small>
        <div><b>$141.22</b> <span class="up">+3.45 (+2.50%)</span></div><small>At Close: Dec 18, 15:59 EST</small>
        <div><strong>$143.27</strong> <span class="up">+2.05 (+1.45%)</span></div><small>Extended Pre-Market: Dec 21, 01:41 EST</small>
        <dl><dt>High:</dt><dd class="up">143.62</dd><dt>Low:</dt><dd class="down">139.65</dd><dt>Volume:</dt><dd>282.25K</dd><dt>Turnover:</dt><dd>39.94M</dd></dl>
        <div class="nf-sides"><span>BUY <em class="up">50%</em></span><span>SELL <em class="down">50.00%</em></span></div>
        <div class="nf-book"><span>Bid<i>100.00</i><em class="up">141.24</em></span><span><em class="down">141.23</em><i>100.00</i>Ask</span></div>
      </div>
    </section>
    ${table('TerminalGainers', 'Top Gainers', gainers)}${table('TerminalLosers', 'Top Losers', losers)}${table('TerminalTrending', 'Trending Tickers', trending, true, '<div class="nf-why"><b>Why now</b><small>Select a stock to view a recent news catalyst.</small></div>')}</div>
  </div>
</div>`;

// Weekday closes interpolated between points read off the page's chart.
const anchors = [[0, 217], [10, 200], [22, 196], [32, 212], [40, 192], [52, 218], [62, 211], [71, 233], [77, 213], [84, 231], [91, 241], [98, 217], [108, 213], [113, 186], [118, 155], [122, 148], [123, 127], [124, 164], [130, 153], [137, 129], [141, 119], [142, 126], [143, 137.77], [144, 141.22]];
export function sampleCandles() {
  const days = [];
  for (let date = Date.UTC(2026, 11, 18); days.length < 145; date -= 864e5)
    if (new Date(date).getUTCDay() % 6) days.unshift(new Date(date));
  let step = 0,
    previous = 218;
  return days.map((date, i) => {
    while (anchors[step + 1]?.[0] < i) step++;
    const [x0, y0] = anchors[step],
      [x1, y1] = anchors[step + 1];
    const calm = i > 110 ? 0 : 1;
    const value = y0 + ((y1 - y0) * (i - x0)) / (x1 - x0) + calm * 3.2 * Math.sin(i * 2.4) * Math.cos(i * 0.7);
    const open = i === 144 ? 137.69 : previous + 1.4 * Math.sin(i * 1.7);
    const reach = 1.5 + 1.5 * Math.abs(Math.sin(i * 3.1));
    const candle = {
      date,
      open,
      close: value,
      high: i === 144 ? 141.71 : Math.max(open, value) + reach,
      low: i === 144 ? 134.58 : Math.min(open, value) - reach,
      volume: i === 144 ? 380.98 : 95 + 130 * Math.sin(i * 1.3) ** 4 + 60 * Math.abs(Math.sin(i * 5.1)) + (i > 110 ? 170 * Math.abs(Math.cos(i * 0.9)) : 0),
    };
    previous = value;
    return candle;
  });
}
const average = (values, size) =>
  values.map((_, i) => (i + 1 < size ? null : values.slice(i + 1 - size, i + 1).reduce((a, b) => a + b, 0) / size));
const smooth = (values, size) => {
  let last = values[0];
  return values.map((value) => (last += ((value - last) * 2) / (size + 1)));
};
const candles = sampleCandles();
const closes = candles.map((candle) => candle.close);
const averages = [[5, '#2f6bff'], [10, '#eca336'], [20, '#e55fa9'], [30, '#36bfb1'], [60, '#6554d8']].map(([size, color]) => [size, color, average(closes, size)]);
const slow = smooth(closes, 26);
const dif = smooth(closes, 12).map((value, i) => value - slow[i]);
const dea = smooth(dif, 9);

export function drawCandles(chart) {
  const width = chart.clientWidth,
    height = chart.clientHeight;
  if (width < 80 || height < 80) return;
  const right = width - 48,
    slot = right / (candles.length + 10);
  const x = (i) => (i + 0.5) * slot;
  const n = (value) => value.toFixed(1);
  const bottom = height - 18;
  // Price takes the top 64%; volume, MACD and the signal row share the rest.
  const [priceEnd, volumeEnd, macdEnd] = [0.64, 0.79, 0.91].map((part) => part * bottom);
  const scale = (min, max, top, end) => (value) => end - ((value - min) / (max - min)) * (end - top);
  const price = scale(112, 252, 8, priceEnd - 6),
    volume = scale(0, 520, priceEnd + 16, volumeEnd),
    macd = scale(-25, 10, volumeEnd + 4, macdEnd - 2);
  const text = (tx, ty, value, extra = '') => `<text x="${n(tx)}" y="${n(ty)}" ${extra}>${value}</text>`;
  const line = (values, y, color) =>
    `<path fill="none" stroke="${color}" d="${values.map((value, i) => (value === null ? '' : `${values[i - 1] == null ? 'M' : 'L'}${n(x(i))} ${n(y(value))}`)).join('')}"/>`;
  let out = '';
  for (const value of [125, 150, 175, 200, 225, 250])
    out += `<path class="grid" d="M0 ${n(price(value))}H${n(right)}"/>` + text(right + 6, price(value) + 3, value.toFixed(2));
  for (const y of [priceEnd, volumeEnd, macdEnd, bottom]) out += `<path class="rule" d="M0 ${n(y)}H${width}"/>`;
  candles.forEach((candle, i) => {
    const up = candle.close >= candle.open,
      kind = up ? 'up' : 'down',
      body = Math.max(1, slot * 0.68),
      left = n(x(i) - body / 2);
    if (i && candle.date.getUTCMonth() !== candles[i - 1].date.getUTCMonth())
      out += `<path class="grid" d="M${n(x(i))} 0V${n(bottom)}"/>` + text(x(i), height - 5, candle.date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }), 'text-anchor="middle"');
    const top = price(Math.max(candle.open, candle.close));
    out += `<g class="${kind}"><path d="M${n(x(i))} ${n(price(candle.high))}V${n(price(candle.low))}"/><rect x="${left}" width="${n(body)}" y="${n(top)}" height="${n(Math.max(1, price(Math.min(candle.open, candle.close)) - top))}"/><rect x="${left}" width="${n(body)}" y="${n(volume(candle.volume))}" height="${n(volumeEnd - volume(candle.volume))}"/></g>`;
    const bar = (dif[i] - dea[i]) * 2;
    out += `<rect class="${bar >= 0 ? 'up' : 'down'}" x="${left}" width="${n(body)}" y="${n(macd(Math.max(0, bar)))}" height="${n(Math.max(0.5, Math.abs(macd(bar) - macd(0))))}"/>`;
  });
  for (const [, color, values] of averages) out += line(values, price, color);
  out += line(dif, macd, '#2f6bff') + line(dea, macd, '#eca336');
  const middle = (macdEnd + bottom) / 2 + 4;
  out += `<path stroke="#2f6bff" d="M0 ${n(middle)}H${n(right)}"/>`;
  for (const [i, up] of [[36, 1], [42, 1], [113, 0], [115, 1]])
    out += `<path class="${up ? 'up' : 'down'}" d="M${n(x(i) - 4)} ${n(middle)}h8l-4 ${up ? -14 : 14}z"/>`;
  const last = price(141.22);
  out += `<path class="last" d="M0 ${n(last)}H${n(right)}"/><rect class="up" x="${n(right + 2)}" y="${n(last - 8)}" width="44" height="16" rx="2"/>` + text(right + 6, last + 3, '141.22', 'class="on"');
  const labels = averages.map(([size, color, values]) => `<tspan dx="6" fill="${color}">ma${size}: ${values.at(-1).toFixed(2)}</tspan>`).join('');
  out +=
    text(8, 16, 'NVDA · 1D · NASDAQ <tspan dx="6">O:137.69 H:141.71 L:134.58 C:141.22 +3.45(+2.50%)</tspan>') +
    text(8, 32, `MA${labels}`) +
    text(8, priceEnd + 13, 'VOL 380.98M') +
    text(8, volumeEnd + 13, `MACD 12 26 9 <tspan dx="6">dif: ${dif.at(-1).toFixed(2)} dea: ${dea.at(-1).toFixed(2)}</tspan>`) +
    text(8, macdEnd + 13, 'Magic Signal');
  chart.innerHTML = out;
}
