import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaults, upgradePlan, validType, webRoles, appRoles } from '../dist/lib/typography.js';

const added = ['MetricGrid.uiValueSmall', 'CheckList.uiNote', 'RecordCards.uiLabelSmall', 'RecordCards.uiValueSmall', 'OptionCompare.uiNote', 'OptionCompare.uiCount', 'Flow.uiList', 'MediaGallery.uiLabel'];
const style = (fontSize, fontWeight, lineHeight) => ({ fontSize, fontWeight, lineHeight, letterSpacing: 0 });
// A plan as 0.29.1 saved it, before mixed sizes were split.
function previous() {
  const plan = defaults();
  for (const device of ['app', 'web']) {
    for (const id of added) delete plan[device][id];
    plan[device]['CheckList.uiBody'] = style(12, 400, 16);
    plan[device]['OptionCompare.uiBody'] = style(12, 400, 16);
    plan[device]['Steps.uiBody'] = style(12, 600, 12);
  }
  return plan;
}

test('plans saved before the split stay valid and upgrade to native sizes', () => {
  assert.ok(validType(previous()));
  assert.deepEqual(upgradePlan(previous()), defaults());
});

test('earlier edits stay on the main text and leave the split text alone', () => {
  const plan = previous();
  plan.web['MetricGrid.uiValue'].fontSize = 48;
  plan.app['CheckList.uiBody'].fontSize = 18;
  const next = upgradePlan(plan);
  assert.equal(next.web['MetricGrid.uiValue'].fontSize, 48);
  assert.equal(next.web['MetricGrid.uiValueSmall'].fontSize, 12);
  assert.deepEqual(next.app['CheckList.uiBody'], style(18, 400, 20));
  assert.ok(validType(next));
});

test('a size chosen after the split is never migrated again', () => {
  const plan = defaults();
  plan.web['CheckList.uiBody'] = style(12, 400, 16);
  assert.deepEqual(upgradePlan(plan).web['CheckList.uiBody'], style(12, 400, 16));
});

test('validation accepts future component roles but not arbitrary data', () => {
  const plan = defaults();
  plan.web['NewCard.uiValue'] = style(12, 400, 16);
  assert.ok(validType(plan));
  assert.equal(upgradePlan(plan).web['NewCard.uiValue'], undefined);
  for (const key of ['extra', 'A.b', '<x>.uiBody', '__proto__.uiBody']) {
    const bad = defaults();
    bad.web[key] = style(12, 400, 16);
    assert.equal(validType(bad), false, key);
  }
  const missing = defaults();
  delete missing.app.body;
  assert.equal(validType(missing), false);
  const invalid = defaults();
  invalid.web['NewCard.uiValue'] = { fontSize: 12 };
  assert.equal(validType(invalid), false);
  assert.ok([...Object.values(webRoles), ...Object.values(appRoles)].every(Boolean));
});
