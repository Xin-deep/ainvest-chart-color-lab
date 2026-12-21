import { standard } from '../dist/assets/components/standard/catalog.js';
import { galleryGroup, chartGroup } from '../dist/lib/component.js';
import { deskBlocks, defaultDesk, validDesk, dockBlock, swapBlocks, measureDesk, resizeDesk, dropTarget } from '../dist/lib/dock-layout.js';
import { sampleCandles } from '../dist/scenes/trading-page.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  choices,
  slots,
  pageSlots,
  defaults,
  validComponent,
  validSharedComponent,
} from '../dist/lib/component.js';
import { fragments } from '../dist/data/aime-openui-native.js';
import {
  identify,
  exportSession,
  parseTypeImport,
} from '../dist/lib/typography-state.js';

test('component slots support repeated choices across chat and news', () => {
  const plan = defaults();
  for (const name of choices) {
    if (slots.includes(name)) assert.ok(fragments[name]?.length);
    plan.web.EntityHeader = plan.web.News = name;
    assert.equal(validComponent(plan), true);
    assert.equal(plan.app.EntityHeader, 'EntityHeader');
  }
  plan.web.News = 'unregistered';
  assert.equal(validComponent(plan), false);
});

test('component sessions round trip independently of typography', () => {
  const plan = identify(defaults());
  const data = JSON.stringify(exportSession([plan], 0, 'test'));
  assert.deepEqual(parseTypeImport(data, 'component'), [plan]);
  assert.throws(() => parseTypeImport(data));
  const snapshot = {
    kind: 'component',
    name: plan.name,
    plans: [plan],
    active: 0,
  };
  assert.ok(validSharedComponent(snapshot));
  assert.equal(validSharedComponent({ ...snapshot, active: 1 }), false);
  assert.equal(
    validSharedComponent({ ...snapshot, kind: 'typography' }),
    false
  );
});

import { readFileSync, statSync } from 'node:fs';
import { openUI } from '../dist/assets/components/openui.js';
import { compact } from '../dist/assets/components/compact.js';
import { specimens } from '../dist/assets/components/compact-data.js';

test('every gallery choice resolves to local preview content', () => {
  const asset = (path) =>
    new URL('../dist/assets/components/' + path, import.meta.url);
  const groups = {};
  for (const [key, entry] of Object.entries(openUI)) {
    assert.ok(statSync(asset('thumbs/' + key + '.webp')).size > 0);
    const family = key.split('-')[0];
    if (family === 'instant') {
      assert.ok(entry[3] && statSync(asset('instant.html')).size);
      continue;
    }
    const [shared, scenes] = (groups[family] ??= JSON.parse(
      readFileSync(asset(family + '.json'), 'utf8')
    ));
    assert.ok(
      scenes[key]?.every(
        (part) => typeof part === 'string' || shared[part] !== undefined
      )
    );
  }
  assert.deepEqual(Object.keys(compact), Object.keys(specimens));
  assert.equal(new Set(choices).size, choices.length);
  assert.deepEqual(choices, [
    ...slots,
    ...Object.keys(openUI),
    ...Object.keys(compact),
    ...Object.keys(standard),
  ]);
});

test('provider-specific choices survive sharing and importing independently', () => {
  const plan = identify(defaults());
  plan.web.EntityHeader = 'ai-Input';
  plan.app.EntityHeader = 'ui-input';
  assert.ok(validSharedComponent(plan));
  assert.deepEqual(parseTypeImport(JSON.stringify(plan), 'component'), [plan]);
  plan.web.EntityHeader = 'ai-Input-normal';
  assert.equal(validComponent(plan), false);
});

test('standard chart examples have offline thumbnails and a separate chart tab', () => {
  assert.equal(chartGroup('Flow'), 'financial');
  assert.ok(standard['sc-x-label-layout']);
  for (const key of Object.keys(standard)) {
    assert.equal(galleryGroup(key), 'charts');
    assert.equal(chartGroup(key), 'standard');
    assert.ok(statSync(new URL('../dist/assets/components/thumbs/' + key + '.webp', import.meta.url)).size);
  }
});

test('Markets keeps Revenue Mix until it is replaced and older plans stay valid', () => {
  const plan = defaults();
  assert.equal(pageSlots.Markets, 'Markets');
  assert.equal(choices.includes('Markets'), false);
  assert.equal('Markets' in plan.web, false);
  assert.ok(validComponent(plan));
  plan.web.Markets = 'sc-bar-0';
  assert.ok(validSharedComponent(plan));
  plan.web.Markets = 'unregistered';
  assert.equal(validComponent(plan), false);
  delete plan.web.Markets;
  plan.app.Markets = 'sc-bar-0';
  assert.equal(validComponent(plan), false);
});

test('the trading chart sample ends on the quoted day', () => {
  const candles = sampleCandles();
  assert.equal(candles.at(-1).date.toISOString().slice(0, 10), '2026-12-18');
  assert.equal(candles.at(-1).close.toFixed(2), '141.22');
  for (const { open, close, high, low } of candles)
    assert.ok(high >= Math.max(open, close) && low <= Math.min(open, close));
});

test('Terminal blocks are stored only once changed and reject bad layouts', () => {
  const plan = defaults();
  for (const id of deskBlocks) assert.equal(pageSlots[id], id);
  plan.web.TerminalChart = 'sc-bar-0';
  plan.web.TerminalLayout = dockBlock(defaultDesk(), 'TerminalGainers', 'TerminalQuote', 'bottom');
  assert.ok(validSharedComponent(plan));
  assert.deepEqual(parseTypeImport(JSON.stringify(identify(plan)), 'component')[0].web, plan.web);
  plan.web.TerminalChart = 'TerminalChart';
  assert.equal(validComponent(plan), false);
  delete plan.web.TerminalChart;
  for (const bad of [null, 'TerminalChart', { ...defaultDesk(), sizes: [1, -1] }, swapped()])
    assert.equal(validComponent({ ...plan, web: { ...plan.web, TerminalLayout: bad } }), false);
  function swapped() {
    const layout = defaultDesk();
    layout.items[0].items[0] = 'TerminalQuote';
    return layout;
  }
});

test('docking keeps every block and fills the desk', () => {
  const total = (layout) => Object.values(measureDesk(layout).blocks).reduce((sum, box) => sum + box.width * box.height, 0);
  for (const id of deskBlocks) for (const target of [null, ...deskBlocks]) for (const side of ['left', 'right', 'top', 'bottom']) {
    let layout = dockBlock(defaultDesk(), id, target, side);
    assert.ok(validDesk(layout));
    assert.ok(Math.abs(total(layout) - 1) < 1e-9);
    const { blocks, dividers } = measureDesk(layout);
    if (target && target !== id) {
      const [a, b] = [blocks[id], blocks[target]];
      if (side === 'left') assert.ok(a.x < b.x && a.y === b.y);
      if (side === 'bottom') assert.ok(a.y > b.y && a.x === b.x);
    }
    for (const divider of dividers) layout = resizeDesk(layout, divider, 5, 900);
    assert.ok(validDesk(layout));
  }
  const swapped = swapBlocks(defaultDesk(), 'TerminalChart', 'TerminalTrending');
  assert.deepEqual(measureDesk(swapped).blocks.TerminalTrending, measureDesk(defaultDesk()).blocks.TerminalChart);
});

test('the middle of a block swaps, its edges split and the block itself is no target', () => {
  const { blocks } = measureDesk(defaultDesk());
  assert.equal(dropTarget(blocks, 'TerminalQuote', 0.38, 0.3).side, 'center');
  assert.equal(dropTarget(blocks, 'TerminalQuote', 0.38, 0.6).side, 'bottom');
  assert.equal(dropTarget(blocks, 'TerminalChart', 0.38, 0.3), null);
  assert.equal(dropTarget(blocks, 'TerminalChart', 0.99, 0.3, 0.02, 0.02).target, null);
});
