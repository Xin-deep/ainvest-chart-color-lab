# Ainvest Design Lab · 配色、字号与组件实验台

| 实验台 | 页面入口 |
|---|---|
| Palette Lab 配色编辑 | [index.html](https://xin-deep.github.io/ainvest-chart-color-lab/) |
| Palette Lab Aime 手机预览 | [aime.html](https://xin-deep.github.io/ainvest-chart-color-lab/aime.html) |
| Typography Lab 字号编辑及预览 | [typography.html](https://xin-deep.github.io/ainvest-chart-color-lab/typography.html) |
| Component Lab 组件替换及预览 | [component.html](https://xin-deep.github.io/ainvest-chart-color-lab/component.html) |

把候选色板、字号和组件放进接近真实产品的页面里对比，配色还可以检查色差、色觉缺陷和对比度。变更记录见 [CHANGELOG](CHANGELOG.md)。

## Palette Lab 功能

- **五个场景：** Aime 对话、web 市场、Terminal 工作区、财报分析、自由看板，均支持浅色和深色。
- **调色：** 分类色、折线色、涨跌色（含中性色）、界面色独立编辑，支持 OKLCH、HSB、HEX、RGB、HSL，以及撤销和 JSON 导入导出。
- **分类色和折线色顺序：** 可拖动排序、添加和删除，同时作用于浅色和深色；涨跌色和界面色位置固定。
- **预置色板：** Ainvest 原始、Claude、TradingView、Simply Wall St、Robinhood，在 [presets.js](dist/data/presets.js) 维护。
- **色值检验：** OKLCH 分布、ΔE、色觉缺陷模拟和 WCAG 对比度。
- **Aime 图表表头：** 单张图表显示复制、下载、全屏；可切换的图表显示页码和更多，可在模块设置里调整。这些控件目前只是模板展示，点击没有效果。
- **分享：** 固定只读链接实时同步，也可以生成不再更新的静态快照（只包含 Aime 对话）。

图表使用固定演示数据，不是实时行情。方案默认保存在各自的浏览器中。

改色都在原色板上进行：我的方案直接改并自动保存；预置色板的修改单独保留在原标签上（显示「已修改」），再次点击当前标签或点「恢复原始」回到原始色值。需要另留一份时用「另存为」。已保存方案可以拖动调整顺序（键盘用 Alt + 左右方向键）。右键色板标签可以锁定，锁定后不能修改，再次右键解锁。

折柱组合图的柱子用「分类色」，折线用「折线色」；纯折线图仍用分类色。全球热力图的底图和国旗从 jsDelivr 加载，是唯一需要联网的图表。 OKLCH 选色器从 esm.sh 加载，电脑打开编辑页时在空闲时提前加载；加载失败时可以用 HSB 和 HEX 调色。

## Typography Lab

用于在真实产品情境中比较文字样式。Web 预览采用 Aime 对话栏与新闻详情页框架，App 预览采用移动端对话布局。两个终端均支持浅色、深色和独立的字号方案。

- 对话流里穿插了这次主要的 15 个回答型 OpenUI 组件，来自 Aime OpenUI Gallery（2026-12-17，构建版本 `319efcf`），沿用原组件样式。组件之间还有标题、一句话短段、多句长段和列表，疏密不一，接近真实回答的节奏。
- 在左侧预览里点组件或文字，右侧会切到对应的文字角色，可调字号、字重、行高、字距。选中的组件有实线框和组件名标签，框内被选中的文字另有虚线框；在右侧列表里选角色时，预览会滚到对应位置并同样框出。Web 支持适应窗口和实际大小。
- 组件内原始字号相同、用途相同的文字归为一个角色一起调整，字号不同的分开，例如 MetricGrid 的主要数值（16px）和次要数值（12px）。
- 侧栏按组件分组，每个组件的文字样式在 App 和 Web 下分别独立保存，默认互不影响。编辑组件里的某个文字角色时，下方会显示它和另一端是否一致；点「同步到 App」或「同步到 Web」，就把当前这个角色的字号、字重、行高和字距复制到同一方案的另一端。标题、正文等对话角色两端的角色和默认值不同，不提供同步。
- 支持撤销和重做（⌘/Ctrl Z、⌘/Ctrl Shift Z），最多 60 步，切换方案后重新计。「恢复全部原始」把当前方案的 App 和 Web 都恢复为默认值，可以撤销。删除方案后 8 秒内可以点「撤销删除」。
- 「导入导出」可导出当前方案或全部方案的 JSON，并在其他设备导入。导入的方案另存为新方案，不覆盖已有方案，隐藏的仍保持隐藏。
- 支持另存为、重命名、方案对比及恢复当前文字角色的默认值。旧字号方案会自动迁移到新结构。
- 手机打开页面时展示 App 对话。组件使用示例数据，外部图片加载需要网络连接。

App 默认小字号档位如下（单位为 CSS px）。

| 文字角色 | 字号 | 行高 |
|---|---:|---:|
| H1 标题 | 24 | 34 |
| H2 标题 | 20 | 30 |
| H3 标题 | 18 | 28 |
| 正文段落 | 16 | 26 |
| 表格内容 | 14 | 18 |
| 标签 | 12 | 16 |

## Component Lab

用于在真实产品情境中替换和比较组件。App / Web 预览与 Typography Lab 相同，支持浅色和深色。

- **替换组件：** 在左侧预览里点一个组件，再从右侧组件库选择要换上的组件。对话流里有 15 个可替换的位置，Web 还可以替换新闻详情页里的 Contradiction Point，Markets 页里的 Revenue Mix，以及 Terminal 页的五个块。这些原始内容是页面自带的静态内容，不在组件库里；替换后，右上角的 Reset 可以恢复。
- **Terminal 布局：** 按住块的标题栏拖动。放到另一个块的边缘会拆分停靠，放到中间会对调位置，放到整个区域的最外侧会占满那一边。拖分隔线可以调整大小，拖动时按 Esc 取消；选中块后也可以用 Alt + 方向键对调。「Reset layout」恢复默认布局。布局随方案保存，可以撤销，也会带到分享页。
- **右侧页面：** Web 预览顶部的 Aime、Markets、News、Terminal 可以点击，右侧分别切换到组件预览、AAPL 公司资料页、新闻详情页和 Trading Studio 市场页，再点一次回到组件预览。打开 Terminal 时会自动收起通知栏。两个新页面按 ainvest.com 2026-12-21 的内容制作，数值固定，其中 K 线是示例数据。Typography Lab 也能这样切换。
- **组件库：** 共 256 个组件，分为 OpenUI、Compact 和可视化图表三类，可视化图表又分 Standard Chart 和金融图表。
- **标签和筛选：** 用「独有」「缺少变体」「对齐」标记 OpenUI 与 Compact 两套组件的对比结果，可以和搜索组合使用。可视化图表不参与对比，没有这些标签。
- **隐藏组件：** 右键组件库里的组件可以隐藏，隐藏后不能选用，也不在本机预览中显示，再次右键可取消。这个设置只存在本机，分享出去的查看页仍会显示该组件。
- **App 和 Web：** 两端分别保存。点「同步到 App」或「同步到 Web」，把当前位置的组件复制到同一方案的另一端。
- **方案管理：** 另存为、重命名、对比方案、撤销和重做、恢复原始、导入导出，用法与 Typography Lab 相同。右键方案标签可以锁定，或在分享页隐藏。

手机打开页面时展示 App 对话。组件使用示例数据，示例图片随项目提供，见[图片来源和署名](dist/assets/components/images/CREDITS.md)。

## 字号和组件方案分享

Typography Lab 和 Component Lab 在本机保存方案。创建固定链接后，未隐藏的方案会实时同步到查看页。手机只展示 App，桌面可以切换 App / Web。两个工作台均不再读写云端备份。需要保存完整方案时，请导出全部方案。

编辑链接包含编辑凭证，请勿外传。旧版字号编辑链接若缺少凭证，可在原浏览器重新复制编辑链接。

云端同步使用现有 Cloudflare Worker 和 Durable Objects。D1 的 `typography_sessions` 和 `component_sessions` 表分别保存字号和组件的分享快照与索引，通过 Cloudflare D1 Data Studio 查看。配色分享索引存放于 `palette_sessions`。

## Palette Lab 分享

点「分享预览」→「获取固定链接」，把 `aime.html?live=…` 发给查看者。手机打开只显示 Aime 对话；电脑或平板打开时右侧有工具栏，可以切换场景、色板和浅深色。两种方式都只读，编辑只在电脑或平板的网站上提供。不带固定链接直接打开 `aime.html` 仍是手机预览。

- **同步内容：** 配色、各场景的模块布局、色板列表（预置色板和已保存方案）和锁定状态会自动同步。**拿到链接的人都能看到已保存方案及其名称。**
- **再次分享：** 同一浏览器复用原链接，并把内容更新为当前配色。
- **查看者：** 只读，可以自行切换主题和色板，电脑上还能切换场景，这些选择不会写回方案。手机上的色板切换在页面底部，第一排是默认色板，第二排是已保存方案；绿点表示已连接，红点表示断连。
- **云端备份：** 创建固定链接后，每次修改都会把全部色板（含隐藏的）、锁定状态、布局和编辑凭证备份到 Cloudflare Durable Objects。清空浏览器或换电脑后，打开编辑链接（地址里带 `?edit=…`）就能找回并继续编辑，所以请收藏编辑链接。0.24.0 之前创建的链接，要先在当初创建它的浏览器里打开一次编辑链接，才会写入第一份备份。
- **编辑权限：** 编辑链接和分享链接用同一个 id，持有分享链接的人把 `live` 改成 `edit` 也能编辑，还能看到隐藏的色板。隐藏只控制查看页显不显示，不能限制谁能访问。目前没有账号和撤销链接功能。

## 本地运行

推荐 Node.js 22+。初次运行安装依赖，启动静态前端。

```sh
npm ci
npm run dev
```

- [配色实验台](http://127.0.0.1:4317/)
- [Aime 配色预览](http://127.0.0.1:4317/aime.html)
- [字号实验台](http://127.0.0.1:4317/typography.html)
- [组件实验台](http://127.0.0.1:4317/component.html)

如需测试 Typography Lab 或 Component Lab 的固定链接、实时更新，在另一个终端执行本地 D1 迁移并启动 Worker。

```sh
npx wrangler d1 migrations apply ainvest-palette-index --local --config cloudflare/wrangler.jsonc
npm run dev:cloudflare
```

字号实验台和组件实验台在 localhost 和 127.0.0.1 自动使用 8787 端口的本地 Worker。Palette Lab 按 `dist/sync-config.json` 选择同步服务，当前生产配置为 Cloudflare。配色调试需要隔离线上数据时，可临时将该文件的 Worker URL 指向本地模拟器（勿提交此调试配置）。

```sh
npm run check
npm test
npm run verify:cloudflare
```

生产发布 Typography Lab 或 Component Lab 前，需要先应用 D1 迁移（分别是 `0003_typography.sql` 和 `0004_component.sql`）并部署 Worker，再合并到 main 触发 GitHub Pages 发布。具体见 [Cloudflare 部署说明](cloudflare/SETUP.md)。

## 开发

`dist/` 既是源码也是发布目录，没有构建步骤。合并到 `main` 后由 GitHub Actions 发布到 Pages。

| 路径 | 内容 |
|---|---|
| `dist/app.js` | 配色实验台界面与状态 |
| `dist/typography.html`、`dist/typography.js` | 字号实验台界面与状态，`typography.js` 与组件实验台共用 |
| `dist/component.html`、`dist/component.css` | 组件实验台页面与样式 |
| `dist/lib/typography.js` | App / Web 字号角色、默认值、独立组件设置与方案格式 |
| `dist/lib/component.js` | 组件目录、分类、可替换位置与方案格式 |
| `dist/scenes/markets-page.js`、`dist/scenes/trading-page.js`、`dist/scenes/revenue-mix.js` | Web 预览右侧的 Markets、Terminal 页面，以及 Markets 页的 Revenue Mix 静态内容 |
| `dist/lib/dock-layout.js`、`dist/scenes/trading-desk.js` | Terminal 页的停靠布局计算与拖动操作 |
| `dist/scenes/component-editor.js`、`dist/scenes/component-gallery.js` | 组件库筛选、对比标签与组件渲染 |
| `dist/scenes/type-web.js`、`dist/scenes/type-openui.js` | 对话内容及原生 OpenUI 组件 |
| `dist/assets/typography/` | 组件原始样式及对话图表资源 |
| `dist/assets/components/` | 组件库数据、缩略图与示例图片 |
| `dist/scenes/` | 各场景页面 |
| `dist/lib/` | 颜色转换、色板导入、同步客户端 |
| `dist/data/` | 预置色板与场景参考数据 |
| `scripts/` | 本地服务与构建脚本 |
| `supabase/` | 数据库迁移和[接入步骤](supabase/SETUP.md) |
| `cloudflare/` | Worker、Durable Objects 和[迁移步骤](cloudflare/SETUP.md) |
| `tests/` | 单元测试，用 `npm test` 运行 |

web 和 Terminal 场景带大量参考数据，在 `app.js` 里按需加载，不要改回静态导入。`aime.html` 列出了首屏模块用于预加载，新增或删除首屏模块时要同步更新，测试会检查。

**配色实验台的离线版：** 改动配色页面或其依赖后， 执行 `npm run build:preview` 更新 `preview.html`。它不随 Pages 发布，CI 也不检查它是否最新。

图表数据和取色逻辑也打包在 `dist/vendor/vis-lab.bundle.js` 里。改了 `dist/data/aime-reference.js`、`dist/data/financial-shared.js`、`dist/lib/palettes.js` 里的界面色或 `scripts/` 下的图表脚本后，要运行 `npm run build:vis` 并提交产物，否则页面还是旧数据，而单元测试照样通过。

打包命令如下，上游版本记录在 `dist/vendor/vis-lab/UPSTREAM.json`：

```sh
npm run build:vis       # Vis Lab 图表引擎
npm run build:supabase  # Supabase SDK
```

## 色板数据格式

`schemaVersion: 1` 的色板包含 `name`、`source`、`availableThemes`、`themes.light`、`themes.dark`。每个主题包含 `categorical`、`line`、`semantic`、`neutral`、`surface`，颜色项使用 `id`、`name`、`hex`。没有 `line` 的旧文件会取 `categorical` 最后两个作为默认值。

- `semantic` 顺序：上涨、下跌。`neutral` 只有一个颜色，缺失时用默认的 `#F2B852`。
- `surface` 顺序：页面背景、卡片背景、主要文字、次要文字、分隔线、网格线。

Aime 对话有自己的界面色：未修改的界面色显示为对话页的默认值。所有预置色板的界面色都和原始色板一样。在 Aime 场景，控制台显示这些实际值，导出的 JSON 仍是 `surface` 里的原值。

## 自托管 Node 同步服务（可选）

默认使用 Cloudflare。如需自托管 Palette Lab，用 `node scripts/serve.mjs` 启动，并把 `dist/sync-config.json` 的 `provider` 改为 `node`、`apiBase` 设为服务的 HTTPS 地址。

环境变量：`HOST`、`PORT`、`SYNC_DATA_DIR`（持久化目录的绝对路径）、`ALLOWED_ORIGINS`（允许的前端 origin，逗号分隔）。它只支持单进程，代理不要缓冲 `/api/sessions/:id/events`。
