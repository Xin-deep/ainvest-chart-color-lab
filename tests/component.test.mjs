import test from 'node:test';
import assert from 'node:assert/strict';
import {
  choices,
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
    assert.ok(fragments[name]?.length);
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
