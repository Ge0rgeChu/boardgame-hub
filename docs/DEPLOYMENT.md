# 发布与回退

## 2026-11-04：全站流畅度与首屏加载（Sites v48）

- 平台于00:48:18 EST（05:48:18 UTC）返回`succeeded`。原网址 https://isle-friends-table.q-chu.chatgpt.site ，version `appgprj_6ab34b72a1548191ac91622a58183484~appgver_5e346c5574388191b6a262a2ab9e877a`，deployment `appgdep_6aeac71942d08191863c4e25e953bac0`。
- 来源是开放且未合并的PR #45功能提交`03acb226f6376e423dcde331213858d8d8359517`，不是main。精确提交的Checks `41780620387`、浏览器 `41780620364`、字体契约 `41780620427`全部SUCCESS；保留源分支。后续发布记录只维护文档，不重复部署。
- 独立Sites源码`b27aac34af90abfa73d7aef081f68f267f925dca`，完整tree`b8d4354a885d549bd907eea88c049424bc6187af`与受检GitHub提交一致。官方helper执行剩余构建、提交/推送和打包；没有把源CI的656项测试说成发布副本重跑。两端Git历史分别保留，没有force push。
- 原project_id、public audience（access revision2）、`DB`绑定、r2=null及环境修订0保持。未改引擎/API、SQL或房间保存格式，未初始化/清空/重建数据库、未读取或编辑真实玩家旧房。四游戏、v47航海家独立课程及三国杀v1/v2、v5/v6规则兼容继续保留。
- 内容：返回前台/网络恢复的单飞读取、离线误报探测、局部倒计时与手牌布局测量、原画响应式副本、同字形字体分片，以及ISLE与Firefox三国杀窄屏修复。原图、四个原字体文件、字重、字形覆盖和OFL保留；实际研究/测试与范围见PLAY_COMFORT/TESTING。
- 原站五HTML入口200；29个JS/CSS、8个WOFF2及9个原画显示副本，共46项逐字节SHA256匹配发布构建，`outputs/responsiveness-v48-assets.{log,json}`。生产浏览器验收另列在TESTING，不把本地完整对局冒充生产实战。
- 生产Chrome/Firefox `font-entries-3539f65c`共24组公共入口通过实际字体覆盖/下载、无横溢、页面错误和资源失败；Chrome首屏字体128,020B、Firefox214,676B，入ISLE后再加载其余字符。生产大厅及Firefox手机三国杀截图已查看。游戏API写入0、未创建/读取玩家房间；平台自身26次安全验证POST独立记录，未绕过。所有自建浏览器静音并关闭。
- 包`sites-release/outputs/hub-responsiveness-v48-fonts.tar.gz`：本地压缩SHA256 `79944137d9b99f0260f97ad5ae03038fc228a068e697be6eb4f7da23bdd09162`；平台tar hash `f1257cf7b6425e0d035901143b383bee2e4cafc8f68d962373a63dcbde82a38e`，201文件。`outputs/dist-before-v48`保留实际v47构建；较早`hub-responsiveness-v48.tar.gz`/Sites源`16704be`只是未保存/未部署的中间准备，不是线上版本或回退目标。
- 回退点为v47：`appgprj_6ab34b72a1548191ac91622a58183484~appgver_42a394b303ec8191a4e7527b8119980d`，源码`364d2c304eed2b3784dce1efa69b550f9edb6e75`。本批未改变数据格式，v47仍理解现有房间；不要清房、降级v2/v6或退回不兼容的v45后端。未实际执行回退，回退也不撤销已经完成的玩家操作。

## 两个远端的职责

GitHub `Ge0rgeChu/boardgame-hub` 是维护入口，main 保存审阅后的源码。线上网站仍托管在 Sites，项目配置在 `.openai/hosting.json`，D1 的逻辑绑定是 DB。GitHub Actions 只检查代码，不发布网站。

首次迁移时本地保留 Sites 的 origin，另加 github 远端。新克隆通常把 GitHub 命名为 origin，因此操作前运行 `git remote -v`，不要只凭远端名字判断目的地。

## 第二个入口：qixuanchu.com/boardgame

2026-12-27 起，同一份源码另外发布在自己 Cloudflare 账号下的 Worker 上，地址 https://qixuanchu.com/boardgame ，有自己的 D1 数据库和房间，和 Sites 原站互不影响。构建方式、发布脚本、回退和限制见 [CLOUDFLARE_HOSTING](CLOUDFLARE_HOSTING.md)。本文其余部分只讲 Sites。

## 发布流程

1. 在功能分支开发并提交 PR；检查通过、审阅并合并后记下完整 commit SHA。
2. 从该提交构建，在本地通过 [验收](TESTING.md)。涉及 SQL 时先验证旧数据库升级并准备数据备份。
3. 使用有权限的 Sites 发布流程发布到现有项目；在 Codex 中使用 Sites hosting 技能。不要重新建站替代原站，也不要用占位 D1 ID 直接执行 wrangler deploy。
4. 检查发布成功状态，再检查线上静态资源、三款游戏入口和独立浏览器开房/入房。不能仅凭构建成功声称上线。
5. 在本文件的发布记录新增日期、源码 SHA、Sites 版本、验证范围；同步 CHANGELOG 和 STATUS。

本仓库不含发布凭证。更换主机或全自动发布属于后续基础设施工作，需要另行配置真实数据库、迁移和授权。

## 回退

保留上一可用源码 SHA 和 Sites 版本。优先用托管平台支持的上一版本恢复；若不可用，从已知良好 SHA 重新构建发布。数据库独立于代码，回退前检查新版写入的数据是否可被旧引擎读取。不可为回退删除 rooms 表或覆盖玩家存档。破坏性迁移必须单独备份和验证恢复流程。

## 已确认发布基线

| 日期 | 源码 | 版本 | 内容 |
| --- | --- | --- | --- |
| 2026-10-02 | f36b7e1916a2c8540f20bfe8575efcd444551082 | Sites v29 | 阿瓦隆八角色面部差异插画 |

本次 GitHub 整理只增加维护设施和文档，没有发布新的网站版本。具体 Site version ID：`appgprj_6ab34b72a1548191ac91622a58183484~appgver_d80c2dcb9f0c81919c63573447c39a7b`。

## 2026-10-03 发布：随机座次与阿瓦隆发言

- 发布时间：2026-10-03 21:00 EDT（2026-10-04 01:00 UTC）。
- GitHub PR #1 合并源码 SHA：`4ee4098065f8c0192fae1d1875e9797ad41694d2`。
- Sites 推送源码 SHA：`16eb0cf8f42fdd9970b2e01c53c1d3e9777d6416`；因私有 GitHub 无直接 Git 凭证，经授权接口恢复源码，完整 Git tree 与合并提交一致：`203ad1b6c1b26dca450d0dcfde9a65f18f24ceb2`。
- Sites v30：`appgprj_6ab34b72a1548191ac91622a58183484~appgver_2ef72f4948c48191abe09a194813daed`。
- Deployment：`appgdep_6ac1a52069b88191b5446e134c1b4396`，平台状态 `succeeded`，原网址与 public audience 保持不变。
- 当前环境重新通过 TypeScript、七组规则套件（167 项）及 production build；无数据库结构变更。
- 线上 17 个 JS/CSS/图片/字体资源逐字节匹配构建；三游戏独立 cookie HTTP 开房、入房、房主同步与重连通过。真实浏览器三游戏入口与开房通过。
- 仅剩验收：当前浏览器工具的多个标签共享同一 isle_guest cookie，无法执行两个隔离的真实浏览器开房/入房检查。独立 cookie HTTP 会话验证已通过，不能替代这项浏览器验收。
- 回退基线仍为 Sites v29 / `f36b7e1916a2c8540f20bfe8575efcd444551082`，保留房间数据库。

### 同日接手续验

- 接手时 PR #1 已合并、v30 已成功发布；重新核对原 deployment 的 `succeeded` 状态与源码 tree，一致后复用现有发布，没有重复部署。
- 在新的 Node 24 检出中实际重跑 typecheck、全部 167 项规则测试和生产构建，均通过；仍有已知客户端大 chunk 提醒。
- 原站点上使用按名称维护 cookie jar 的独立 HTTP 身份，新建六人测试房间，分别确认三游戏完整座次随机、相邻关系改变、房主及每位玩家身份保持正确。有限样本用于功能冒烟，不能证明随机分布。
- 六人阿瓦隆完成队长提名、六次发言交接和全员秘密投票；非当前发言者结束与提前投票均被拒绝，每次并发重复交接仅增加一次 revision，重新加入保持发言位置，最后进入公开票型阶段。
- 线上真实浏览器确认阿瓦隆第 3 个教学检查点展示完整发言顺序；点击结束发言后从本人交给下一位，按钮转为等待提示。此项是脚本教学 UI 验证，不替代隔离真人浏览器联机验收。
- 本轮仅通过正式 API 新建测试房间；未修改既有玩家房间、数据库结构或 DB 绑定。发布前后全部旧房间的数据逐项比对未执行。

## 2026-10-03 发布：阿瓦隆导航与视觉一致性

- 平台完成时间：2026-10-03 23:15 EDT（2026-10-04 03:15 UTC）。
- GitHub PR #4，merge commit：`ccb679e4fd16de35aaf3e9112fa8b7ab30007b84`；修复提交 `f34796fb0651f78cb42b5708b1031ed06fd735ca`，PR CI 通过。
- Sites 源码：`4cb7959be067232945c6ded1ad64bd745c26f266`。独立发布副本保留 Sites 历史，与 GitHub 合并提交的完整 tree 均为 `f51854e2d7b1c7e0c1f6cd9918f5bf7fd9b82e72`。
- Sites v31：`appgprj_6ab34b72a1548191ac91622a58183484~appgver_ce2eaab5dc408191a0454b2b09850cce`。
- Deployment：`appgdep_6ac1c4c0d4f0819192cd5ce5b664a8d3`，原生平台确认 `succeeded`。原网址、public audience、项目 ID 和 DB 绑定保留。
- 未修改 SQL、服务端规则或 rooms 数据格式，未迁移、重建或清空线上数据库；未逐间读取真实玩家房间。
- 本地类型检查、167 项规则测试、生产构建和 5／10 人 API 完整流程通过；真实浏览器验证对局中离开／恢复同座位同身份、大厅返回首页及手机投票。详见 TESTING。
- 上线后：真实浏览器创建独立测试房、复制带房间码的邀请及可见提示、确认离开返回首页通过；三款游戏六人独立 cookie HTTP 随机座次和身份映射通过，阿瓦隆完整发言交接、越权／提前投票拒绝、重复交接去重、重连和全员表决通过。
- 多个隔离真实浏览器的联机验收仍未执行；不把 HTTP 会话检查等同于多浏览器检查。
- 回退目标：Sites v30 / `16eb0cf8f42fdd9970b2e01c53c1d3e9777d6416`，继续保留同一 DB。
- Windows 打包使用 Git Bash 和 `TAR_OPTIONS=--force-local`，避免把盘符解释成远端主机；成功使用官方 workflow 打包并上传。

## 2026-10-04 发布：阿瓦隆版画桌面

- 完成时间：2026-10-04 00:01 EDT（04:01 UTC）。PR #6 已合并，GitHub `ddd5e79da0c004aba7219ac8f232a58ff754a56d`。
- Sites 源码 `44f59964b1017e632469c93a4b119bd42cd5c981`，与 GitHub 完整 tree 均为 `356919e79684c81a0c1f3ccb98905e134445eb6b`。
- Sites v32：`appgprj_6ab34b72a1548191ac91622a58183484~appgver_f06b8916601c8191858ac68f62ed67cb`。
- Deployment `appgdep_6ac1cf994610819180f038bb3e25b985`，平台确认 `succeeded`，原项目、网址、public audience 与 DB 绑定不变。
- 本地 typecheck/build、PR CI 的 typecheck/规则测试/build 通过；真实浏览器桌面及 390px 检查通过，选队确认和发言交接正常，手机操作仍位于座位前，无横向溢出。
- 本次只修改 Avalon 样式、装饰性标记与两个本地 SVG，保留原画及角色卡；没有服务端、数据库或房间数据变更。没有重跑生产多人完整对局，沿用 v31 的联机验证边界。
- 回退目标为 Sites v31 / `4cb7959be067232945c6ded1ad64bd745c26f266`，保留同一 DB。

## 2026-10-04 发布：浅纸背景、卡片排版与随机场景

- 完成时间：2026-10-04 00:29 EDT（04:29 UTC）。PR #8 已合并，GitHub `110ff258ac5f280975ec1e62bbe212e65db1fdd2`。
- Sites 源码 `0df8821e81ee71545fbd3bf375df0191dc7d4824`，与 GitHub 完整 tree 均为 `5149b1be1ff7aeaffa57f509e97d9dbf030849bd`。
- Sites v33：`appgprj_6ab34b72a1548191ac91622a58183484~appgver_2c309e3725f48191a6a62b46b1c5e722`。
- Deployment `appgdep_6ac1d61ad94481918a4b8f4fd4b6f76e`，原生平台确认 `succeeded`。原站、public audience 与 DB 绑定保留，无服务端规则、数据库结构或已有房间变更。
- 本地 typecheck、167 项规则测试、production build 和 PR CI 通过。1280px／390px 卡片检查、三游戏教程与手册抽查通过；检查范围见 TESTING，不代表所有设备与所有对局状态。
- 本地随机选到卡坦奇迹后创建测试房，房间保留该场景及奇迹竞赛目标，退出通过。上线后真实浏览器确认阿瓦隆教学棋桌浅纸背景、随机选中群岛，以及全部九张场景卡片的内容高度没有越过边框。
- 本次没有执行生产多人完整对局，也未读取或修改真实玩家房间；保留此前联机验收边界。
- 回退目标：Sites v32 / `44f59964b1017e632469c93a4b119bd42cd5c981`，保留同一 DB。v32 的绿色背景已被当前浅纸方案替代。

## 2026-10-04 发布：三国杀 11 将五人测试版

- 完成时间：2026-10-04 22:37 EDT（2026-10-05 02:37 UTC）。原网址 https://isle-friends-table.q-chu.chatgpt.site ，新增 /sanguosha 入口。
- 用户明确确认后依次以 merge commit 合并 PR #14、#15、#16，保留源分支。合并 SHA 分别为 6c314adf5bce2bd3f088ea4486d0b62830ed576b、a2fd17a026c9d07cc8bfdc0f7c986735c0154e37、d6f4f2d140b11cebe23eb5b106794cd5b4b8f2c4。本地 main 已同步。
- 最终 main CI run 37255824937 成功（typecheck、287 项测试、build）；本次再次执行生产 build 成功。此前本地两个完整 HTTP 对局与五个隔离浏览器验证已通过，不等同于生产完整对局。
- Sites 源码 65cd33fbda477492979cb391acb2886a16325afb；与 GitHub main 完整 tree 相同：a69e53af8da5ea320f77357930e629133bffdd55。
- Sites v34：appgprj_6ab34b72a1548191ac91622a58183484~appgver_b37316e33ab48191b74eca0e84c8e1d0。
- Deployment appgdep_6ac30d623a1c81919fb2abb8776ea22e，平台确认 succeeded。原项目、public audience、网址、DB 绑定保留，没有数据库迁移、清空或重建；未逐间读取真实玩家房间。
- 生产独立 cookie 五人检查通过：创建/加入、准备、主公先选与其他玩家私有候选、手牌投影、重连身份/手牌一致、重复动作仅推进一次、过期请求拒绝。真实浏览器创建新测试房并确认退出返回入口通过。
- 三款原游戏各六人新测试房的随机座次、身份与房主映射通过；阿瓦隆完整发言交接、越权/提前投票拒绝、重复交接去重、重连与全员表决通过。
- 仅操作新建发布核验房间；本次未执行生产完整三国杀对局、五个生产隔离浏览器联机或所有技能的生产逐项检查。11/25 将已开放，剩余14将、真实教程、机器人及掉线代答未实施。
- 回退基线：Sites v33 / 0df8821e81ee71545fbd3bf375df0191dc7d4824，继续保留同一 DB。回退后新三国杀房间记录仍保留，但 v33 不提供其入口/API。

## 2026-10-04 发布：13 将可玩测试版

- 完成时间：2026-10-04 23:27 EDT（2026-10-05 03:27 UTC）。原网址及 /sanguosha 入口保留，五位真人可进行身份局。
- 本次按用户请求直接发布已通过 CI 的功能分支 b84dd524df111cea262ec83e30a38e0716135785（PR #19，包含 #18 马超）；GitHub PR #17、#18、#19 仍待合并，main 不是本次发布来源。
- Sites source：4c8bce2fbdc418db1d0506023e209afe9b0ddc12；完整 tree 与 GitHub 功能分支一致：e55462e2b438bc31467c6c143e3def470b98dab5。
- Sites v35：appgprj_6ab34b72a1548191ac91622a58183484~appgver_f8dce10e7e9c81919750fff8ced19260。Deployment appgdep_6ac31933fb0881918fb3606186455d62，平台状态 succeeded。
- 保留原 public audience、项目和 DB 绑定；没有 SQL 迁移、数据库重建或已有玩家房间编辑。v5 规则状态保持兼容。
- 新增马超与夏侯惇，当前13/25将。功能分支 CI37259093944成功；此前315项测试、两场本地完整HTTP对局、马超/刚烈真实浏览器路径通过。本次重新构建成功，并通过生产新房间五个独立cookie会话的选将、私有手牌、重连、重复请求去重和过期请求拒绝；没有在生产重跑完整对局或所有技能。
- 仍需五位真人，没有机器人、超时/掉线代答、真实实战教程及剩余12将。
- 原三款游戏未修改。本次未重复阿瓦隆发言回归，最近生产回归在v34。
- 回退参考：v34 / 65cd33fbda477492979cb391acb2886a16325afb。v34不认识新增马超/夏侯惇状态，已有13将房间不能直接保证可继续；若需回退，应先处理新版活跃房间，不能清空DB。

## 2026-10-09 发布：阿瓦隆选队前发言

- 完成时间：2026-10-09 01:07 EDT（05:07 UTC）。Sites v36 原生发布状态 succeeded，原 public 网址及 DB 绑定保持不变。
- PR #20 修复提交 dd8e515335b7f6c9b9243af2a22f1531629d1712，CI37884441271通过。为保留线上13将，在v35源码b84dd52上应用同一修复，组合分支 george/avalon-v36-release 的发布提交为65752d0547c57716917f4ed56d5d6f3122c2babe。#20/#18/#19 未合并，main不是本次发布来源。
- Sites source a29ae85a14c83c9ecd74382dac4edb3124652053；完整tree与组合分支一致：45dd95e0252dc09171612e8956e6d7d3b6deee0e。
- Version appgprj_6ab34b72a1548191ac91622a58183484~appgver_ed4ee9173bc881918c51be30d48d41b9；deployment appgdep_6ac8768aacc88191a490e9be06f027d0。
- 新房间与重赛：轮流发言 -> 队长选队 -> 再讨论队伍 -> 全员秘密投票。否决后/下一任务也先发言。旧房间缺少discussionBeforeTeam标记时保留原流程，无迁移或已有房间编辑。顺序发言是网站桌规，官方允许选队前后讨论。
- 本次组合源码重新通过typecheck、317项规则测试和build。此前同一Avalon修复已通过本地5/10人HTTP完整流程、越权/去重/重连和390/1280px真实浏览器教学检查。发布后确认平台成功；本次没有生产房间/浏览器完整对局验证。
- 回退参考v35/4c8bce2，但v35不认识新team-discussion阶段；有v36阿瓦隆活跃房间时不可直接保证旧代码能续局。回退须先评估新房间状态，不能清空数据库。

## 2026-10-10 发布：阿瓦隆选队后直接投票

- Sites v37 于 00:07 EDT（04:07 UTC）发布成功，原站 public audience、DB 和13将三国杀保留，无迁移或原房间编辑。
- GitHub发布源码23fb676165840bce4f193f95de32be96b9587c8f，PR#21基于v36组合发布分支，未合并。Sites源码dbd811baaaeb3017447d9195ee53f729489524d8；相同tree279cc01fa91cd154f181d6e0db800a75ab50cadb。
- Version appgprj_6ab34b72a1548191ac91622a58183484~appgver_4dc8d764e08481919c7b0d30802c4e8e；deployment appgdep_6ac9b9dfa21881919b2ee1c4e167136c，平台succeeded。
- 有选队前讨论的房间，提名后直接vote；已处于discussion的房间先完成当前轮，随后正常继续。更早无选队前讨论的旧房间保留原流程至重赛。
- 新鲜typecheck、318项测试、build通过；本地5/10人HTTP完整任务/刺杀与权限/去重/重连通过，浏览器提名确认直接显示投票、无发言面板，390px无溢出。本次无生产对局测试。
- 教学删去第二轮发言两章，旧进度映射至23章版本。回退v36保留同一DB，可恢复旧双轮流程。


## 2026-10-23 发布：经典25将五人身份局（Sites v38）

- 发布时间：2026-10-23 19:26:52 EDT（23:26:52 UTC），平台 `succeeded`。
- GitHub main发布基线：`30072c7bc08c071c0d8cb2252a3788d23543a9cb`（PR #26合并）；受检功能head `b79f1e2fd7532d2ea2128406f99a1c1a4d57fdcc`。PR CI `40039491415` 与main CI `40039673308`均SUCCESS。
- Sites源码：`6ecd1504c60a7944d673f5128afbf52e03073809`；完整文件树与上述GitHub源码相同：`419963cf7f13e7cb21a5a216e5a80b847a6a6c89`。保留Sites自身历史，没有覆盖成GitHub历史。
- Sites v38：`appgprj_6ab34b72a1548191ac91622a58183484~appgver_d860929ef6e881918b2b5cf55825f783`。
- Deployment：`appgdep_6adbed32bee88191b5b6ecd3dbc53621`。原公开网址 [三国杀](https://isle-friends-table.q-chu.chatgpt.site/sanguosha)，同一项目、public audience、`DB`绑定及环境修订0。
- 本批先审查并合并历史PR #3/#17/#18/#19/#20/#21，保留源分支和已上线13将/阿瓦隆直接投票；修复刚烈导致用牌者阵亡后跳过群体剩余目标的问题。随后分批合并 #22–#26，补齐经典25将和新开局五/三候选；旧存档与候选继续使用，无SQL迁移或房间清理。
- 发布前类型检查、485项测试、production build通过；10局覆盖全部25将的投影/序列化完整对局及两局HTTP完整对局通过。五隔离浏览器验证选将、私有手牌、刷新恢复；390px真实UI验证观星、奸雄、仁德和武圣援助等路径。详见TESTING。
- 本次生产新测试房：五个独立cookie选将（主公五候选、其他各三候选）、私有手牌/身份、重连、重复请求只执行一次和旧修订拒绝通过；真实浏览器首页显示25将。三款旧游戏六席随机座次/身份/房主保持通过；阿瓦隆六人发言交接、越权/提前提名/提前投票拒绝、重复交接、重连、选队后直接投票通过。
- 未在生产运行完整三国杀对局，也未执行五个真实浏览器从开局到胜负；完整对局证据来自本地核心与HTTP，生产检查只使用新建测试房，没有操作原玩家房间。无原房间逐一前后比较。
- 发布包：`sites-release/outputs/sanguosha-v38.tar.gz`，平台归档SHA256 `7114cbd0a4e963331c1ec110c4e6dfa9a5dc50739ce9d63656e4fcea468e784c`；旧构建保留 `outputs/dist-before-v38`（均本地忽略，不提交凭证）。
- 范围仍为五位真人，没有机器人、超时/掉线代答、观战或完整实战教程。回退v37前必须评估新25将及其待响应状态；v37不理解新增技能状态，不能承诺这些对局可直接回退续玩，更不能为回退清理数据库。


## 2026-10-26 发布：回应时限、统一外观与加载优化（Sites v39）

- PR #28经独立后端、界面及保留性复核后，以merge commit `34c64f4a9c88ec38df59f7a55544b68edc763f9a` 合并，源分支保留。最终功能head `ba4c98dcdc385b6e0cb1a7d2861b71df5a7c72e0`；PR CI `40444416125` 和main CI `40445461933` 均SUCCESS。
- Sites源码 `3f5f082c9cfcd8b16fa778c07a8096ff21a02eba` 与上述GitHub源码完整tree一致：`7fb6dadf43f49e62c76667288cc6cd1394443147`，保留各自Git历史。
- v39：`appgprj_6ab34b72a1548191ac91622a58183484~appgver_0814f05e3b0481918c8bb47e84e36afb`；Deployment `appgdep_6ae01d360afc81918394a7c0e9ec7417`，于2026-10-26 23:40:47 EDT（2026-10-27 03:40:47 UTC）返回`succeeded`。
- 复用原公开网址 [棋牌室](https://isle-friends-table.q-chu.chatgpt.site/) 和同一项目/DB绑定，环境修订0；没有SQL迁移、原房间重写或清理。旧三国杀房间缺省不限时；等待房间可由房主选择0/30/60/90秒，出牌阶段加倍，超时只作保守默认选择。
- 发布内容包括四游戏外框、按需加载、武将WebP副本、轮询超时/隐藏标签退避、字体补字、格式检查和未用组件删除。原PNG、来源哈希及旧规则保留；补修320px页眉裁切并同步字体清单。
- 本地495项测试（325三国杀＋170既有游戏）、类型检查和最终构建通过；Windows CRLF检出用`npm run format:check -- --end-of-line auto`通过，CI对LF源码运行原始format:check通过。两场三国杀HTTP完整对局103/87步、阿瓦隆5/10人三任务和刺杀、旧三游戏六席回归通过。
- 五个隔离浏览器真实等待30/30秒自动选将、60秒出牌及30秒弃牌，确认轮转、等待者回首页后的其他玩家补交、私有手牌和手机恢复。四入口320/390/625/1280px无横向溢出；三款旧游戏教学棋桌320/390px页眉、导航/手册正常。ISLE极窄headed浏览器的既有7px玩家卡片溢出不属于本PR改动。
- 生产新房检查通过：默认不限时、五候选/三候选、隐私、重连、请求去重及旧修订拒绝；新计时房真实30秒到期，两个同ID并发请求只执行一次、不同ID旧修订返回409，随后手动选将进入60秒出牌阶段。旧三游戏六席座次及阿瓦隆发言→选队→直接投票通过。初次计时验收脚本未保留平台返回的多条cookie，修正测试cookie jar后通过；未改生产应用。
- 未在生产完成整场三国杀或重复60/30秒出牌/弃牌到期，这些完整流程证据来自本地；生产检查只使用新建测试房，没有原房间逐一前后比较。
- 发布归档`sites-release/outputs/hub-polish-v39.tar.gz`，平台SHA256 `2f9aff8c228d9b1546191f6e0a2de98ec7d13153477dec8e5077cf24c68f004b`。旧构建保留`outputs/dist-before-v39`，凭证未写入文件。
- 回退v38前应确认是否已有开启计时的新房；v38会忽略计时字段，无法继续提供超时代答。不得为回退清空数据库或擅自重置对局。

## 2026-10-27 发布：三国杀实体牌桌（Sites v40）

- PR #30以merge commit `9debc4fb9e771c22206f943ee100fc59ba42f2e1` 合并，源分支保留；功能head `73d43fe0973b341ca0fb877c9e33604d438c4e94`。PR CI `40450739932`、main CI `40452015466`均SUCCESS。
- Sites源码 `a3a6a46ac45b195347416a42229835eb5bfaedf1`，完整tree与GitHub合并源码相同：`bd712f91b02a545192e174b4e6df5d9dcd73d696`，保留各自历史。
- Version `appgprj_6ab34b72a1548191ac91622a58183484~appgver_3d2185715fa48191a7ec7fbece432d38`；Deployment `appgdep_6ae02eb6fa388191807a1b4634be7ae2` 于00:55:26 EDT（04:55:26 UTC）返回`succeeded`。
- 原网址、public audience、项目ID、DB绑定及环境修订0保持不变。改动仅涉及界面与文档，无规则/API/SQL/存档格式变更，没有迁移、重建或清空DB，也没有编辑真实玩家房间。
- 原版武将与卡牌采用上方对手席、中央公开牌区、下方个人手牌垫；手牌叠放、目标序号、体力/响应标记及手机横滑/确认保留。初次发布副本缺少vinext依赖，正式安装器恢复依赖后构建打包成功，未改源码补救。
- 本地495项测试、类型/格式与最终构建通过；两场本地HTTP完整对局和浏览器交互验收见TESTING。生产28个JS/CSS资源逐字节匹配发布构建；新房五独立cookie会话的默认不限时、五/三候选、私有手牌、重连、并发去重和旧修订拒绝通过。
- 生产真实Chromium主页面＋四隔离请求会话进入新测试房，确认五席新牌桌、自己的手牌、其他人手牌不可见及390px无整页溢出；1280/390px截图已检查。旧三游戏六席身份/座次及阿瓦隆发言、越权/提前投票拒绝、重复交接、重连、选队后直接投票通过。
- 未执行生产完整三国杀对局、五个浏览器页面同时操作，或所有旧房间逐一前后比较；生产检查仅新建验收房。后续动画改进属于独立未发布分支，不在v40中。
- 发布归档 `sites-release/outputs/card-table-v40.tar.gz`，本地压缩包SHA256 `e868c8686f01cc90c5777b0315506f074d753b1411d7467a9267be10eea7a6df`；平台归档content hash `b2a75ab04d8296445685fb11e17e5658c38677f621e009ab83c15106c8fc8557`。旧构建保留 `outputs/dist-before-v40`。
- 回退基线Sites v39 / `3f5f082c9cfcd8b16fa778c07a8096ff21a02eba`，沿用同一DB；本批没有新增保存字段。

## 2026-10-27 发布：经典版五人身份局名称（Sites v41）

- PR #32合并为 `0534cd34f90ec2ac2277e71745abe11619bf34b1`，保留源分支并同步本地main。受检head `e56bd5fb5e915b2facdbfe6c256ad713c3e7a9a7`，PR CI `40454459344`通过格式/类型/495项测试/build；main CI `40454652316`同样SUCCESS。
- Sites源码 `a88957e3196eeb31a83b58efc3986d5c88f32ac0`，与合并源码完整tree相同：`0dc3af7a981a19cb16bc0fff82a1e3ef367118c2`；保留两边各自历史。
- Version `appgprj_6ab34b72a1548191ac91622a58183484~appgver_e103b87da95881918dec014841419617`；Deployment `appgdep_6ae034990be48191b7824d43ff309c27` 于01:20:31 EDT（05:20:31 UTC）返回`succeeded`。
- 原网址、public audience、项目ID、DB绑定和环境修订0保持不变。仅改变大厅说明、入口无障碍名称、版本标签、进入按钮及页面标题；没有规则/API/SQL/存档变更、数据库迁移、清空或旧房间编辑。
- 本地类型/格式检查和生产构建通过；真实Chromium在1280/390/320px均无整页横向溢出，大厅无旧“测试版”字样，进入三国杀后的标题为“三国杀 · 经典版 · 五人身份局 · 棋牌室”，截图已检查。没有增加与文案镜像的单元测试。
- 线上重复文案、入口与三种宽度检查通过；28个JS/CSS逐字节匹配发布构建。仅创建命名的新验收房，实际开房和确认退出返回入口通过。没有重跑生产完整对局、全部技能或旧房间逐一前后比对。
- “经典版”是面向玩家的产品名称，不扩大五人/经典25将范围，也不代表生产完整对局验收已经完成。历史开发记录保留当时“测试版”名称。
- PR #31动画增强未合并、未发布，v40已上线的实体牌桌继续保留。本批补入先前已验证的v40发布文档，未引入动画源码。
- 发布归档 `sites-release/outputs/classic-label-v41.tar.gz`；本地SHA256 `a347e50120760e78c3888da96bd875e37f834a7ba488c4cde78a2aef3bedb64a`，平台content hash `e7a5d135866587170521860042ef0613d6261646a11a26fa824fd27dfc74606b`；旧构建保留 `outputs/dist-before-v41`。
- 回退基线Sites v40 / `a3a6a46ac45b195347416a42229835eb5bfaedf1`，继续使用同一DB。本批没有新增保存字段。

## 2026-10-28 发布：三国杀人数与独立玩法（Sites v46）

- PR #41在最终head `3b278eab4a167fbd0c0386c3ef5ed783f1e72e31`通过后正常merge为`651395980d57cb170839d49f552e528401545a48`；源分支保留，本地main已拉取。PR Checks `40780950909`、Linux Chrome `40780950904`和合并后main Checks `40781469550`均SUCCESS。
- Sites源码`39c724cf31b0d3c48c26572b814961897834ecfa`，完整文件树与GitHub合并源码一致：`0f42dda289adeff196713952986c1ec0e309e8a3`。发布由官方source workflow检查、构建、提交、推送及打包，保留Sites自身历史。
- Version `appgprj_6ab34b72a1548191ac91622a58183484~appgver_a1fc4e1f94b081918c4a057eb7b85d0a`；Deployment `appgdep_6ae279e527d881919c1bf1c098223833`于18:40:46 EDT（22:40:46 UTC）原生返回`succeeded`。原网址 https://isle-friends-table.q-chu.chatgpt.site、项目、public audience、DB绑定及环境修订0保留。
- 开放4–10人身份局、6/8人双内奸及2011三将1v1、2024面杀斗地主、经典2v2（2024选将）、2011主帅3v3。各模式独立处理候选、阵营、行动、换将及胜负；仍沿用经典25将、标准牌、原画和浅纸桌面。规则版本、来源强度与数字实现约定见sanguosha/MODES，不冒充全部扩展或官方全客户端。
- 默认旧五人room v1 / engine v5继续兼容；新配置room v2、独立模式engine v6明确阻止旧程序误写。真正v45引擎的23组身份保存续接对照通过，其中修复闭月暂停时持久化新任务的问题。没有SQL迁移、数据库清空、房间重建或真实玩家旧房编辑。只有2v2的独立teamHand白名单授权查看队友牌，其他模式不共享。
- 发布副本重新通过类型、全部633项测试（463三国杀＋170其他）、格式及官方production build。26场新增完整规则对局逐步校验恢复、隐私及牌守恒；本地13配置连续HTTP完成5809次动作，最终两套Chrome门禁通过，精确范围与曾中断的本地调试器限制见TESTING。
- 生产HTTP仅新建六个命名验收房：身份4/10及四独立模式全部通过，37次准备操作、11次游戏操作（6次真实用牌/技能），含实际3v3行动交接、先发四张后选择首动、暗将隐私、2v2队友牌逐张比对、显式恢复及204。大厅和四游戏入口200；28个JS/CSS及4个WOFF2逐字节匹配本次构建。不是生产完整对局或原房间逐一前后比对。
- 生产真实Chrome另建六个命名房，全部通过玩法创建、实际选将进入对局、显式恢复、1366/390px座位数和无整页横溢，无pageerror。3v3选择首动前能看本人四张，随后实际完成队伍行动交接；2v2打开队友牌面板并核对数量。线上3v3桌面和2v2手机截图已实际查看；证据`output/playwright/sgs-v46-production-c28d29eb/`。初次验收名称超过既有16字限制，修正忽略目录中的脚本名称后重跑成功，未改变应用验证。未运行线上完整对局、全部技能或其他浏览器品牌认证。
- 发布包`sites-release/outputs/sanguosha-player-modes-v46.tar.gz`，本地SHA256 `1d22a259a5d53be7cf96c59cc188cd18d15fe069c0f3f3f89028a9ed8f40b478`；平台tar hash `a004967bd6d9c46d66d7f005ca26656f191ec594756fb1f1d88156d8128e52f7`，186文件。旧构建保留`outputs/dist-before-v46`，无凭证入库。
- 前一版本v45归档已重新核实保留：`appgprj_6ab34b72a1548191ac91622a58183484~appgver_3ea95eb247908191bc4bfa1b0f95f2b5`，source `a725835cfb0db11825529d40920f5d6074e914f0`，tree `3788987c8e3330e7f5d90bc0b56206b3c3947a1e`。**完整回退v45会使新room v2 / engine v6房间不可操作**；应保留兼容后端、修复前端或向前修复，不能为回退清房、降级为身份规则或重写进行中对局。未实际执行回退。

## 2026-10-28 发布：航海家独立场景教程（Sites v47）

- PR #43在最终head`683b6ce417d71d5b4c85345c91097ad1a8a1ccdb`的Checks`40785260082`通过后正常merge为`616dd155baa37ea9799f0cc5b9dc388e47d3fc72`，源分支保留，本地main已拉取。合并后main Checks`40785489062`同样SUCCESS。
- Sites源码`364d2c304eed2b3784dce1efa69b550f9edb6e75`与上述GitHub合并源码的完整tree相同：`a7c1e57527d890ce20aba9c92e145d1499bf3147`。官方workflow在独立发布副本完成剩余build、提交/推送及归档，保留Sites自身历史。
- Version`appgprj_6ab34b72a1548191ac91622a58183484~appgver_42a394b303ec8191a4e7527b8119980d`；Deployment`appgdep_6ae2815c029081919d6dad4e414eaf98`于19:12:35 EDT（23:12:35 UTC）原生返回`succeeded`。原网址、项目、public audience、DB绑定及环境修订0保留。
- 九场景独立教程、可选航海入门、分课进度、短规则、对应场景开房预填与浅纸选择页上线。旧总进度保留，仅按所属课程映射；基础与5–6人教学保持原路径。没有规则引擎/API/SQL/房间存档变更、数据库迁移、清空或原玩家房间编辑。
- 源码通过类型、格式、646项测试和production build；最终head CI验证相同源码。新增13项课程回归覆盖连续/独立进入、JSON、资源与布匹守恒、隐私和终点。本地真实Chrome完整十课41次本人操作、22组桌面/手机入口布局及九个开房预填通过；海盗目标改为可正常鼠标点击的开阔海域，详见TESTING。发布副本只补跑剩余官方构建，没有把源CI结果冒充副本重跑测试。
- 线上五个HTML入口200，28个JS/CSS与4个字体逐字节匹配本次发布构建。发布包`sites-release/outputs/seafarers-tutorial-v47.tar.gz`，本地SHA256`fa6b6fde8ab7c4650c57fdc42ace795d3e6fbdad04cafa962600b3e98e05e005`；平台tar hash`4e9d1baf06d743e5c044fdaac45f0892801343b0b03dc96eb86c0663db19957e`，186文件。旧构建保留`outputs/dist-before-v47`。
- 生产真实Chrome另完整走通十课及41次本人操作，九个开房预填、分课继续/切换/重练、终点和键盘检查通过；1366/390共22组入口布局及原基础/配对教学入口通过，无pageerror。额外保存退出并真正reload后，迷雾第3步、新海岸第2步分别正确恢复，记录互不覆盖。线上浅纸首页与代表场景截图已查看，证据`sea-tutorial-92aa9685`和`sea-tutorial-899c11b9`。验收仅打开创建表单后关闭，API POST为0；没有线上SQL、原房间读写或联机对局验收，不把桌面完整操作称为手机全流程认证。
- 回退基线v46：`appgprj_6ab34b72a1548191ac91622a58183484~appgver_a1fc4e1f94b081918c4a057eb7b85d0a`，source`39c724cf31b0d3c48c26572b814961897834ecfa`，tree`0f42dda289adeff196713952986c1ec0e309e8a3`。本批仅教程/样式/字体更新，v46继续理解所有现有房间格式；新分课本地进度键保留，旧版不读取，不迁移或删除玩家进度。未实际执行回退，不撤销已经完成的线上动作。
