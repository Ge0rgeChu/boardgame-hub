# 发布与回退

## 两个远端的职责

GitHub `Ge0rgeChu/boardgame-hub` 是维护入口，main 保存审阅后的源码。线上网站仍托管在 Sites，项目配置在 `.openai/hosting.json`，D1 的逻辑绑定是 DB。GitHub Actions 只检查代码，不发布网站。

首次迁移时本地保留 Sites 的 origin，另加 github 远端。新克隆通常把 GitHub 命名为 origin，因此操作前运行 `git remote -v`，不要只凭远端名字判断目的地。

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
