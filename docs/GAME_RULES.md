# 游戏范围与规则边界

此文面向维护者；玩家教学与完整卡面在网站内。下面保留实现中的具体取舍，避免以后把自定义规则误认成官方规则。

## ISLE 基础与 5–6 人

基础 3–4 人，19 格、9 港口、10 分获胜；包含所有基础发展卡、有限银行/棋子、最长道路、最大骑士团和回合内交易建造。数字版展示银行余量。地图打乱地形和数字且不相邻放置红色 6/8，不完全复刻官方字母顺序摆放。

5–6 人为现代配对回合，30 格、11 港口、每资源 24 张、34 张发展卡。主玩家之后由顺时针第三位玩家执行行动回合，不能掷骰或与玩家交易，可建造、港口/银行交易和使用旧发展卡。两个角色分别计时并可获胜。

规则来源：[CATAN 官方规则入口](https://www.catan.com/understand-catan/game-rules)。讨论新版规则时重新核对版本，不把规则网站未来更新自动视为本项目已支持。

### AI 座位（未发布）

只有基础 3–4 人和双人版可以添加 AI：房主在大厅给空座位选简单、中等或困难，开局前可以移除，重赛保留。5–6 人配对回合和航海家不能添加。AI 和真人用同一套规则：它只拿到自己座位的投影，每个动作都经过规则引擎校验，没有任何专门给 AI 的规则或额外信息。

AI 的交易是网站桌规，不是官方规则：简单和中等只回应报价、从不主动报价；困难每回合最多主动提出一次一换一，并且不和领先者交易。接受条件、节奏和计时到期时的处理见 [isle/AI](isle/AI.md)。AI 只在有真人请求房间时前进，所有真人离开页面时对局停住。

### 双人版（已上线 qixuanchu.com，Sites 未发布）

基础卡坦可以开 2 人房间，规则是官方《Traders & Barbarians》里的 Catan for Two：两个中立方各有一座村庄；每回合掷两次骰子；自己修路或建村时要免费替中立方建一枚同类棋子；另有 20 枚交易币，可以用来强制交易或把强盗送回沙漠。先到 10 分获胜。只支持基础卡坦，不能和航海家或 5–6 人扩展组合。房主可以让 AI 坐在空座位上；只有一个对手时，AI 只在交易对自己明显有利时才答应，这是网站桌规。

逐条规则、出处和网站自己的取舍见 [isle/DUO](isle/DUO.md)。其中有两处需要留意：陪建用的是新版措辞（路对路、村对村），旧版规则书允许任选；两次掷骰之间可以打发展卡，依据是官方 FAQ 第 31 条。

## 航海家

采用 2025 航海家及 5–6 人扩展作为实现依据，每局选一个场景，九场景均支持 3–6 人。前四场景细节：


Each new ISLE room chooses one scenario for the entire match. The classic game remains available. All four scenarios support 3–6 players, with the modern paired-player sequence at 5–6 seats.

| Scenario | Target | Main difference |
| --- | --- | --- |
| Heading for New Shores | 14 | Sail from a home island; first settlement on each foreign island grants two additional points. |
| Four / Six Islands | 13 | Starting settlements determine each player's home islands; other islands grant the first-settlement bonus. |
| Fog Islands | 12 | Reveal bank-shuffled terrain and number tokens by exploration; land pays one discovery resource, gold offers a choice. No settlement exploration bonus. |
| Through the Desert | 14 | The land beyond the desert strip and the separate islands grant regional settlement bonuses. |

Scenario terrain layouts and resource/token supplies follow the 2025 official [Seafarers rules](https://www.catan.com/seafarers) and 5–6 extension. Harbor types are shuffled over the scenario's coastal port positions. The enlarged New Shores home island uses a shuffled terrain/number pool with no adjacent red numbers. Fog terrain and number order remain server-only. These layout choices are documented separately from the classic game's existing random board.

Ships cost one wood and one wool, with a separate fifteen-piece supply. Once per action turn, a player may move an old open-route end ship; closed routes, newly placed ships and pirate-adjacent ships cannot move. Roads and ships join for longest-route scoring only through the owner's settlement or city. Pirate theft targets adjacent ship owners. Gold uses the ordinary resource bank, ordered choices and bank shortages; clocks and personal audio prompts handle choices outside the current player's turn. The Road Building card can place any mixture of two roads/ships.


其余五场景：遗忘的部族（海上礼物、港口迁移）、卡坦布匹（村落贸易和布匹）、海盗群岛（战船、舰队、要塞）、卡坦奇迹（独占建筑与四级建设竞赛）、新世界（随机开图和轮流放港口）。特殊胜利条件以 src/lib/isle/seafarers-advanced.ts、src/lib/isle/seafarers-pirates.ts 与场景定义为准；不要将基础 10 分判断应用到全部场景。新世界没有手工地图编辑器。不含另售海盗传奇。

## World Tour 当前 v2


New rooms and host rematches use `j.version=2`. Unversioned classic rooms and existing `j.version=1` rooms keep their saved rules, cards and manual. The shared engine branches explicitly on version; no database migration or active-room conversion is required. New games start with 1500 and **zero items**. The original 40-space board, property prices, finite 32-house/12-hotel stock and full-board default remain.

- Chance and Community Chest each contain 24 physical cards: 16 classic effects, 4 item rewards and 4 additional events. Each deck is independently shuffled with server cryptographic randomness, drawn from the top and cycled to the bottom; held free-jail cards are the exception. Private ordinary item identities and all shuffled order remain server-only.
- Eight additional events: airline compensation +50, luggage fee -50, forward three, choose +25 or forward 1–3; neighbor help +50, animal rescue -25, community fair +25, local-shop cashback +25. Community themes reference [Hasbro's 2021 announcement](https://hasbro.gcs-web.com/node/32896); effects, amounts and Chinese writing are our own adaptations, not a claimed reproduction of those editions. The four travel events are original additions.
- Only the four reward events in each deck grant ordinary items. No starting, visiting, passing-jail, entering-jail or staying-jail cards. Initial reward share is 4/24 (16.7%), changing when a free-jail card is held. Empty item supply skips the award without manufacturing cards or cash.
- Eight ordinary effects / 21 physical cards: objection (3), building permit (3), purchase voucher (3), short trip (3), pickpocket (2), rent relief (3), railway trip (2), fixed bank rebate (2). All super cards, super jail, forced deed acquisitions/exchanges, free hotels and unbounded cash swaps are absent from v2.
- One active item per normal turn, including movement, discounted purchase and building. A cancelled active item still consumes its card and allowance; doubles do not reset it. Acquired/transferred ordinary cards wait until the recipient's next normal turn. Rent and counter responses are separate. Free-jail event cards may be used or traded immediately. End-turn hand limit is six, including retained cards; discards return to the appropriate supply.
- Purchase voucher discounts the currently landed unowned property by 50. Permit remotely builds exactly one house at normal cost minus 50, maximum four houses. Short trip only moves forward 1–6. Pickpocket takes at most 50 in available cash from one opponent, without forcing debt. Rent relief subtracts up to 100 once per rent bill. Objection only cancels the preceding item. Railway trip uses normal purchase/rent rules; bank rebate is always 50 regardless of player/asset count.
- Classic jail: pay 50 or use a retained free-jail card before rolling; otherwise try doubles. Successful doubles move once without a reroll. On the third failure, pay 50 (with debt continuation if needed) then move by those dice. Taxes are 200/100. No super jail. Full-color groups double **only undeveloped street rent**; developed rent follows the printed deed, so the 2000 hotel stays 2000.
- The accepted landing-based paid construction rule remains: one level after landing on a street already owned; no set/even-building requirement. Developed deeds may be voluntarily traded. First bankruptcy or ten complete rounds after all deeds first become owned triggers asset scoring; held jail penalty is 50. These retained house rules are explicitly documented as unofficial.
- Item/rent response windows allow early all-pass or 20-second server expiry with CAS; a rent bill settles immediately if the tenant has no eligible relief. Other actions and auctions remain untimed. Counters, debt, auctions, private banknotes and reconnect receipts retain the existing validated infrastructure.

The updated eleven-chapter manual includes all 48 event cards, eight item faces, sources and 28 deeds. The 40-checkpoint tutorial uses the same real UI and engine with two scripted friends, disclosed setups, full controls and red action/next guides. Event faces use the established paper/ink design and local Lucide symbols, with a compact last-event panel next to the action controls. Original painted token art and ISLE presentation remain.


规则来源：[Hasbro 经典说明](https://www.hasbro.com/common/instruct/Monopoly_Vintage.pdf)。自定义道具与踩地建设不是官方标准玩法；小额效果不代表已经证明胜率平衡。

## Avalon

经典 5–10 人；梅林和刺客必选，可配置派西维尔、莫甘娜、莫德雷德、奥伯伦，忠臣/爪牙补足阵营人数。包含五次组队否决、7–10 人第四任务需要两张失败、三任务成功后刺杀、各角色不同知情范围。任务牌身份不公开，组队投票结果可公开。

讨论时钟只提示，不替玩家投票。没有湖中仙女、兰斯洛特或内置语音。八角色插画只是呈现，不影响角色分配。规则来源：[发行方](https://indieboardsandcards.com/our-games/the-resistance-avalon/)。

## 教程与旧存档

航海家按九个场景分别教学，面向已会基础卡坦岛的玩家；通用造船、移船、金币和海盗另有可选入门。每课只练本场景差异，独立保存进度并在完成后预填对应场景的开房表单。版本依据、场景例外和维护契约见[独立场景教程](isle/SEAFARERS_TUTORIAL.md)。

教程场景有公开说明的资源准备和示范骰点，使用真实引擎动作与模拟朋友，不能作为线上概率样本。World 无版本及 v1 房间保留原引擎；新房间/重赛采用 v2。规则修订必须明确是否只影响新局，不能直接重写玩家进行中的状态。

## 开局座次与阿瓦隆发言

三款游戏新开局都随机排列全部座次，入房顺序不决定相邻关系或后续轮转；房主和座位凭证仍按玩家 ID 保留。卡坦按随机后的顺序正序、倒序放置，5–6 人仍按第三位配对。World 争先骰与之后的轮转沿用随机座次。进行中的房间不重排，重赛在下一次开始时重新随机。

阿瓦隆规则允许组队前后讨论，没有强制逐人顺序。网站新房间和重赛采用「选队前讨论 → 队长提名 → 全员秘密投票」。仅在选队前从队长起沿本局座次发言一圈；逐人交接是网站桌规，不是官方强制顺序。参见[原版说明书](https://avalon.fun/pdfs/rules.pdf)的 Team Assignment 和 Team Vote，两者都在适当讨论后进行；用户选择的线上流程不再强制提名后逐人发言。已进入旧 discussion 阶段的房间先正常结束当前轮，下一次提名直接投票。每次交接只有当前发言者可操作，倒计时不自动跳过、投票或出牌。使用外部语音，网站只协调发言机会，不控制麦克风。已有对局缺少 discussionBeforeTeam 标记时保留原选队流程；有 orderedDiscussion 的仍只在提名后逐人发言，两标记都没有的仍提名后投票。重赛才启用新流程，不迁移数据库。

航海家开房可点‘随机选一个场景’，从九个现有场景等概率选择并立即显示。可重新抽取或手动修改；创建房间时保存当前场景，之后不会自动重抽。基础卡坦与其他游戏不参与。
