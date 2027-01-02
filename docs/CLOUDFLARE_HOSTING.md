# qixuanchu.com/boardgame（Cloudflare 托管）

棋牌室有两个互相独立的线上入口：

| 入口 | 托管 | 数据库 | 发布方式 |
| --- | --- | --- | --- |
| https://isle-friends-table.q-chu.chatgpt.site | Sites（原站） | Sites 项目自带的 `DB` | [DEPLOYMENT](DEPLOYMENT.md) 的 Sites 流程 |
| https://qixuanchu.com/boardgame | 自己 Cloudflare 账号下的 Worker `qixuan-boardgame` | D1 `qixuan-boardgame` | 本文 |

两边跑同一份源码，但房间、座位 cookie 和语言选择互不相通：在一边开的房间，另一边进不去。发布一边不会改变另一边。

## 怎么挂在子路径下

- `HUB_BASE_PATH=/boardgame` 在构建时设置框架的 basePath；不设时构建结果和以前一样（Sites 用的就是不设的构建）。
- 源码里所有站内绝对地址（`/api/...`、图片、字体、页面链接）都经过 `src/lib/base-path.ts` 的 `withBase()`；`tests/base-path.test.ts` 会拦住新写的裸地址。
- 座位 cookie `isle_guest` 和语言 cookie `lang` 的 Path 跟随挂载路径，所以 qixuanchu.com 上的其他应用（/cs、/trip、/testCV 和主页）收不到它们。
- Worker 路由只有一条：`qixuanchu.com/boardgame*`。不要拆成 `/boardgame` 和 `/boardgame/*` 两条：精确路由不匹配 `/boardgame?game=isle&room=...`，邀请链接会落到个人主页。代价是 `/boardgameXYZ` 这类地址也进 Worker，返回 404。
- 个人主页（Pages 项目 `qixuan-chu-portfolio`）和其他 Worker 的路由都没有改。

## 发布

前提：本机 `wrangler login` 已登录这个 Cloudflare 账号。仓库里没有任何凭证。

```
node scripts/deploy-cloudflare.mjs scripts/deploy/qixuanchu.json --dry-run   # 只构建和打包
node scripts/deploy-cloudflare.mjs scripts/deploy/qixuanchu.json             # 构建并发布
```

脚本做四件事：带 `HUB_BASE_PATH` 构建；把 `public/` 的文件挪到 `dist/client/boardgame/` 下（Worker 只收得到这个前缀）；修正并校验样式表里的 `url()`；用生成的配置加上 Worker 名、路由和真实 D1 运行 `wrangler deploy`。

关于第三步：vinext 1.0.0-beta.5 在 basePath 下会把样式表里对 `public/` 文件的引用写成 `/boardgame/_next/static/<文件>`，那里并没有文件，字体和纸纹会 404。脚本把它们改回 `/boardgame/<文件>`，并要求每个本地 `url()` 都能在构建产物里找到，否则中止发布。升级 vinext 后如果这个问题消失，这一步只剩校验。

发布目标写在 `scripts/deploy/qixuanchu.json`。数据库只有一张 `rooms` 表，建库时执行过一次 `drizzle/0000_moaning_bullseye.sql`。以后如果改表结构，要对两个数据库分别迁移。

发布后至少检查：`/boardgame`、`/boardgame?game=isle`、`/boardgame/sanguosha` 返回棋牌室而不是个人主页；线上 JS、CSS、字体和构建逐字节一致；新开一个房间能创建、加入、同步；qixuanchu.com 的主页和其他子路径照常。

## 回退

`wrangler rollback --name qixuan-boardgame` 回到上一个 Worker 版本，或从已知良好的提交重新运行发布脚本。数据库独立于代码，回退不要删表、不要清房。和 Sites 一样，回退到不认识 AI 座位的旧代码时，没开计时的 AI 房间会停在 AI 的回合。

整个入口下线：删除路由 `qixuanchu.com/boardgame*`（地址会重新落到个人主页），Worker 和数据库可以保留。

## 已知限制

- 额度取决于这个 Cloudflare 账号的 Workers 套餐，本仓库查不到。免费套餐每天 10 万次 Worker 请求（静态文件不计），而每个打开的牌桌页面大约每 1.0–1.5 秒读一次房间，一个页面一小时约 3,000 次。免费套餐还有单次请求 10 毫秒 CPU 的名义上限；上线当天验收期间的约一千次请求里 P50 约 2 毫秒、P99 约 27 毫秒，没有报错，但持续高负载下可能出现 1102 错误。真遇到就升级到 Workers Paid。
- `localStorage`（语言、音效开关）按域名存，和 qixuanchu.com 的其他页面共用同一个存储空间。目前没有重名的键。
- CI 只检查不带子路径的构建。子路径构建靠发布脚本里的校验和发布后的检查。

## 发布记录

### 2027-01-02：界面整理第四小步之一（提示、断线、用词和结算）

- 源码：main `7dd9629`（PR #76 的合并提交），文件树 `3baccf6`，和通过 CI 的分支头相同。从这个提交的干净检出运行发布脚本。
- Worker `qixuan-boardgame` 版本 `87a79eeb-1662-45ae-8002-683f1a7e2dab`，2027-01-02 06:08 UTC 生效。上一个版本是同一天早些时候的 `7672fbcf-3051-42a1-ac8c-fb8b337a0cbc`，回退用 `wrangler rollback --name qixuan-boardgame`。
- 上传 26 个新的或改动的静态文件，103 个不变，Worker 压缩后 857 KiB，启动 7 毫秒。路由、数据库和其他设置没有改，没有迁移，原有房间保留。
- 规则和存档没有变，回退到上一个版本不影响任何房间：提示、结算和用词变回原样，三国杀“房间不存在”的报错文字也变回原来那一句。
- Sites 原站没有发布。
- 验证范围见 [TESTING](TESTING.md) 的同日条目。

### 2027-01-02：界面整理第三小步之四（三国杀牌桌）

- 源码：main `ea5644b`（PR #74 的合并提交），文件树 `37e6f8d`，和通过 CI 的分支头相同。从这个提交的干净检出运行发布脚本。
- Worker `qixuan-boardgame` 版本 `7672fbcf-3051-42a1-ac8c-fb8b337a0cbc`，2027-01-02 02:24 UTC 生效。上一个版本是前一天的 `2b71dcbc-f85a-496a-a8f3-87cda529e3b9`，回退用 `wrangler rollback --name qixuan-boardgame`。
- 上传 11 个新的或改动的静态文件，118 个不变，Worker 压缩后 858 KiB，启动 9 毫秒。路由、数据库和其他设置没有改，没有迁移，原有房间保留。
- 只改了界面，规则、接口和存档没有变，所以回退到上一个版本不影响任何房间，只是三国杀牌桌变回原样。
- Sites 原站没有发布。
- 验证范围见 [TESTING](TESTING.md) 的同日条目。

### 2027-01-01：界面整理第三小步之三（阿瓦隆牌桌）

- 源码：main `d055db1`（PR #72 的合并提交），文件树 `e0b361a`，和通过 CI 的分支头相同。从这个提交的干净检出运行发布脚本。
- Worker `qixuan-boardgame` 版本 `2b71dcbc-f85a-496a-a8f3-87cda529e3b9`，2027-01-01 22:10 UTC 生效。上一个版本是同一天早些时候的 `d0522beb-7743-4fba-948b-3271480d38d6`，回退用 `wrangler rollback --name qixuan-boardgame`。
- 上传 14 个新的或改动的静态文件，115 个不变，Worker 压缩后 858 KiB，启动 8 毫秒。路由、数据库和其他设置没有改，没有迁移，原有房间保留。
- 只改了界面，规则、接口和存档没有变，所以回退到上一个版本不影响任何房间，只是阿瓦隆牌桌变回原样。
- Sites 原站没有发布。
- 验证范围见 [TESTING](TESTING.md) 的同日条目。

### 2027-01-01：界面整理第三小步之二（大富翁牌桌）

- 源码：main `9df8b21`（PR #70 的合并提交），文件树 `d428750`，和通过 CI 的分支头相同。从这个提交的干净检出运行发布脚本。
- Worker `qixuan-boardgame` 版本 `d0522beb-7743-4fba-948b-3271480d38d6`，2027-01-01 06:41 UTC 生效。上一个版本是同一天早些时候的 `bbd429f3-aef0-40d5-8fcf-78084d754aba`，回退用 `wrangler rollback --name qixuan-boardgame`。
- 上传 8 个新的或改动的静态文件，121 个不变，Worker 压缩后 858 KiB，启动 9 毫秒。路由、数据库和其他设置没有改，没有迁移，原有房间保留。
- 只改了界面，规则、接口和存档没有变，所以回退到上一个版本不影响任何房间，只是大富翁牌桌变回原样。
- Sites 原站没有发布。
- 验证范围见 [TESTING](TESTING.md) 的同日条目。

### 2027-01-01：界面整理第三小步之一（卡坦岛牌桌）

- 源码：main `0a75a1b`（PR #68 的合并提交），文件树 `7377ba3`，和通过 CI 的分支头相同。从这个提交的干净检出运行发布脚本。
- Worker `qixuan-boardgame` 版本 `bbd429f3-aef0-40d5-8fcf-78084d754aba`，2027-01-01 04:56 UTC 生效。上一个版本是同一天早些时候的 `e3b02766-84c1-4913-aadb-1c8db0e422fc`，回退用 `wrangler rollback --name qixuan-boardgame`。
- 上传 10 个新的或改动的静态文件，119 个不变，Worker 压缩后 857 KiB，启动 7 毫秒。路由、数据库和其他设置没有改，没有迁移，原有房间保留。
- 只改了界面，规则、接口和存档没有变，所以回退到上一个版本不影响任何房间，只是卡坦岛牌桌变回原样。
- Sites 原站没有发布。
- 验证范围见 [TESTING](TESTING.md) 的同日条目。

### 2027-01-01：界面整理第一、第二小步

- 源码：main `e41e1f0`（PR #66 的合并提交），文件树 `e08f494`，和通过 CI 的分支头相同。从这个提交的干净检出运行发布脚本。这次发布同时带上了此前合并但没有发布的 PR #57 到 #65（仓库整理、界面审计、共用顶栏和入口页）。
- Worker `qixuan-boardgame` 版本 `e3b02766-84c1-4913-aadb-1c8db0e422fc`，2027-01-01 01:45 UTC 生效。上一个版本是 `37f51de2-8bd4-451e-8d9a-c3220ea028ea`，回退用 `wrangler rollback --name qixuan-boardgame`。
- 上传 129 个静态文件（26 个新文件，103 个不变），Worker 压缩后 858 KiB，启动 8 毫秒。路由、数据库和其他设置没有改，没有迁移，原有房间保留。
- 只改了界面，规则、接口和存档没有变，所以回退到上一个版本不影响任何房间，只是界面变回原样。
- Sites 原站没有发布。
- 验证范围见 [TESTING](TESTING.md) 的同日条目。

### 2026-12-31：ISLE 双人版第二阶段（真人对 AI）

- 源码：main `9d34585`（PR #55 的合并提交），文件树 `f2c3a3f`，和通过 CI 的分支头 `6466637` 相同。从这个提交的干净检出运行发布脚本。
- Worker `qixuan-boardgame` 版本 `37f51de2-8bd4-451e-8d9a-c3220ea028ea`，2026-12-31 06:27 UTC 生效。上一个版本是同一天早些时候的 `0d660dac-91eb-4e67-a6d0-c408e622ed5f`（只有真人对真人的双人版），回退用 `wrangler rollback --name qixuan-boardgame`。
- 上传 129 个静态文件（11 个新文件，118 个不变），Worker 压缩后 859 KiB，启动 23 毫秒。路由、数据库和其他设置没有改，没有迁移，原有房间保留。
- 回退到上一个版本后，双人房间不能再添加 AI；已经开局的“真人对 AI”双人房间里，AI 不认识两个新步骤，轮到它替中立方建造或还牌时会停住（开了计时的靠超时默认动作继续）。真人对真人的双人房间和其他人数的房间不受影响。
- Sites 原站没有发布，它上面没有双人版。
- 验证范围见 [TESTING](TESTING.md) 的同日条目。

### 2026-12-31：ISLE 双人版第一阶段

- 源码：main `4926c37`（PR #54 的合并提交），文件树 `d17f745`，和通过 CI 的分支头 `5645486` 相同。从这个提交的干净检出运行发布脚本。
- Worker `qixuan-boardgame` 版本 `0d660dac-91eb-4e67-a6d0-c408e622ed5f`，2026-12-31 04:30 UTC 生效。上一个版本是 `74c051ff-541c-4e08-9c16-f22f11a9e4e3`，回退用 `wrangler rollback --name qixuan-boardgame`。
- 上传 129 个静态文件（21 个新文件，108 个不变），Worker 压缩后 857 KiB，启动 14 毫秒。路由、数据库和其他设置没有改，没有迁移，原有房间保留。
- 回退到上一个版本后，旧代码不认识双人房间：新的 2 人房间建不出来；已经开局的双人房间只掷一次骰子，而且掷到中立村庄旁边的点数时会报错，这些房间实际上打不下去。其他人数的房间不受影响。回退前先确认没有进行中的双人局，回退时不要清房。
- Sites 原站这次没有发布，它上面还没有双人版。
- 验证范围见 [TESTING](TESTING.md) 的同日条目。

### 2026-12-27：首次上线

- 源码：分支 `george/qixuanchu-host`，应用构建自提交 `031a85c`（基于 main `22ef155`，即 PR #50 和 #51 合并后）。第一次发布用了两条路由，发现邀请链接不匹配后改为一条通配路由重新发布同一份构建；改路由的脚本提交是 `6944ae4`。
- Worker `qixuan-boardgame`，当前版本 `74c051ff-541c-4e08-9c16-f22f11a9e4e3`（第一次发布是 `1af588ad-be34-439b-bc08-e02567cd82cb`）。D1 `qixuan-boardgame`（ENAM），ID 见 `scripts/deploy/qixuanchu.json`。
- 上传 129 个静态文件，Worker 压缩后 838 KiB。
- 分支经 PR #52 在 2026-12-28（UTC）合并进 main，合并提交 `1d74a65`，文件树与分支头 `172b276` 相同。合并后没有重新发布，线上仍是上面的 Worker 版本。
- 验证范围见 [TESTING](TESTING.md) 的同日条目。
