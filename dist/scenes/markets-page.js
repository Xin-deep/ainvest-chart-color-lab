// Content captured from ainvest.com/stocks/NASDAQ-AAPL/profile on 2026-12-21. Values are a fixed sample.
const apple =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>';
const indexes = [
  ['SPY', '727.39', '+1.48%'],
  ['QQQ', '677.90', '+1.57%'],
  ['DIA', '495.34', '+1.28%'],
  ['IWM', '266.81', '+0.71%'],
  ['VOO', '670.70', '+1.48%'],
];
const tabs = ['Summary', 'Statistics', 'Analysis', 'Options', 'Financials', 'Ownership', 'News', 'Seasonals', 'Filings', 'Profile', 'Related ETFs', 'Forecast', 'Community'];
const facts = [
  ['Industry', 'Consumer electronics'],
  ['Established Date', '01/03/1977'],
  ['Listing Date', '12/12/1980'],
  ['Exchange', 'NASDAQ Stock Exchange'],
  ['Full-time Employees', '167,000'],
  ['Fiscal Year Ends', '09-30'],
  ['Website', 'www.apple.com'],
  ['Security Type', 'Common stock'],
];
const segments = [
  ['iPhone', 'iPhone includes models like iPhone 18 Pro, iPhone 18 Pro Max, iPhone Air, and iPhone 18e, providing high-performance mobile devices with strong cameras, battery life, and integration with other Apple products. Customers need a reliable, ecosystem-connected phone for daily use, work, and entertainment.',
    'Consumers (including tech users and professionals) and business employees who use Apple devices.',
    'Revenue comes from direct sales of iPhone hardware and complementary accessories like MagSafe chargers and AirPods. Profit is driven by high average selling prices and repeat upgrades from a large user base.',
    'Units sold, average selling price (ASP), and upgrade cycle trends.'],
  ['Mac', 'Mac includes MacBook Air, MacBook Pro, iMac, Mac mini, Mac Studio, and peripherals like Studio Display and Apple Pencil. It provides high-performance, portable, and ecosystem-integrated computers for creative and professional work.',
    'Individuals (e.g., designers, developers) and businesses adopting Apple Silicon for productivity and security.',
    'Revenue is generated through direct hardware sales. Profitability is driven by M-series chip performance improvements and integration with Apple Intelligence features.',
    'Units sold, average selling price (ASP), and chip adoption trends.'],
  ['iPad', 'iPad includes iPad Pro, iPad Air, base iPad, and iPad mini, offering portable, versatile devices for productivity, education, and entertainment. It addresses the need for a lightweight, screen-based tool that works with Apple Pencil and keyboards.',
    'Consumers (families, students) and businesses (e.g., healthcare, fieldwork) using iPad for mobility and task efficiency.',
    'Revenue comes from direct hardware sales and accessories like Apple Pencil and Magic Keyboard. Profitability is driven by M-series chip performance and adoption in education/enterprise.',
    'Units sold, average selling price (ASP), and accessory attachment rates.'],
  ['Other Products', 'Other Products includes Apple Watch (Series 11, Ultra 3), AirPods (3, Pro 3, Max), Apple TV 4K, HomePod 2, Vision Pro, and accessories like cables and MagSafe. These provide connected, stylish, and functional complements to the core Apple ecosystem.',
    'Consumers upgrading audio, health, or home devices, and businesses using Apple TV for conferencing.',
    'Revenue is generated from direct hardware sales and bundled services like Apple Fitness+. Profitability is driven by ecosystem integration and high ASP on premium items like Apple Watch Ultra.',
    'Units sold (especially wearables), average selling price (ASP), and service pairing rates.'],
  ['Services', 'Services includes subscriptions (Apple Music, Apple TV+, Apple Arcade, iCloud), payments (Apple Pay, Apple Card, Apple Pay Later), and ads (Apple Search Ads, App Store ads). It provides secure, curated, and seamless digital experiences across devices.',
    'Individuals paying for media, storage, or payments, and businesses using Apple Pay for transactions.',
    'Revenue comes from monthly/annual subscriptions, transaction fees from payments, and ad revenue shares. Profitability is driven by high gross margins and large base of active devices driving service usage.',
    'Service revenue growth, active subscribers (e.g., Apple Music), and gross margin percentage.'],
];
const people = {
  Executives: [
    ['John Ternus', 'JT', 'Director and Chief Executive Officer'],
    ['Kevan Parekh', 'KP', 'Senior Vice President, Chief Financial Officer'],
    ['Timothy D. Cook', 'TD', 'Executive Chair and Director'],
    ["Deirdre O'Brien", 'DO', 'Senior Vice President, Retail and People'],
    ['Sabih Khan', 'SK', 'Chief Operating Officer'],
    ['Jennifer Newstead', 'JN', 'General Counsel'],
    ['Kate Adams', 'KA', 'Senior Vice President and Secretary'],
    ['Ben Borders', 'BB', 'Principal Accounting Officer'],
  ],
  Board: [
    ['John Ternus', 'JT', 'Director and Chief Executive Officer'],
    ['Art Levinson', 'AL', 'Lead Independent Director'],
    ['Ron Sugar', 'RS', 'Director'],
    ['Sue Wagner', 'SW', 'Director'],
    ['Andrea Jung', 'AJ', 'Director'],
    ['Wanda Austin', 'WA', 'Director'],
    ['Alex Gorsky', 'AG', 'Director'],
    ['Timothy D. Cook', 'TD', 'Executive Chair and Director'],
    ['Monica Lozano', 'ML', 'Director'],
  ],
};
const fact = ([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
const spark = (seed) =>
  Array.from({ length: 24 }, (_, i) => {
    const y = 20 - 14 * Math.min(1, i / 9) + 3 * Math.sin(i * 1.9 + seed) + (i > 12 ? 2 : 0);
    return `${i ? 'L' : 'M'}${i * 2} ${y.toFixed(1)}`;
  }).join('');

export const marketsPage = `<div class="nf-story nf-markets" role="region" aria-label="Markets" hidden>
  <div class="nf-crumb">Stocks <span>/ AAPL</span></div>
  <div class="nf-indexes">${indexes
    .map(
      ([name, price, change], i) => `<div><i>${name[0]}</i><span><b>${name}</b><br>${price} <em>${change}</em></span>
      <svg width="48" height="28" viewBox="0 0 48 28" aria-hidden="true"><path d="${spark(i)}"/></svg></div>`
    )
    .join('')}</div>
  <div class="nf-quote-head">
    <div class="nf-stock-tabs">${tabs
      .map((name) => `<span${name === 'Profile' ? ' class="active"' : ''}>${name}</span>`)
      .join('')}</div>
    <div class="nf-quote"><i>${apple}</i>AAPL <span>337.76</span> <em>+9.03 (+2.75%)</em>
      <b><u>★</u> Added</b><b class="solid">Trade</b></div>
  </div>
  <div class="nf-profile-page">
    <h1>Apple (AAPL) Company Profile</h1>
    <div class="nf-company"><i>${apple}</i><div><h2>Apple Inc.</h2><p>One of the largest personal computer vendor and mobile phone manufacturer in the world</p></div></div>
    <h3>Company Facts</h3>
    <dl class="nf-facts">${facts.map(fact).join('')}</dl>
    <dl class="nf-facts-wide">${fact(['Office Address', 'One Apple Park Way, Cupertino, California 95014'])}${fact([
      'Introduction',
      'Apple Inc. was founded in California on January 3, 1977. The company designs, manufactures and sells smartphones, PCs, tablets, wearables and accessories, and provides a variety of related services.',
    ])}</dl>
    <h3>Business Overview</h3>
    <small>ONE-LINE VIEW</small>
    <h4>Apple makes premium devices and earns ongoing money from services that work together in one ecosystem.</h4>
    <p class="nf-overview">Apple sells hardware like iPhone, Mac, and iPad to customers who value design and seamless integration, then earns profit from services like Apple Music and iCloud that keep users engaged. Customers pay for reliable, connected experiences. The model strengthens when hardware sales drive service adoption and high-margin services grow, and weakens if hardware demand declines or ecosystem appeal fades.</p>
    <div class="nf-markets-slot"></div>
    ${segments
      .map(
        ([name, text, customers, revenue, watch]) =>
          `<section><h5>${name}</h5><p>${text}</p><dl class="nf-segment">${[
            ['Customers', customers],
            ['Revenue', revenue],
            ['Watch', watch],
          ]
            .map(fact)
            .join('')}</dl></section>`
      )
      .join('')}
    <h3>Executive Profile</h3>
    <div class="nf-people">${Object.entries(people)
      .map(
        ([title, list]) =>
          `<div><h4>${title}</h4>${list
            .map(([name, initials, job]) => `<div><i>${initials}</i><b>${name}</b><small>${job}</small></div>`)
            .join('')}</div>`
      )
      .join('')}</div>
  </div>
</div>`;
