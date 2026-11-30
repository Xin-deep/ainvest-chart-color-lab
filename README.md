# Palette Lab · Ainvest 配色实验台

- **线上地址：** https://xin-deep.github.io/ainvest-chart-color-lab/
- **手机预览：** https://xin-deep.github.io/ainvest-chart-color-lab/aime.html

把候选色板放进接近真实产品的页面里对比，并检查色差、色觉缺陷和对比度。变更记录见 [CHANGELOG](CHANGELOG.md)。

## 功能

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

## 分享

点「分享预览」→「获取固定链接」，把 `aime.html?live=…` 发给查看者。手机打开只显示 Aime 对话；电脑或平板打开时右侧有工具栏，可以切换场景、色板和浅深色。两种方式都只读，编辑只在电脑或平板的网站上提供。不带固定链接直接打开 `aime.html` 仍是手机预览。

- **同步内容：** 配色、各场景的模块布局、色板列表（预置色板和已保存方案）和锁定状态会自动同步。**拿到链接的人都能看到已保存方案及其名称。**
- **再次分享：** 同一浏览器复用原链接，并把内容更新为当前配色。
- **查看者：** 只读，可以自行切换主题和色板，电脑上还能切换场景，这些选择不会写回方案。手机上的色板切换在页面底部，第一排是默认色板，第二排是已保存方案；绿点表示已连接，红点表示断连。
- **云端备份：** 创建固定链接后，每次修改都会把全部色板（含隐藏的）、锁定状态、布局和编辑凭证备份到 Supabase。清空浏览器或换电脑后，打开编辑链接（地址里带 `?edit=…`）就能找回并继续编辑，所以请收藏编辑链接。0.24.0 之前创建的链接，要先在当初创建它的浏览器里打开一次编辑链接，才会写入第一份备份。
- **编辑权限：** 编辑链接和分享链接用同一个 id，持有分享链接的人把 `live` 改成 `edit` 也能编辑，还能看到隐藏的色板。隐藏只控制查看页显不显示，不能限制谁能访问。目前没有账号和撤销链接功能。

## 本地运行

需要 Node.js 18+，运行本身不需要安装依赖。

```sh
npm run dev      # http://127.0.0.1:4317
npm ci           # 跑测试或重建依赖前执行一次
npm run check
npm test
```

**注意：** `dist/sync-config.json` 已配置线上 Supabase，本地创建的固定链接也会写入线上。调试时把其中的 `url` 和 `publishableKey` 都留空（不要提交），就会改用本地 Node 同步服务，数据存到 `.data/live-sessions/`。

Cloudflare Worker + Durable Objects 的迁移代码已准备好，生产配置仍保持 Supabase，直到旧固定链接和备份导入并核对。操作顺序见 [Cloudflare 迁移说明](cloudflare/SETUP.md)。

## 开发

`dist/` 既是源码也是发布目录，没有构建步骤。合并到 `main` 后由 GitHub Actions 发布到 Pages。

| 路径 | 内容 |
|---|---|
| `dist/app.js` | 工具界面与状态 |
| `dist/scenes/` | 各场景页面 |
| `dist/lib/` | 颜色转换、色板导入、同步客户端 |
| `dist/data/` | 预置色板与场景参考数据 |
| `scripts/` | 本地服务与构建脚本 |
| `supabase/` | 数据库迁移和[接入步骤](supabase/SETUP.md) |
| `cloudflare/` | Worker、Durable Objects 和[迁移步骤](cloudflare/SETUP.md) |
| `tests/` | 单元测试，用 `npm test` 运行 |

web 和 Terminal 场景带大量参考数据，在 `app.js` 里按需加载，不要改回静态导入。`aime.html` 列出了首屏模块用于预加载，新增或删除首屏模块时要同步更新，测试会检查。

**改完 `dist/` 要重建离线版并一起提交：** 执行 `npm run build:preview` 更新 `preview.html`。它不随 Pages 发布，CI 也不检查它是否最新。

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

优先使用 Supabase。如需自托管，用 `node scripts/serve.mjs` 启动，并把 `dist/sync-config.json` 的 `provider` 改为 `node`、`apiBase` 设为服务的 HTTPS 地址。

环境变量：`HOST`、`PORT`、`SYNC_DATA_DIR`（持久化目录的绝对路径）、`ALLOWED_ORIGINS`（允许的前端 origin，逗号分隔）。它只支持单进程，代理不要缓冲 `/api/sessions/:id/events`。
