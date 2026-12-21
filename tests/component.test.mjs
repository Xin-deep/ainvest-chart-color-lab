import { standard } from '../dist/assets/components/standard/catalog.js';
import { galleryGroup, chartGroup } from '../dist/lib/component.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  choices,
  slots,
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
