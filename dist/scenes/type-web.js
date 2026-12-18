import { openUiExamples } from './type-openui.js';

const conversation = [
  'Searched the web',
  'The search results confirm a strong AI infrastructure theme today. Let me fetch the specific market data to get precise numbers.',
  'Fetching the web',
  'The required market data has been retrieved. Let me also check our local screener configuration and reference data.',
  'Read 2 files',
  'Reviewed the screener criteria and market reference. Now let me query live financial data through the API.',
  'Ran  2  commands',
  'Screening complete. Let me apply the stock screener skill for deeper analysis.',
  'Used Screener skill',
  "Why it's on the listUp 6.82%          in the latest session — one of the strongest names in today's AI infrastructure rotation.What's driving itMicron remains a core beneficiary if AI infrastructure spending stays hot. bloomberg.com↗Watch forWhether it can keep leading while broader tech is weak.",
  'Used a skill, read a file',
  'My read: the strongest names today are still the AI infrastructure and data-center supply-chain stocks, not the biggest tech names. The tape is still rewarding companies tied to AI hardware and data-center buildout, while hyperscalers are getting sold on "AI spending anxiety." reuters.com.Using a simple screen for large-cap stocks with the biggest same-day price moves, the strongest momentum names include SMCI, UMC, COHR, MU, GLW, VRT, CIEN, ON, ASX, and TSEM.',
];

export function webConversation(article, device = 'web') {
  const app = device === 'app';
  article.classList.add('web-chat');
  function line(parent, role, text) {
    const el = document.createElement('div');
    el.dataset.role = app
      ? { step: 'label', list: 'body' }[role] || role
      : role;
    if (role === 'step' || role === 'list') el.dataset.presentation = role;
    el.textContent = text;
    parent.append(el);
    return el;
  }
  line(article, 'question', 'How is Northwind Systems performing?');
  openUiExamples(article, ['EntityHeader']);
  line(
    article,
    'body',
    'Revenue growth remains strong, although profitability is under pressure. Here are the key points from the latest period.'
  );
  openUiExamples(article, ['KeyTakeaways']);
  line(
    article,
    'body',
    'Looking more closely at the financials, revenue has increased substantially while free cash flow remains flat.'
  );
  openUiExamples(article, ['MetricGrid']);
  line(
    article,
    'body',
    'For context, the company profile helps put these figures into perspective.'
  );
  openUiExamples(article, ['KeyValueList']);
  line(
    article,
    'body',
    'The underlying financial health is mixed. Cash flow is holding up, but leverage and receivables deserve attention.'
  );
  openUiExamples(article, ['CheckList']);
  line(
    article,
    'body',
    'Several factors could explain the recent move in the share price.'
  );
  openUiExamples(article, ['DriverList']);
  line(article, 'question', 'How should I evaluate the alternatives?');
  line(
    article,
    'body',
    'Start with the investment characteristics that matter most, including returns, liquidity, fees and risk.'
  );
  openUiExamples(article, ['TopicCards']);
  line(
    article,
    'body',
    'A comparison of sample strategies shows the trade-offs between higher growth and more stable returns.'
  );
  openUiExamples(article, ['RecordCards']);
  line(
    article,
    'body',
    'The right choice also depends on whether you prioritize reducing debt or investing the available cash.'
  );
  openUiExamples(article, ['OptionCompare']);
  line(
    article,
    'body',
    'Keep an eye on these upcoming macroeconomic events as you review the decision.'
  );
  openUiExamples(article, ['EventTimeline']);
  line(
    article,
    'body',
    'If you decide to proceed, the next steps are straightforward.'
  );
  openUiExamples(article, ['Steps']);
  line(
    article,
    'body',
    'Before committing, check that the product is suitable for your investment and risk profile.'
  );
  openUiExamples(article, ['Flow']);
  line(
    article,
    'question',
    'Can you show me some examples of images and executive comments?'
  );
  line(
    article,
    'body',
    'This NASA photograph shows the Earth from space, with Africa and the Indian Ocean in view.'
  );
  openUiExamples(article, ['Image']);
  line(
    article,
    'body',
    'For a side-by-side look at two products, here are photographs of the Model 3 and Model Y.'
  );
  openUiExamples(article, ['MediaGallery']);
  line(
    article,
    'body',
    'An executive comment can also provide useful context. Here is an illustrative quotation from a sample earnings call.'
  );
  openUiExamples(article, ['QuoteCard']);
  line(article, 'question', 'How about aapl');
  conversation.forEach((text, i) =>
    line(article, i % 2 ? 'body' : 'step', text)
  );
  const summary = line(article, 'body', 'Bottom-line: ');
  const link = document.createElement('span');
  link.textContent = 'Apple (AAPL)';
  summary.append(
    link,
    ' still looks like a high-quality compounder, but the shares are running hot—momentum-oriented traders may want to wait for a breather, while long-term investors can keep riding the trend and add on dips.'
  );
  article.append(document.createElement('hr'));
  for (const level of app ? ['h1', 'h2', 'h3'] : ['h3', 'h2', 'h1'])
    line(article, level, level + '-Fundamentals remain rock-solid');
  for (const item of [
    'Latest quarter: revenue $111.18 B, net income $29.58 B,',
    'Year-over-year growth is equally impressive: revenue',
    'Even over a three-year lens, revenue CAGR sits at 4.2 %,',
  ])
    line(article, 'list', item);
  if (app) {
    const table = document.createElement('table');
    table.className = 'aime-type-table';
    table.innerHTML =
      '<thead><tr><th data-role="table">Metric</th><th data-role="table">Latest quarter</th></tr></thead><tbody><tr><td data-role="table">Revenue</td><td data-role="table">$111.18 B</td></tr><tr><td data-role="table">Net income</td><td data-role="table">$29.58 B</td></tr><tr><td data-role="table">Revenue CAGR</td><td data-role="table">4.2%</td></tr></tbody>';
    article.append(table);
  }
  const chart = document.createElement('div');
  chart.className = 'type-chart';
  chart.innerHTML = `
  <div class="type-chart-head"><div data-role="chartTitle">AAPL Net Income YoY, Total Revenue YoY,Diluted EPS YoY</div><span>1/2</span></div>
  <div data-role="legend"><span>Net Income YoY</span><span>Total Revenue YoY</span><span>Diluted EPS YoY</span></div>
  <div data-role="axis">
    <div class="type-plot"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0</span></div>
    <div class="type-dates"><span>2025 Q3</span><span>2025 Q4</span><span>2026 Q1</span><span>2026 Q2</span></div>
  </div>
  <div class="type-track"></div>`;
  if (app) {
    // The App typography controls cover the dialogue, table and labels only.
    const chartStyle = {
      chartTitle: [13, 600, 18],
      legend: [12, 400, 16],
      axis: [11, 400, 16],
    };
    for (const node of chart.querySelectorAll('[data-role]')) {
      const [size, weight, height] = chartStyle[node.dataset.role];
      node.style.fontSize = size + 'px';
      node.style.fontWeight = weight;
      node.style.lineHeight = height + 'px';
    }
  }
  article.append(chart);
}
