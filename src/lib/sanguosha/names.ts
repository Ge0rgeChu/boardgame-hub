import { bundle } from "../i18n/core";

/**
 * Sanguosha names and card text in both languages: generals, abilities, cards,
 * factions, card types and roles. Chinese strings are the original copy
 * (src/lib/sanguosha/catalog.ts and the ability notes in src/components/sanguosha/online.tsx).
 * English follows docs/i18n-glossary.md: LTK names, except the four roles, Lord
 * Ability and Negation, which use the WTK names.
 */
export const sgsNames = bundle(
  {
    // Generals
    "sgs.general.liubei": "刘备",
    "sgs.general.guanyu": "关羽",
    "sgs.general.zhangfei": "张飞",
    "sgs.general.zhugeliang": "诸葛亮",
    "sgs.general.zhaoyun": "赵云",
    "sgs.general.machao": "马超",
    "sgs.general.huangyueying": "黄月英",
    "sgs.general.sunquan": "孙权",
    "sgs.general.ganning": "甘宁",
    "sgs.general.lvmeng": "吕蒙",
    "sgs.general.huanggai": "黄盖",
    "sgs.general.zhouyu": "周瑜",
    "sgs.general.daqiao": "大乔",
    "sgs.general.luxun": "陆逊",
    "sgs.general.sunshangxiang": "孙尚香",
    "sgs.general.caocao": "曹操",
    "sgs.general.simayi": "司马懿",
    "sgs.general.xiahoudun": "夏侯惇",
    "sgs.general.zhangliao": "张辽",
    "sgs.general.xuchu": "许褚",
    "sgs.general.guojia": "郭嘉",
    "sgs.general.zhenji": "甄姬",
    "sgs.general.huatuo": "华佗",
    "sgs.general.lvbu": "吕布",
    "sgs.general.diaochan": "貂蝉",
    // Abilities
    "sgs.skill.rende": "仁德",
    "sgs.skill.jijiang": "激将",
    "sgs.skill.wusheng": "武圣",
    "sgs.skill.paoxiao": "咆哮",
    "sgs.skill.guanxing": "观星",
    "sgs.skill.kongcheng": "空城",
    "sgs.skill.longdan": "龙胆",
    "sgs.skill.mashu": "马术",
    "sgs.skill.tieji": "铁骑",
    "sgs.skill.jizhi": "集智",
    "sgs.skill.qicai": "奇才",
    "sgs.skill.zhiheng": "制衡",
    "sgs.skill.jiuyuan": "救援",
    "sgs.skill.qixi": "奇袭",
    "sgs.skill.keji": "克己",
    "sgs.skill.kurou": "苦肉",
    "sgs.skill.yingzi": "英姿",
    "sgs.skill.fanjian": "反间",
    "sgs.skill.guose": "国色",
    "sgs.skill.liuli": "流离",
    "sgs.skill.qianxun": "谦逊",
    "sgs.skill.lianying": "连营",
    "sgs.skill.jieyin": "结姻",
    "sgs.skill.xiaoji": "枭姬",
    "sgs.skill.jianxiong": "奸雄",
    "sgs.skill.hujia": "护驾",
    "sgs.skill.fankui": "反馈",
    "sgs.skill.guicai": "鬼才",
    "sgs.skill.ganglie": "刚烈",
    "sgs.skill.tuxi": "突袭",
    "sgs.skill.luoyi": "裸衣",
    "sgs.skill.tiandu": "天妒",
    "sgs.skill.yiji": "遗计",
    "sgs.skill.qingguo": "倾国",
    "sgs.skill.luoshen": "洛神",
    "sgs.skill.jijiu": "急救",
    "sgs.skill.qingnang": "青囊",
    "sgs.skill.wushuang": "无双",
    "sgs.skill.lijian": "离间",
    "sgs.skill.biyue": "闭月",
    // Ability notes, one per general
    "sgs.skillText.liubei":
      "仁德：将任意数量手牌交给其他角色；本回合累计至少两张时回复一点体力，限一次。激将：主公可请其他蜀势力角色提供杀。",
    "sgs.skillText.guanyu": "武圣：红色手牌或装备当杀。装备转杀后重新计算距离。",
    "sgs.skillText.zhangfei": "咆哮：出牌阶段使用杀不限次数，仍需满足距离。",
    "sgs.skillText.zhugeliang":
      "观星：回合开始可看牌堆顶至多五张牌，按任意顺序放回顶部或底部。空城：没有手牌时，不能成为杀或决斗的新目标。",
    "sgs.skillText.zhaoyun": "龙胆：手牌中的杀和闪可互相转换。",
    "sgs.skillText.machao":
      "马术：计算与其他角色的距离减一。铁骑：对杀的目标可判定，红色则该目标不能出闪；不忽略仁王盾。",
    "sgs.skillText.huangyueying":
      "集智：使用非延时锦囊时，可摸一张牌。奇才：使用锦囊不受距离限制。",
    "sgs.skillText.sunquan":
      "制衡：每回合一次，弃任意数量手牌/装备，摸等量牌。救援：作为主公濒死时，其他吴将的桃回复两点。",
    "sgs.skillText.ganning": "奇袭：黑色手牌或装备当过河拆桥。",
    "sgs.skillText.lvmeng": "克己：本人出牌阶段没有使用或打出杀，可跳过弃牌。",
    "sgs.skillText.huanggai": "苦肉：失去一点体力，再摸两张牌。濒死先求桃，存活后才摸牌。",
    "sgs.skillText.zhouyu":
      "英姿：摸牌阶段可多摸一张。反间：每回合一次，令其他角色猜花色并随机抽出你的一张手牌；猜错先受到一点伤害，结算后存活才获得该牌。",
    "sgs.skillText.daqiao":
      "国色：方块手牌或装备当乐不思蜀。流离：成为杀的目标时，可弃一张牌，转给弃牌后攻击范围内的其他角色，不能转给出杀者。",
    "sgs.skillText.luxun":
      "谦逊：不能成为顺手牵羊或乐不思蜀的目标。连营：每次失去最后一张手牌后，可立即摸一张。",
    "sgs.skillText.sunshangxiang":
      "结姻：每回合一次，弃两张手牌，与另一名受伤男性各回复一点体力。枭姬：每失去一张装备区的牌，可摸两张。",
    "sgs.skillText.caocao":
      "奸雄：受伤后可获得造成此次伤害的牌。护驾：主公需要闪时，可请其他魏势力角色提供。",
    "sgs.skillText.simayi":
      "反馈：受伤后可获得伤害来源的一张手牌或装备。鬼才：判定生效前，可用一张手牌替换判定牌。",
    "sgs.skillText.xiahoudun":
      "刚烈：每次受伤后可判定，非红桃时伤害来源选择弃两张手牌或受到一点伤害。濒死先完成救援。",
    "sgs.skillText.zhangliao": "突袭：可替代摸两张牌，从一至两名其他角色各随机拿一张手牌。",
    "sgs.skillText.xuchu": "裸衣：可少摸一张牌，本回合出牌阶段自己造成的杀/决斗伤害加一。",
    "sgs.skillText.guojia":
      "天妒：判定生效后可获得判定牌。遗计：每受到一点伤害，可摸两张牌并分配给任意存活角色。",
    "sgs.skillText.zhenji":
      "倾国：黑色手牌当闪。洛神：回合开始可连续判定，获得黑色牌；红色或主动放弃时停止。",
    "sgs.skillText.huatuo":
      "青囊：每回合一次，弃一张手牌，为自己或他人回复一点体力。急救：回合外，红色手牌或装备当桃救援。",
    "sgs.skillText.lvbu": "无双：目标需依次打出两张闪；决斗对手每轮需打出两张杀。",
    "sgs.skillText.diaochan":
      "离间：每回合一次，弃一张牌，使另外两名男性决斗，不能无懈。闭月：回合结束时可摸一张牌。",
    // Cards
    "sgs.card.slash": "杀",
    "sgs.card.jink": "闪",
    "sgs.card.peach": "桃",
    "sgs.card.duel": "决斗",
    "sgs.card.dismantlement": "过河拆桥",
    "sgs.card.snatch": "顺手牵羊",
    "sgs.card.ex_nihilo": "无中生有",
    "sgs.card.savage_assault": "南蛮入侵",
    "sgs.card.archery_attack": "万箭齐发",
    "sgs.card.god_salvation": "桃园结义",
    "sgs.card.amazing_grace": "五谷丰登",
    "sgs.card.collateral": "借刀杀人",
    "sgs.card.nullification": "无懈可击",
    "sgs.card.indulgence": "乐不思蜀",
    "sgs.card.lightning": "闪电",
    "sgs.card.crossbow": "诸葛连弩",
    "sgs.card.double_sword": "雌雄双股剑",
    "sgs.card.qinggang_sword": "青釭剑",
    "sgs.card.blade": "青龙偃月刀",
    "sgs.card.spear": "丈八蛇矛",
    "sgs.card.axe": "贯石斧",
    "sgs.card.halberd": "方天画戟",
    "sgs.card.kylin_bow": "麒麟弓",
    "sgs.card.eight_diagram": "八卦阵",
    "sgs.card.chitu": "赤兔",
    "sgs.card.dayuan": "大宛",
    "sgs.card.zixing": "紫骍",
    "sgs.card.dilu": "的卢",
    "sgs.card.jueying": "绝影",
    "sgs.card.zhuahuangfeidian": "爪黄飞电",
    "sgs.card.ice_sword": "寒冰剑",
    "sgs.card.renwang_shield": "仁王盾",
    // Card text
    "sgs.cardText.slash":
      "出牌阶段，对攻击范围内的一名其他角色使用；对方须出闪，否则受到 1 点伤害。通常每个出牌阶段限用一张。",
    "sgs.cardText.jink": "响应杀使用，抵消这张杀对你的效果。不能在出牌阶段随意打出。",
    "sgs.cardText.peach": "出牌阶段为受伤的自己回复 1 点体力；濒死结算时也可用于救援。",
    "sgs.cardText.duel":
      "与一名其他角色轮流打出杀，由对方先出；先无法打出者受到另一方造成的 1 点伤害。",
    "sgs.cardText.dismantlement": "弃置另一名角色手牌、装备区或判定区里的一张牌，不受距离限制。",
    "sgs.cardText.snatch": "获得距离 1 以内的一名其他角色手牌、装备区或判定区里的一张牌。",
    "sgs.cardText.ex_nihilo": "你摸两张牌。",
    "sgs.cardText.savage_assault": "其他角色依次响应一张杀，否则受到 1 点伤害。",
    "sgs.cardText.archery_attack": "其他角色依次响应一张闪，否则受到 1 点伤害。",
    "sgs.cardText.god_salvation": "所有受伤角色按顺序各回复 1 点体力。",
    "sgs.cardText.amazing_grace": "亮出与存活人数相同数量的牌，每名角色按顺序选取一张。",
    "sgs.cardText.collateral":
      "指定有武器的其他角色及其攻击范围内的另一角色；前者须对后者使用杀，否则交出武器给你。",
    "sgs.cardText.nullification": "在锦囊对一个目标生效前抵消其效果，也可以响应另一张无懈可击。",
    "sgs.cardText.indulgence": "置入其他角色判定区；判定不是红桃时，该角色跳过出牌阶段。",
    "sgs.cardText.lightning":
      "置入自己判定区；判定黑桃 2–9 时受到 3 点雷电伤害，否则传给下一位合法角色。",
    "sgs.cardText.crossbow": "武器 · 范围 1。你的出牌阶段使用杀没有次数限制。",
    "sgs.cardText.double_sword":
      "武器 · 范围 2。对异性角色使用杀时，可令其选择弃一张手牌或让你摸一张牌。",
    "sgs.cardText.qinggang_sword": "武器 · 范围 2。使用杀时忽略目标的防具。",
    "sgs.cardText.blade": "武器 · 范围 3。杀被闪抵消后，可以继续对同一目标使用杀。",
    "sgs.cardText.spear": "武器 · 范围 3。可以将两张手牌当作一张杀使用或打出。",
    "sgs.cardText.axe": "武器 · 范围 3。杀被闪抵消时，可另弃两张牌使这张杀继续造成伤害。",
    "sgs.cardText.halberd": "武器 · 范围 4。使用的杀是最后一张手牌时，可额外指定至多两名合法目标。",
    "sgs.cardText.kylin_bow": "武器 · 范围 5。用杀造成伤害时，可以弃置目标装备区里的一张坐骑。",
    "sgs.cardText.eight_diagram":
      "防具。需要闪时可判定；红色则视为打出一张闪，否则仍可从手牌出闪。",
    "sgs.cardText.chitu": "进攻坐骑 · 计算你到其他角色的距离时减 1。",
    "sgs.cardText.dayuan": "进攻坐骑 · 计算你到其他角色的距离时减 1。",
    "sgs.cardText.zixing": "进攻坐骑 · 计算你到其他角色的距离时减 1。",
    "sgs.cardText.dilu": "防御坐骑 · 计算其他角色到你的距离时加 1。",
    "sgs.cardText.jueying": "防御坐骑 · 计算其他角色到你的距离时加 1。",
    "sgs.cardText.zhuahuangfeidian": "防御坐骑 · 计算其他角色到你的距离时加 1。",
    "sgs.cardText.ice_sword": "EX 武器 · 范围 2。杀造成伤害时，可改为依次弃置目标的两张牌。",
    "sgs.cardText.renwang_shield": "EX 防具。黑色杀对你无效。",
    // Factions and card types
    "sgs.faction.shu": "蜀",
    "sgs.faction.wei": "魏",
    "sgs.faction.wu": "吴",
    "sgs.faction.qun": "群",
    "sgs.kind.basic": "基本牌",
    "sgs.kind.scroll": "锦囊牌",
    "sgs.kind.equipment": "装备牌",
    // Roles
    "sgs.role.lord": "主公",
    "sgs.roleGoal.lord": "与忠臣消灭所有反贼和内奸。",
    "sgs.role.loyalist": "忠臣",
    "sgs.roleGoal.loyalist": "保护主公，帮助主公获胜。",
    "sgs.role.rebel": "反贼",
    "sgs.roleGoal.rebel": "击败主公。",
    "sgs.role.renegade": "内奸",
    "sgs.roleGoal.renegade": "先消灭其余角色，最后与主公单挑并获胜。",
    "sgs.edition": "经典标准版 · 25 将 · 标准牌＋EX",
  },
  {
    // Generals
    "sgs.general.liubei": "Liu Bei",
    "sgs.general.guanyu": "Guan Yu",
    "sgs.general.zhangfei": "Zhang Fei",
    "sgs.general.zhugeliang": "Zhuge Liang",
    "sgs.general.zhaoyun": "Zhao Yun",
    "sgs.general.machao": "Ma Chao",
    "sgs.general.huangyueying": "Huang Yueying",
    "sgs.general.sunquan": "Sun Quan",
    "sgs.general.ganning": "Gan Ning",
    "sgs.general.lvmeng": "Lü Meng",
    "sgs.general.huanggai": "Huang Gai",
    "sgs.general.zhouyu": "Zhou Yu",
    "sgs.general.daqiao": "Da Qiao",
    "sgs.general.luxun": "Lu Xun",
    "sgs.general.sunshangxiang": "Sun Shangxiang",
    "sgs.general.caocao": "Cao Cao",
    "sgs.general.simayi": "Sima Yi",
    "sgs.general.xiahoudun": "Xiahou Dun",
    "sgs.general.zhangliao": "Zhang Liao",
    "sgs.general.xuchu": "Xu Chu",
    "sgs.general.guojia": "Guo Jia",
    "sgs.general.zhenji": "Zhen Ji",
    "sgs.general.huatuo": "Hua Tuo",
    "sgs.general.lvbu": "Lü Bu",
    "sgs.general.diaochan": "Diaochan",
    // Abilities
    "sgs.skill.rende": "Benevolence",
    "sgs.skill.jijiang": "Rouse",
    "sgs.skill.wusheng": "Warrior Saint",
    "sgs.skill.paoxiao": "Roar",
    "sgs.skill.guanxing": "Stargazing",
    "sgs.skill.kongcheng": "Empty City",
    "sgs.skill.longdan": "Dragon Heart",
    "sgs.skill.mashu": "Horsemanship",
    "sgs.skill.tieji": "Iron Cavalry",
    "sgs.skill.jizhi": "Insight",
    "sgs.skill.qicai": "Genius",
    "sgs.skill.zhiheng": "Balance of Power",
    "sgs.skill.jiuyuan": "Rescue",
    "sgs.skill.qixi": "Surprise Raid",
    "sgs.skill.keji": "Self-Restraint",
    "sgs.skill.kurou": "Self-Sacrifice",
    "sgs.skill.yingzi": "Valiant",
    "sgs.skill.fanjian": "Sow Discord",
    "sgs.skill.guose": "National Beauty",
    "sgs.skill.liuli": "Deflect",
    "sgs.skill.qianxun": "Modesty",
    "sgs.skill.lianying": "Linked Camps",
    "sgs.skill.jieyin": "Marriage",
    "sgs.skill.xiaoji": "Warrior Princess",
    "sgs.skill.jianxiong": "Villainous Hero",
    "sgs.skill.hujia": "Royal Guard",
    "sgs.skill.fankui": "Feedback",
    "sgs.skill.guicai": "Devilish Talent",
    "sgs.skill.ganglie": "Unyielding",
    "sgs.skill.tuxi": "Raid",
    "sgs.skill.luoyi": "Bare-Chested",
    "sgs.skill.tiandu": "Envy of Heaven",
    "sgs.skill.yiji": "Last Plan",
    "sgs.skill.qingguo": "Captivating",
    "sgs.skill.luoshen": "Goddess of the Luo",
    "sgs.skill.jijiu": "First Aid",
    "sgs.skill.qingnang": "Green Satchel",
    "sgs.skill.wushuang": "Peerless",
    "sgs.skill.lijian": "Sow Strife",
    "sgs.skill.biyue": "Eclipse the Moon",
    // Ability notes, one per general
    "sgs.skillText.liubei":
      "Benevolence: give any number of hand cards to other characters; once per turn, when you've given at least two in total this turn, restore 1 life. Rouse: as Lord, you can ask other Shu characters to provide a Strike.",
    "sgs.skillText.guanyu":
      "Warrior Saint: use a red hand or equipment card as a Strike. Distance is recounted after an equipment card is used this way.",
    "sgs.skillText.zhangfei": "Roar: no limit on Strikes in your Play Phase; range still applies.",
    "sgs.skillText.zhugeliang":
      "Stargazing: at the start of your turn, look at up to five cards from the top of the deck and put them back on top or at the bottom in any order. Empty City: while you have no hand cards, you can't become a new target of a Strike or Duel.",
    "sgs.skillText.zhaoyun":
      "Dragon Heart: Strikes and Dodges in your hand can be used as each other.",
    "sgs.skillText.machao":
      "Horsemanship: your distance to other characters is 1 less. Iron Cavalry: you can make a judgment for the target of your Strike; on red they can't play a Dodge. Sage King Shield still applies.",
    "sgs.skillText.huangyueying":
      "Insight: when you use a non-delayed scroll card, you can draw a card. Genius: your scroll cards ignore distance.",
    "sgs.skillText.sunquan":
      "Balance of Power: once per turn, discard any number of hand or equipment cards and draw the same number. Rescue: when you're the Lord and near death, Peaches from other Wu characters restore 2 life.",
    "sgs.skillText.ganning": "Surprise Raid: use a black hand or equipment card as a Dismantle.",
    "sgs.skillText.lvmeng":
      "Self-Restraint: if you didn't use or play a Strike in your Play Phase, you can skip discarding.",
    "sgs.skillText.huanggai":
      "Self-Sacrifice: lose 1 life, then draw two cards. If that leaves you near death, you ask for Peaches first and draw only if you survive.",
    "sgs.skillText.zhouyu":
      "Valiant: you can draw one extra card in your Draw Phase. Sow Discord: once per turn, another character guesses a suit and takes a random hand card of yours; a wrong guess first costs them 1 damage, and they get the card only if they survive.",
    "sgs.skillText.daqiao":
      "National Beauty: use a diamond hand or equipment card as a Contentment. Deflect: when you become the target of a Strike, you can discard a card to pass it to another character in your attack range after the discard, but not to the attacker.",
    "sgs.skillText.luxun":
      "Modesty: you can't be the target of Snatch or Contentment. Linked Camps: each time you lose your last hand card, you can draw a card right away.",
    "sgs.skillText.sunshangxiang":
      "Marriage: once per turn, discard two hand cards; you and another injured male character each restore 1 life. Warrior Princess: each time you lose a card from your equipment area, you can draw two cards.",
    "sgs.skillText.caocao":
      "Villainous Hero: after taking damage, you can take the card that dealt it. Royal Guard: when you're the Lord and need a Dodge, you can ask other Wei characters to provide one.",
    "sgs.skillText.simayi":
      "Feedback: after taking damage, you can take a hand or equipment card from the source. Devilish Talent: before a judgment takes effect, you can replace the judgment card with one of your hand cards.",
    "sgs.skillText.xiahoudun":
      "Unyielding: each time you take damage, you can make a judgment; unless it's a heart, the source either discards two hand cards or takes 1 damage. A rescue near death is settled first.",
    "sgs.skillText.zhangliao":
      "Raid: instead of drawing two cards, take a random hand card from each of one or two other characters.",
    "sgs.skillText.xuchu":
      "Bare-Chested: you can draw one card fewer; the damage of your Strikes and Duels in this turn's Play Phase goes up by 1.",
    "sgs.skillText.guojia":
      "Envy of Heaven: after a judgment takes effect, you can take the judgment card. Last Plan: for each 1 damage you take, you can draw two cards and give them to any living characters.",
    "sgs.skillText.zhenji":
      "Captivating: use a black hand card as a Dodge. Goddess of the Luo: at the start of your turn, you can make judgments one after another and keep the black cards; you stop on red or when you choose to.",
    "sgs.skillText.huatuo":
      "Green Satchel: once per turn, discard a hand card to restore 1 life to yourself or another character. First Aid: outside your turn, use a red hand or equipment card as a Peach to rescue.",
    "sgs.skillText.lvbu":
      "Peerless: the target of your Strike must play two Dodges; in a Duel, your opponent must play two Strikes each round.",
    "sgs.skillText.diaochan":
      "Sow Strife: once per turn, discard a card to make two other male characters Duel; it can't be Negated. Eclipse the Moon: at the end of your turn, you can draw a card.",
    // Cards
    "sgs.card.slash": "Strike",
    "sgs.card.jink": "Dodge",
    "sgs.card.peach": "Peach",
    "sgs.card.duel": "Duel",
    "sgs.card.dismantlement": "Dismantle",
    "sgs.card.snatch": "Snatch",
    "sgs.card.ex_nihilo": "Something for Nothing",
    "sgs.card.savage_assault": "Barbarian Invasion",
    "sgs.card.archery_attack": "Arrow Barrage",
    "sgs.card.god_salvation": "Peach Garden",
    "sgs.card.amazing_grace": "Bountiful Harvest",
    "sgs.card.collateral": "Borrowed Sword",
    "sgs.card.nullification": "Negation",
    "sgs.card.indulgence": "Contentment",
    "sgs.card.lightning": "Lightning",
    "sgs.card.crossbow": "Zhuge Crossbow",
    "sgs.card.double_sword": "Yin-Yang Swords",
    "sgs.card.qinggang_sword": "Black Pommel",
    "sgs.card.blade": "Green Dragon Crescent Blade",
    "sgs.card.spear": "Eighteen-Span Viper Spear",
    "sgs.card.axe": "Stone Piercing Axe",
    "sgs.card.halberd": "Heavenly Double Halberd",
    "sgs.card.kylin_bow": "Qilin Bow",
    "sgs.card.eight_diagram": "Eight Diagram Formation",
    "sgs.card.chitu": "Red Hare",
    "sgs.card.dayuan": "Da Yuan",
    "sgs.card.zixing": "Zi Xing",
    "sgs.card.dilu": "Di Lu",
    "sgs.card.jueying": "Shadow Runner",
    "sgs.card.zhuahuangfeidian": "Storm Runner",
    "sgs.card.ice_sword": "Frost Sword",
    "sgs.card.renwang_shield": "Sage King Shield",
    // Card text
    "sgs.cardText.slash":
      "Use in your Play Phase on another character within your attack range; they must play a Dodge or take 1 damage. Usually one per Play Phase.",
    "sgs.cardText.jink":
      "Play it in response to a Strike to cancel that Strike's effect on you. You can't just play it in your Play Phase.",
    "sgs.cardText.peach":
      "In your Play Phase, restore 1 life to yourself if you're injured; it can also rescue a character near death.",
    "sgs.cardText.duel":
      "You and another character take turns playing Strikes, starting with them; the first who can't takes 1 damage from the other.",
    "sgs.cardText.dismantlement":
      "Discard one card from another character's hand, equipment area or judgment area, at any distance.",
    "sgs.cardText.snatch":
      "Take one card from the hand, equipment area or judgment area of another character within distance 1.",
    "sgs.cardText.ex_nihilo": "Draw two cards.",
    "sgs.cardText.savage_assault":
      "Every other character in turn plays a Strike or takes 1 damage.",
    "sgs.cardText.archery_attack": "Every other character in turn plays a Dodge or takes 1 damage.",
    "sgs.cardText.god_salvation": "Every injured character in turn restores 1 life.",
    "sgs.cardText.amazing_grace":
      "Reveal as many cards as there are living characters; each character in turn takes one.",
    "sgs.cardText.collateral":
      "Choose another character with a weapon and a second character in their attack range; the first must use a Strike on the second or give you their weapon.",
    "sgs.cardText.nullification":
      "Cancel a scroll card's effect on one target before it takes effect; it can also answer another Negation.",
    "sgs.cardText.indulgence":
      "Place it in another character's judgment area; unless the judgment is a heart, they skip their Play Phase.",
    "sgs.cardText.lightning":
      "Place it in your own judgment area; on a judgment of spade 2–9 that character takes 3 thunder damage, otherwise it passes to the next eligible character.",
    "sgs.cardText.crossbow": "Weapon · range 1. No limit on Strikes in your Play Phase.",
    "sgs.cardText.double_sword":
      "Weapon · range 2. When you use a Strike on a character of the other sex, you can make them discard a hand card or let you draw a card.",
    "sgs.cardText.qinggang_sword": "Weapon · range 2. Your Strikes ignore the target's armor.",
    "sgs.cardText.blade":
      "Weapon · range 3. After a Dodge cancels your Strike, you can use another Strike on the same target.",
    "sgs.cardText.spear": "Weapon · range 3. You can use or play two hand cards as one Strike.",
    "sgs.cardText.axe":
      "Weapon · range 3. When a Dodge cancels your Strike, you can discard two more cards so the Strike still deals damage.",
    "sgs.cardText.halberd":
      "Weapon · range 4. When the Strike you use is your last hand card, you can choose up to two more valid targets.",
    "sgs.cardText.kylin_bow":
      "Weapon · range 5. When your Strike deals damage, you can discard a mount from the target's equipment area.",
    "sgs.cardText.eight_diagram":
      "Armor. When you need a Dodge, you can make a judgment; on red it counts as playing a Dodge, otherwise you can still play one from your hand.",
    "sgs.cardText.chitu": "-1 Mount · your distance to other characters is 1 less.",
    "sgs.cardText.dayuan": "-1 Mount · your distance to other characters is 1 less.",
    "sgs.cardText.zixing": "-1 Mount · your distance to other characters is 1 less.",
    "sgs.cardText.dilu": "+1 Mount · other characters' distance to you is 1 more.",
    "sgs.cardText.jueying": "+1 Mount · other characters' distance to you is 1 more.",
    "sgs.cardText.zhuahuangfeidian": "+1 Mount · other characters' distance to you is 1 more.",
    "sgs.cardText.ice_sword":
      "EX weapon · range 2. When your Strike would deal damage, you can instead discard two of the target's cards, one at a time.",
    "sgs.cardText.renwang_shield": "EX armor. Black Strikes have no effect on you.",
    // Factions and card types
    "sgs.faction.shu": "Shu",
    "sgs.faction.wei": "Wei",
    "sgs.faction.wu": "Wu",
    "sgs.faction.qun": "Qun",
    "sgs.kind.basic": "Basic Card",
    "sgs.kind.scroll": "Scroll Card",
    "sgs.kind.equipment": "Equipment Card",
    // Roles
    "sgs.role.lord": "Lord",
    "sgs.roleGoal.lord": "With the Loyalists, defeat every Rebel and Spy.",
    "sgs.role.loyalist": "Loyalist",
    "sgs.roleGoal.loyalist": "Protect the Lord and help the Lord win.",
    "sgs.role.rebel": "Rebel",
    "sgs.roleGoal.rebel": "Defeat the Lord.",
    "sgs.role.renegade": "Spy",
    "sgs.roleGoal.renegade": "Defeat everyone else first, then beat the Lord one on one.",
    "sgs.edition": "Classic standard edition · 25 generals · standard cards + EX",
  },
);
export type SgsNameKey = keyof typeof sgsNames.zh;

const FACTION_KEYS: Record<string, string> = { 蜀: "shu", 魏: "wei", 吴: "wu", 群: "qun" };
const KIND_KEYS: Record<string, string> = {
  基本牌: "basic",
  锦囊牌: "scroll",
  装备牌: "equipment",
};
/** Key of a faction as the catalog spells it (蜀, 魏, 吴, 群). */
export const factionKey = (faction: string) =>
  `sgs.faction.${FACTION_KEYS[faction] ?? "qun"}` as SgsNameKey;
/** Key of a card type as the catalog spells it (基本牌, 锦囊牌, 装备牌). */
export const kindKey = (kind: string) => `sgs.kind.${KIND_KEYS[kind] ?? "basic"}` as SgsNameKey;
