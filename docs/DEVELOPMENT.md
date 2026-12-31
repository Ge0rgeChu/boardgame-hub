# 本地开发

## 环境

推荐 Node.js 24；package.json 最低要求 22.13.0。使用 npm 和 package-lock.json，不要混用包管理器。React 19、TypeScript、Vinext/Vite 将 Next 风格路由编译成 Cloudflare Worker，数据库是 D1。

首次启动见 [README](../README.md)。`npm run install:ci` 安装锁定依赖，保留开发与可选依赖。干净克隆默认使用 portable 执行模式；不要复制其他机器的 `.sites-runtime/execution-profile.json` 或 node_modules。

## 命令

| 命令 | 用途 |
| --- | --- |
| `npm run dev -- --port 4317` | 源码预览；不传端口时为 5173 |
| `npm run build` | 编译到 dist，并携带 Sites 配置与迁移 |
| `npm start -- --port 4317` | 本地预览已构建 Worker |
| `npm run db:init:local` | 首次建立本地 rooms 表；需要先构建 |
| `npm run db:generate` | 修改 src/db/schema.ts 后生成迁移，必须审阅 SQL |
| `npm run typecheck` | TypeScript 静态检查 |
| `npm test` | 七组纯规则、教程与模拟对局套件 |
| `npm run lint` | 补充 ESLint 检查，现有历史问题单独治理 |

本地 D1 数据位于 `.wrangler/state`。不要把此目录提交到 Git，也不要把线上数据复制进测试。现有数据库报 table already exists 时，停止重复初始化即可，不要删除数据库来消除报错。新增迁移需针对现有数据测试，不能重复运行建表脚本。

## 目录导航

源码都在 `src/` 下。每个游戏在 `src/components/`、`src/lib/` 和 `tests/` 下各有一个同名目录：`isle`（卡坦岛）、`world`（大富翁）、`avalon`、`sanguosha`。几个游戏共用的文件放在这三个目录的顶层。

- `src/app/`：页面入口和全站 CSS；`src/app/api/{game,world,avalon,sanguosha}/route.ts` 负责联网、身份、输入检查和并发写入。
- `src/components/`：顶层是大厅和共用的小组件；`shared/` 是四个游戏共用的界面组件（顶栏、按钮、入口版式），样式和设计变量在 `src/app/ui.css`，规范见 [UI_SYSTEM](UI_SYSTEM.md)；`ui/` 是随仓库维护的 shadcn 组件。
- `src/lib/`：顶层是共用工具（子路径、随机数、轮询、存储、音效）和 `i18n/`。`src/lib/isle/` 里 `game.ts` 是 ISLE 规则，`seafarers*.ts` 是航海家，`ai/` 是 AI 玩家。
- `src/db/schema.ts`：数据库结构；`drizzle/` 是版本化 SQL，由 `npm run db:generate` 生成。
- `tests/`：顶层是跨游戏的套件，`i18n/` 是翻译画面的夹具，`browser/` 是浏览器检查脚本。
- `scripts/`：顶层是字体、图片、数据库配置和 qixuanchu.com 发布工具（发布目标在 `scripts/deploy/`）；`scripts/test/` 是测试运行器，`npm test` 运行 `scripts/test/test-all.mjs`。
- `sites/`：Sites 托管用的安装、构建脚本和构建插件，`npm run install:ci`、`dev`、`build`、`start` 都从这里启动，说明见 [sites/README.md](../sites/README.md)。
- `public/`：运行时图片与字体。
- `docs/`：开发文档和变更记录，索引见 [docs/README.md](README.md)。
- `.github/`：CI、Issue/PR 模板、贡献流程和安全说明。

代码里的 `@/` 指向 `src/`。

`src/components/isle/game-panels.tsx` 的 `Modal` 和 `src/components/isle/table-motion.tsx` 的 `DicePair` 目前也被其他游戏引用，等界面整理时再移到共用位置。

## 常见问题

端口被占用或 Windows 返回 EACCES 时换一个端口，并同步 HTTP 测试的 origin。构建提示大 chunk 是性能提醒，不能据此断言构建失败。浏览器首次播放音效需要用户手势；已有静音偏好会保留。

刷新会恢复同一浏览器的座位；清空 cookie、换设备或换浏览器不会转移座位。测试多个玩家使用独立浏览器上下文，不要用共享 cookie 的普通标签页模拟不同身份。
