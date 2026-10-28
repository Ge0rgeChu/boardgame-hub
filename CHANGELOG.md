# 变更记录

## 2026-10-28 — Sites v42：三国杀牌桌动画

- 修复横滑手牌后使用过期坐标导致的跳动，滚动时只停止手牌动画，保留公开落牌与体力反馈。

- 已确认的收牌滑入、手牌补位和公开牌落桌，增加牌堆、体力变化与响应交接反馈。
- 首次恢复和重复同步不重播；减少动画偏好即时停止效果，手机滚动与尺寸变化保持正确位置。
- 动画只读取既有私有投影，不改变提交时机、规则、API或存档。


## 2026-10-27 — Sites v41：三国杀经典版名称

- 大厅入口、按钮、无障碍标签和页面标题统一为经典版五人身份局，去除面向玩家的“测试版”字样。
- 不改变游戏规则、房间格式或数据库；动画增强PR #31仍单独待审。

## 2026-10-27 — Sites v40：三国杀实体牌桌界面

- 原版武将席、公开出牌区与个人手牌垫分区，沿用浅纸背景与原有素材。
- 手牌叠放、悬停/选中抬起、目标序号、体力与响应标记；手机支持横滑与固定确认。
- 装备仍可作为技能材料，技能全文可展开；不改游戏规则、计时、API或保存状态。

## 2026-10-26 — Sites v39：回应时限、统一外观与加载优化

- 三国杀房主可设置回应时限，超时由服务端执行保守默认操作；旧房间保持不限时。
- 大厅按需加载各游戏，武将肖像改用 WebP；三国杀轮询加入超时与后台退避。
- 四个游戏共用页眉、边距与页脚，三国杀入口与控件对齐其他游戏；字体子集补齐缺字。
- 引入 Prettier 与格式检查，删除未使用的 shadcn 组件。
- 验收补修320px共享页眉换行和字体校验清单；原数据库、房间与其他游戏规则保留。

## 2026-10-23 — Sites v38：经典25将五人身份局

- 补齐经典25将、主公援助与判定/私有分牌等真实操作；新开局主公五选一，其余各三选一，旧候选保留。
- 合并历史待审PR并保留线上全部功能；修复刚烈源阵亡后的群体牌续接。原Site、DB、原画和其他游戏不变。
- 485项测试与构建通过；本地完整对局/隔离浏览器验收及生产新房冒烟通过。范围和回退限制见DEPLOYMENT。

## Unreleased — Complete classic 25-general pool

- Add Liu Bei Rende/Jijiang and Cao Cao Jianxiong/Hujia, with private serialized aid and damage-card acquisition choices.
- Deal classic five-choice lord and three-choice private candidates to other seats in new five-player matches; preserve saved candidate offers.

## Unreleased — Da Qiao, Diao Chan, and Zhuge Liang

- Add classic Guose/Liuli, Lijian/Biyue, and private Guanxing/Kongcheng with physical card identity and existing save compatibility.

## Unreleased — Lu Xun and Sun Shangxiang

- Add optional last-hand/equipment-loss decisions and classic Qianxun/Jieyin controls, preserving response and weapon resolution timing.

## Unreleased — Sima Yi, Guo Jia, and Zhen Ji

- Add serializable judgment replacement and acquisition, damage skill choices, private Yiji distribution, and Luoshen/Qingguo with real table controls.
- Preserve existing v5 rooms and all prior rules fixes.

## Unreleased — Huang Yueying and Zhou Yu

- Add classic Jizhi/Qicai and Yingzi/Fanjian with optional decisions, private projections, and real table controls.
- Keep the published room format, existing games, and original artwork.

早期“未发布”小节保留开发时的历史快照；实际发布状态以有日期的Sites记录和DEPLOYMENT为准。

## 2026-10-10 — Sites v37：选队后直接投票

- 保留选队前轮流发言，移除提名后的第二轮发言，更新教学和手册。现有数据库、房间与其他游戏保留。

## 2026-10-09 — Sites v36：阿瓦隆先发言再选队

- 新房间和重赛先轮流发言，再由队长选队，讨论队伍后投票；同步教学与手册，保留旧局流程。
- 原站十三将三国杀及数据库/房间保留；组合源码317项测试、类型检查和构建通过。详见DEPLOYMENT。

## 2026-10-04 — Sites v35：13 将五人可玩测试版

- 发布已通过 CI 的 PR #19 源码（包含 #18），增加经典马超与夏侯惇及其联机技能操作；PR 仍待合并。
- 保留原站点、DB、v5状态和原版贴图。五人身份局可玩，没有机器人/掉线代答，剩余12将待实现。
- 新房间的线上五人选将、隐私、重连和去重核验通过，详见 DEPLOYMENT。

## 2026-10-04 — Sites v34：三国杀五人联机测试版

## 未发布 — 夏侯惇刚烈

- 接入经典夏侯惇，五人选将池扩至 13 将；提供受伤后可选判定和伤害来源的弃两张手牌／受一点伤害选择。
- 救援后再发动，阵亡不触发，反伤正常结算奖惩与胜负；修复当前回合玩家被反伤杀死后的回合交接。
- 保留 v5 房间兼容、原版肖像和浅纸界面，无数据库迁移；未合并或发布。

## Unreleased — Avalon discussion before team selection

- Add a pre-selection speaking round before every new team, retaining discussion after nomination and secret voting.
- Preserve existing active-room flows; new rooms and rematches use the new order. Update the shared tutorial and manual. No deployment.

## 未发布 — 马超与旧房间兼容

- 接入经典马超的马术和可选铁骑，五人选将池扩至 12 将；沿用原版肖像与浅纸牌桌。
- 同步距离提示、目标判定、发动/放弃按钮和规则速查；覆盖防具、武器、虚拟杀、重试与重连。
- 保持线上 v5 状态和同一数据库兼容，无房间迁移；本批尚未合并或发布。

## Unreleased — Avalon discussion before team selection

- Add a pre-selection speaking round before every new team, retaining discussion after nomination and secret voting.
- Preserve existing active-room flows; new rooms and rematches use the new order. Update the shared tutorial and manual. No deployment.

## 未发布 — 三国杀五人联机测试版

- 将现有 11 将连接到真实五人身份局：房间、准备、私有选将、牌桌动作与技能响应、结算和重赛。
- 复用 cookie 身份及 rooms 存储，新增独立 S 前缀与 room 包装，保留 CAS/去重与私有投影；没有数据库迁移或旧房间转换。
- 浅纸牌桌沿用原版肖像/卡牌/身份图，提供取消、目标提示、手机确认、断线提示和显式恢复；大厅入口标注测试版。
- 原图鉴样板仍独立，未制作真实教程或新增武将。PR #14、#15、#16 已合并；发布与线上检查见 docs/DEPLOYMENT.md。

以下三国杀分批记录保留各阶段当时的实现与验证边界；其中“未发布”和待接入描述为历史状态，相关成果现已汇入 v34。

## 未发布 — 三国杀回合与摸牌技能

- 接入吕蒙克己、张辽突袭、许褚裸衣，核心技能进度达到 11/25 将。
- 增加判定后摸牌选择、可选跳过弃牌、本回合出牌阶段杀记录与裸衣伤害加成；复用装备及濒死结算。
- 状态升级为 turn-skills-v5；新增回合技能交互测试。剩余 14 将及真实多人牌桌待完成，未部署 Sites。

## 未发布 — 三国杀主动与救援技能

- 新增孙权制衡/救援、甘宁奇袭、黄盖苦肉、华佗急救/青囊，核心技能进度达到 8/25 将。
- 限次技能记录随回合重置；转换牌复用无懈和救援。苦肉失去体力后先完成濒死，再摸牌或交接回合，不产生击杀奖励。
- 状态升级为 active-skills-v4；新增技能交互与原子性测试。剩余 17 将及真实多人牌桌待完成，未部署 Sites。

## 未发布 — 三国杀首批四将技能

- 接入关羽武圣、张飞咆哮、赵云龙胆、吕布无双；核心初始化可指定已完成的四将，拒绝未完成或重复武将。
- 单牌转换保留花色/点数，消耗装备后重查距离；无双按两次独立响应处理八卦、龙胆、青龙与贯石。
- 规则状态升级为 card-skills-v3；新增逐将进度文档。剩余 21 将、在线选将和真实多人牌桌待完成，未部署 Sites。

## 未发布 — 三国杀七种武器

- 接入雌雄、青龙、丈八、贯石、方天、麒麟、寒冰的触发、费用和逐次选择，并继续原有响应/濒死结算。
- 虚拟杀保存颜色及实体子牌，修正仁王盾对无色杀的处理；规则状态升级为 weapons-v2，明确拒绝未发布的 v1 状态。
- 增加 20 项武器交互测试。武将技能、真实牌桌及多人 API 待接入；未发布 Sites，现有房间与数据库不变。

## 未发布 — 三国杀基础规则核心

- 固定 104 张标准牌与 4 张 EX 的花色/点数/独立 ID，支持默认 4–10 人身份配置、安全随机座次和发牌。
- 实现基础回合、基本牌、12 类锦囊、十种装备、无懈响应、判定、濒死救援、死亡奖惩与胜负。
- 增加原子动作、修订/请求去重、私有视图、牌区守恒及连续核心对局测试。
- 七种武器触发、武将技能、前端真实牌桌及多人 API 仍未接入；第一阶段预览保持原样，未发布 Sites。

## 未发布 — 三国杀经典标准版第一阶段

- 新增独立开发预览：25 将原画图鉴、32 种牌面、四身份及固定的本地操作样板。
- 支持势力/牌类筛选、搜索、详情、选牌、选目标、取消、确认、响应及重置。
- 保留原版数字资源与来源/哈希记录；尚未实现多人房间和完整规则，不进入现有大厅，不涉及 Sites 发布或数据库变化。

## 2026-10-04 — Sites v33：浅纸背景与航海家随机场景

- 阿瓦隆首页、等待房间、对局和教学统一浅色纸张背景，保留原画与细线装饰。
- 航海家场景卡片根据内容增高，按可用宽度排栏，修复说明文字越过边框。
- 增加“随机选一个场景”，从航海家九场景等概率抽取并显示结果；创建房间沿用结果，不包含基础卡坦或其他游戏。

## 2026-10-04 — Sites v32：阿瓦隆版画桌面

- 首页按钮、宽度及留白进一步对齐另外两款游戏，原画以细线装裱和版画题签呈现。
- 以同系列深绿桌面、细纸纹和暖纸卡片代替偏蓝平面背景；新增原创 SVG 圆桌纹样、铜色细边及座位编号章。
- 保留角色插画、选队／发言高亮、退出恢复和所有规则；装饰不会接收指针事件，手机仍优先展示操作区。
- 复用共享音效开关样式，修正阿瓦隆页头仅显示圆点的问题。

## 2026-10-03 — Sites v31：阿瓦隆导航与视觉一致性

- 首页改为纸面背景、左侧操作和右侧原画；创建／加入使用独立弹窗。
- 等待房间可确认退出并释放座位；对局中／结束后可离开棋桌，保留原座位与身份供恢复。
- 返回大厅再进入阿瓦隆显示首页，可主动恢复上次棋桌；邀请链接始终带房间码，复制和操作反馈可见。
- 手机确认身份、投票、发言和结果操作优先于座位列表；改善教学按钮及桌面／手机手册章节布局。
- 取消离开后的轮询并忽略过期响应，连接超时可重试。未修改游戏规则、数据库结构或角色插画。

## 2026-10-03 — Sites v30：随机座次与阿瓦隆发言

- 三款游戏在开局随机排列完整座位顺序，保留玩家身份、颜色、棋子与房主；重赛重新随机，进行中的对局保持座次。
- 阿瓦隆新局在提名队伍后按座位逐人发言，由当前发言者结束并交接，全员结束后进入秘密投票；倒计时仅提醒。
- 发言者、下一位和已发言状态同步到各玩家手机，新增对应实战教学；旧对局保留原投票流程。
- 阿瓦隆棋桌、任务卡、记录和操作区统一使用其他游戏的纸张、油墨、字体和操作颜色。
- 已发布到 Sites v30，平台确认成功，静态资源和独立 cookie 联机检查通过；两个隔离真实浏览器的开房/入房验收尚待补齐，详见 DEPLOYMENT。

## Unreleased — 维护设施

- 整理私有 GitHub 维护入口，保留现有源码与 Git 历史。
- 增加开发、架构、规则、测试、发布、素材和进度文档。
- 增加统一规则测试命令、类型检查、CI 和 PR/Issue 模板。
- 不改变线上规则、房间状态或当前 Sites 部署。

## 2026-10-02 — Sites v29

- 阿瓦隆八角色使用独立身份插画；进一步区分脸型、年龄、发型与人物气质。
- 前序 v27/v28：加入经典阿瓦隆 5–10 人、教程、手册与完整身份卡。
- 航海家从四场景扩展到全部九场景，增加高级场景操作和差异教学。

## 2026-10-01

- 大富翁新局改为机会/命运事件和有限普通道具，开局不发卡、移除超级卡，保留旧房间规则。
- 修复房主等待室计时设置同步、交易按钮对比度和建造成本图标。
- 增强个人回合/强制操作音效、声音开关动画、概率点布局。
- 加入原创海面背景和彩色棋子，修正资源图片比例。

## 更早的实现阶段

- 建立基础卡坦、5–6 人配对规则、逐岛资源动画、逐颗骰子结果、计时、交易回应、教程和重赛。
- 加入 World Tour 及其早期经典/v1 规则；这些实现仍用于已有存档兼容。
- 统一纸面印刷视觉、自托管 Noto 字体与中文说明。

精确开发顺序和代码差异请查 Git log。本记录按功能归纳，不把过去每次局部验证等同于当前全量测试。

## 2026-10-10 阿瓦隆流程简化（待发布）

选队前轮流发言，队长提名后直接全员投票，不再进行第二轮发言。同步按钮、教学与手册；已有第二轮发言完成后正常投票，下次提名应用新流程。无数据库迁移。
