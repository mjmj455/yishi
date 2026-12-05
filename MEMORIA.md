# MEMORIA.md

- 2026-12-04: 项目主题为「益事」公益常识学习与 AI 助手（纯静态 HTML/CSS/JS 单页应用，无构建/npm 依赖）。
- 2026-12-04: 保留模板目录结构 `css/estilos.css`、`js/`、`imagenes/`、`manifest.webmanifest`。
- 2026-12-04: 后端使用 Supabase（`https://mcpzsfsaqvvnjyrrcoyl.supabase.co`），anon key 为新版 `sb_publishable_...` 格式；开发期已关闭邮箱确认。
- 2026-12-04: GitHub 仓库为 `mjmj455/yishi`；AI 代理计划使用仓库内 `functions/api/`（Cloudflare Pages Functions），用户另建过 `workers.dev` 域名，M3 部署 AI 代理时需确认挂载在 Pages（`.pages.dev`）或做适配。
- 2026-12-04: 完成 M1（`PROJECT.md`、PWA 清单、五标签骨架、Supabase 邮箱登录/注册与 `profiles` 读写）。
- 2026-12-05: Supabase 新项目在 SQL Editor 建表后需显式 `GRANT` 给 `anon`/`authenticated` 才能避免 `42501 permission denied`；执行 SQL 时需确保 Editor 角色为 `postgres`。
- 2026-12-05: `videos.user_id` 外键指向 `auth.users` 而非 `profiles`，查询作者昵称需单独查 `profiles` 并在前端映射。
- 2026-12-05: 完成 M2（`js/study.js` 公益常识学习：分类/搜索、播放、点赞、收藏、投稿上传与举报）。
- 2026-12-05: 完成 M3：`functions/api/chat.js`（文本 Qwen/Qwen2.5-7B-Instruct + 识图 Qwen/Qwen2.5-VL-7B-Instruct）、`functions/api/image.js`（Qwen/Qwen-Image，含异步轮询）、`js/ai.js` 与「AI助手」页；对话存 localStorage `yishi_ai_history`，图片不落盘。
- 2026-12-05: M3 部署需在 Cloudflare Pages 设环境变量 `MODELSCOPE_API_KEY`；若代理在 Workers 跨域，改 `js/config.js` 的 `AI.CHAT_ENDPOINT`/`AI.IMAGE_ENDPOINT` 为完整地址。
- 2026-12-05: 上传视频「选不了文件」是 Hefesto 内置预览 WebView 不支持系统文件选择器，不是网页 bug；已补 `accept="video/*"`，用户需用手机浏览器上传或改用视频链接。
- 2026-12-05: 标签页支持 `#study`/`#ai` 深链接（`js/app.js`），并用 `history.replaceState` 同步 hash。
- 2026-12-05: 部署平台确认是 Cloudflare Workers（`yishi.255674749.workers.dev`），不是 Pages。已改造为 `src/index.js`（Worker 入口）+ `wrangler.jsonc`（name=yishi、assets.directory=./、run_worker_first=["/api/*"]）+ `package.json`（wrangler devDep）；删除了旧的 `functions/`（Pages 格式）。
- 2026-12-05: 之前构建失败/线上 Hello world 的原因：仓库没有 Worker 入口与 wrangler 配置，`functions/api/` 是 Pages Functions，Workers 不识别。现 `npm run check`（wrangler deploy --dry-run）已通过。
- 2026-12-05: `.assetsignore` 必须保留：assets 目录为 `./`，用它排除 `node_modules/`、`src/`、`package*.json`、`wrangler.jsonc`、`.agent/`、`.hefesto/`、文档，避免把服务端代码/依赖当公开资源上传。
- 2026-12-05: 本机 `wrangler dev` 起不来（workerd 的 tcmalloc 虚拟地址空间不足 `MmapAligned() failed`），属手机 Linux 限制；改用 dry-run 验证构建。
- 2026-12-05: 本机没有 Cloudflare 凭据（无 `CLOUDFLARE_API_TOKEN`、无 `~/.wrangler`、gh 未连接），无法代替用户在云端 deploy；需用户 `wrangler login`/`npm run deploy` 或推送 GitHub 触发 Workers Builds。Secret `MODELSCOPE_API_KEY` 用户已在 Workers 配好。
