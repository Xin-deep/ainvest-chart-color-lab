# 从 Supabase 迁到 Cloudflare

当前 `dist/sync-config.json` 仍指向 Supabase。先部署 Worker 并导入数据，再切换 GitHub Pages 的公开配置。GitHub Pages 地址、`?live=ID` 分享地址以及 `?edit=ID` 编辑地址不变；查看者只读、凭 ID 读取备份并找回编辑权的现有取舍也不变。

2026-11-30 已部署 Worker：`https://ainvest-palette-sync.ainvest-palette-lab.workers.dev`，健康接口和导入密钥已验证。下一步是从 Supabase 导入旧数据。

## 1. 本地验证

```sh
npm ci
npm run dev:cloudflare
```

另开一个终端执行 `npm run verify:cloudflare`。本地服务默认在 `http://127.0.0.1:8787`。也可用 `--var MIGRATION_SECRET:本地测试值` 启动 Wrangler，并给验证脚本设置同名环境变量，验证旧数据导入。测试数据只写到本地 `.wrangler/`。

## 2. 部署 Worker

在仓库目录执行 `npx wrangler login`，在打开的浏览器中登录自己的 Cloudflare 账号。然后执行 `npm run deploy:cloudflare`，记录返回的 `https://…workers.dev` 地址。Wrangler 配置已创建两个 SQLite Durable Object 类，免费计划可用。无需新建 D1 数据库。

为一次性导入设置较长的随机密钥，执行 `npx wrangler secret put MIGRATION_SECRET --config cloudflare/wrangler.jsonc`，根据提示输入密钥。密钥只用于管理员导入接口；不要写进 `dist/`、Git、聊天或截图。导入结束并确认不再需要补传后，可以用 Wrangler 删除这个密钥。

## 3. 从 Supabase 导入旧链接

从 Supabase 的项目连接信息取得**数据库连接串**，在本机环境变量 `SUPABASE_DATABASE_URL` 或 `SUPABASE_DATABASE_URL_FILE` 指向的本机文件中提供。另设 `CLOUDFLARE_WORKER_URL` 为上一步的 Worker 地址，`CLOUDFLARE_MIGRATION_SECRET` 或 `CLOUDFLARE_MIGRATION_SECRET_FILE` 为刚设置的导入密钥。连接串和密钥不要提交、上传或贴进聊天。如果本机通过代理联网，Node 24 可加 `NODE_USE_ENV_PROXY=1`。

先运行 `npm run migrate:cloudflare`，仅统计旧记录，不会写入 Cloudflare。再运行 `npm run migrate:cloudflare -- --apply`，逐条导入并核对方案 ID、快照版本和备份版本。脚本可重复运行；Supabase 有更新时会补传新版。Cloudflare 一旦发生编辑，导入工具会拒绝覆盖它。

导入内容是 `public.aime_live_sessions` 的快照与版本、`aime_private.edit_keys` 的凭证哈希、`aime_private.backups` 的完整备份。备份内原有的明文编辑凭证会继续保留，和当前 Supabase 行为一致。没有备份的旧链接，仍只能在保留原浏览器编辑凭证的情况下编辑。

## 4. 切换网页

停止在 Supabase 编辑一小段时间，最后再运行一次 `--apply`，确认所有版本已导入。随后把 `dist/sync-config.json` 改为：

```json
{
  "provider": "cloudflare",
  "url": "https://ainvest-palette-sync.ainvest-palette-lab.workers.dev",
  "legacySupabaseUrl": "https://nvgmiblmrdzekwwuxwrn.supabase.co"
}
```

`legacySupabaseUrl` 只用于读取旧浏览器本地保存的编辑凭证和活跃链接，不会把新请求发到 Supabase。发布到 GitHub Pages 后，用已经发出去的查看链接与原编辑链接分别验证：手机实时更新、刷新后数据还在、清空本地后通过旧编辑链接找回备份。确认后再停用 Supabase；不要在切换前删除旧项目。

新建方案沿用原来的浏览器复用逻辑；每个浏览器标识最多创建 100 个方案，Worker 总计最多创建 5000 个方案。浏览器标识可被人为重置，属于防止误操作的额度，不是账号级配额。固定链接不会自动过期或删除。

## 在控制台查看方案

打开「存储和数据库 → D1 SQLite 数据库 → ainvest-palette-index → Data Studio」，选择 `palette_sessions` 表。`backup_revision` 为 0 表示还没有备份。复制 `preview_url` 到浏览器可打开固定预览。索引自动跟随 Worker 中的方案更新，方案内容和实时同步仍由 Durable Objects 提供。

`snapshot_json` 保存分享页使用的色板和布局，可在 Data Studio 中查看。完整备份和编辑凭证留在 Durable Objects。

## Typography Lab

本地应用 D1 迁移后运行 `npm run dev:cloudflare` 和 `npm run dev`，
访问 http://127.0.0.1:4317/typography.html 。本机使用 8787 端口的模拟器。
先在目标 D1 应用 0003_typography.sql，再发布 Worker 和 dist 前端。

合并到 main 只发布网页，不会更新 Worker。Worker 引用 `dist/lib/typography.js` 校验方案，
所以改动 `cloudflare/worker.js`，或改动该文件里的方案字段、对话文字角色和取值范围后（新增组件角色除外），
要先执行 `npm run deploy:cloudflare`，再合并。否则线上会提示同步服务不接受当前方案格式。

D1 的 typography_sessions 只索引当前分享快照。整套方案自动备份在 Durable Object 中，
打开编辑链接可以找回编辑凭证和全部方案。
