import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaults, validType, validSharedType } from '../dist/lib/typography.js';
import { identify, mergePlans, typographyStorage, uniqueName, exportSession, parseTypeImport, addImported } from '../dist/lib/typography-state.js';
import { readActiveOwner, readOwner, saveOwner } from '../dist/lib/live-sync.js';

const id = (letter) => letter.repeat(32);
const plan = (letter, size, extra = {}) => {
  const value = { ...defaults(), id: id(letter), name: '方案 ' + letter, ...extra };
  value.web.body.fontSize = size;
  return value;
};
const sizes = (plans) => plans.map((p) => [p.id[0], p.web.body.fontSize]);

test('a changed cloud copy wins, and the shared record beats an older backup', () => {
  const local = [plan('a', 10), plan('b', 10)];
  const merged = mergePlans(local, [plan('a', 20), plan('c', 20, { hidden: true })], [plan('a', 30)], { cloudWins: true });
  assert.deepEqual(sizes(merged), [['a', 30], ['b', 10], ['c', 20]]);
  assert.equal(merged[2].hidden, true);
  assert.ok(merged.every(validType));
});

test('an unchanged cloud copy only fills in missing plans', () => {
  assert.deepEqual(sizes(mergePlans([plan('a', 10)], [plan('a', 20), plan('c', 20)], null, { cloudWins: false })), [['a', 10], ['c', 20]]);
});

test('records from before plans had ids are used only without a backup', () => {
  const old = defaults();
  assert.equal(mergePlans([], null, [old], { cloudWins: true }).length, 1);
  assert.equal(mergePlans([], [plan('a', 20)], [old], { cloudWins: true }).length, 1);
});

test('typography links stay invisible to the palette lab', () => {
  const values = new Map(), local = { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) };
  const base = { provider: 'cloudflare', url: 'https://sync.example' };
  saveOwner(typographyStorage(local), base, id('a'), 'b'.repeat(64));
  assert.equal(readOwner(typographyStorage(local), base, id('a')), 'b'.repeat(64));
  assert.equal(readActiveOwner(local, base), null);
});

test('exports can be imported without replacing or revealing existing plans', () => {
  const plans = [plan('a', 10), plan('b', 11, { hidden: true, locked: true })];
  const read = parseTypeImport(JSON.stringify(exportSession(plans, 0, '0.29.0')));
  const result = addImported(plans, read);
  assert.equal(result.length, 4);
  assert.equal(new Set(result.map((p) => p.id)).size, 4);
  assert.deepEqual(result.map((p) => p.name), ['方案 a', '方案 b', '方案 a 2', '方案 b 2']);
  assert.deepEqual([result[3].hidden, result[3].locked], [true, true]);
  assert.ok(validSharedType({ kind: 'typography', name: 'x', plans: result, active: 0 }));
  assert.equal(addImported(plans, parseTypeImport(JSON.stringify(plans[0])), '新名字')[2].name, '新名字');
});

test('imports reject invalid files, palette files and more than 100 plans', () => {
  assert.throws(() => parseTypeImport(' '), /请先选择/);
  assert.throws(() => parseTypeImport('{'), /JSON/);
  assert.throws(() => parseTypeImport('{"kind":"palette-lab-session"}'), /Palette Lab/);
  assert.throws(() => parseTypeImport('null'), /格式不正确/);
  assert.throws(() => parseTypeImport(JSON.stringify(plan('a', 999))), /格式不正确/);
  assert.throws(() => addImported(Array(100).fill(identify(defaults())), [defaults()]), /100/);
  const long = '长'.repeat(60);
  assert.equal(uniqueName(long, [{ name: long }]).length, 60);
});
