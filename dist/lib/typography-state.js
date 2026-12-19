import { validComponent, validSharedComponent } from './component.js';
import { upgradePlan, validType, validSharedType } from './typography.js';

const newId = () => crypto.randomUUID().replaceAll('-', '');
export const identify = (plan) => ({
  ...(plan.kind === 'component' ? plan : upgradePlan(plan)),
  id: plan.id || newId(),
});

// Typography links live apart from palette links: the palette lab may reuse any owner it finds under its own keys.
export const typographyStorage = (storage, kind = 'typography') => ({
  getItem: (key) => storage.getItem(kind + ':' + key),
  setItem: (key, value) => storage.setItem(kind + ':' + key, value),
});

// The shared record is written before the backup, so for visible plans it is at least as new.
export function mergePlans(local, backup, shared, { cloudWins }) {
  const cloud = new Map();
  for (const plan of backup || []) cloud.set(plan.id || newId(), plan);
  for (const plan of shared || [])
    if (plan.id) cloud.set(plan.id, plan);
    else if (!backup?.length) cloud.set(newId(), plan);
  const merged = new Map(local.map((plan) => [plan.id, plan]));
  for (const [id, plan] of cloud)
    if (cloudWins || !merged.has(id)) merged.set(id, identify({ ...plan, id }));
  return [...merged.values()];
}

export function uniqueName(name, plans) {
  const source = name.trim().slice(0, 60);
  let result = source,
    suffix = 2;
  while (plans.some((plan) => plan.name === result)) {
    const tail = ' ' + suffix++;
    result = source.slice(0, 60 - tail.length) + tail;
  }
  return result;
}

export function exportSession(plans, active, version) {
  return {
    kind: (plans[0]?.kind || 'typography') + '-lab-session',
    schemaVersion: 1,
    toolVersion: version,
    exportedAt: new Date().toISOString(),
    active,
    plans,
  };
}

export function parseTypeImport(text, kind = 'typography') {
  const component = kind === 'component';
  const validate = component ? validComponent : validType;
  const shared = component ? validSharedComponent : validSharedType;
  const upgrade = component ? (plan) => plan : upgradePlan;
  const invalid = component ? '组件方案格式不正确' : '字号方案格式不正确';
  if (!text.trim()) throw Error('请先选择文件或粘贴 JSON');
  if (text.length > 500000) throw Error('文件大小不能超过 500 KB');
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw Error('JSON 格式不正确');
  }
  if (json?.kind === 'palette-lab-session' || json?.themes)
    throw Error('这是配色文件，请在 Palette Lab 导入');
  if (json?.kind === kind + '-lab-session') {
    if (json.schemaVersion !== 1) throw Error('暂不支持此实验文件版本');
    if (
      !Array.isArray(json.plans) ||
      !json.plans.length ||
      json.plans.length > 100 ||
      !json.plans.every(validate)
    )
      throw Error(invalid);
    return json.plans.map(upgrade);
  }
  if (!shared(json)) throw Error(invalid);
  return (json.plans || [json]).map(upgrade);
}

// Imported plans never replace existing ones, and hidden plans stay hidden on the shared page.
export function addImported(plans, imported, name) {
  if (plans.length + imported.length > 100)
    throw Error('方案总数不能超过 100 个');
  const result = [...plans];
  for (const plan of imported)
    result.push({
      ...structuredClone(plan),
      id: newId(),
      name: uniqueName(
        (imported.length === 1 && name?.trim()) || plan.name,
        result
      ),
    });
  return result;
}
