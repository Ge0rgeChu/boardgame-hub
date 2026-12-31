import { bundle } from "../i18n/core";

/**
 * Catan (海屿) reading text in both languages: the base-game rulebook
 * (isle.book.*), the Seafarers screens and manual (isle.sea.*) and the
 * development cards and cost chips (isle.card.*). Chinese strings are the
 * original copy. English follows the CATAN rules wording; see docs/i18n-glossary.md.
 * Names shared with the engine (resources, card names, scenarios, wonders)
 * live in the `isle` bundle in ./messages.
 */
export const isleBook = bundle(
  {
    // Rulebook: navigation
    "isle.book.nav": "手册章节",
    "isle.book.contents": "目录",
    "isle.book.subtitle": "海屿 · 基础与扩展说明书",
    "isle.book.searchLabel": "搜索手册章节",
    "isle.book.searchPlaceholder": "搜索章节或卡牌…",
    "isle.book.noMatch": "没有匹配章节，试试「骑士」或「港口」。",
    "isle.book.pageLabel": "{title}正文",
    "isle.book.kicker": "规则 / {n}",
    "isle.book.prev": "上一章",
    "isle.book.next": "下一章",
    "isle.book.example": "举个例子",

    // Rulebook: chapter titles and search keywords
    "isle.book.ch0.title": "开始游戏",
    "isle.book.ch0.keywords": "目标 人数 新手 入门 操作 10分",
    "isle.book.ch1.title": "认识这座岛",
    "isle.book.ch1.keywords": "地形 资源 概率 数字 骰子 木材 砖块 羊毛 麦子 矿石 沙漠",
    "isle.book.ch2.title": "初始放置",
    "isle.book.ch2.keywords": "开局 顺序 倒序 起始 先手 村庄 道路",
    "isle.book.ch3.title": "一回合怎么进行",
    "isle.book.ch3.keywords": "回合 掷骰 生产 交易 建造 结束 银行 缺货",
    "isle.book.ch4.title": "建造与费用",
    "isle.book.ch4.keywords": "建设 费用 木材 砖块 羊毛 麦子 矿石 道路 村庄 城市 距离",
    "isle.book.ch5.title": "交易与港口",
    "isle.book.ch5.keywords": "交易 银行 港口 小船 报价 兑换 2:1 3:1 4:1",
    "isle.book.ch6.title": "强盗与弃牌",
    "isle.book.ch6.keywords": "强盗 七 7 弃牌 偷取 骑士",
    "isle.book.ch7.title": "发展卡全图鉴",
    "isle.book.ch7.keywords": "发展卡 骑士 修路 丰收 垄断 胜利点 25 卡牌",
    "isle.book.ch8.title": "荣誉与胜利",
    "isle.book.ch8.keywords": "最长道路 最大骑士军队 计分 胜利 平手 10分",
    "isle.book.ch9.title": "在线棋桌答疑",
    "isle.book.ch9.keywords": "断线 重连 刷新 手机 浏览器 邀请 音效 动画 手牌 房间 准备",
    "isle.book.ch10.title": "5–6 人扩展",
    "isle.book.ch10.keywords": "5 6 五 六 扩展 配对 主行动 额外行动 30 34 24 差异",

    // Chapter 1: Getting started
    "isle.book.c0.lead":
      "每位玩家从两座村庄和两条道路开始。掷骰获得资源，通过交易、建造和发展卡累积分数，率先在自己的回合达到 10 分即可获胜。",
    "isle.book.c0.players": "3–6 人",
    "isle.book.c0.goal": "10 分获胜",
    "isle.book.c0.editions": "基础 + 扩展",
    "isle.book.c0.threeTitle": "先记住这三个动作",
    "isle.book.c0.three1":
      "<b>掷骰收资源。</b>对应数字的地形生产，邻接它的所有玩家都可能获得资源。",
    "isle.book.c0.three2": "<b>交易补缺口。</b>和当前回合玩家谈交易，或者用银行、港口兑换。",
    "isle.book.c0.three3":
      "<b>建造争取分数。</b>村庄值 1 分，城市值 2 分。道路帮助你到达更多地点。",
    "isle.book.c0.scoreTitle": "怎样获得 10 分",
    "isle.book.c0.scoreSettlement": "村庄<b>1 分 / 座</b>",
    "isle.book.c0.scoreCity": "城市<b>2 分 / 座</b>",
    "isle.book.c0.scoreRoad": "最长道路<b>2 分</b>",
    "isle.book.c0.scoreArmy": "最大骑士军队<b>2 分</b>",
    "isle.book.c0.scoreVp": "胜利点卡<b>1 分 / 张</b>",
    "isle.book.c0.note":
      "必须在<strong>自己的回合</strong>达到至少 10 分。你的分数包含自己的隐藏胜利点卡，对手暂时看不到这些隐藏分。",
    "isle.book.c0.boardTitle": "如何操作棋盘",
    "isle.book.c0.board1":
      "轮到你时，棋盘下方会写出下一步。选择建造项目后，合法的交点或道路会发光；点击亮处先查看半透明预览、费用与效果，再点「确认建造」落子并支付。确认前可以改选位置，或点「取消预览」。开局与免费道路也使用相同的确认操作。",
    "isle.book.c0.board2":
      "第一次玩，建议先回到首页体验「新手教学」：和两位模拟朋友分 30 步练习，从开局到 10 分获胜，支持按章节复习与继续进度。",

    // Chapter 2: The island
    "isle.book.c1.intro":
      "基础版岛屿有 19 块六边形地形（5–6 人差异见末章）。数字圆牌决定它在什么时候生产，地形决定它生产什么。",
    "isle.book.c1.terrain.wood": "森林 · 4 块",
    "isle.book.c1.terrain.brick": "丘陵 · 3 块",
    "isle.book.c1.terrain.wool": "牧场 · 4 块",
    "isle.book.c1.terrain.grain": "麦田 · 4 块",
    "isle.book.c1.terrain.ore": "山脉 · 3 块",
    "isle.book.c1.bank": "银行共 19 张",
    "isle.book.c1.desert": "剩下 1 块是沙漠：没有数字，不生产资源，强盗最初停在这里。",
    "isle.book.c1.placesTitle": "看懂棋盘的位置",
    "isle.book.c1.place1": "<b>交点：</b>六边形的角，用来放村庄或城市。",
    "isle.book.c1.place2": "<b>边：</b>两个交点之间的线，用来放道路。",
    "isle.book.c1.place3":
      "<b>海边的小船：</b>港口。与它连接的两个交点中，有你的村庄或城市就能使用。",
    "isle.book.c1.oddsTitle": "为什么大家喜欢 6 和 8",
    "isle.book.c1.odds":
      "两枚六面骰共有 36 种等可能结果。越靠近 7 的点数通常越容易出现，数字下面的圆点越多，生产机会越多。7 不对应生产，而是触发强盗。",
    "isle.book.c1.chart": "两枚骰子总点数概率",
    "isle.book.c1.example":
      "同一块 8 点麦田旁，你有一座村庄，朋友有一座城市。任何人掷出 8，你拿 1 麦子，朋友拿 2 麦子。",

    // Chapter 3: Setup
    "isle.book.c2.intro":
      "本网站使用随机地图，并避免 6 与 8 这类高频数字彼此相邻。系统掷骰决定先手，其余玩家按原座位顺序接在后面。",
    "isle.book.c2.setsTitle": "每个人免费放两组建筑",
    "isle.book.c2.set1":
      "<b>第一轮正序：</b>从先手开始，每人放 1 座村庄，再放 1 条与它相连的道路。",
    "isle.book.c2.set2": "<b>第二轮倒序：</b>最后一位玩家立即再放一组，然后反向轮到先前的玩家。",
    "isle.book.c2.set3":
      "<b>领取起始资源：</b>只按第二座村庄相邻的地形，各领取 1 张对应资源。沙漠不发资源。",
    "isle.book.c2.sequence": "4 人示例",
    "isle.book.c2.distanceTitle": "开局也必须遵守间距",
    "isle.book.c2.distance1":
      "村庄不能紧挨任何人的村庄或城市。它相邻的每一个交点都必须空着，也就是两座建筑之间至少隔两条边。",
    "isle.book.c2.distance2":
      "开局两座村庄不需要互相连接；每条免费道路只要连接刚放下的那座村庄。开局结束后，新村庄必须连到自己的道路。",
    "isle.book.c2.example":
      "第二座村庄挨着森林、丘陵和麦田，你起手得到 1 木材、1 砖块、1 麦子。第一座村庄在这里不再额外发起始资源。",
    "isle.book.c2.note":
      "不要只看数字。资源种类、未来可扩张的位置，以及是否靠近港口，同样会影响你的下一步。",

    // Chapter 4: A turn
    "isle.book.c3.flowCard": "可先用旧发展卡",
    "isle.book.c3.flowRoll": "掷骰",
    "isle.book.c3.flowProduce": "处理生产 / 强盗",
    "isle.book.c3.flowBuild": "交易与建造",
    "isle.book.c3.flowEnd": "结束回合",
    "isle.book.c3.rollTitle": "1 · 掷两枚骰子",
    "isle.book.c3.roll1":
      "轮到你，点击「掷骰子」。骰子落定后，所有对应数字的地形生产。村庄每座获得 1 张，城市每座获得 2 张；同一玩家有多座相邻建筑时会累加。强盗所在的地形不生产。",
    "isle.book.c3.roll2":
      "动画显示服务器确认的发放结果。资源从地块飞向你的资源栏或对应玩家，数字代表实际获得数量。飞行结束后，棋盘下方会留下「上次掷骰收获」，按产地列出你实际拿到的资源；没有收获时会解释未命中、强盗封锁或银行缺货。",
    "isle.book.c3.sevenTitle": "2 · 如果掷出 7",
    "isle.book.c3.seven":
      "本次没有生产。所有需要弃牌的玩家先完成弃牌，然后当前玩家移动强盗并选择偷取对象。完成前不能开始普通交易或建造。",
    "isle.book.c3.buildTitle": "3 · 自由安排交易与建造",
    "isle.book.c3.build1":
      "本网站采用合并阶段：可以交易、建造，再交易、再建造，只要资源和棋子允许。买发展卡也在这个阶段进行。",
    "isle.book.c3.build2":
      "一个回合不限制购买多少张发展卡，但最多使用 1 张行动发展卡。旧卡可以在掷骰前使用，不能在正在弃牌、移动强盗等操作中插入另一张。",
    "isle.book.c3.endTitle": "4 · 点击结束回合",
    "isle.book.c3.end":
      "结束后轮到下一位。未成交报价清除。别人回合里，你也可能因掷骰获得资源，或与当前玩家交易。",
    "isle.book.c3.shortTitle": "银行资源不够怎么办",
    "isle.book.c3.short":
      "基础版每类资源只有 19 张，扩展版为 24 张。如果某类资源无法满足多个玩家，这次所有人都不领取该类资源；其他类型照常发放。如果只有一名玩家应得该类资源，他可以领取银行剩余的部分。",
    "isle.book.c3.example":
      "你的一座城市应得 2 矿石，但银行只剩 1 张。如果没有别人也应得矿石，你拿到剩下的 1 张；如果另一个玩家也应得矿石，则本次双方都不领矿石。",

    // Chapter 5: Building costs
    "isle.book.c4.intro":
      "建造费用会归还银行。建造栏的每个小资源图标独立显示：彩色代表已经有的部分，灰色代表尚缺；旁边的分数表示已拥有 / 所需数量。",
    "isle.book.c4.road": "道路",
    "isle.book.c4.roadNote": "不直接计分 · 每人 15 条",
    "isle.book.c4.settlement": "村庄",
    "isle.book.c4.settlementNote": "1 分 · 每人 5 座",
    "isle.book.c4.city": "城市",
    "isle.book.c4.cityNote": "2 分 · 每人 4 座",
    "isle.book.c4.development": "发展卡",
    "isle.book.c4.developmentNote": "随机抽取 · 基础 25 张 / 扩展 34 张",
    "isle.book.c4.roadsTitle": "道路：沿自己的网络延伸",
    "isle.book.c4.roads":
      "新道路连接自己的道路、村庄或城市，每条边最多一条道路。对手的建筑会阻断道路，不能从它的另一侧继续连接。海岸边也可以修路。",
    "isle.book.c4.settlementsTitle": "村庄：有路，还要有间距",
    "isle.book.c4.settlements":
      "新村庄必须放在空交点，连接自己的道路，并且所有相邻交点都没有村庄或城市，包括你自己的。系统会高亮满足条件的位置。",
    "isle.book.c4.citiesTitle": "城市：升级，不能凭空建造",
    "isle.book.c4.cities":
      "支付 2 麦子 + 3 矿石，选择自己的村庄升级。村庄棋子归还供应，可以以后再次使用。城市总分为 2，因此升级让你净增加 1 分；相邻地形每次生产的收入从 1 变为 2。",
    "isle.book.c4.blockedTitle": "为什么资源齐了仍然不能点",
    "isle.book.c4.blocked1": "还不是你的回合，或者尚未掷骰、处理完强盗。",
    "isle.book.c4.blocked2": "这个项目没有合法的放置位置。",
    "isle.book.c4.blocked3": "对应棋子或发展卡已经用完。",
    "isle.book.c4.blocked4": "一次操作仍在与服务器同步。",
    "isle.book.c4.example":
      "你有 1 砖块、0 木材。道路按钮暂时不可用，但砖块图标会保持彩色，木材显示缺少，提示「还缺 1 木材」。",

    // Chapter 6: Trading and harbors
    "isle.book.c5.friendsTitle": "与朋友交易",
    "isle.book.c5.friends1":
      "点「交易」→「与朋友交易」，分别选择愿意付出和想要的资源，再发送报价。当前玩家可以向所有人或某个人报价；其他玩家只能向当前玩家报价。",
    "isle.book.c5.friends2":
      "报价卡按你的视角列出「你付出 / 你获得」，并标明交易对象；资源不足时会显示缺少的种类和数量。收到合适的报价后，点击接受；不想交易时可以点击「拒绝交易」。报价者会看到已拒绝人数、名字和等待回应的人数（不包含自己），所有人拒绝后可撤回并重新报价。拒绝只影响这笔报价，不会扣牌。双方资源会同时交换。你也可以撤回自己的报价。交易至少要包含当前回合玩家，两个非当前玩家不能私下互换。",
    "isle.book.c5.rule1": "双方必须都提供资源；不能赠送或借贷。",
    "isle.book.c5.rule2": "不能用同一种资源换它自身。",
    "isle.book.c5.rule3": "不能交易发展卡、建筑、未来收入或承诺。",
    "isle.book.c5.rule4": "如果任一方资源已经变化，旧报价可能失效，需要重新报价。",
    "isle.book.c5.bankTitle": "与银行或港口兑换",
    "isle.book.c5.bank": "普通银行",
    "isle.book.c5.bankText": "4 张相同资源，换 1 张任意现有资源。不需要港口。",
    "isle.book.c5.generic": "通用港口",
    "isle.book.c5.genericText": "任意一种资源凑 3 张，换 1 张现有资源。",
    "isle.book.c5.special": "专属港口",
    "isle.book.c5.specialText": "船旁标注的资源凑 2 张，换 1 张现有资源。",
    "isle.book.c5.harbor":
      "你必须在小船连接的任一交点拥有村庄或城市，才能使用港口。单纯道路接到港口不算。港口比例不能叠加，但会自动选用你拥有的最佳比例。",
    "isle.book.c5.example":
      "你有木材专属港口：2 木材可换 1 矿石，4 木材可换 2 矿石。其他资源仍按普通银行 4:1，除非你还拥有另一个适用港口。",
    "isle.book.c5.note":
      "海运交易只在自己的交易建造阶段进行。刚在港口建好村庄，当回合就能使用优惠。",

    // Chapter 7: The robber
    "isle.book.c6.sevenTitle": "掷出 7：先弃牌，再移动",
    "isle.book.c6.seven1":
      "<b>检查所有玩家的资源总数。</b>超过 7 张的玩家必须弃掉一半，向下取整。发展卡不计入。",
    "isle.book.c6.seven2":
      "<b>各自选择弃哪些资源。</b>系统显示所需数量，选择后确认，资源归还银行。",
    "isle.book.c6.seven3": "<b>当前玩家必须移动强盗。</b>选择另一块地形，包括沙漠，不能留在原处。",
    "isle.book.c6.seven4": "<b>选择一位相邻对手。</b>从其手牌中随机拿走 1 张资源，不能指定类型。",
    "isle.book.c6.keep": "{cards} 张<b>不用弃</b>",
    "isle.book.c6.discard": "{cards} 张<b>弃 {count} 张</b>",
    "isle.book.c6.blockedTitle": "被封锁的地形",
    "isle.book.c6.blocked":
      "只要强盗留在那里，这一整块地形都不生产，不论周围是你的建筑还是对手的。其他同数字地形仍正常生产。",
    "isle.book.c6.nobodyTitle": "没有人可偷时",
    "isle.book.c6.nobody":
      "如果新地形旁没有持有资源的对手，移动后直接继续回合。有多个可以偷取的对手则只选一个；本网站只列出有资源可偷的相邻对手。发展卡永远不会被偷。",
    "isle.book.c6.example":
      "强盗停在一块 6 点森林。掷出 6 时，这块森林不发木材，但另一块没有强盗的 6 点麦田仍会发麦子。",
    "isle.book.c6.note":
      "<strong>骑士与掷出 7 不相同：</strong>使用骑士会移动强盗并偷牌，但不会触发任何玩家弃掉一半资源。",

    // Chapter 8: Development cards
    "isle.book.c7.deck": "基础版 25 张卡，5 种效果",
    "isle.book.c7.deckCounts": "14 骑士 · 2 修路 · 2 丰收 · 2 垄断 · 5 胜利点",
    "isle.book.c7.extension":
      "5–6 人扩展为 34 张：20 骑士、5 胜利点、其余各 3 张；卡牌效果相同，跨阶段用卡见扩展章节。",
    "isle.book.c7.rulesTitle": "先读这四条通则",
    "isle.book.c7.rule1": "支付 1 羊毛 + 1 麦子 + 1 矿石，从牌堆随机买 1 张；不能挑选卡种。",
    "isle.book.c7.rule2": "行动卡每回合最多使用 1 张，买到的当回合不能使用。",
    "isle.book.c7.rule3": "自己的回合，掷骰前或交易建造时都可以使用旧行动卡。",
    "isle.book.c7.rule4": "胜利点卡不需要点“使用”，系统自动计算隐藏分；它不受上述行动卡限制。",
    "isle.book.c7.status": "原始牌堆 {count} 张",
    "isle.book.c7.howTo": "{name} · 使用说明",
    "isle.book.c7.note":
      "使用后的行动卡不会回到牌堆。已打出的骑士数量公开；购买到的卡种和未使用的卡面只对自己可见。",

    // Chapter 9: Awards and winning
    "isle.book.c8.roadTitle": "最长道路 · 2 分",
    "isle.book.c8.road1":
      "第一位拥有至少 5 段连续道路的玩家获得。计算时每段道路只能经过一次，分叉不能简单把所有支路相加；闭环可以计入，但不能重复计算边。",
    "isle.book.c8.road2":
      "别人必须修出严格更长的连续道路才能夺走。对手在你的道路上合法建村庄时，会把路径截断，系统重新计算。",
    "isle.book.c8.road3":
      "平手时，原持有者只要仍属于最长者就保留。若原持有者已被截断而落后，新的最长者又不止一人，奖励暂时无人持有。",
    "isle.book.c8.armyTitle": "最大骑士军队 · 2 分",
    "isle.book.c8.army":
      "第一位<strong>打出</strong>至少 3 张骑士的玩家获得。另一位玩家打出的骑士数严格更多时夺取；持平不会转移。买到但尚未打出的骑士不算。",
    "isle.book.c8.winTitle": "胜利检查",
    "isle.book.c8.win1":
      "只有轮到你时，你的总分达到至少 10 分才会获胜。包括建筑、两项荣誉和自己未公开的胜利点卡。自己的隐藏卡已计入自己的分数显示。",
    "isle.book.c8.win2":
      "如果你在别人回合因荣誉转移达到 10 分，要等自己的回合；其间分数仍可能变化。自己的回合买到胜利点卡并凑到 10 分时，可立即获胜。",
    "isle.book.c8.example":
      "你有 2 座村庄（2 分）、3 座城市（6 分）和 2 张隐藏胜利点卡（2 分），总共 10 分。轮到你时获胜；对手此前只看到公开的 8 分。",

    // Chapter 10: Online table FAQ
    "isle.book.c9.inviteTitle": "如何邀请朋友",
    "isle.book.c9.invite":
      "选择基础版（3–4 人）或扩展版（5–6 人）建桌后，复制邀请链接发给朋友，也可以发 8 位房间码。朋友输入昵称加入，各自准备后由房主开始。基础版至少 3 人，扩展版至少 5 人。",
    "isle.book.c9.againTitle": "结束后怎样再玩一局",
    "isle.book.c9.again":
      "点击「查看得分复盘」，可以看到所有人的村庄、城市、胜利点卡、荣誉奖励与总分。房主点「再来一局」后，房间码和座位保留，地图和资源重置。朋友重新准备后，由房主开始新局；等候室仍可展开上一局得分。",
    "isle.book.c9.offlineTitle": "断网或刷新会丢失对局吗",
    "isle.book.c9.offline":
      "房间状态保存在服务器。短暂断网会显示重连状态，恢复后继续同步；刷新或重新打开邀请链接，会在原浏览器中回到原座位。",
    "isle.book.c9.offlineNote":
      "座位凭证保存在当前浏览器 Cookie 中。清除网站数据、改用另一浏览器或换设备，不能接管原来的座位。开启计时后，关闭页面不会暂停倒计时；超时处理会在下一次玩家请求到达服务器时执行。所有人离线期间不会不断推进整场游戏。",
    "isle.book.c9.clockTitle": "回合计时与自动操作",
    "isle.book.c9.clock1":
      "创建房间或在等候室由房主设置：每回合 30–900 秒，或关闭计时；弃牌、移动强盗与偷取、免费道路分别使用 30–180 秒的特殊操作时间。新房间默认每回合 120 秒、特殊操作 60 秒。保存修改后朋友需要重新准备。旧房间和教程默认不限时。",
    "isle.book.c9.clock2":
      "开局一座村庄和相连道路共用一次时限。普通回合中，掷骰与资源结算动画不扣时间；进入特殊操作时暂停普通回合，完成后恢复剩余时间。强盗移动和偷取共用一个时限。",
    "isle.book.c9.clock3":
      "普通回合超时会自动掷骰（若还未掷），处理必要步骤后结束回合。特殊操作超时只会代为随机弃牌、合法移动强盗与偷取，或放置剩余免费道路，然后恢复回合；不会替你购买、主动交易或建造收费建筑。倒计时由服务器判定，界面归零后稍候同步。",
    "isle.book.c9.fairTitle": "骰子和抽卡公平吗",
    "isle.book.c9.fair1":
      "正式对局使用服务器的加密随机数。两枚骰子各自独立且 1–6 等可能，没有保底或按输赢调整。点数和 2 到 12 的组合数依次为 1、2、3、4、5、6、5、4、3、2、1，共 36 种；7 的概率为 6/36，6 或 8 各为 5/36。短期连出同一点数仍可能发生。",
    "isle.book.c9.fair2":
      "基础版 25 张、扩展版 34 张发展卡先整副洗牌，再逐张抽取，不放回。初始牌堆骑士 14/25、胜利点 5/25、三种行动卡各 2/25；抽过之后概率会随剩余牌改变。扩展初始概率为骑士 20/34、胜利点 5/34、其余各 3/34。教程骰点与手牌是固定教学示例。",
    "isle.book.c9.privacyTitle": "别人能看到我的牌吗",
    "isle.book.c9.privacy":
      "朋友只看到你的资源总数、发展卡总数与公开分数。你的具体资源、未打出卡牌及隐藏胜利分只对自己可见。对局结束后手牌和完整分数公开。资源生产是公开事件；偷取的资源种类与新购买的卡种不会作为公开动画发给别人。",
    "isle.book.c9.zoomTitle": "看不清棋盘怎么办",
    "isle.book.c9.zoom":
      "使用棋盘右下角的放大、缩小按钮。手机上可以滚动棋盘区域。高亮交点是村庄 / 城市的位置，虚线是道路的位置。也可用键盘 Tab 选择，再按 Enter 或空格确认。",
    "isle.book.c9.soundTitle": "音效与动画",
    "isle.book.c9.sound":
      "音效默认开启；轮到每位玩家时会有提示，需要你弃牌时使用另一种提示音。首次点击页面后浏览器才允许播放声音；如有提示，请点击「启用提醒音」。右上角可关闭并记住偏好。后台声音仍受浏览器及设备静音设置影响。动画只解释已经确认的操作，不改变骰点与资源。系统启用“减少动态效果”时，会减少翻滚与飞行，仍保留文字结果。",
    "isle.book.c9.sourcesTitle": "版本与规则来源",
    "isle.book.c9.sources1":
      "这是使用原创美术的非官方朋友桌游项目，提供 3–4 人基础玩法和 5–6 人配对玩家扩展，采用随机地图与可交替交易和建造的阶段。尚不包含其他扩展包、单人 AI、观战或公开匹配。",
    "isle.book.c9.sources2":
      "手册为针对本网站重新编写的说明；例子是教学示例。详细原版规则可查阅官方资料。",
    "isle.book.c9.linkRules": "官方规则入口 ↗",
    "isle.book.c9.linkBase": "基础版规则与详解 ↗",
    "isle.book.c9.linkFaq": "官方常见问题 ↗",

    // Chapter 11: 5–6 player extension
    "isle.book.c10.intro":
      "已经会玩 3–4 人基础版？扩展只需要记住以下差异。本网站采用新版「配对玩家」规则；首页另有直接从实战局面开始的扩展教学。",
    "isle.book.c10.sizeTitle": "地图和牌堆扩大，费用与目标不变",
    "isle.book.c10.item": "项目",
    "isle.book.c10.base": "3–4 人",
    "isle.book.c10.ext": "5–6 人",
    "isle.book.c10.hexes": "地形",
    "isle.book.c10.hexesBase": "19 块 · 1 沙漠",
    "isle.book.c10.hexesExt": "30 块 · 2 沙漠",
    "isle.book.c10.mix": "地形数量",
    "isle.book.c10.mixBase": "木4 / 砖3 / 羊4 / 麦4 / 矿3",
    "isle.book.c10.mixExt": "木6 / 砖5 / 羊6 / 麦6 / 矿5",
    "isle.book.c10.robber": "强盗",
    "isle.book.c10.robberBase": "1 个",
    "isle.book.c10.robberExt": "仍为 1 个",
    "isle.book.c10.supply": "资源供应",
    "isle.book.c10.supplyBase": "每类 19 张",
    "isle.book.c10.supplyExt": "每类 24 张",
    "isle.book.c10.cards": "发展卡",
    "isle.book.c10.cardsBase": "25 张",
    "isle.book.c10.cardsExt": "34 张",
    "isle.book.c10.harbors": "港口",
    "isle.book.c10.harborsBase": "9 个",
    "isle.book.c10.harborsExt": "11 个",
    "isle.book.c10.goal": "获胜目标",
    "isle.book.c10.goalBase": "10 分",
    "isle.book.c10.goalExt": "仍为 10 分",
    "isle.book.c10.deck":
      "扩展牌堆：20 骑士、5 胜利点、3 修路、3 丰收、3 垄断。额外港口为 1 个通用港口、1 个羊毛港口。两种人数都使用全部扩展地形和卡牌。每人仍有 15 条路、5 座村庄、4 座城市，费用完全不变；超过 7 张资源仍须弃半。",
    "isle.book.c10.orderTitle": "Ⅰ 主行动 → Ⅱ 额外行动 → 下一组",
    "isle.book.c10.order1": "<b>主玩家：</b>照基础版正常掷骰，处理生产或 7，再交易、建造和用卡。",
    "isle.book.c10.order2":
      "<b>额外行动者：</b>是主玩家按座位顺序往后数第 3 位。在主玩家结束后行动，不掷骰、不再次生产。",
    "isle.book.c10.order3":
      "<b>两人完成后：</b>主标记和额外标记各向后移动一个座位。新主玩家开始掷骰。",
    "isle.book.c10.orderExample":
      "六人 A、B、C、D、E、F：A 主 → D 额外 → B 主 → E 额外 → C 主 → F 额外。五人 A、B、C、D、E：A 主 → D 额外 → B 主 → E 额外 → C 主 → A 额外。标记代表当前角色，不是固定队伍。",
    "isle.book.c10.extraTitle": "额外行动能做什么",
    "isle.book.c10.extra1": "可以按通常规则建造道路、村庄、城市，购买任意数量发展卡。",
    "isle.book.c10.extra2": "可以与银行或自己拥有的港口兑换。",
    "isle.book.c10.extra3": "可以使用 1 张此前买到的行动发展卡。",
    "isle.book.c10.extra4": "<b>不能与其他玩家交易。</b>双方都不能发起、接受或回应报价。",
    "isle.book.c10.extra5": "不能掷骰，不会额外触发一轮生产。",
    "isle.book.c10.extraNote":
      "这不是旧版的「所有人特殊建造阶段」。只有拿到额外标记的那位朋友行动，其他人等待。",
    "isle.book.c10.cardsTitle": "发展卡：两次行动分别计算",
    "isle.book.c10.cards1":
      "在自己主行动买到的卡，下次自己的额外行动可以用；额外行动买到的卡，下次自己的主行动可以用。刚买到的同一阶段仍不能用。主行动、额外行动分别最多使用 1 张行动发展卡。胜利点卡仍然自动计分。",
    "isle.book.c10.cards2":
      "额外行动打出骑士或修路，正常完成强盗或免费道路后继续额外行动，不会因此获得掷骰机会。",
    "isle.book.c10.winTitle": "额外行动也能立即赢",
    "isle.book.c10.win":
      "当前主玩家或额外行动者达到至少 10 分，立即获胜。主玩家先获胜时，不再执行配对玩家的额外行动。其他人即使在非自己行动时达到 10 分，也须等到自己的主行动或额外行动开始。",
    "isle.book.c10.setupTitle": "开局、随机地图与在线计时",
    "isle.book.c10.setup1":
      "仍按正序、倒序各放一组村庄与道路，只按第二座村庄领取起始资源。本网站使用自由落子的随机开局；5 人局没有第六人的中立建筑。",
    "isle.book.c10.setup2":
      "延续本网站的随机地图方案：地形与港口洗牌，数字按扩展数量随机分配并避免红色 6/8 相邻。扩展的 2、12 各 2 枚，3、4、5、6、8、9、10、11 各 3 枚。这属于本网站的随机摆盘方式；官方扩展手册的可变摆盘使用字母顺序逆时针向内排列，跳过两片沙漠。",
    "isle.book.c10.setup3":
      "主行动与额外行动分别获得房主设置的完整回合时间。额外行动超时直接结束，不会自动掷骰。骑士、免费道路等必要操作仍使用独立计时。轮到额外行动也会发出回合提示音。",
    "isle.book.c10.note":
      "地图虽大，胜利仍只需 10 分。额外行动可更早花掉资源，但并没有提高弃牌门槛。",
    "isle.book.c10.link": "官方 2025 配对玩家规则 ↗",

    // Development cards
    "isle.card.knight.effect": "移动强盗，从相邻一位对手手中随机拿走 1 张资源。",
    "isle.card.knight.timing": "自己的回合，掷骰前或交易建造时。",
    "isle.card.knight.step1": "把强盗移动到另一块地形，沙漠也可以。",
    "isle.card.knight.step2": "从新地形周围的对手中选择一人，随机偷取 1 张资源。",
    "isle.card.knight.step3": "这张骑士计入已打出的骑士数量，可能获得最大骑士军队。",
    "isle.card.knight.example":
      "你的麦田被强盗封锁。掷骰前打出骑士，把强盗移走；接下来掷中麦田数字时，就能正常生产。",
    "isle.card.knight.note": "骑士不会触发弃一半资源。手里未打出的骑士不计入军队。",
    "isle.card.roads.effect": "免费放置最多 2 条道路，仍须满足连通规则。",
    "isle.card.roads.timing": "自己的回合，掷骰前或交易建造时。",
    "isle.card.roads.step1": "使用卡牌后，点击高亮边放下第一条道路。",
    "isle.card.roads.step2": "继续选择合法位置放置第二条；它可以连接刚放下的道路。",
    "isle.card.roads.step3": "如果棋子只剩一条，或已没有合法位置，就只放能够放下的数量。",
    "isle.card.roads.example":
      "你距离一个空交点还有两条边。打出修路，连续向那里延伸两条路，不需要支付木材或砖块。",
    "isle.card.roads.note": "不能穿过对手的村庄，也不能违反道路连通规则。修路本身没有直接胜利分。",
    "isle.card.plenty.effect": "从银行领取 2 张现有资源，可以相同，也可以不同。",
    "isle.card.plenty.timing": "自己的回合，掷骰前或交易建造时。",
    "isle.card.plenty.step1": "选择第一张资源，再选择第二张资源。",
    "isle.card.plenty.step2": "确认后，资源从银行进入你的手牌。",
    "isle.card.plenty.step3": "资源立即可用于接下来的交易或建造。",
    "isle.card.plenty.example":
      "你已有 2 麦子、1 矿石，离升级城市还缺 2 矿石。丰收时选择两次矿石，刚好补齐。",
    "isle.card.plenty.note": "不能选择银行没有的资源。若全银行合计不足两张，只领取实际剩余的数量。",
    "isle.card.monopoly.effect": "指定一种资源，获得所有对手手中该种资源。",
    "isle.card.monopoly.timing": "自己的回合，掷骰前或交易建造时。",
    "isle.card.monopoly.step1": "选择木材、砖块、羊毛、麦子或矿石中的一种。",
    "isle.card.monopoly.step2": "所有对手交出手中这种资源的全部数量。",
    "isle.card.monopoly.step3": "这些资源进入你的手牌；银行中的资源不受影响。",
    "isle.card.monopoly.example":
      "选择麦子。两位对手分别有 2 张和 3 张麦子，你得到 5 张；没有麦子的对手无需交牌。",
    "isle.card.monopoly.note": "只影响资源卡，不影响发展卡。不揭示对手其余资源的组成。",
    "isle.card.vp.effect": "每张提供 1 个隐藏胜利点，达到获胜条件时自动公开。",
    "isle.card.vp.timing": "无需主动打出；在自己的回合检查胜利。",
    "isle.card.vp.step1": "买到后保留在手中，对手只能看到你的发展卡总数。",
    "isle.card.vp.step2": "自己的分数显示已包含它；对手看到的分数暂不包含。",
    "isle.card.vp.step3": "当自己的回合达到至少 10 分，系统宣布获胜并公开卡牌。",
    "isle.card.vp.example":
      "你有 9 分，在自己的回合买到一张胜利点卡，立即达到 10 分获胜，不必等下一回合。",
    "isle.card.vp.note":
      "不受每回合一张行动卡的限制，也不受新购卡当回合禁用的限制。5 张胜利点卡效果相同。",
    "isle.card.art": "{name}卡原创插画",
    "isle.card.kind.vp": "+1 胜利点",
    "isle.card.kind.knight": "骑士卡",
    "isle.card.kind.progress": "进步卡",
    "isle.card.pirateKnight": "把连接主岛、最靠近起点的一艘普通船升级为战船。",
    // Cost chips
    "isle.card.cost.missing": "{count} {resource}",
    "isle.card.cost.separator": "、",
    "isle.card.cost.titleHave": "{resource}：需要 {need}，拥有 {have}",
    "isle.card.cost.titleBuild": "{resource}：需要 {need}，建造费用",
    "isle.card.cost.ariaHave": "{resource}需要{need}，拥有{have}",
    "isle.card.cost.aria": "{resource}需要{need}",

    // Seafarers: scenario picker and table status
    "isle.sea.random": "随机选一个场景",
    "isle.sea.randomPicked": "随机选中：{name}",
    "isle.sea.randomHint": "仅从航海家九个场景中等概率选择",
    "isle.sea.pickerLabel": "选择航海家场景",
    "isle.sea.wonderRace": "奇迹竞赛",
    "isle.sea.piratesGoal": "10 分＋要塞",
    "isle.sea.points": "{target} 分",
    "isle.sea.desc.shores": "从主岛出海，在每座新岛的第一座村庄额外得 2 分。",
    "isle.sea.desc.islands": "选择自己的家园岛，向其他岛屿拓展，每座新岛额外得 2 分。",
    "isle.sea.desc.fog": "延伸路线揭开未知海域，发现陆地获得资源；本场景没有登岛加分。",
    "isle.sea.desc.desert": "翻越沙漠或扬帆出海，首次开发每个新区域额外得 2 分。",
    "isle.sea.desc.tribes": "驶向远岸领取胜利点、发展卡和可迁移港口。",
    "isle.sea.desc.cloth": "建立村落贸易，每两匹布得 1 分；村落耗尽也会结束比赛。",
    "isle.sea.desc.pirates": "升级战船，击退巡航海盗，并夺回自己的要塞。",
    "isle.sea.desc.wonders": "独占并建造一座奇迹：完成四级，或在进度领先时达到 10 分。",
    "isle.sea.desc.world": "随机生成海陆与数字，轮流摆放港口，首次定居新岛额外得 1 分。",
    "isle.sea.status": "航海家 · {name}",
    "isle.sea.statusPirates": "10 分＋夺回要塞",
    "isle.sea.summary": "本局要点",
    "isle.sea.shipRule":
      "船：1 木材＋1 羊毛。道路与船经自己的村庄或城市连接。每次行动最多移动 1 艘符合条件的旧船。",
    "isle.sea.startMain": "初始村庄只能放在主岛。",
    "isle.sea.startIslands": "放置初始村庄的岛是你的家园岛；以后到其他岛定居才有奖励。",
    "isle.sea.startFog": "初始村庄放在已知陆地；伸入迷雾的路线会发现新地块。",
    "isle.sea.bonus":
      "你的新区域奖励：{count} 分。地图按实际开局人数采用官方场景布局；五至六人使用配对回合。",

    // Seafarers: gold choice
    "isle.sea.goldPirates": "击退海盗的奖励，在生产或七点弃牌前领取。",
    "isle.sea.goldField": "金矿产出可以换成任意资源。",
    "isle.sea.goldCount": "你应领取 <b>{count}</b> 张，已选 <b>{chosen}</b> 张。",
    "isle.sea.goldStock": "银行 {bank} · 你有 {have}",
    "isle.sea.goldLess": "少选一张{resource}",
    "isle.sea.goldMore": "多选一张{resource}",
    "isle.sea.goldPlus": "＋",
    "isle.sea.goldTake": "领取 {count} 张资源",
    "isle.sea.goldNote":
      "多人同时获得金矿产出时，从当前玩家开始按座位顺序选择；银行不足时领取剩余可用数量。",

    // Seafarers: manual
    "isle.sea.manualNav": "航海家手册章节",
    "isle.sea.source": "规则依据：",
    "isle.sea.sourceLink": "CATAN 航海家 2025 规则及 5–6 人扩展",
    "isle.sea.sourceEnd": "。原创建模与美术，非官方产品。",
    "isle.sea.ch0.title": "选场景与开局",
    "isle.sea.ch0.p0":
      "一局只使用一个场景，地图、目标分数和登岛奖励一起确定。创建房间后，所有朋友都能看到同一场景。人数不足时不能开始；三人、四人和五至六人使用相应地图。",
    "isle.sea.ch0.p1":
      "通常按正序、再倒序放两组初始建筑；卡坦布匹另加第三组，新世界先轮流放港口。沿海村庄旁可以免费放船，也可以放道路；通常在第二座村庄领取邻接资源；卡坦布匹改为第三座。金矿提供自选资源，海域和沙漠不产资源。",
    "isle.sea.ch0.p2":
      "新海岸与穿越沙漠的初始村庄必须在主岛；群岛与迷雾群岛可从已知岛屿中选择。所有村庄仍需满足间距规则，包括狭窄海峡的两岸。",
    "isle.sea.ch1.title": "造船与登陆",
    "isle.sea.ch1.p0":
      "每位玩家有 15 条道路和另外 15 艘船。造一艘船花 1 木材＋1 羊毛，放在海域边缘或海岸，连接自己的船或建筑。不能造在两块陆地之间，也不能越过对手建筑继续延伸。",
    "isle.sea.ch1.p1":
      "一条边只能容纳一条道路或一艘船。海岸上两者可以任选，但不能重叠。自己的道路和船必须在自己的村庄或城市处换接；仅仅碰到同一个空交点不算连通。",
    "isle.sea.ch1.p2":
      "船接到陆地的合法交点后，支付通常费用建村庄；可以从这个村庄继续修路深入岛上。船本身没有分数，登陆的村庄正常计 1 分，场景奖励另计。",
    "isle.sea.ch2.title": "移动旧船",
    "isle.sea.ch2.p0":
      "每个行动阶段最多免费移动 1 艘船。先选择“移动旧船”，点选可移动的船，再选合法新位置并确认；新位置可以在自己的另一条航线上。",
    "isle.sea.ch2.p1":
      "当次行动刚造的船不能移动。只有开放航线的末端船可移动；连接自己两处建筑的封闭航线不能拆，即使后来被对手建筑截断，也不会因此重新开放。",
    "isle.sea.ch2.p2":
      "环形航线是例外：环上只有自己一座建筑时，可移动紧邻该建筑的船；环上没有自己的建筑时，可从环中移出一艘。仍须满足旧船、海盗与次数限制。",
    "isle.sea.ch2.p3":
      "海盗所在海域边上的船不能移走，也不能把船移到被封锁的边。已移动的船仍计入自己的 15 艘供应。",
    "isle.sea.ch3.title": "海盗与强盗",
    "isle.sea.ch3.p0":
      "前四个场景和遗忘的部族：掷出 7 后，先按基础规则弃牌，再选择移动强盗或海盗，不能两个都移动。打出骑士也作同样选择。",
    "isle.sea.ch3.p1":
      "强盗只上已发现的陆地，封锁生产并可偷取邻接建筑主人的资源。海盗只去已知海域或外海；可从新海域边上有船的一位对手处随机拿 1 张资源。仅有沿海村庄、没有邻接船的玩家不能被海盗偷取。",
    "isle.sea.ch3.p2":
      "海盗阻止在该海域边缘造船及移入、移出船只，不阻止建村庄、城市或道路。海盗不扣分，也不截断最长路线。移到外海时没有偷取对象。",
    "isle.sea.ch4.title": "金矿与资源库存",
    "isle.sea.ch4.p0":
      "金矿不是第六种手牌。掷中金矿数字时，邻接村庄获得 1 张自选资源，城市获得 2 张，可以选择相同或不同资源。",
    "isle.sea.ch4.p1":
      "普通地块先结算；多人获得金矿产出时依次从银行选择。只可领取银行实际存在的资源，不凭空增加库存。选择期间暂停普通行动计时，使用特殊操作倒计时。",
    "isle.sea.ch4.p2":
      "到时未选完，系统从可用库存中随机选足应领数量；银行总量不足则只领现有数量。完成全部必要选择后恢复原步骤。",
    "isle.sea.ch5.title": "四个场景与得分",
    "isle.sea.ch5.p0":
      "新海岸 · 14 分：从主岛起步。你首次在每座小岛定居，村庄计 1 分，并额外得到 2 分；不要求你是全桌最早到岛的人。",
    "isle.sea.ch5.p1":
      "群岛 · 13 分：三至四人是四岛，五至六人是六岛。初始村庄所在岛是自己的家园岛。每首次在一座非家园岛定居，额外获得 2 分。",
    "isle.sea.ch5.p2":
      "迷雾群岛 · 12 分：没有登岛加分。路线到达未知地块边角时发现该地块；产资源的陆地立即给发现者 1 张对应资源，金矿可选 1 张；海域和沙漠没有发现奖励。",
    "isle.sea.ch5.p3":
      "穿越沙漠 · 14 分：主岛之外的小岛，以及沙漠另一侧的区域，均可在你首次定居时获得 2 分奖励。可以造船绕行，也可以修路穿越不产资源的沙漠。",
    "isle.sea.ch6.title": "迷雾探索的细节",
    "isle.sea.ch6.p0":
      "未知地块与数字分别洗牌，顺序只保存在服务器上。所有人同时看到发现结果；查看网页不能提前读取未来地形。",
    "isle.sea.ch6.p1":
      "建路、造船或移动船到达未知交点时会触发探索。不额外掷骰；如果发现陆地，放上该场景牌堆中的数字。探索数字不套用基础地图“红色数字不相邻”的限制。",
    "isle.sea.ch6.p2":
      "发现陆地不会凭空放置村庄，也不意味着立刻获得该地块之后的生产。仍需连通路线、满足间距并付费定居。未发现区域不能放强盗或海盗。",
    "isle.sea.ch7.title": "最长路线与发展卡",
    "isle.sea.ch7.p0":
      "除卡坦布匹和海盗群岛外，最长道路扩展为最长路线：连续的道路和船都可以计入，首次至少 5 段，奖励 2 分；分支不能全部相加，道路与船的交接必须有自己的建筑。",
    "isle.sea.ch7.p1":
      "修路卡：免费放 2 条路、2 艘船，或各一个，依次处理。不能在卡牌两次放置之间插入付费建村庄；没有剩余棋子或合法位置时按实际可放数量完成。",
    "isle.sea.ch7.p2":
      "除海盗群岛外，骑士卡移动强盗或海盗，仍累计骑士数量，最大骑士军队规则保留。丰收、垄断和胜利点卡维持基础效果；新购行动卡仍要等自己下一次行动才能使用。",
    "isle.sea.ch8.title": "遗忘的部族",
    "isle.sea.ch8.p0":
      "目标 13 分。只可在有数字地块旁建村庄；外围无数字岛屿是部族领地，不可殖民。强盗开始可在外围沙漠，移动后只可进入有数字地块。",
    "isle.sea.ch8.p1":
      "船新建或移动到奖励所在的边时，立即领取该处唯一一份奖励。红色奖章得 1 分；书本给一张暗置发展卡，视同本次刚买，行动卡下次行动才可用，胜利点立即计入自己的分数。",
    "isle.sea.ch8.p2":
      "港口奖励需要搬到自己的沿海村庄或城市旁，并与已有港口至少隔一条边；可用位置会高亮。必须先放港口才能继续原步骤，放好即可使用兑换比例。没有合法位置时先持有，之后自己行动出现位置再放。",
    "isle.sea.ch8.p3":
      "三至四人有 8 个得分奖励、4 张发展卡、6 个可迁移港口；五至六人是 10 个得分奖励、6 张卡、8 个港口。发展卡暗置顺序只保存在服务器。",
    "isle.sea.ch9.title": "卡坦布匹",
    "isle.sea.ch9.p0":
      "目标 14 分。开局在南北两座大岛放三组村庄和道路／船：第一轮正序、第二轮倒序、第三轮正序；只按第三座村庄领取起始资源。中央小岛不许建村庄或放强盗，没有最长路线奖励。",
    "isle.sea.ch9.p1":
      "小岛角上的数字代表村落。每个村落起始有 5 匹布，另有公共库存 10 匹；三至四人 8 个村落，五至六人 12 个。船从自己的建筑接到村落时建立贸易，立即从该村落领 1 匹布。每个玩家可和同一村落建立一次贸易。",
    "isle.sea.ch9.p2":
      "掷中村落数字，所有已建立贸易的玩家各领 1 匹。先消耗村落库存，最后一次不足的部分才由公共库存补齐；一个已经空了的村落以后不再产布。布匹不是资源手牌，不能用来建造或交易，不受七点弃牌影响。",
    "isle.sea.ch9.p3":
      "每两匹布算 1 分，单独一匹暂不计分。接到村落的航线视为封闭，不能拆其中的船，但可以继续延伸。建立至少一处村落贸易后才可移动海盗；海盗偷取时可选资源或 1 匹布。",
    "isle.sea.ch9.p4":
      "自己的行动达到 14 分立即获胜。若已有至少 5 个村落售罄，则在当次行动结束时按所有玩家总分结算，平分者再比布匹数量。两项仍完全相同，本站显示并列获胜，不额外随机决定。",
    "isle.sea.ch10.title": "海盗群岛：舰队与战船",
    "isle.sea.ch10.p0":
      "目标是同时达到 10 分并夺回自己的要塞。没有强盗、最长路线、最大骑士军队。每人先有地图预置的一座主岛村庄和一艘船，再正常放两组初始建筑；自己的要塞还占用一枚村庄棋子，但夺回前不计分、不生产。",
    "isle.sea.ch10.p1":
      "每次主行动掷骰后，海盗舰队先沿箭头前进，格数取两颗骰子中较小的值；这个值也是舰队战力。先处理袭击，再生产或处理七点。五至六人地图带 ! 的格子不会发起袭击。",
    "isle.sea.ch10.p2":
      "舰队停在你的建筑旁，比你的战船总数更强时，随机失去 1 张资源，再为每座城市多失去 1 张，最多失去现有手牌。你的战船更多时，先从银行选 1 张奖励资源；相同则无事发生。",
    "isle.sea.ch10.p3":
      "骑士卡把连接主岛的普通船中最靠近起点的一艘升级为战船；仍遵守旧卡与每次行动一张的限制。三人局移除全部胜利点卡；四至六人把这些卡作为额外骑士，因此本场景不再有隐藏胜利点卡。",
    "isle.sea.ch10.p4":
      "掷出 7 仍按超过七张弃一半；之后当前玩家从任意一位对手随机拿 1 张资源，不再移动任何强盗或海盗。",
    "isle.sea.ch11.title": "海盗群岛：登陆与攻城",
    "isle.sea.ch11.p0":
      "通向西侧的远征只能是一条不分叉的船线，从主岛建筑出发，先接到自己的彩色旗帜登陆点，再到自己的要塞。界面提供同样短的合法路线，不能绕远路封堵别人；主岛沿岸仍可经营其他路线。",
    "isle.sea.ch11.p1":
      "航线抵达旗帜后，可按普通费用在这里建村庄。其他西侧位置不可殖民。普通船与战船共同占用 15 艘船的库存；战船被击沉后也回到库存，重新建造时仍是普通船。",
    "isle.sea.ch11.p2":
      "当自己的行动结束且航线连到未夺回的要塞时，自动进攻并掷一颗战斗骰。比较这条航线内战船数与骰点：大于骰点移除一层防御；小于损失最靠近要塞的两艘船；相等损失最近的一艘。无论结果如何，攻城后立即结束行动。",
    "isle.sea.ch11.p3":
      "要塞有三层防御。移除最后一层后，这枚村庄恢复为正常建筑，计 1 分、收资源、可升级城市。所有玩家的要塞都夺回后，海盗舰队退场。仅达到 10 分但未夺回要塞，不能获胜。",
    "isle.sea.ch12.title": "卡坦奇迹",
    "isle.sea.ch12.p0":
      "初始建筑只放主岛，不能放在城墙、桥头、灯塔标记和桥头／灯塔相邻禁止位置。后续可正常在标记处建造。没有海盗；首次在每座外岛定居额外得 1 分。",
    "isle.sea.ch12.p1":
      "满足某座奇迹的条件后可免费领取；领取即独占，每位玩家最多一座，不能更换。长城需要城墙标记处建筑；大桥需要桥头建筑；大剧院需要两座城市；城堡需要一座城市且至少 6 分；纪念碑需要港口城市与至少五段的连续路线。五至六人另加灯塔和大图书馆。",
    "isle.sea.ch12.p2":
      "每座奇迹共四级，每一级支付卡面相同的五张资源。可在一次行动连续建多级，只要付得起。领取条件只在领取时检查；之后即使最长路线变化，也保留建设资格。",
    "isle.sea.ch12.p3":
      "长城每级 3 砖＋1 木＋1 麦；大桥及灯塔每级 3 木＋1 羊＋1 麦；大剧院及大图书馆每级 1 砖＋1 木＋3 羊；城堡每级 1 砖＋1 麦＋3 矿；纪念碑每级 3 麦＋2 矿。",
    "isle.sea.ch12.p4":
      "胜利有两条路：自己的奇迹完成第四级，立即获胜；或自己的总分至少 10 分，同时奇迹已完成级别严格领先所有对手。只领取但还没建成第一级，不算领先。奇迹等级本身不是胜利点。",
    "isle.sea.ch13.title": "新世界",
    "isle.sea.ch13.p0":
      "目标 12 分，每局随机生成整个海陆布局与数字。三至四人用 42 块地形，五至六人用 63 块。本站采用相同地形及数字数量，分开相邻的 6／8，并不给金矿红色数字。",
    "isle.sea.ch13.p1":
      "地图生成后先轮流放港口：当前随机港口类型显示在面板中，点击合法海岸并确认；任意两港之间至少隔一条边。所有港口放完后，第一位玩家开始正常的正序／倒序村庄放置。",
    "isle.sea.ch13.p2":
      "初始村庄所在岛都是自己的家园岛。以后首次在每座非家园岛定居额外得 1 分，其他玩家是否到过不影响你的奖励。沙漠仍属于它所在的连续岛屿，不会单独把岛切成两个得分区域。",
    "isle.sea.ch13.p3":
      "强盗与海盗都从棋盘外开始，之后按普通航海家规则移动。本站提供规则书的随机新世界玩法，暂不包含规则书最后建议的手工移动地块、自由增减地形等自创地图编辑功能。",
    "isle.sea.ch14.title": "五至六人与计时",
    "isle.sea.ch14.p0":
      "主玩家掷骰、处理生产并行动，然后指定配对玩家获得一次不掷骰的额外行动。额外行动仍可造船、移动 1 艘旧船、海运兑换和使用旧发展卡，但不能与其他玩家交易。",
    "isle.sea.ch14.p1":
      "主行动与额外行动分别计算移船和使用行动卡的次数；在自己下一次行动，上一行动买到的发展卡和造好的船不再属于“本次新购”。",
    "isle.sea.ch14.p2":
      "达到本场景目标分数时，在自己的主行动或额外行动都可立即获胜。房间倒计时、弃牌、掉线重连和超时结束继续沿用基础版。",
  },
  {
    // Rulebook: navigation
    "isle.book.nav": "Rulebook chapters",
    "isle.book.contents": "Contents",
    "isle.book.subtitle": "Catan · Base game and extension rules",
    "isle.book.searchLabel": "Search the chapters",
    "isle.book.searchPlaceholder": "Search chapters or cards…",
    "isle.book.noMatch": "No chapter matches. Try “knight” or “harbor”.",
    "isle.book.pageLabel": "{title}: chapter text",
    "isle.book.kicker": "Rules / {n}",
    "isle.book.prev": "Previous",
    "isle.book.next": "Next",
    "isle.book.example": "Example",

    // Rulebook: chapter titles and search keywords
    "isle.book.ch0.title": "Getting Started",
    "isle.book.ch0.keywords": "goal players beginner basics controls 10 points win",
    "isle.book.ch1.title": "The Island",
    "isle.book.ch1.keywords":
      "terrain hexes resources probability numbers dice lumber brick wool grain ore desert",
    "isle.book.ch2.title": "Setup Phase",
    "isle.book.ch2.keywords":
      "setup start order reverse starting resources first player settlement road",
    "isle.book.ch3.title": "How a Turn Works",
    "isle.book.ch3.keywords": "turn roll dice production trade build end bank shortage",
    "isle.book.ch4.title": "Building Costs",
    "isle.book.ch4.keywords":
      "build costs lumber brick wool grain ore road settlement city distance rule",
    "isle.book.ch5.title": "Trading and Harbors",
    "isle.book.ch5.keywords": "trade bank harbor ship offer maritime domestic exchange 2:1 3:1 4:1",
    "isle.book.ch6.title": "The Robber and Discarding",
    "isle.book.ch6.keywords": "robber seven 7 discard steal knight",
    "isle.book.ch7.title": "Development Cards",
    "isle.book.ch7.keywords":
      "development cards knight road building year of plenty monopoly victory point 25",
    "isle.book.ch8.title": "Awards and Winning",
    "isle.book.ch8.keywords": "longest road largest army scoring victory win tie 10 points",
    "isle.book.ch9.title": "Online Table FAQ",
    "isle.book.ch9.keywords":
      "disconnect reconnect refresh phone mobile browser invite sound animation hand room ready timer",
    "isle.book.ch10.title": "5–6 Player Extension",
    "isle.book.ch10.keywords":
      "5 6 five six extension paired players main turn extra turn 30 34 24 differences",

    // Chapter 1: Getting started
    "isle.book.c0.lead":
      "Each player starts with two settlements and two roads. Roll for resources, then trade, build and use development cards to earn points. The first player to reach 10 points on their own turn wins.",
    "isle.book.c0.players": "3–6 players",
    "isle.book.c0.goal": "10 points to win",
    "isle.book.c0.editions": "Base + extension",
    "isle.book.c0.threeTitle": "Three things to remember",
    "isle.book.c0.three1":
      "<b>Roll for resources.</b> Every hex with the rolled number produces, and every player with a building next to it can collect.",
    "isle.book.c0.three2":
      "<b>Trade for what you're missing.</b> Make deals with the player whose turn it is, or trade with the bank or a harbor.",
    "isle.book.c0.three3":
      "<b>Build for points.</b> A settlement is worth 1 point and a city 2. Roads take you to new places.",
    "isle.book.c0.scoreTitle": "How to get 10 points",
    "isle.book.c0.scoreSettlement": "Settlement<b>1 point each</b>",
    "isle.book.c0.scoreCity": "City<b>2 points each</b>",
    "isle.book.c0.scoreRoad": "Longest Road<b>2 points</b>",
    "isle.book.c0.scoreArmy": "Largest Army<b>2 points</b>",
    "isle.book.c0.scoreVp": "Victory Point card<b>1 point each</b>",
    "isle.book.c0.note":
      "You must reach 10 or more points <strong>on your own turn</strong>. Your score includes your hidden Victory Point cards, which your opponents can't see yet.",
    "isle.book.c0.boardTitle": "Using the board",
    "isle.book.c0.board1":
      "On your turn, the next step is shown below the board. Once you choose what to build, the legal intersections or paths light up. Click one to see a see-through preview with its cost and effect, then click “Confirm build” to place it and pay. Until you confirm, you can pick another spot or click “Cancel preview”. Setup and free roads use the same confirm step.",
    "isle.book.c0.board2":
      "Playing for the first time? Try the Tutorial on the home page first: 30 steps with two practice friends, from setup to a 10-point win. You can review it by chapter and pick up where you left off.",

    // Chapter 2: The island
    "isle.book.c1.intro":
      "The base game island has 19 terrain hexes (see the last chapter for 5–6 players). A hex's number token decides when it produces, and its terrain decides what it produces.",
    "isle.book.c1.terrain.wood": "Forest · 4 hexes",
    "isle.book.c1.terrain.brick": "Hills · 3 hexes",
    "isle.book.c1.terrain.wool": "Pasture · 4 hexes",
    "isle.book.c1.terrain.grain": "Fields · 4 hexes",
    "isle.book.c1.terrain.ore": "Mountains · 3 hexes",
    "isle.book.c1.bank": "19 cards in the bank",
    "isle.book.c1.desert":
      "The last hex is the desert. It has no number, produces nothing, and is where the robber starts.",
    "isle.book.c1.placesTitle": "Reading the board",
    "isle.book.c1.place1":
      "<b>Intersection:</b> a corner of a hex, where settlements and cities go.",
    "isle.book.c1.place2": "<b>Path:</b> the edge between two intersections, where roads go.",
    "isle.book.c1.place3":
      "<b>Little ships on the coast:</b> harbors. You can use one if you have a settlement or city on either of the two intersections it connects to.",
    "isle.book.c1.oddsTitle": "Why everyone likes 6 and 8",
    "isle.book.c1.odds":
      "Two six-sided dice have 36 equally likely outcomes. Totals closer to 7 usually come up more often: the more dots under a number, the more often it produces. A 7 produces nothing and moves the robber instead.",
    "isle.book.c1.chart": "Odds of each total with two dice",
    "isle.book.c1.example":
      "You have a settlement and a friend has a city next to the same Fields hex numbered 8. Whenever anyone rolls an 8, you take 1 Grain and your friend takes 2 Grain.",

    // Chapter 3: Setup
    "isle.book.c2.intro":
      "This site uses a random board and keeps high-frequency numbers such as 6 and 8 apart. A dice roll decides who goes first, and the others follow in their seating order.",
    "isle.book.c2.setsTitle": "Everyone places two free sets",
    "isle.book.c2.set1":
      "<b>Round one, in order:</b> Starting with the first player, everyone places 1 settlement and then 1 road connected to it.",
    "isle.book.c2.set2":
      "<b>Round two, in reverse:</b> The last player places a second set right away, then play goes back the other way.",
    "isle.book.c2.set3":
      "<b>Starting resources:</b> Take 1 matching resource for each hex next to your second settlement only. The desert gives nothing.",
    "isle.book.c2.sequence": "4-player example",
    "isle.book.c2.distanceTitle": "The distance rule applies in setup too",
    "isle.book.c2.distance1":
      "A settlement can't be right next to anyone's settlement or city. Every adjacent intersection must be empty, so there are always at least two paths between two buildings.",
    "isle.book.c2.distance2":
      "Your two setup settlements don't need to be connected; each free road only has to touch the settlement you just placed. After setup, new settlements must connect to your own roads.",
    "isle.book.c2.example":
      "Your second settlement touches Forest, Hills and Fields, so you start with 1 Lumber, 1 Brick and 1 Grain. Your first settlement gives no starting resources.",
    "isle.book.c2.note":
      "Don't look only at the numbers. The mix of resources, room to expand later and nearby harbors all shape your next moves.",

    // Chapter 4: A turn
    "isle.book.c3.flowCard": "Play an older card (optional)",
    "isle.book.c3.flowRoll": "Roll",
    "isle.book.c3.flowProduce": "Production / robber",
    "isle.book.c3.flowBuild": "Trade and build",
    "isle.book.c3.flowEnd": "End turn",
    "isle.book.c3.rollTitle": "1 · Roll both dice",
    "isle.book.c3.roll1":
      "On your turn, click “Roll dice”. When the dice land, every hex with that number produces. Each settlement gets 1 card and each city 2; a player with several buildings on the hex gets them all. The hex with the robber produces nothing.",
    "isle.book.c3.roll2":
      "The animation shows the results the server confirmed. Resources fly from the hexes to your resource bar or to the player who gets them, and the numbers show how many were actually received. Afterward, “Last roll” stays below the board and lists what you actually got from each hex. If you got nothing, it explains why: no matching hex, the robber, or a bank shortage.",
    "isle.book.c3.sevenTitle": "2 · If a 7 is rolled",
    "isle.book.c3.seven":
      "Nothing is produced. Everyone who must discard does so first, then the current player moves the robber and chooses someone to steal from. No trading or building until that's done.",
    "isle.book.c3.buildTitle": "3 · Trade and build in any order",
    "isle.book.c3.build1":
      "This site uses a combined phase: trade, build, then trade and build again, as long as your resources and pieces allow. Buying development cards also happens in this phase.",
    "isle.book.c3.build2":
      "You can buy any number of development cards in a turn, but play at most 1 action card. A card you already had can be played before rolling, but not in the middle of another step such as discarding or moving the robber.",
    "isle.book.c3.endTitle": "4 · Click End turn",
    "isle.book.c3.end":
      "Play passes to the next player, and any open trade offers are cleared. On other players' turns you can still collect resources from their rolls or trade with the current player.",
    "isle.book.c3.shortTitle": "When the bank runs short",
    "isle.book.c3.short":
      "The base game has only 19 cards of each resource, and the extension 24. If the bank can't pay a resource to everyone who should get it, nobody gets that resource this time; other resources are paid as usual. If only one player should get it, that player takes whatever the bank has left.",
    "isle.book.c3.example":
      "Your city should get 2 Ore, but the bank has only 1 left. If nobody else should get Ore, you take that last card. If another player should also get Ore, neither of you gets any this time.",

    // Chapter 5: Building costs
    "isle.book.c4.intro":
      "Building costs go back to the bank. In the build bar, each small resource icon is shown on its own: colored means you have it, gray means you're still missing it. The numbers next to them show how many you have / how many you need.",
    "isle.book.c4.road": "Road",
    "isle.book.c4.roadNote": "No points · 15 per player",
    "isle.book.c4.settlement": "Settlement",
    "isle.book.c4.settlementNote": "1 point · 5 per player",
    "isle.book.c4.city": "City",
    "isle.book.c4.cityNote": "2 points · 4 per player",
    "isle.book.c4.development": "Development card",
    "isle.book.c4.developmentNote": "Drawn at random · 25 in the base game / 34 in the extension",
    "isle.book.c4.roadsTitle": "Roads: extend your own network",
    "isle.book.c4.roads":
      "A new road must connect to your own road, settlement or city, and each path holds at most one road. An opponent's building blocks your road: you can't continue on its far side. You can build roads along the coast too.",
    "isle.book.c4.settlementsTitle": "Settlements: a road and some distance",
    "isle.book.c4.settlements":
      "A new settlement goes on an empty intersection connected to your road, and no adjacent intersection may hold a settlement or city, including your own. Legal spots are highlighted for you.",
    "isle.book.c4.citiesTitle": "Cities: upgrades only",
    "isle.book.c4.cities":
      "Pay 2 Grain + 3 Ore and choose one of your settlements to upgrade. The settlement piece goes back to your supply for later use. A city is worth 2 points, so upgrading gains you 1 point, and each adjacent hex now pays you 2 cards instead of 1.",
    "isle.book.c4.blockedTitle": "Why can't I click it when I have the resources?",
    "isle.book.c4.blocked1":
      "It isn't your turn yet, or you haven't rolled or finished with the robber.",
    "isle.book.c4.blocked2": "There's no legal place to put it.",
    "isle.book.c4.blocked3": "You're out of that piece, or the development cards have run out.",
    "isle.book.c4.blocked4": "An action is still syncing with the server.",
    "isle.book.c4.example":
      "You have 1 Brick and 0 Lumber. The road button is unavailable for now, but the Brick icon stays colored and Lumber shows as missing, with the hint “Need 1 more Lumber”.",

    // Chapter 6: Trading and harbors
    "isle.book.c5.friendsTitle": "Trading with players",
    "isle.book.c5.friends1":
      "Click “Trade” → “Trade with players”, choose what you'll give and what you want, then send the offer. The current player can make an offer to everyone or to one player; other players can only make offers to the current player.",
    "isle.book.c5.friends2":
      "Offer cards show “You give / You get” from your point of view and name the other player. If someone is short, the card shows which resources and how many are missing. Accept an offer you like, or click “Decline” if you don't want it. The player who made the offer sees how many players declined and who, and how many haven't answered yet (not counting themselves); once everyone has declined, they can withdraw it and make a new one. Declining affects only that offer and costs you nothing. Both sides' resources change hands at the same moment. You can also withdraw your own offer. Every trade must include the player whose turn it is: two other players can't trade with each other.",
    "isle.book.c5.rule1": "Both sides must give resources. No gifts or loans.",
    "isle.book.c5.rule2": "You can't trade a resource for the same resource.",
    "isle.book.c5.rule3":
      "You can't trade development cards, buildings, future income or promises.",
    "isle.book.c5.rule4":
      "If either side's resources have changed, the old offer may no longer be valid and has to be made again.",
    "isle.book.c5.bankTitle": "Trading with the bank or a harbor",
    "isle.book.c5.bank": "Bank",
    "isle.book.c5.bankText":
      "Trade 4 of the same resource for 1 of any resource the bank has. No harbor needed.",
    "isle.book.c5.generic": "Generic harbor",
    "isle.book.c5.genericText": "Trade 3 of any one resource for 1 resource the bank has.",
    "isle.book.c5.special": "Special harbor",
    "isle.book.c5.specialText":
      "Trade 2 of the resource shown next to the ship for 1 resource the bank has.",
    "isle.book.c5.harbor":
      "To use a harbor, you need a settlement or city on one of the two intersections its ship connects to. A road reaching the harbor isn't enough. Harbor rates don't stack, but your best rate is used automatically.",
    "isle.book.c5.example":
      "You have a 2:1 lumber harbor: 2 Lumber buys 1 Ore, and 4 Lumber buys 2 Ore. Other resources still trade with the bank at 4:1, unless you also have another harbor that applies.",
    "isle.book.c5.note":
      "Maritime trade happens only during your own trade and build phase. If you just built a settlement on a harbor, you can use its rate that same turn.",

    // Chapter 7: The robber
    "isle.book.c6.sevenTitle": "Rolling a 7: discard first, then move",
    "isle.book.c6.seven1":
      "<b>Count everyone's resource cards.</b> Anyone with more than 7 must discard half, rounded down. Development cards don't count.",
    "isle.book.c6.seven2":
      "<b>Each player chooses what to discard.</b> The number required is shown; choose and confirm, and the cards go back to the bank.",
    "isle.book.c6.seven3":
      "<b>The current player must move the robber.</b> Pick a different hex (the desert counts). It can't stay where it is.",
    "isle.book.c6.seven4":
      "<b>Choose an adjacent opponent.</b> Take 1 random resource card from their hand. You can't name the type.",
    "isle.book.c6.keep": "{cards} cards<b>no discard</b>",
    "isle.book.c6.discard": "{cards} cards<b>discard {count}</b>",
    "isle.book.c6.blockedTitle": "A blocked hex",
    "isle.book.c6.blocked":
      "As long as the robber stays there, that whole hex produces nothing, whether the buildings around it are yours or your opponents'. Other hexes with the same number produce as usual.",
    "isle.book.c6.nobodyTitle": "When there's no one to steal from",
    "isle.book.c6.nobody":
      "If no opponent with resource cards is next to the new hex, just carry on with your turn after moving. If several opponents can be robbed, choose only one; this site lists only adjacent opponents who have something to steal. Development cards are never stolen.",
    "isle.book.c6.example":
      "The robber sits on a Forest numbered 6. When a 6 is rolled, that Forest pays no Lumber, but another 6 Fields without the robber still pays Grain.",
    "isle.book.c6.note":
      "<strong>A Knight is not the same as rolling a 7:</strong> it moves the robber and steals a card, but nobody has to discard half their resources.",

    // Chapter 8: Development cards
    "isle.book.c7.deck": "25 cards in the base game, 5 effects",
    "isle.book.c7.deckCounts":
      "14 Knight · 2 Road Building · 2 Year of Plenty · 2 Monopoly · 5 Victory Point",
    "isle.book.c7.extension":
      "The 5–6 player extension has 34: 20 Knights, 5 Victory Points and 3 of each of the others. The effects are the same; for playing cards across main and extra turns, see the extension chapter.",
    "isle.book.c7.rulesTitle": "Four general rules first",
    "isle.book.c7.rule1":
      "Pay 1 Wool + 1 Grain + 1 Ore to buy 1 card at random from the deck. You can't choose which.",
    "isle.book.c7.rule2":
      "You can play at most 1 action card per turn, and not on the turn you bought it.",
    "isle.book.c7.rule3":
      "On your turn, you can play an action card you already had, either before rolling or while trading and building.",
    "isle.book.c7.rule4":
      "Victory Point cards don't need to be played: their hidden points count automatically, and the action card limits above don't apply to them.",
    "isle.book.c7.status": "{count} in the starting deck",
    "isle.book.c7.howTo": "{name} · How to play",
    "isle.book.c7.note":
      "Played action cards don't go back into the deck. The number of Knights played is public; which cards you bought and your unplayed cards are visible only to you.",

    // Chapter 9: Awards and winning
    "isle.book.c8.roadTitle": "Longest Road · 2 points",
    "isle.book.c8.road1":
      "The first player with an unbroken road of at least 5 segments gets it. Each segment counts only once: at a fork you can't simply add up every branch. Loops count, but no edge is counted twice.",
    "isle.book.c8.road2":
      "Another player must build a strictly longer road to take it. If an opponent legally builds a settlement on your road, the road is broken and lengths are recalculated.",
    "isle.book.c8.road3":
      "In a tie, the current holder keeps it as long as they are still among the longest. If the holder's road was broken and fell behind, and more than one player now ties for longest, nobody holds it for now.",
    "isle.book.c8.armyTitle": "Largest Army · 2 points",
    "isle.book.c8.army":
      "The first player to have <strong>played</strong> at least 3 Knights gets it. Another player takes it by playing strictly more Knights; a tie doesn't move it. Knights bought but not yet played don't count.",
    "isle.book.c8.winTitle": "Checking for a win",
    "isle.book.c8.win1":
      "You win only when your total reaches 10 or more points on your turn. That includes buildings, the two awards and your unrevealed Victory Point cards. Your hidden cards are already included in the score you see for yourself.",
    "isle.book.c8.win2":
      "If an award moves to you on someone else's turn and gives you 10 points, you must wait for your own turn, and scores may still change in the meantime. If you buy a Victory Point card on your turn that brings you to 10, you win at once.",
    "isle.book.c8.example":
      "You have 2 settlements (2 points), 3 cities (6 points) and 2 hidden Victory Point cards (2 points): 10 points in all. You win on your turn; until then, your opponents saw only your 8 public points.",

    // Chapter 10: Online table FAQ
    "isle.book.c9.inviteTitle": "Inviting friends",
    "isle.book.c9.invite":
      "Create a table for the base game (3–4 players) or the extension (5–6 players), then copy the invite link and send it to friends, or send them the 8-character room code. Friends join with a nickname, everyone gets ready, and the host starts. The base game needs at least 3 players, the extension at least 5.",
    "isle.book.c9.againTitle": "Playing again",
    "isle.book.c9.again":
      "Click “View score recap” to see everyone's settlements, cities, Victory Point cards, awards and totals. When the host clicks “Play again”, the room code and seats stay and the board and resources reset. Once everyone is ready again, the host starts the new game; the waiting room can still show the last game's scores.",
    "isle.book.c9.offlineTitle": "Will I lose my game if I disconnect or refresh?",
    "isle.book.c9.offline":
      "The room is saved on the server. A short dropout shows a reconnecting status and syncs again when you're back. Refreshing or reopening the invite link in the same browser takes you back to your seat.",
    "isle.book.c9.offlineNote":
      "Your seat pass is stored in a cookie in this browser. If you clear site data, switch browsers or change devices, you can't take back your old seat. With timers on, closing the page doesn't pause the countdown; timeouts are applied the next time any player's request reaches the server. While everyone is offline, the game doesn't keep moving on its own.",
    "isle.book.c9.clockTitle": "Turn timers and automatic actions",
    "isle.book.c9.clock1":
      "The host sets the timers when creating the room or in the waiting room: 30–900 seconds per turn, or no timer. Discarding, moving the robber and stealing, and placing free roads each use a special step time of 30–180 seconds. New rooms default to 120 seconds per turn and 60 seconds for special steps. After a change is saved, everyone has to get ready again. Older rooms and tutorials are untimed by default.",
    "isle.book.c9.clock2":
      "In setup, a settlement and its road share one time limit. During a normal turn, the dice and resource animations don't use up your time. A special step pauses the turn timer, and the remaining time resumes afterward. Moving the robber and stealing share one time limit.",
    "isle.book.c9.clock3":
      "When a normal turn times out, the dice are rolled for you (if you hadn't rolled), the required steps are handled, and the turn ends. When a special step times out, the game only discards at random, makes a legal robber move and steal, or places your remaining free roads, and then the turn resumes. It never buys, trades or pays to build anything for you. The server keeps the official time, so allow a moment to sync after the display reaches zero.",
    "isle.book.c9.fairTitle": "Are the dice and card draws fair?",
    "isle.book.c9.fair1":
      "Real games use the server's cryptographic random numbers. Each die is independent, with 1–6 equally likely, and nothing is adjusted for bad luck or for who's winning. The totals 2 through 12 can be made in 1, 2, 3, 4, 5, 6, 5, 4, 3, 2 and 1 ways, 36 in all: a 7 has a 6/36 chance, and a 6 or an 8 each 5/36. Streaks of the same number can still happen.",
    "isle.book.c9.fair2":
      "The development deck (25 cards in the base game, 34 in the extension) is shuffled once, then cards are drawn one at a time without replacement. At the start, the odds are Knight 14/25, Victory Point 5/25 and each of the three action cards 2/25; after that they change with the cards left. In the extension, the starting odds are Knight 20/34, Victory Point 5/34 and each of the others 3/34. Tutorial dice and hands are fixed teaching examples.",
    "isle.book.c9.privacyTitle": "Can others see my cards?",
    "isle.book.c9.privacy":
      "Friends see only how many resource cards and development cards you have, and your public score. Your actual resources, unplayed cards and hidden points are visible only to you. When the game ends, hands and full scores are revealed. Production is public, but the type of a stolen resource or a newly bought card is never shown to others in an animation.",
    "isle.book.c9.zoomTitle": "Can't see the board clearly?",
    "isle.book.c9.zoom":
      "Use the zoom in and zoom out buttons at the bottom right of the board. On a phone you can scroll the board. Highlighted intersections are spots for settlements or cities, and dashed lines are spots for roads. You can also select with Tab and confirm with Enter or Space.",
    "isle.book.c9.soundTitle": "Sound and animation",
    "isle.book.c9.sound":
      "Sound is on by default. There's an alert at the start of each player's turn and a different one when you need to discard. Browsers allow sound only after your first click on the page; if prompted, click “Enable alerts”. You can turn sound off at the top right, and the choice is remembered. Sound in the background still depends on your browser and device mute settings. Animations only illustrate actions that are already confirmed and never change dice or resources. If your system has “reduce motion” turned on, there's less tumbling and flying, and the text results remain.",
    "isle.book.c9.sourcesTitle": "Edition and rule sources",
    "isle.book.c9.sources1":
      "This is an unofficial project for playing with friends, with original artwork. It offers the 3–4 player base game and the 5–6 player paired players extension, with a random board and a phase where trading and building can alternate. It doesn't yet include other expansions, solo play against AI, spectating or public matchmaking.",
    "isle.book.c9.sources2":
      "This rulebook was written for this site, and its examples are for teaching. See the official materials for the full original rules.",
    "isle.book.c9.linkRules": "Official rules ↗",
    "isle.book.c9.linkBase": "Base game rules and almanac ↗",
    "isle.book.c9.linkFaq": "Official FAQ ↗",

    // Chapter 11: 5–6 player extension
    "isle.book.c10.intro":
      "Already know the 3–4 player base game? For the extension, you only need the differences below. This site uses the new “paired players” rule, and the home page also has an extension tutorial that starts from a game in progress.",
    "isle.book.c10.sizeTitle": "Bigger board and decks, same costs and goal",
    "isle.book.c10.item": "Item",
    "isle.book.c10.base": "3–4 players",
    "isle.book.c10.ext": "5–6 players",
    "isle.book.c10.hexes": "Terrain hexes",
    "isle.book.c10.hexesBase": "19 · 1 desert",
    "isle.book.c10.hexesExt": "30 · 2 deserts",
    "isle.book.c10.mix": "Hexes by type",
    "isle.book.c10.mixBase": "Lumber 4 / Brick 3 / Wool 4 / Grain 4 / Ore 3",
    "isle.book.c10.mixExt": "Lumber 6 / Brick 5 / Wool 6 / Grain 6 / Ore 5",
    "isle.book.c10.robber": "Robber",
    "isle.book.c10.robberBase": "1",
    "isle.book.c10.robberExt": "Still 1",
    "isle.book.c10.supply": "Resource cards",
    "isle.book.c10.supplyBase": "19 of each",
    "isle.book.c10.supplyExt": "24 of each",
    "isle.book.c10.cards": "Development cards",
    "isle.book.c10.cardsBase": "25",
    "isle.book.c10.cardsExt": "34",
    "isle.book.c10.harbors": "Harbors",
    "isle.book.c10.harborsBase": "9",
    "isle.book.c10.harborsExt": "11",
    "isle.book.c10.goal": "Points to win",
    "isle.book.c10.goalBase": "10",
    "isle.book.c10.goalExt": "Still 10",
    "isle.book.c10.deck":
      "Extension deck: 20 Knight, 5 Victory Point, 3 Road Building, 3 Year of Plenty and 3 Monopoly. The extra harbors are one 3:1 harbor and one 2:1 wool harbor. Games with 5 and with 6 players both use all the extension hexes and cards. Each player still has 15 roads, 5 settlements and 4 cities, and the costs don't change at all. With more than 7 resource cards, you still discard half.",
    "isle.book.c10.orderTitle": "Ⅰ Main turn → Ⅱ Extra turn → next pair",
    "isle.book.c10.order1":
      "<b>Main player:</b> Rolls as in the base game, handles production or the 7, then trades, builds and plays cards.",
    "isle.book.c10.order2":
      "<b>Paired player:</b> The player 3 seats after the main player, in seating order. Takes an extra turn after the main player finishes, with no roll and no new production.",
    "isle.book.c10.order3":
      "<b>When both are done:</b> The main and extra markers each move one seat on, and the new main player rolls.",
    "isle.book.c10.orderExample":
      "Six players A, B, C, D, E, F: A main → D extra → B main → E extra → C main → F extra. Five players A, B, C, D, E: A main → D extra → B main → E extra → C main → A extra. The markers show each player's current role; they are not fixed teams.",
    "isle.book.c10.extraTitle": "What you can do on an extra turn",
    "isle.book.c10.extra1":
      "Build roads, settlements and cities under the usual rules, and buy any number of development cards.",
    "isle.book.c10.extra2": "Trade with the bank or at harbors you own.",
    "isle.book.c10.extra3": "Play 1 action card you bought earlier.",
    "isle.book.c10.extra4":
      "<b>No trading with other players.</b> Nobody can make, accept or answer an offer.",
    "isle.book.c10.extra5": "No roll, so there's no extra round of production.",
    "isle.book.c10.extraNote":
      "This is not the older “special building phase” for everyone. Only the player holding the extra marker acts; everyone else waits.",
    "isle.book.c10.cardsTitle": "Development cards: each turn counts separately",
    "isle.book.c10.cards1":
      "A card bought on your main turn can be played on your next extra turn, and a card bought on an extra turn can be played on your next main turn. You still can't play a card in the same turn you bought it. You may play at most 1 action card on each main turn and on each extra turn. Victory Point cards still count automatically.",
    "isle.book.c10.cards2":
      "If you play a Knight or Road Building on an extra turn, finish the robber or the free roads as usual and carry on with the extra turn. It doesn't give you a roll.",
    "isle.book.c10.winTitle": "You can win on an extra turn too",
    "isle.book.c10.win":
      "If the current main player or paired player reaches 10 or more points, they win at once. If the main player wins first, the paired player's extra turn doesn't happen. Anyone else who reaches 10 points outside their own turn must wait until their own main or extra turn begins.",
    "isle.book.c10.setupTitle": "Setup, random board and online timers",
    "isle.book.c10.setup1":
      "Setup is unchanged: one settlement and road each in seating order, then one more in reverse order, with starting resources from the second settlement only. This site uses a random board with free placement, so a 5-player game has no neutral buildings for a sixth player.",
    "isle.book.c10.setup2":
      "The board is random, as on the rest of this site: hexes and harbors are shuffled, and number tokens are dealt at random in the extension's quantities, keeping red 6s and 8s apart. The extension has two each of 2 and 12, and three each of 3, 4, 5, 6, 8, 9, 10 and 11. This random layout is this site's own; the official extension's variable setup places the lettered tokens counterclockwise toward the center, skipping both deserts.",
    "isle.book.c10.setup3":
      "The main turn and the extra turn each get the full turn time set by the host. An extra turn that runs out of time simply ends, with no automatic roll. Required steps such as the Knight or free roads still have their own timer. An extra turn also plays the turn alert sound.",
    "isle.book.c10.note":
      "The board is bigger, but you still need only 10 points to win. Extra turns let you spend resources sooner, but the discard limit doesn't go up.",
    "isle.book.c10.link": "Official 2025 paired players rules ↗",

    // Development cards
    "isle.card.knight.effect":
      "Move the robber and take 1 random resource card from an adjacent opponent.",
    "isle.card.knight.timing": "On your turn, before rolling or while trading and building.",
    "isle.card.knight.step1": "Move the robber to a different hex. The desert is allowed.",
    "isle.card.knight.step2":
      "Choose one opponent next to the new hex and steal 1 random resource card.",
    "isle.card.knight.step3":
      "This Knight counts toward your played Knights and may earn you the Largest Army.",
    "isle.card.knight.example":
      "The robber is blocking your Fields. Play a Knight before rolling to move it away; when the Fields' number comes up, they produce as usual.",
    "isle.card.knight.note":
      "A Knight doesn't make anyone discard half. Knights still in your hand don't count toward your army.",
    "isle.card.roads.effect":
      "Place up to 2 roads for free. They must still follow the connection rules.",
    "isle.card.roads.timing": "On your turn, before rolling or while trading and building.",
    "isle.card.roads.step1":
      "After playing the card, click a highlighted path to place the first road.",
    "isle.card.roads.step2":
      "Then choose a legal spot for the second. It may connect to the road you just placed.",
    "isle.card.roads.step3":
      "If you have only one road left or run out of legal spots, place as many as you can.",
    "isle.card.roads.example":
      "You're two paths away from an open intersection. Play Road Building to extend two roads there in a row without paying any Lumber or Brick.",
    "isle.card.roads.note":
      "You can't build through an opponent's settlement or break the road connection rules. Road Building gives no points by itself.",
    "isle.card.plenty.effect":
      "Take any 2 resources the bank has. They can be the same or different.",
    "isle.card.plenty.timing": "On your turn, before rolling or while trading and building.",
    "isle.card.plenty.step1": "Choose the first resource, then the second.",
    "isle.card.plenty.step2": "Confirm, and the cards move from the bank to your hand.",
    "isle.card.plenty.step3": "You can use them right away to trade or build.",
    "isle.card.plenty.example":
      "You have 2 Grain and 1 Ore and need 2 more Ore for a city. Choose Ore twice with Year of Plenty and you're set.",
    "isle.card.plenty.note":
      "You can't choose a resource the bank doesn't have. If the whole bank has fewer than two cards left, take what's there.",
    "isle.card.monopoly.effect":
      "Name a resource. Every opponent gives you all the cards of that resource they hold.",
    "isle.card.monopoly.timing": "On your turn, before rolling or while trading and building.",
    "isle.card.monopoly.step1": "Choose Lumber, Brick, Wool, Grain or Ore.",
    "isle.card.monopoly.step2": "Every opponent hands over all their cards of that resource.",
    "isle.card.monopoly.step3": "The cards go into your hand. The bank's cards aren't affected.",
    "isle.card.monopoly.example":
      "You choose Grain. Two opponents have 2 and 3 Grain, so you get 5. An opponent with no Grain gives nothing.",
    "isle.card.monopoly.note":
      "It affects only resource cards, not development cards. The rest of your opponents' hands stay hidden.",
    "isle.card.vp.effect":
      "Each card is worth 1 hidden victory point and is revealed automatically when you win.",
    "isle.card.vp.timing": "You never play it. It's checked for a win on your turn.",
    "isle.card.vp.step1":
      "Keep it in your hand after buying. Opponents see only how many development cards you have.",
    "isle.card.vp.step2": "Your own score includes it; the score your opponents see doesn't yet.",
    "isle.card.vp.step3":
      "When you reach 10 or more points on your turn, you're declared the winner and the card is revealed.",
    "isle.card.vp.example":
      "You have 9 points and buy a Victory Point card on your turn. You reach 10 and win immediately, without waiting for your next turn.",
    "isle.card.vp.note":
      "It isn't limited by the one-action-card-per-turn rule or the rule against playing new cards. All 5 Victory Point cards work the same way.",
    "isle.card.art": "Original {name} card illustration",
    "isle.card.kind.vp": "+1 Victory Point",
    "isle.card.kind.knight": "Knight card",
    "isle.card.kind.progress": "Progress card",
    "isle.card.pirateKnight":
      "Upgrade your ordinary ship that is connected to the main island and closest to the start into a warship.",
    // Cost chips
    "isle.card.cost.missing": "{count} {resource}",
    "isle.card.cost.separator": ", ",
    "isle.card.cost.titleHave": "{resource}: need {need}, have {have}",
    "isle.card.cost.titleBuild": "{resource}: building cost {need}",
    "isle.card.cost.ariaHave": "{resource}: need {need}, have {have}",
    "isle.card.cost.aria": "{resource}: need {need}",

    // Seafarers: scenario picker and table status
    "isle.sea.random": "Pick a random scenario",
    "isle.sea.randomPicked": "Randomly picked: {name}",
    "isle.sea.randomHint": "Picks evenly from the nine Seafarers scenarios only",
    "isle.sea.pickerLabel": "Choose a Seafarers scenario",
    "isle.sea.wonderRace": "Wonder race",
    "isle.sea.piratesGoal": "10 points + fortress",
    "isle.sea.points": "{target} points",
    "isle.sea.desc.shores":
      "Sail out from the main island. Your first settlement on each new island earns 2 bonus points.",
    "isle.sea.desc.islands":
      "Choose your home island and expand to the others. Each new island earns 2 bonus points.",
    "isle.sea.desc.fog":
      "Extend your routes to reveal unknown waters and earn resources for discovering land. This scenario has no island bonus.",
    "isle.sea.desc.desert":
      "Cross the desert or set sail. Your first settlement in each new area earns 2 bonus points.",
    "isle.sea.desc.tribes":
      "Sail to distant shores to collect victory points, development cards and movable harbors.",
    "isle.sea.desc.cloth":
      "Trade with villages for cloth: every 2 cloth is worth 1 point. The game also ends when the villages run out.",
    "isle.sea.desc.pirates":
      "Upgrade warships, fight off the roaming pirates and recapture your own fortress.",
    "isle.sea.desc.wonders":
      "Claim and build a wonder of your own: finish all four levels, or reach 10 points while your wonder is ahead.",
    "isle.sea.desc.world":
      "Random land, sea and numbers. Take turns placing harbors; your first settlement on each new island earns 1 bonus point.",
    "isle.sea.status": "Seafarers · {name}",
    "isle.sea.statusPirates": "10 points + recapture your fortress",
    "isle.sea.summary": "Key rules for this game",
    "isle.sea.shipRule":
      "Ship: 1 Lumber + 1 Wool. Roads and ships connect only through your own settlements or cities. You may move at most 1 eligible older ship per turn.",
    "isle.sea.startMain": "Starting settlements go on the main island only.",
    "isle.sea.startIslands":
      "The island where you place a starting settlement is your home island; you earn bonuses only for settling other islands later.",
    "isle.sea.startFog":
      "Starting settlements go on known land. Routes that reach into the fog uncover new hexes.",
    "isle.sea.bonus": {
      one: "Your new-area bonus: {count} point. The map uses the official scenario layout for the actual number of players; 5–6 players use paired turns.",
      other:
        "Your new-area bonus: {count} points. The map uses the official scenario layout for the actual number of players; 5–6 players use paired turns.",
    },

    // Seafarers: gold choice
    "isle.sea.goldPirates":
      "Your reward for driving off the pirates. Take it before production or discarding on a 7. ",
    "isle.sea.goldField": "Gold field production can be taken as any resource. ",
    "isle.sea.goldCount": {
      one: "Choose <b>{count}</b> card; <b>{chosen}</b> chosen so far.",
      other: "Choose <b>{count}</b> cards; <b>{chosen}</b> chosen so far.",
    },
    "isle.sea.goldStock": "Bank {bank} · You have {have}",
    "isle.sea.goldLess": "One less {resource}",
    "isle.sea.goldMore": "One more {resource}",
    "isle.sea.goldPlus": "+",
    "isle.sea.goldTake": { one: "Take {count} resource", other: "Take {count} resources" },
    "isle.sea.goldNote":
      "When several players get gold at once, they choose in seating order, starting with the current player. If the bank runs short, take what's left.",

    // Seafarers: manual
    "isle.sea.manualNav": "Seafarers rulebook chapters",
    "isle.sea.source": "Based on ",
    "isle.sea.sourceLink": "the CATAN Seafarers 2025 rules and the 5–6 player extension",
    "isle.sea.sourceEnd": ". Original models and artwork; not an official product.",
    "isle.sea.ch0.title": "Choosing a scenario and setup",
    "isle.sea.ch0.p0":
      "Each game uses one scenario, which sets the map, the points needed to win and the island bonuses. Once the room is created, every friend sees the same scenario. The game can't start without enough players; 3, 4 and 5–6 players each use their own map.",
    "isle.sea.ch0.p1":
      "Usually you place two starting sets, first in seating order and then in reverse. Cloth for Catan adds a third set, and in The New World players first take turns placing harbors. Next to a coastal settlement you may place a free ship instead of a road. Starting resources usually come from the hexes next to your second settlement; in Cloth for Catan, from your third. Gold fields give resources of your choice; sea and desert produce nothing.",
    "isle.sea.ch0.p2":
      "In Heading for New Shores and Through the Desert, starting settlements must be on the main island; in The Four Islands and The Fog Islands you may choose among the known islands. Every settlement still follows the distance rule, including across narrow straits.",
    "isle.sea.ch1.title": "Building ships and landing",
    "isle.sea.ch1.p0":
      "Each player has 15 roads plus 15 ships. A ship costs 1 Lumber + 1 Wool and goes on a sea edge or the coast, connected to your own ship or building. Ships can't go between two land hexes, and can't continue past an opponent's building.",
    "isle.sea.ch1.p1":
      "Each edge holds one road or one ship. On the coast you can choose either, but not both. Your roads and ships connect to each other only at your own settlement or city; just meeting at an empty intersection doesn't count.",
    "isle.sea.ch1.p2":
      "Once a ship reaches a legal intersection on land, pay the usual cost to build a settlement there, and build roads inland from it. Ships are worth no points; the new settlement scores the usual 1 point, plus any scenario bonus.",
    "isle.sea.ch2.title": "Moving ships",
    "isle.sea.ch2.p0":
      "Once per turn you may move 1 ship for free. Choose “Move a ship”, click a ship that can move, then pick a legal new spot and confirm. The new spot can be on another of your shipping routes.",
    "isle.sea.ch2.p1":
      "A ship built this turn can't move. Only the ship at the open end of a route can move. A closed route connecting two of your buildings can't be broken up, and it doesn't reopen even if an opponent's building later cuts it.",
    "isle.sea.ch2.p2":
      "Loops are the exception: if a loop has only one of your buildings, you may move a ship right next to that building; if it has none, you may move any one ship out of the loop. The limits on new ships, the pirate and one move per turn still apply.",
    "isle.sea.ch2.p3":
      "Ships on the edges of the pirate's sea hex can't be moved away, and you can't move a ship onto an edge it blocks. A moved ship still counts as one of your 15.",
    "isle.sea.ch3.title": "The pirate and the robber",
    "isle.sea.ch3.p0":
      "In the first four scenarios and The Forgotten Tribe: when a 7 is rolled, discard as in the base game, then move either the robber or the pirate, not both. Playing a Knight gives the same choice.",
    "isle.sea.ch3.p1":
      "The robber goes only on discovered land; it blocks production, and you may steal from a player with a building next to it. The pirate goes only on known sea hexes or off the board; you may take 1 random resource from an opponent with a ship on an edge of its new hex. A player with only a coastal settlement and no adjacent ship can't be robbed by the pirate.",
    "isle.sea.ch3.p2":
      "The pirate stops ships from being built on, moved onto or moved away from that hex's edges. It doesn't stop settlements, cities or roads. The pirate costs no points and doesn't break the Longest Trade Route. Moved off the board, it has no one to steal from.",
    "isle.sea.ch4.title": "Gold fields and the bank",
    "isle.sea.ch4.p0":
      "Gold is not a sixth kind of card. When a gold field's number is rolled, each adjacent settlement gets 1 resource of the owner's choice and each city 2, either the same or different.",
    "isle.sea.ch4.p1":
      "Ordinary hexes pay out first. If several players get gold, they take turns choosing from the bank. You can only take cards the bank actually has; the supply never grows. While players choose, the turn timer pauses and the special step countdown runs.",
    "isle.sea.ch4.p2":
      "If time runs out before you finish, the rest is picked at random from what's available; if the bank doesn't have enough in total, you take what's there. Once all required choices are made, play goes back to where it was.",
    "isle.sea.ch5.title": "The four scenarios and scoring",
    "isle.sea.ch5.p0":
      "Heading for New Shores · 14 points: Start on the main island. The first time you settle each small island, the settlement scores 1 point plus 2 bonus points. You don't need to be the first player there.",
    "isle.sea.ch5.p1":
      "The Four Islands · 13 points: Four islands with 3–4 players, six with 5–6. The island with your starting settlement is your home island. Each time you first settle an island that isn't your home island, you get 2 bonus points.",
    "isle.sea.ch5.p2":
      "The Fog Islands · 12 points: No island bonus. When a route reaches the corner of an unknown hex, the hex is revealed. Producing land gives the discoverer 1 matching resource at once, and gold gives 1 of their choice; sea and desert give nothing.",
    "isle.sea.ch5.p3":
      "Through the Desert · 14 points: The small islands beyond the main island, and the areas on the far side of the desert, each give you 2 bonus points when you first settle there. Sail around, or build roads across the barren desert.",
    "isle.sea.ch6.title": "Exploring the fog",
    "isle.sea.ch6.p0":
      "Unknown hexes and their numbers are shuffled separately, and the order is kept only on the server. Everyone sees a discovery at the same moment; inspecting the web page can't reveal what's coming.",
    "isle.sea.ch6.p1":
      "Building a road or ship, or moving a ship, to an unknown intersection triggers exploration. There's no extra roll; if land is revealed, it gets a number from the scenario's stack. Explored numbers don't follow the base map's rule that red numbers can't be adjacent.",
    "isle.sea.ch6.p2":
      "Discovering land doesn't put a settlement there or give you its production right away. You still need a connected route, the right distance and the cost to settle. The robber and the pirate can't go on undiscovered areas.",
    "isle.sea.ch7.title": "Longest Trade Route and development cards",
    "isle.sea.ch7.p0":
      "Except in Cloth for Catan and The Pirate Islands, Longest Road becomes the Longest Trade Route: unbroken chains of roads and ships both count. The first player to reach at least 5 segments gets 2 points. Branches can't all be added together, and a road and a ship link only through your own building.",
    "isle.sea.ch7.p1":
      "Road Building: place 2 roads, 2 ships, or one of each for free, one at a time. You can't pay to build a settlement between the two placements. If you run out of pieces or legal spots, place what you can.",
    "isle.sea.ch7.p2":
      "Except in The Pirate Islands, a Knight moves the robber or the pirate and still counts toward the Largest Army, which works as usual. Year of Plenty, Monopoly and Victory Point cards work as in the base game. A newly bought action card still can't be played until your next turn.",
    "isle.sea.ch8.title": "The Forgotten Tribe",
    "isle.sea.ch8.p0":
      "Goal: 13 points. You can build settlements only next to numbered hexes; the outer islands without numbers belong to the tribe and can't be settled. The robber may start on an outer desert, but once moved it can only go to numbered hexes.",
    "isle.sea.ch8.p1":
      "When you build or move a ship onto an edge with a gift, take that gift at once (there's only one per spot). A red medal is worth 1 point. A book gives you a face-down development card, treated as just bought: an action card can be played from your next turn, and a Victory Point counts toward your score right away.",
    "isle.sea.ch8.p2":
      "A harbor gift must be moved next to one of your coastal settlements or cities, at least one edge away from any other harbor; legal spots are highlighted. You must place the harbor before going on, and you can use its rate as soon as it's placed. If there's no legal spot, keep it and place it on a later turn of yours when one opens up.",
    "isle.sea.ch8.p3":
      "With 3–4 players there are 8 point gifts, 4 development cards and 6 movable harbors; with 5–6 players, 10 point gifts, 6 cards and 8 harbors. The order of the face-down development cards is kept only on the server.",
    "isle.sea.ch9.title": "Cloth for Catan",
    "isle.sea.ch9.p0":
      "Goal: 14 points. In setup, place three sets of a settlement and a road or ship on the large northern and southern islands: round one in seating order, round two in reverse, round three in order again. Only your third settlement gives starting resources. The small central islands can't hold settlements or the robber, and there is no Longest Trade Route.",
    "isle.sea.ch9.p1":
      "The numbers on the corners of the small islands are villages. Each village starts with 5 cloth, plus a common supply of 10; there are 8 villages with 3–4 players and 12 with 5–6. When your ships connect one of your buildings to a village, you open trade with it and take 1 cloth from it right away. Each player can open trade with a given village once.",
    "isle.sea.ch9.p2":
      "When a village's number is rolled, every player trading with it takes 1 cloth. The village's own cloth is used first; only the last payout that comes up short is topped up from the common supply. A village that runs empty never produces cloth again. Cloth isn't a resource card: it can't be used to build or trade, and isn't discarded on a 7.",
    "isle.sea.ch9.p3":
      "Every 2 cloth is worth 1 point; a single leftover cloth scores nothing yet. A route that reaches a village counts as closed: you can't move its ships, but you can extend it. You can move the pirate only after you've opened trade with at least one village; when the pirate steals, you may take a resource or 1 cloth.",
    "isle.sea.ch9.p4":
      "Reach 14 points on your own turn and you win at once. If at least 5 villages have run out of cloth, the game ends at the end of that turn and the highest total wins, with cloth breaking ties. If players are still tied on both, this site shows a shared win rather than picking at random.",
    "isle.sea.ch10.title": "The Pirate Islands: the fleet and warships",
    "isle.sea.ch10.p0":
      "The goal is to reach 10 points and also recapture your own fortress. There's no robber, Longest Trade Route or Largest Army. Each player starts with a settlement and a ship already placed on the main island, then places two starting sets as usual. Your fortress also uses up one settlement piece, but it scores and produces nothing until you recapture it.",
    "isle.sea.ch10.p1":
      "After each main-turn roll, the pirate fleet first moves along the arrows by the lower of the two dice; that number is also the fleet's strength. The attack is resolved first, then production or the 7. On the 5–6 player map, spaces marked ! don't trigger attacks.",
    "isle.sea.ch10.p2":
      "If the fleet stops next to your building and is stronger than your total warships, you lose 1 random resource, plus 1 more for each city, up to your whole hand. If you have more warships, you first choose 1 resource from the bank as a reward. If it's a tie, nothing happens.",
    "isle.sea.ch10.p3":
      "A Knight upgrades the ordinary ship connected to the main island that is closest to the start into a warship. The usual card limits still apply: only cards bought earlier, and one per turn. With 3 players, all Victory Point cards are removed; with 4–6 they act as extra Knights, so this scenario has no hidden Victory Point cards.",
    "isle.sea.ch10.p4":
      "On a 7, anyone with more than seven cards still discards half; then the current player takes 1 random resource from any opponent. Neither the robber nor a pirate moves.",
    "isle.sea.ch11.title": "The Pirate Islands: landing and sieges",
    "isle.sea.ch11.p0":
      "Your expedition west must be a single unbranched line of ships, starting from a building on the main island, reaching your own colored flag landing spot and then your fortress. The interface offers only the equally short legal routes, so you can't take a long way around to block others. Along the main island's coast you can still build other routes.",
    "isle.sea.ch11.p1":
      "Once your route reaches the flag, you can build a settlement there at the usual cost. No other spots in the west can be settled. Ordinary ships and warships share your supply of 15 ships; a sunk warship goes back to the supply and comes back as an ordinary ship when rebuilt.",
    "isle.sea.ch11.p2":
      "When your turn ends with your route connected to a fortress you haven't recaptured, you attack automatically and roll one combat die. Compare the warships on that route with the roll: more removes one layer of defense, fewer loses the two ships closest to the fortress, and a tie loses the closest one. Whatever the result, your turn ends right after the attack.",
    "isle.sea.ch11.p3":
      "A fortress has three layers of defense. Once the last one is removed, it becomes a normal settlement again: it scores 1 point, collects resources and can be upgraded to a city. When every player's fortress has been recaptured, the pirate fleet leaves. Reaching 10 points without recapturing your fortress doesn't win.",
    "isle.sea.ch12.title": "The Wonders of Catan",
    "isle.sea.ch12.p0":
      "Starting buildings go on the main island only, and not on the wall, bridgehead or lighthouse markers or the forbidden spots next to a bridgehead or lighthouse. Later you can build on the markers as usual. There's no pirate; your first settlement on each outer island earns 1 bonus point.",
    "isle.sea.ch12.p1":
      "Once you meet a wonder's condition, you can claim it for free. A claimed wonder is yours alone; each player can claim at most one and can't switch. Great Wall: a building on a wall marker. Great Bridge: a building on a bridgehead. Grand Theater: two cities. Castle: a city and at least 6 points. Monument: a harbor city and an unbroken route of at least five segments. With 5–6 players, the Lighthouse and the Great Library are added.",
    "isle.sea.ch12.p2":
      "Each wonder has four levels, and each level costs the same five resources shown on its card. You can build several levels in one turn if you can pay. The condition is checked only when you claim the wonder; you keep the right to build even if your longest route changes later.",
    "isle.sea.ch12.p3":
      "Cost per level: Great Wall 3 Brick + 1 Lumber + 1 Grain; Great Bridge and Lighthouse 3 Lumber + 1 Wool + 1 Grain; Grand Theater and Great Library 1 Brick + 1 Lumber + 3 Wool; Castle 1 Brick + 1 Grain + 3 Ore; Monument 3 Grain + 2 Ore.",
    "isle.sea.ch12.p4":
      "There are two ways to win: finish the fourth level of your wonder and win at once, or have at least 10 points while your wonder has strictly more completed levels than every opponent's. A claimed wonder with no level built yet doesn't count as ahead. Wonder levels are not victory points themselves.",
    "isle.sea.ch13.title": "The New World",
    "isle.sea.ch13.p0":
      "Goal: 12 points. Each game randomly generates the whole layout of land, sea and numbers: 42 hexes with 3–4 players, 63 with 5–6. This site uses the same counts of hexes and numbers, keeps 6s and 8s apart, and never puts a red number on a gold field.",
    "isle.sea.ch13.p1":
      "After the map is generated, players take turns placing harbors: the current random harbor type is shown in the panel, so click a legal coast and confirm. Any two harbors must be at least one edge apart. Once every harbor is placed, the first player begins the usual settlement placement, in order and then in reverse.",
    "isle.sea.ch13.p2":
      "Every island with one of your starting settlements is a home island for you. After that, your first settlement on each other island earns 1 bonus point, whether or not other players got there first. A desert is part of the island it sits on and doesn't split the island into two scoring areas.",
    "isle.sea.ch13.p3":
      "The robber and the pirate both start off the board, then move under the usual Seafarers rules. This site offers the rulebook's random New World game. It doesn't yet include the custom map editing the rulebook suggests at the end, such as moving hexes by hand or freely adding and removing terrain.",
    "isle.sea.ch14.title": "5–6 players and timers",
    "isle.sea.ch14.p0":
      "The main player rolls, handles production and takes their turn, then the paired player gets an extra turn without rolling. On an extra turn you can still build ships, move 1 older ship, trade with the bank or harbors and play development cards bought earlier, but you can't trade with other players.",
    "isle.sea.ch14.p1":
      "Ship moves and action cards are counted separately for main and extra turns. On your next turn, development cards bought and ships built on your previous turn no longer count as “new this turn”.",
    "isle.sea.ch14.p2":
      "Reaching the scenario's goal wins at once, on either your main turn or your extra turn. Room timers, discarding, reconnecting and timeouts work as in the base game.",
  },
);
export type BookKey = keyof typeof isleBook.zh;
