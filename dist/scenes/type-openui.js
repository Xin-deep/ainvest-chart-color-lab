import { renderGallery } from './component-gallery.js';
import { fragments } from '../data/aime-openui-native.js';

// Use the supplied renderer's exact component CSS, isolated from the Lab's own styles.
const sheet = new CSSStyleSheet();
const styleUrl = new URL(
  '../assets/typography/openui-native.css',
  import.meta.url
);
const response = await fetch(styleUrl);
if (!response.ok) throw new Error('Could not load OpenUI component styles');
sheet.replaceSync(await response.text());
// Lab-only marker for the text role being edited; kept out of the original CSS.
const labSheet = new CSSStyleSheet();
labSheet.replaceSync(
  '.type-role-selected{outline:1px dashed #5268de;outline-offset:2px;border-radius:2px}'
);

const roleSelectors = [
  ['uiQuote', 'blockquote'],
  ['uiChange', '[class*="change"], .answer-driver-number'],
  [
    'uiTag',
    '.answer-status, .answer-driver-tag, .answer-entity-tag, .task-steps-count, .task-steps-status, .task-steps-tag',
  ],
  [
    'uiMeta',
    'figcaption, .answer-entity-date, .answer-entity-code, .answer-metric-basis, .ui-metric-unit, .answer-record-note, [class*="timeline-date"], [class*="edge-label"], .image-status',
  ],
  [
    'uiValue',
    '.answer-entity-quote strong, .answer-metric-value strong, dd, .ui-num',
  ],
  ['uiTitle', '.answer-entity-id strong, h2, h3, h4'],
  [
    'uiLabel',
    'dt, [class*="-name"], [class*="-label"], [class*="-title"], strong',
  ],
];

// Text whose native size differs from the rest of its general role.
const componentSelectors = {
  MetricGrid: [
    [
      'uiValue',
      '[data-lead] > .answer-metric-cell:first-child .answer-metric-value > strong, [data-lead] > .answer-metric-cell:first-child .ui-metric-unit[data-attached]',
    ],
    [
      'uiValueSmall',
      '.answer-metric-value > strong, .ui-metric-unit[data-attached]',
    ],
  ],
  KeyValueList: [['uiMeta', 'dd small']],
  CheckList: [['uiNote', '.answer-check-counts > span']],
  RecordCards: [
    ['uiLabelSmall', 'dt'],
    ['uiValue', 'dl > div:first-child dd, dl > div:first-child dd *'],
    ['uiValueSmall', 'dd, dd *'],
  ],
  OptionCompare: [
    ['uiNote', '.task-option > p'],
    ['uiCount', 'small'],
  ],
  Steps: [['uiTag', '.task-steps-ring *']],
  Flow: [
    ['uiMeta', '.task-flow-node > small'],
    ['uiList', '.task-flow-fallback *'],
  ],
  MediaGallery: [['uiLabel', 'strong']],
};

function assignRoles(root, name) {
  for (const node of root.querySelectorAll('*')) {
    if (node.namespaceURI !== 'http://www.w3.org/1999/xhtml') continue;
    if (
      !Array.from(node.childNodes).some(
        (child) => child.nodeType === 3 && child.textContent.trim()
      )
    )
      continue;
    const role =
      componentSelectors[name]?.find(([, selector]) =>
        node.matches(selector)
      )?.[0] ||
      roleSelectors.find(([, selector]) => node.closest(selector))?.[0] ||
      'uiBody';
    node.dataset.role = role;
  }
}

export function openUiExamples(parent, names) {
  for (const name of names) {
    const section = document.createElement('section');
    section.className = 'openui-block';
    section.dataset.component = name;
    const shadow = section.attachShadow({ mode: 'open' });
    if (!fragments[name] && renderGallery(section, shadow, name)) {
      parent.append(section);
      continue;
    }
    shadow.adoptedStyleSheets = [sheet, labSheet];
    shadow.innerHTML = fragments[name].join('');
    assignRoles(shadow, name);
    for (const img of shadow.querySelectorAll('img')) {
      const frame = img.closest('.image-frame');
      if (!frame) continue;
      const update = () => {
        frame.classList.remove('loading');
        frame.querySelector('.image-status')?.remove();
      };
      img.addEventListener('load', update, { once: true });
      if (img.complete && img.naturalWidth) update();
    }
    parent.append(section);
  }
}
