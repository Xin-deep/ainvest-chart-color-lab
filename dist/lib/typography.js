export const roles = {
  title: '页面标题',
  value: '核心数字',
  heading: '模块标题',
  body: '正文',
  caption: '辅助信息',
  label: '标签',
};
const appSpecs = {
  question: ['用户提问', 16, 400, 26],
  h1: ['H1 标题', 24, 700, 34],
  h2: ['H2 标题', 20, 700, 30],
  h3: ['H3 标题', 18, 700, 28],
  body: ['正文段落', 16, 400, 26],
  table: ['表格内容', 14, 400, 18],
  label: ['标签 / 过程提示', 12, 500, 16],
};
const originalAppRoles = Object.fromEntries(
  Object.entries(appSpecs).map(([key, [label]]) => [key, label])
);
function dialogueAppDefaults() {
  return Object.fromEntries(
    Object.entries(appSpecs).map(
      ([key, [, fontSize, fontWeight, lineHeight]]) => [
        key,
        { fontSize, fontWeight, lineHeight, letterSpacing: 0 },
      ]
    )
  );
}

const originalWebSpecs = {
  question: ['用户提问', 14, 400, 24],
  step: ['过程提示', 12, 500, 20],
  body: ['回答正文', 14, 400, 24],
  h3: ['H3 标题', 18, 700, 28],
  h2: ['H2 标题', 16, 700, 24],
  h1: ['H1 标题', 14, 700, 22],
  list: ['列表正文', 14, 400, 24],
  chartTitle: ['图表标题', 13, 600, 18],
  legend: ['图例', 12, 400, 16],
  axis: ['坐标刻度', 11, 400, 16],
};
const legacyWebSpecs = {
  ...originalWebSpecs,
  uiTitle: ['组件标题', 16, 700, 24],
  uiLabel: ['字段与条目名称', 13, 600, 20],
  uiBody: ['组件正文', 14, 400, 22],
  uiQuote: ['引用正文', 15, 500, 24],
  uiValue: ['数值', 18, 600, 26],
  uiChange: ['涨跌与变化', 12, 600, 18],
  uiMeta: ['单位、来源、日期与说明', 12, 400, 18],
  uiTag: ['状态与步骤编号', 11, 600, 16],
};

// Each native component owns only the text styles present in its source markup.
// One role holds one native size, so text that differs in size is never edited together.
const componentSpecs = {
  EntityHeader: {
    uiTitle: [12, 600, 16],
    uiMeta: [12, 400, 16],
    uiTag: [12, 400, 16],
    uiValue: [16, 600, 22],
    uiChange: [12, 500, 16],
  },
  KeyTakeaways: { uiBody: [12, 400, 16] },
  MetricGrid: {
    uiLabel: [12, 400, 16],
    uiValue: [16, 600, 16],
    uiValueSmall: [12, 600, 16],
    uiMeta: [12, 400, 16],
    uiChange: [12, 600, 16],
  },
  KeyValueList: {
    uiLabel: [14, 400, 20],
    uiValue: [14, 400, 20],
    uiMeta: [12, 400, 16],
  },
  CheckList: {
    uiBody: [14, 400, 20],
    uiNote: [12, 400, 16],
    uiValue: [12, 600, 16],
    uiTag: [12, 600, 16],
    uiLabel: [14, 600, 20],
  },
  DriverList: {
    uiTag: [12, 600, 16],
    uiLabel: [14, 600, 20],
    uiBody: [12, 400, 16],
    uiChange: [14, 600, 20],
  },
  TopicCards: { uiLabel: [14, 600, 20], uiBody: [14, 400, 20] },
  RecordCards: {
    uiLabel: [14, 600, 20],
    uiLabelSmall: [12, 400, 16],
    uiBody: [12, 400, 16],
    uiValue: [22, 600, 26],
    uiValueSmall: [15, 600, 22],
    uiMeta: [12, 400, 16],
  },
  OptionCompare: {
    uiTitle: [14, 600, 20],
    uiNote: [12, 400, 16],
    uiLabel: [14, 600, 20],
    uiCount: [12, 400, 16],
    uiBody: [14, 400, 20],
  },
  EventTimeline: {
    uiMeta: [12, 400, 16],
    uiLabel: [14, 600, 20],
    uiBody: [14, 400, 20],
  },
  Steps: {
    uiTag: [12, 400, 16],
    uiBody: [14, 400, 20],
    uiLabel: [14, 600, 20],
  },
  Flow: {
    uiMeta: [11, 400, 14],
    uiBody: [12, 600, 16],
    uiList: [14, 400, 20],
  },
  Image: { uiMeta: [12, 400, 16] },
  MediaGallery: { uiLabel: [14, 600, 20], uiMeta: [12, 400, 16] },
  QuoteCard: { uiQuote: [15, 400, 22], uiMeta: [12, 400, 16] },
};
const componentLabels = {
  'MetricGrid.uiValue': '主要数值',
  'MetricGrid.uiValueSmall': '次要数值',
  'CheckList.uiNote': '状态统计',
  'RecordCards.uiLabelSmall': '指标名称',
  'RecordCards.uiValue': '主要数值',
  'RecordCards.uiValueSmall': '次要数值',
  'OptionCompare.uiNote': '选项简介',
  'OptionCompare.uiCount': '条目数量',
  'Flow.uiBody': '流程节点',
  'Flow.uiList': '文字版步骤',
};
const componentEntries = Object.entries(componentSpecs).flatMap(
  ([component, specs]) =>
    Object.entries(specs).map(([role, values]) => [
      component + '.' + role,
      [
        componentLabels[component + '.' + role] || legacyWebSpecs[role][0],
        ...values,
      ],
    ])
);
const componentStyles = Object.fromEntries(componentEntries);
const componentGroups = Object.entries(componentSpecs).map(([name, specs]) => [
  name,
  Object.keys(specs).map((role) => name + '.' + role),
]);
export const appRoleGroups = [
  ['对话流', Object.keys(appSpecs)],
  ...componentGroups,
];
export const webRoleGroups = [
  ['对话', ['question', 'step']],
  ['回答正文', ['h3', 'h2', 'h1', 'body', 'list']],
  ['图表', ['chartTitle', 'legend', 'axis']],
  ...componentGroups,
];
const labels = (specs) =>
  Object.fromEntries(Object.entries(specs).map(([key, [name]]) => [key, name]));
export const appRoles = { ...originalAppRoles, ...labels(componentStyles) };
export const webRoles = {
  ...labels(originalWebSpecs),
  ...labels(componentStyles),
};
function stylesFor(specs) {
  return Object.fromEntries(
    Object.entries(specs).map(([id, [, fontSize, fontWeight, lineHeight]]) => [
      id,
      { fontSize, fontWeight, lineHeight, letterSpacing: 0 },
    ])
  );
}
function appDefaults() {
  return { ...dialogueAppDefaults(), ...stylesFor(componentStyles) };
}
function webDefaults() {
  return { ...stylesFor(originalWebSpecs), ...stylesFor(componentStyles) };
}
// These roles used to mix sizes and now default to their main text's native size.
const regrouped = {
  'CheckList.uiBody': [12, 400, 16],
  'OptionCompare.uiBody': [12, 400, 16],
  'Steps.uiBody': [12, 600, 12],
};
function regroup(source, target) {
  if (source['MetricGrid.uiValueSmall']) return;
  const defaults = stylesFor(componentStyles);
  for (const [id, [fontSize, fontWeight, lineHeight]] of Object.entries(
    regrouped
  )) {
    if (!source[id]) continue;
    const before = { fontSize, fontWeight, lineHeight };
    target[id] = { ...source[id] };
    for (const [field, value] of Object.entries(before))
      if (source[id][field] === value) target[id][field] = defaults[id][field];
  }
}
// Keep edits from the original six-role demo without inheriting placeholder defaults.
export function upgradePlan(plan) {
  const app = appDefaults(),
    web = webDefaults();
  const migrate = (previous, target, old, mapping) => {
    for (const [from, to] of Object.entries(mapping)) {
      for (const field of Object.keys(fields))
        if (previous[from][field] !== old[from][field])
          target[to][field] = previous[from][field];
    }
  };
  if (exact(plan.app, Object.keys(roles))) {
    migrate(plan.app, app, styles([20, 34, 18, 16, 14, 12]), {
      title: 'h1',
      heading: 'h2',
      body: 'body',
      label: 'label',
    });
  } else {
    for (const id of Object.keys(app)) if (plan.app[id]) app[id] = plan.app[id];
  }
  if (exact(plan.web, Object.keys(roles))) {
    migrate(plan.web, web, styles([26, 40, 20, 15, 13, 12]), {
      title: 'h3',
      value: 'chartTitle',
      heading: 'h2',
      body: 'body',
      caption: 'step',
      label: 'legend',
    });
  } else {
    for (const id of Object.keys(web)) if (plan.web[id]) web[id] = plan.web[id];
    // Copy only explicitly changed shared OpenUI settings into independent component controls.
    const old = stylesFor(legacyWebSpecs);
    for (const [id] of componentEntries) {
      const shared = id.split('.')[1];
      if (!plan.web[id] && plan.web[shared])
        migrate(plan.web, web, old, { [shared]: id });
    }
  }
  regroup(plan.app, app);
  regroup(plan.web, web);
  return { ...plan, app, web };
}
export const fields = {
  fontSize: ['字号 px', 8, 96, 1],
  fontWeight: ['字重', 100, 900, 100],
  lineHeight: ['行高 px', 8, 144, 1],
  letterSpacing: ['字距 px', -4, 12, 0.1],
};

function styles(sizes) {
  return Object.fromEntries(
    Object.keys(roles).map((key, i) => [
      key,
      {
        fontSize: sizes[i],
        fontWeight: [600, 700, 600, 400, 400, 500][i],
        lineHeight: sizes[i] + 8,
        letterSpacing: 0,
      },
    ])
  );
}
export function defaults() {
  return {
    kind: 'typography',
    name: '默认方案',
    app: appDefaults(),
    web: webDefaults(),
  };
}

function exact(obj, keys) {
  return (
    obj &&
    typeof obj === 'object' &&
    !Array.isArray(obj) &&
    Object.keys(obj).length === keys.length &&
    keys.every((k) => Object.hasOwn(obj, k))
  );
}
// Component roles may be added or split without redeploying the sync Worker first.
const COMPONENT_ROLE = /^[A-Za-z]{1,40}\.ui[A-Za-z]{1,30}$/;
function validRoles(styles, device) {
  if (!styles || typeof styles !== 'object' || Array.isArray(styles))
    return false;
  const keys = Object.keys(styles);
  const own = keys.filter((key) => !key.includes('.'));
  const sets =
    device === 'app'
      ? [roles, originalAppRoles]
      : [roles, originalWebSpecs, legacyWebSpecs];
  return (
    keys.length <= 300 &&
    keys.every((key) => !key.includes('.') || COMPONENT_ROLE.test(key)) &&
    sets.some((set) => {
      const names = Object.keys(set);
      return (
        own.length === names.length &&
        names.every((name) => Object.hasOwn(styles, name))
      );
    })
  );
}
export function validType(s) {
  if (s && ('locked' in s || 'hidden' in s || 'id' in s)) {
    const { locked, hidden, id, ...base } = s;
    return (
      (id === undefined ||
        (typeof id === 'string' && /^[a-f0-9]{32}$/.test(id))) &&
      (locked === undefined || typeof locked === 'boolean') &&
      (hidden === undefined || typeof hidden === 'boolean') &&
      validType(base)
    );
  }
  return (
    exact(s, ['kind', 'name', 'app', 'web']) &&
    s.kind === 'typography' &&
    typeof s.name === 'string' &&
    s.name.trim().length > 0 &&
    s.name.length <= 60 &&
    ['app', 'web'].every(
      (device) =>
        validRoles(s[device], device) &&
        Object.values(s[device]).every(
          (style) =>
            exact(style, Object.keys(fields)) &&
            Object.entries(fields).every(([k, [, min, max, step]]) => {
              const n = style[k];
              return (
                Number.isFinite(n) &&
                n >= min &&
                n <= max &&
                Math.abs(n / step - Math.round(n / step)) < 1e-7
              );
            })
        )
    )
  );
}

export function validSharedType(snapshot) {
  if (validType(snapshot)) return true;
  return (
    exact(snapshot, ['kind', 'name', 'plans', 'active']) &&
    snapshot.kind === 'typography' &&
    typeof snapshot.name === 'string' &&
    Array.isArray(snapshot.plans) &&
    snapshot.plans.length > 0 &&
    snapshot.plans.length <= 100 &&
    snapshot.plans.every(validType) &&
    Number.isInteger(snapshot.active) &&
    snapshot.active >= 0 &&
    snapshot.active < snapshot.plans.length
  );
}
