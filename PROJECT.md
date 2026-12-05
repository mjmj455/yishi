# 益事（Yishi）— 视频网站与 AI 助手

> 每次开始新里程碑前，请打开本文件并将当前状态发给向导，确保上下文一致。

## 1. 项目定位与硬性约束
- **定位**：面向老人、儿童与成年人的视频社区（推荐、热门视频、游戏榜、学习分区）、通用 AI 助手与绿色工具导航单页应用（PWA）。
- **技术栈（锁定）**：
  - 前端：纯静态 HTML / CSS / JavaScript（无框架、无前端构建步骤、无前端 npm 依赖）
  - 部署：**Cloudflare Workers**（不是 Pages），网址 `https://yishi.255674749.workers.dev`，仓库 `mjmj455/yishi`；Worker 同时托管静态资源与 `/api/*`
  - AI 代理：`src/index.js`（Workers 入口）内的 `/api/chat`、`/api/image`，同域转发至 `https://api-inference.modelscope.cn/v1`（密钥仅存 Worker 的 Secret `MODELSCOPE_API_KEY`）
  - 后端：Supabase（Auth 邮箱登录 + Postgres + Storage 桶 `videos` / `software-private`）
  - 本地存储：AI 聊天记录与界面偏好保存在手机浏览器 `localStorage`，其余业务数据入库

## 2. 数据库表结构一览
- `profiles`（id, nickname, is_admin, created_at）— 注册触发器自动建档
- `videos`（id, user_id, title, category: elder/kid/adult, intro, storage_path, status, plays, likes, created_at）
- `favorites`（user_id, video_id, created_at）
- `software_submissions`（id, user_id, name, official_url, file_hash, storage_path, ai_advice, status, created_at）
- `software_links`（id, name, official_url, created_at）
- `reports`（id, target_type, target_id, reason, reporter, status, created_at）
- `games`（id, user_id, name, category, intro, game_url, heat, status, created_at）— 游戏发布与排行榜

## 3. 目录结构约定
- `index.html`：单页入口与四大标签页视图（首页、AI助手、工具、我的）
- `css/estilos.css`：全局响应式样式（移动端优先，兼容深浅色主题）
- `js/config.js`：公开配置（Supabase URL 与 publishable anon key）
- `js/supabase-client.js`：Supabase 初始化、登录注册与 `profiles` 读写封装
- `js/study.js`：视频库（分类筛选、视频播放、计数/点赞、收藏、上传投稿、举报）
- `js/home.js`：B 站风格首页（顶部搜索、频道栏、双列瀑布流、热门视频 Top10、游戏 Top10、学习文章、发布面板、游戏审核）
- `js/tools.js`：绿色软件工具库（官方链接、浏览器 SHA-256、投递上传、我的投递）
- `js/app.js`：标签页切换、个人中心与全局状态调度
- `supabase/m6.sql`：完整建表/RLS/Storage 桶/种子（用户、视频、收藏、举报、游戏、工具；清理旧闯关表）
- `imagenes/`：轻量化 SVG 品牌图标与插画
- `manifest.webmanifest`：PWA 应用清单
- `src/index.js`：Cloudflare Workers 入口（`/api/chat`、`/api/image`、`/api/health`，其余交给静态资源）
- `wrangler.jsonc`：Workers 配置（`name: yishi`、`main: src/index.js`、`assets.directory: ./`、`run_worker_first: ["/api/*"]`）
- `.assetsignore`：避免把 `node_modules/`、`src/`、`package.json`、文档等当成公开静态资源上传
- `package.json` / `package-lock.json`：只含 `wrangler` 开发依赖与 `dev` / `deploy` / `check` 脚本（前端仍是纯静态）

## 4. 里程碑进度
- [x] **M1：项目骨架、PWA 清单与 Supabase 账号体系**
  - 完成 `PROJECT.md`、`.gitignore`、`manifest.webmanifest`、品牌 SVG、响应式四标签骨架
  - 接入 Supabase Auth（邮箱登录 / 注册 / 退出）与 `profiles` 昵称修改、管理员身份展示
- [x] **M2：学习视频模块**
  - 完成 `js/study.js` 及配套界面：银发/儿童/成人分类、关键词搜索、我的收藏、我的投稿
  - 支持原生视频播放、播放计数（`inc_plays`）、点赞（`inc_likes`）、收藏（`favorites`）、投稿上传至 Storage `videos` 桶、内容举报（`reports`）及管理员快捷审核
- [x] **M3：AI 通用助手**
  - `src/index.js` 的 `/api/chat`：同域代理魔搭 OpenAI 兼容对话接口，纯文本与识图统一走 `Qwen/Qwen3.5-35B-A3B`（当前 API-Inference 支持的视觉一体化模型），服务端注入通用助手系统提示并做消息/图片体积校验
  - `src/index.js` 的 `/api/image`：文生图代理（`Qwen/Qwen-Image`），兼容同步返回与异步任务轮询，额度不足时给出友好提示
  - 魔搭会下架旧模型，且调用已下架模型会返回 401（看起来像鉴权失败）。代码会先查公开的 `/v1/models` 选当前可用模型，并对 `.cn`/`.ai` 两个站点与备用模型做回退
  - `src/index.js` 的 `/api/health`：部署自检，返回 `{ ok, keyConfigured, keyLooksLikeAccessToken, keyLength, textModel, visionModel, imageModel }`，不泄露密钥
  - `src/index.js` 的 `/api/diag?probe=1`：临时诊断，用 1 个 token 实际探活魔搭（结果缓存 10 分钟，不返回密钥）
  - 魔搭 API-Inference 还要求 ModelScope 账号完成验证：绑定阿里云、实名认证、邮箱/账户验证（`https://modelscope.cn/my/settings/account`）。对应 403 文案（bind / real-name / email verification）前台会按情况明确提示；401 才是令牌或模型问题
  - 2026-12-05 线上验证通过：`/api/diag?probe=1` 的 `.cn` 返回 200，`/api/chat` 返回 `Qwen/Qwen3.5-35B-A3B` 正常回复。根因是账号验证，不是令牌或模型
  - `js/ai.js` + `index.html`「AI助手」页：文字问答、拍照识图、图片生成、示例问题、清空对话
  - 对话记录仅存 `localStorage`（`yishi_ai_history`），图片不落地存储（刷新后显示占位提示）
  - 密钥只放 Worker 的 Secret `MODELSCOPE_API_KEY`，前端不接触密钥
  - ⚠️ 部署后需在 Workers 的 Runtime variables and secrets 配置 Secret 类型的 `MODELSCOPE_API_KEY`，否则 `/api/*` 返回「未配置密钥」
- [x] **M4：绿色软件工具库**
  - `js/tools.js`：`software_links` 官方导航；`software_submissions` 软件投递
  - 投递时在手机浏览器用 Web Crypto 本地计算 SHA-256，文件上传到私有桶 `software-private`，状态默认 `pending`
  - 「我的投递」展示审核状态、SHA-256 指纹复制与官网入口；审核/删除留给后台里程碑
  - `supabase/m6.sql`：完整建表、RLS、Storage 桶/策略与官方入口种子；已清理旧闯关表
- [x] **M5：B 站风格视频网站重构**
  - 移除「闯关」答题页、导航入口、`js/games.js`、`game_scores` 与相关样式/文档
  - 底部导航改为：首页、AI助手、工具、我的；旧 `#study` 深链接自动映射首页
  - 首页从上到下：Logo + 全站搜索 + 头像、横向频道栏、双列瀑布流推荐、热门视频 Top10、游戏排行 Top10、学习文章与学习视频
  - 推荐区使用普通生活/美食/旅游/影视/音乐/科技/搞笑模拟视频，渐变封面；学习分区单独放防诈、急救等文章
  - 新增游戏发布：填写名称、分类、简介、链接，写入 `games` 表并默认 `pending`；管理员在首页「待审核游戏」中通过或驳回
  - 保留视频发布/审核/收藏/举报；AI 改为通用助手；工具与我的功能保持不变，统一毛玻璃新 UI
- [ ] **M6：管理员审核后台与上线打磨**（软件审核、官方链接发布、举报处理、Workers 联调验证；视频与游戏审核已可用）

## 5. 部署方式（Cloudflare Workers，非 Pages）
- 仓库根目录即有 `wrangler.jsonc`：`name=yishi`、`main=src/index.js`、`assets.directory=./`、`run_worker_first=["/api/*"]`。
- 命令行部署（需在已登录 Cloudflare 的电脑/终端执行）：
  1. `npm install`
  2. `npm run check`（本地打包自检，不需要登录）
  3. `npx wrangler login`（或用 `CLOUDFLARE_API_TOKEN`）
  4. `npm run deploy`（等价 `npx wrangler deploy`）
- 或在 Cloudflare 控制台的 Workers 项目里连接 GitHub 仓库 `mjmj455/yishi`：Build command 用 `npm install`，Deploy command 用 `npx wrangler deploy`，推送即部署。
- Secret 已在 Workers 的 Runtime variables and secrets 配置为 `MODELSCOPE_API_KEY`（Secret 类型），`wrangler.jsonc` 里不要写密钥。
- 部署后自检：打开 `https://yishi.255674749.workers.dev/api/health`，应返回 `"keyConfigured": true`。

## 6. 下一步指引（M5 完成后）
1. 在 Supabase SQL Editor 执行 `supabase/m6.sql`（清理旧闯关表，创建用户、视频、收藏、举报、游戏、工具表/RLS/存储桶，并写入官方入口种子）。
2. 打开首页，确认顶部搜索、频道栏、双列瀑布流、热门视频 Top10、游戏 Top10、学习文章与学习视频按顺序显示。
3. 登录后点右下角「＋」或「发布」，分别测试发布视频和发布游戏；管理员在首页「待审核游戏」中审核游戏，视频在播放弹窗中审核。
4. 在「工具」查看官方链接；登录后投递小于 50MB 的安装包，确认 SHA-256 能算出来并提交成功。
5. 确认界面和 SQL 都无误后执行部署；之后进入 **M6（软件审核、官方链接发布、举报处理与联调）**。

### 以后接入真实视频
- 目前首页推荐/热门来自 `js/home.js` 的 `MOCK_VIDEOS`；学习视频来自 Supabase `videos` 表（`status = approved`）。
- 要换成真实普通视频，可新增/扩展 `videos` 的分类（例如 `general`），或在首页查询 `videos` 中已通过的内容，把返回数据映射成 `{ title, category, author, plays, duration, coverUrl }` 后渲染到 `#home-recommended`。
- 封面可以直接使用视频 Storage 地址或外链图片；没有封面时继续用现有渐变色块占位。

## 7. 已知问题与排查记录
- **上传视频时选不了文件**：代码功能已存在（`#upload-file` + Supabase Storage `videos` 桶上传）。在 Hefesto 内置「预览」里点按无反应，是 WebView 未实现系统文件选择器（`onShowFileChooser`），不是网页 bug。解决：用手机浏览器打开已部署网址上传，或改用弹窗里的「填写视频链接」。文件输入已补 `accept="video/*"`。
- **投递软件时选不了文件 / SHA-256 算不出来**：和视频上传一样，Hefesto 内置预览 WebView 不支持系统文件选择器；请用手机浏览器打开部署网址投递。本地 SHA-256 需要 https 或 localhost，`file://` 打开时 Web Crypto 不可用。
- **线上只显示 Hello world**：原项目没有 `wrangler.jsonc` / Worker 入口，`functions/api/` 是 Pages Functions 格式，Workers 构建找不到入口。已改为 `src/index.js` + `wrangler.jsonc` 的 Workers 静态资源项目，`npm run check` 通过。
- **本地 `wrangler dev` 起不来**：Hefesto 手机 Linux 上 workerd 的 tcmalloc 虚拟地址空间不足（`MmapAligned() failed`），属于本机限制；不代表线上会失败，`wrangler deploy --dry-run` 已成功。
