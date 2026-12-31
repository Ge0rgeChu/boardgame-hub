[English](README.md) · 简体中文

# 同桌 · Boardgame Hub

![大厅页面：阿瓦隆、大富翁、卡坦岛和三国杀](docs/assets/hub-screenshot.zh-CN.webp)

朋友之间凭链接开桌的在线桌游网站，无需注册；房间码、独立手牌、教学和规则手册都在网站内。

| 游戏 | 人数 | 当前内容 |
| --- | --- | --- |
| ISLE / 卡坦岛 | 2–6 | 基础版、双人版、5–6 人配对回合、航海家九场景 |
| WORLD TOUR / 大富翁 | 2–6 | 原创地图、机会与命运、有限的普通道具 |
| ROUND TABLE / 阿瓦隆 | 5–10 | 经典角色与可选角色、秘密投票、任务和刺杀 |
| 三国杀 | 2–10 | 经典25将；身份局、三将1v1、斗地主、2v2与主帅3v3 |

[线上网站](https://qixuanchu.com/boardgame) · [当前进度](docs/STATUS.md) · [开发说明](docs/DEVELOPMENT.md) · [维护流程](.github/CONTRIBUTING.zh-CN.md)

全站界面与操作体验的第一轮研究、试改及验证边界见[游玩舒适度](docs/PLAY_COMFORT.md)。

三国杀正式游玩体验的一手研究、现状审计、分阶段出口和首批公开动作原型见[研究与路线](docs/sanguosha/PROFESSIONAL_ROADMAP.md)；未发布原型与线上版本分别记录。

这是非官方桌游改编，现有三款游戏的插画为本项目生成；三国杀原版数字素材另见[素材来源](docs/ASSETS.md)。大富翁保留部分自定义规则，卡坦地图也有数字版布局差异，详见[规则边界](docs/GAME_RULES.md)。阿瓦隆的语音沟通由玩家自行安排。

`/sanguosha` 的当前源码提供五种独立真人玩法，沿用经典25将与原画；具体版本、人数、隐私和保存契约见[玩法规则](docs/sanguosha/MODES.md)。实际线上版本与未发布增量见当前进度和发布记录。

## 本地启动

安装 Node.js 24 和 Git。首次克隆后：

```sh
git clone https://github.com/Ge0rgeChu/boardgame-hub.git
cd boardgame-hub
npm run install:ci
npm run build
npm run db:init:local
npm run dev -- --port 4317
```

打开 http://localhost:4317 。`db:init:local` 只用于全新的本地数据库；已有房间时不要重复执行。开发所需的 D1 在本地模拟，不需要生产数据库、登录密钥或 Cloudflare 账号。

## 检查与维护

```sh
npm run typecheck
npm test
npm run build
```

GitHub Actions 在提交到 main 或创建 PR 时执行上述检查。网站发布是独立的操作，推送 GitHub 不会自动上线。

| 文档 | 用途 |
| --- | --- |
| [文档目录](docs/README.md) | 全部开发文档的索引 |
| [开发](docs/DEVELOPMENT.md) | 环境、目录、命令、常见问题 |
| [架构](docs/ARCHITECTURE.md) | 浏览器 → API → 规则引擎 → D1，隐私与并发 |
| [测试](docs/TESTING.md) | 规则套件、HTTP 检查、人工验收 |
| [规则](docs/GAME_RULES.md) | 三款游戏的范围、自定义规则和旧房间兼容 |
| [三国杀开发](docs/sanguosha/README.md) | 经典25将、人数与独立玩法、规则和房间维护 |
| [发布到 qixuanchu.com](docs/CLOUDFLARE_HOSTING.md) | 线上网站的部署方式和发布记录 |
| [Sites 发布](docs/DEPLOYMENT.md) | 原 Sites 站点的发布、验收和回退 |
| [进度](docs/STATUS.md) | 已完成、限制、下一步优先级 |
| [变更记录](docs/CHANGELOG.md) | 按功能归纳的历史及后续维护入口 |
| [素材](docs/ASSETS.md) | 插画、图集、字体、许可证和生成提示词 |
| [贡献流程](.github/CONTRIBUTING.zh-CN.md) | 分支、PR、检查和文档更新要求 |
| [安全](.github/SECURITY.zh-CN.md) | 私密状态边界、问题报告和配置管理 |

## 目录一览

| 文件夹 | 内容 |
| --- | --- |
| `src/` | 网站源码：`app/` 是页面和接口，`components/` 是各游戏的界面，`lib/` 是规则引擎 |
| `tests/` | 规则、HTTP 和浏览器测试，按游戏分目录 |
| `public/` | 浏览器加载的图片和字体 |
| `docs/` | 开发文档和变更记录 |
| `scripts/` | 测试运行器、字体工具和 qixuanchu.com 发布脚本 |
| `sites/` | 原 Sites 托管模板带来的安装和构建脚本 |
| `drizzle/` | 数据库迁移 |

仓库包含应用源码、运行素材、数据库结构、测试与 Git 开发历史。构建产物、依赖、本地数据库、浏览器会话、生成工具缓存和参考规则 PDF 不纳入版本管理。
