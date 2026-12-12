# Boardgame Hub

![The hub page with Avalon, a Monopoly-style world tour, Catan and Sanguosha](docs/assets/hub-screenshot.webp)

A website for playing board games online with friends. One player creates a room and shares the link or room code, and everyone else joins with a nickname, with no sign-up. Each player only sees their own hand. Catan, Avalon and the Monopoly-style game have interactive tutorials, and every game has a rules reference. The interface is in Chinese.

**Live site:** https://isle-friends-table.q-chu.chatgpt.site/

| Game | Players | What's included |
| --- | --- | --- |
| ISLE (Catan) | 3-6 | Base game, paired turns for 5-6 players, nine Seafarers scenarios |
| WORLD TOUR (Monopoly-style) | 2-6 | Original map, Chance and Fate cards, a small set of items |
| ROUND TABLE (Avalon) | 5-10 | Classic and optional roles, secret votes, quests and the assassination |
| Sanguosha | 2-10 | The classic 25 generals: identity mode, three-general 1v1, Dou Dizhu, 2v2 and 3v3 |

**Tech stack.** TypeScript, React 19 and the Next.js App Router, built on Vite with vinext and styled with Tailwind CSS 4. The site runs on Cloudflare Workers with a D1 (SQLite) database accessed through Drizzle ORM. The server is authoritative: a rules engine checks every action, the room state is saved with a compare-and-swap on its revision so simultaneous moves cannot overwrite each other, and each player receives a view filtered to what they are allowed to see. Other players' browsers pick up changes by polling.

Setup, architecture and testing notes are in Chinese below.

## Assets

The Sanguosha artwork in `public/sanguosha/` (general portraits, cards and identity art) belongs to its respective owners. It is used here for a non-commercial fan project and will be removed on request. This is an unofficial adaptation and is not affiliated with the publishers of Catan, Monopoly, Avalon or Sanguosha.

---

# 同桌 · Boardgame Hub

朋友之间凭链接开桌的在线桌游网站，无需注册；房间码、独立手牌、教学和规则手册都在网站内。

| 游戏 | 人数 | 当前内容 |
| --- | --- | --- |
| ISLE / 卡坦岛 | 3–6 | 基础版、5–6 人配对回合、航海家九场景 |
| WORLD TOUR / 大富翁 | 2–6 | 原创地图、机会与命运、有限的普通道具 |
| ROUND TABLE / 阿瓦隆 | 5–10 | 经典角色与可选角色、秘密投票、任务和刺杀 |
| 三国杀 | 2–10 | 经典25将；身份局、三将1v1、斗地主、2v2与主帅3v3 |

[线上网站](https://isle-friends-table.q-chu.chatgpt.site/) · [当前进度](docs/STATUS.md) · [开发说明](docs/DEVELOPMENT.md) · [维护流程](CONTRIBUTING.md)

全站界面与操作体验的第一轮研究、试改及验证边界见[游玩舒适度](docs/PLAY_COMFORT.md)。

三国杀正式游玩体验的一手研究、现状审计、分阶段出口和首批公开动作原型见[研究与路线](docs/SANGUOSHA_PROFESSIONAL_ROADMAP.md)；未发布原型与线上版本分别记录。

这是非官方桌游改编，现有三款游戏的插画为本项目生成；三国杀原版数字素材另见[素材来源](docs/ASSETS.md)。大富翁保留部分自定义规则，卡坦地图也有数字版布局差异，详见[规则边界](docs/GAME_RULES.md)。阿瓦隆的语音沟通由玩家自行安排。

`/sanguosha` 的当前源码提供五种独立真人玩法，沿用经典25将与原画；具体版本、人数、隐私和保存契约见[玩法规则](docs/SANGUOSHA_MODES.md)。实际线上版本与未发布增量见当前进度和发布记录。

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

GitHub Actions 在提交到 main 或创建 PR 时执行上述检查。网站发布仍是独立的 Sites 操作，推送 GitHub 不会自动上线。

| 文档 | 用途 |
| --- | --- |
| [开发](docs/DEVELOPMENT.md) | 环境、目录、命令、常见问题 |
| [架构](docs/ARCHITECTURE.md) | 浏览器 → API → 规则引擎 → D1，隐私与并发 |
| [测试](docs/TESTING.md) | 规则套件、HTTP 检查、人工验收 |
| [规则](docs/GAME_RULES.md) | 三款游戏的范围、自定义规则和旧房间兼容 |
| [三国杀开发](docs/SANGUOSHA.md) | 经典25将、人数与独立玩法、规则和房间维护 |
| [发布](docs/DEPLOYMENT.md) | GitHub 与 Sites 的关系、验收和回退 |
| [进度](docs/STATUS.md) | 已完成、限制、下一步优先级 |
| [变更记录](CHANGELOG.md) | 按功能归纳的历史及后续维护入口 |
| [素材](docs/ASSETS.md) | 插画、图集、字体、许可证和生成提示词 |
| [贡献流程](CONTRIBUTING.md) | 分支、PR、检查和文档更新要求 |
| [安全](SECURITY.md) | 私密状态边界、问题报告和配置管理 |

仓库包含应用源码、运行素材、数据库结构、测试与 Git 开发历史。构建产物、依赖、本地数据库、浏览器会话、生成工具缓存和参考规则 PDF 不纳入版本管理。
