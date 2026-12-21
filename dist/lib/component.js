import { openUI } from '../assets/components/openui.js';
import { deskBlocks, validDesk } from './dock-layout.js';
import { compact } from '../assets/components/compact.js';

import { standard } from '../assets/components/standard/catalog.js';

export const catalog = { ...openUI, ...compact, ...standard };
export const chartGroup = key => standard[key] ? 'standard' : 'financial';
export const label = (key) => catalog[key]?.[0] || key;
// The gallery groups some text-only examples with charts.
const textExamples = new Set(['ui-annotatedexcerpt', 'ui-checklist', 'ui-recordcards']);
export function galleryGroup(key) {
  if (key.startsWith('ai-')) return 'ai';
  if (standard[key]) return 'charts';
  const category = openUI[key]?.[2];
  if (key === 'Flow' || key === 'DriverList' || key === 'OptionCompare' ||
      key === 'ui-tierladder' || category === '金融专用图' ||
      (category === '图表' && !textExamples.has(key))) return 'charts';
  return 'openui';
}

// Stable conversation slots. New thumbnail choices can be added without changing old slots.
export const slots = [
  'EntityHeader',
  'KeyTakeaways',
  'MetricGrid',
  'KeyValueList',
  'CheckList',
  'DriverList',
  'TopicCards',
  'RecordCards',
  'OptionCompare',
  'EventTimeline',
  'Steps',
  'Flow',
  'Image',
  'MediaGallery',
  'QuoteCard',
];
// Replaceable positions on the Web pages. Each starts with the page's own static content,
// which is stored under the position's name and is not a gallery component.
const originals = {
  News: 'Contradiction Point',
  Markets: 'Revenue Mix',
  TerminalChart: 'Chart',
  TerminalQuote: 'Quick Quote',
  TerminalGainers: 'Top Gainers',
  TerminalLosers: 'Top Losers',
  TerminalTrending: 'Trending Tickers',
};
export const pageSlots = Object.fromEntries(
  Object.keys(originals).map((slot) => [slot, slot])
);
export const choiceLabel = (key) => originals[key] || label(key);
export const slotView = (slot) =>
  deskBlocks.includes(slot) ? 'terminal' : slot.toLowerCase();
// Stored only once changed, so plans saved before these positions existed stay valid.
const optionalSlots = ['Markets', ...deskBlocks];
export const choices = [...slots, ...Object.keys(catalog)];
const initial = () => Object.fromEntries(slots.map((name) => [name, name]));
export const defaults = () => ({
  kind: 'component',
  name: '默认方案',
  app: initial(),
  web: { ...initial(), News: 'News' },
});
const object = (value) =>
  value && typeof value === 'object' && !Array.isArray(value);
const validMap = (map, news = false) =>
  object(map) &&
  Object.keys(map).every(
    (key) =>
      slots.includes(key) ||
      (news &&
        (key === 'News' ||
          (key === 'TerminalLayout' && validDesk(map[key])) ||
          (optionalSlots.includes(key) && choices.includes(map[key]))))
  ) &&
  (!news || map.News === 'News' || choices.includes(map.News)) &&
  slots.every((slot) => choices.includes(map[slot]));
export function validComponent(plan) {
  return (
    !!object(plan) &&
    plan.kind === 'component' &&
    Object.keys(plan).every((k) =>
      ['kind', 'name', 'app', 'web', 'id', 'hidden', 'locked'].includes(k)
    ) &&
    typeof plan.name === 'string' &&
    !!plan.name.trim() &&
    plan.name.length <= 60 &&
    (plan.id === undefined ||
      (typeof plan.id === 'string' && /^[a-f0-9]{32}$/.test(plan.id))) &&
    ['hidden', 'locked'].every(
      (k) => plan[k] === undefined || typeof plan[k] === 'boolean'
    ) &&
    validMap(plan.app) &&
    validMap(plan.web, true)
  );
}
export function validSharedComponent(value) {
  return (
    validComponent(value) ||
    (!!object(value) &&
      value.kind === 'component' &&
      Object.keys(value).length === 4 &&
      typeof value.name === 'string' &&
      Array.isArray(value.plans) &&
      value.plans.length > 0 &&
      value.plans.length <= 100 &&
      value.plans.every(validComponent) &&
      Number.isInteger(value.active) &&
      value.active >= 0 &&
      value.active < value.plans.length)
  );
}
