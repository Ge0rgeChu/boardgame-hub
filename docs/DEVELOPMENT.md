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
| `npm run db:generate` | 修改 db/schema.ts 后生成迁移，必须审阅 SQL |
| `npm run typecheck` | TypeScript 静态检查 |
| `npm test` | 七组纯规则、教程与模拟对局套件 |
| `npm run lint` | 补充 ESLint 检查，现有历史问题单独治理 |

本地 D1 数据位于 `.wrangler/state`。不要把此目录提交到 Git，也不要把线上数据复制进测试。现有数据库报 table already exists 时，停止重复初始化即可，不要删除数据库来消除报错。新增迁移需针对现有数据测试，不能重复运行建表脚本。

## 目录导航

- `app/api/{game,world,avalon}/route.ts`：联网、身份、输入检查、并发写入。
- `lib/isle/game.ts`、`lib/seafarers*.ts`：ISLE 与航海家规则。
- `lib/world/`、`lib/avalon/`：其他游戏的规则与教程数据。
- `components/`：大厅、棋盘、操作表单、手册、教程。
- `app/*.css`：页面和游戏视觉；`public/`：运行时图片与字体。
- `db/`、`drizzle/`：数据库结构及版本化 SQL。
- `scripts/`、`tests/`：安装构建辅助、规则与 HTTP 检查。
- `build/`、`vendor/`：随仓库维护的构建插件和样式，保留许可证。

## 常见问题

端口被占用或 Windows 返回 EACCES 时换一个端口，并同步 HTTP 测试的 origin。构建提示大 chunk 是性能提醒，不能据此断言构建失败。浏览器首次播放音效需要用户手势；已有静音偏好会保留。

刷新会恢复同一浏览器的座位；清空 cookie、换设备或换浏览器不会转移座位。测试多个玩家使用独立浏览器上下文，不要用共享 cookie 的普通标签页模拟不同身份。
