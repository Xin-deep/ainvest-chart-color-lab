import { choices, catalog, label, galleryGroup, chartGroup } from '../lib/component.js';
import { openUiExamples } from './type-openui.js';

// OpenUI-AInvest.html compares component families. Dedicated comparisons
// take precedence over controls reused in a composite example.
const comparison = new Map();
function classify(source, status, names) {
  for (const name of names.split(' ')) comparison.set(source + name, status);
}
classify('ui-', '独有', 'GuessReveal ScenarioCalculator SplitSlider OptionCompare Callout Card Divider Image List ListItem MediaGallery Stack Text EntityHeader FormulaCard KeyValueList Metric MetricGrid RecordCards ScopeBar AnnotatedExcerpt CheckList ClaimList KeyTakeaways QuoteCard TermHint TopicCards Slider EventTimeline Steps');
classify('ai-', '独有', 'TextButton Empty NoticeBar DatePicker DateRangePicker SearchInput Dialog MarketingDialog Notification Popover Snackbar Toast Tooltip FloorTitle Breadcrumb Carousel Link Pagination LandingButton Skeleton Spinner AutoComplete Drawer MarketingCredenza MarketingDrawer TextCollapse');
classify('ui-', '对齐', 'TextArea Quiz Form Select');
classify('ai-', '对齐', 'TextArea RadioGroup DropdownMenu');
classify('ui-', '缺少变体', 'Button Input Checkbox SelectableCard Tabs Accordion Badge DataTable Tab');
classify('ai-', '缺少变体', 'Button RectButton CircleButton IconButton Input NumberInput OTPInput CheckboxGroup Switch PlanCheckbox TagCheckbox LineTabs PillTabs SegmentTabs TextTabs PageTabs Collapse ShowMore Tag Favorite Table DoubleRowTable');

let selectSource;
export function revealChoice(key) {
  if (!choices.includes(key)) return;
  document.getElementById('gallerySearch').value = '';
  selectSource(galleryGroup(key), chartGroup(key), '');
  document
    .querySelector('#roles [aria-pressed=true]')
    ?.scrollIntoView({ block: 'nearest' });
}

export function thumbnails(grid, replace, theme) {
  const search = document.getElementById('gallerySearch');
  const tabs = document.querySelectorAll('[data-source]');
  const groups = document.getElementById('chartGroups');
  const chartTabs = groups.querySelectorAll('[data-chart]');
  const filters = document.getElementById('comparisonFilters');
  const statusTabs = filters.querySelectorAll('[data-status]');
  let selectedStatus = '';
  let chart = 'standard';
  for (const tab of [...tabs, ...chartTabs]) {
    const count = document.createElement('span');
    count.textContent = choices.filter(name => tab.dataset.chart
      ? galleryGroup(name) === 'charts' && chartGroup(name) === tab.dataset.chart
      : galleryGroup(name) === tab.dataset.source).length;
    tab.append(' ', count);
  }
  let source = 'openui';
  const fit = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const host = target.closest('.component-thumb');
      const block = host.firstElementChild;
      if (block.offsetHeight && host.clientWidth)
        block.style.transform =
          'scale(' +
          Math.min((host.clientWidth - 8) / 350, 86 / block.offsetHeight) +
          ')';
    }
  });
  for (const name of choices) {
    const button = document.createElement('button');
    button.dataset.choice = name;
    button.title = catalog[name]?.slice(0, 3).join(' · ') || name;
    const thumb = document.createElement('div');
    thumb.className = 'component-thumb';
    thumb.inert = true;
    if (catalog[name] && !name.startsWith('ai-')) {
      const image = new Image();
      image.loading = 'lazy';
      image.alt = '';
      image.src = new URL(
        '../assets/components/thumbs/' + name + '.webp',
        import.meta.url
      );
      thumb.append(image);
    } else {
      openUiExamples(thumb, [name]);
      const block = thumb.firstElementChild;
      block.dataset.appearance = theme;
      fit.observe(thumb);
      fit.observe(block);
    }
    button.append(thumb, label(name));
    // The tags compare OpenUI with Compact, so charts have none.
    const status = galleryGroup(name) !== 'charts' &&
      comparison.get((name.startsWith('ai-') ? 'ai-' : 'ui-') + label(name));
    if (status) {
      const badge = document.createElement('span');
      badge.className = 'comparison-badge';
      button.dataset.status = status;
      badge.textContent = status;
      button.append(badge);
    }
    if (!catalog[name]) {
      const note = document.createElement('small');
      note.textContent = '对话原例';
      button.append(note);
    }
    button.onclick = () => replace(name);
    grid.append(button);
  }
  selectSource = (next, group, status = selectedStatus) => {
    selectedStatus = status;
    for (const tab of statusTabs) {
      const active = tab.dataset.status === status;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-pressed', active);
    }
    groups.hidden = next !== 'charts';
    filters.hidden = next === 'charts';
    if (!groups.hidden && group) chart = group;
    for (const tab of chartTabs) {
      const active = tab.dataset.chart === chart;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-pressed', active);
    }
    source = next;
    for (const tab of tabs) {
      const active = tab.dataset.source === source;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-pressed', active);
    }
    const query = search.value.trim().toLowerCase();
    let count = 0;
    for (const button of grid.children) {
      const name = button.dataset.choice;
      button.hidden =
        galleryGroup(name) !== source ||
        (!filters.hidden && status && button.dataset.status !== status) ||
        (source === 'charts' && chartGroup(name) !== chart) ||
        !(button.title + ' ' + name).toLowerCase().includes(query);
      if (!button.hidden) count++;
    }
    document.getElementById('galleryEmpty').hidden = !!count;
  };
  for (const tab of [...tabs, ...chartTabs, ...statusTabs]) tab.onclick = () => {
    const scroll = grid.closest('.side-scroll');
    const distance = grid.getBoundingClientRect().top -
      search.parentElement.getBoundingClientRect().bottom;
    if (distance < 0) scroll.scrollTop += distance;
    selectSource(tab.dataset.source || (tab.dataset.chart ? 'charts' : source), tab.dataset.chart, tab.dataset.status);
  };
  search.oninput = () => selectSource(source);
  selectSource(source);
}
