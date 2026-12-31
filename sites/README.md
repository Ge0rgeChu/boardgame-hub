# Sites 托管相关文件

这个文件夹放的是 Sites（ChatGPT 托管）模板带来的安装、构建脚本和构建插件。本地开发和 qixuanchu.com 的构建也从这里启动，所以不要删。

| 文件 | 用途 |
| --- | --- |
| `run-framework.mjs` | `npm run dev` 和 `npm run build` 的入口 |
| `sites-env.mjs`、`sites-env.sh` | 设置项目根目录和运行时目录；`npm start` 和 `db:init:local` 会先加载它 |
| `execution-profile.mjs` | 读取本机的执行模式（`.sites-runtime/execution-profile.json`，不进仓库） |
| `install-ci.mjs`、`install-ci.sh`、`install-pnpm.sh`、`pnpm-install.mjs` | `npm run install:ci` 的锁定安装 |
| `build-verified.sh` | Sites 托管环境里的构建 |
| `sites-vite-plugin.ts` | 随仓库维护的 `@openai/sites-vite-plugin`，许可证在同名 `.LICENSE` 文件 |
| `cloudflare-env.d.ts` | Cloudflare 绑定的类型声明 |
| `chatgpt-auth.ts` | 模板自带的登录辅助，网站没有登录功能，目前没有任何代码引用 |

这些脚本用相对路径互相查找，并假设自己在仓库根目录的下一层，移动时要一起移。

留在别处的 Sites 配置：`.openai/hosting.json`（项目 ID 和数据库绑定，平台和构建插件都从这个位置读）。发布流程见 [docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md)。
