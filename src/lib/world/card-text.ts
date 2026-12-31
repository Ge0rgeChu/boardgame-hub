import { bundle } from "../i18n/core";
import { balancedEvent } from "./balanced-cards";

/**
 * World Tour names and card text in both languages: board spaces, color groups,
 * tokens, the classic cards, the Chance and Fate events and the item cards.
 * Chinese strings are the original copy (src/lib/world/data.ts and the card files).
 * English follows docs/i18n-glossary.md; board names are the ones printed on the board.
 */
export const worldCards = bundle(
  {
    // Board spaces, with the names printed on the board
    "world.space.0": "启程广场",
    "world.space.1": "波西塔诺",
    "world.space.2": "城市来信",
    "world.space.3": "圣托里尼",
    "world.space.4": "所得税",
    "world.space.5": "海岸列车",
    "world.space.6": "哥本哈根",
    "world.space.7": "旅行奇遇",
    "world.space.8": "斯德哥尔摩",
    "world.space.9": "赫尔辛基",
    "world.space.10": "拘留所",
    "world.space.11": "京都花见",
    "world.space.12": "光能电站",
    "world.space.13": "大阪夜市",
    "world.space.14": "东京银座",
    "world.space.15": "东方快线",
    "world.space.16": "马拉喀什",
    "world.space.17": "城市来信",
    "world.space.18": "佩特拉",
    "world.space.19": "迪拜金街",
    "world.space.20": "中央公园",
    "world.space.21": "蒙马特",
    "world.space.22": "旅行奇遇",
    "world.space.23": "塞纳河畔",
    "world.space.24": "香榭大道",
    "world.space.25": "大陆铁路",
    "world.space.26": "布鲁克林",
    "world.space.27": "百老汇",
    "world.space.28": "海湾水务",
    "world.space.29": "第五大道",
    "world.space.30": "临时拘留",
    "world.space.31": "巴厘岛",
    "world.space.32": "檀香山",
    "world.space.33": "城市来信",
    "world.space.34": "黄金海岸",
    "world.space.35": "极光专列",
    "world.space.36": "旅行奇遇",
    "world.space.37": "云端花园",
    "world.space.38": "奢侈税",
    "world.space.39": "星港中心",
    // Color groups
    "world.group.0": "地中海小镇",
    "world.group.1": "北欧港湾",
    "world.group.2": "樱花街区",
    "world.group.3": "沙漠集市",
    "world.group.4": "巴黎大道",
    "world.group.5": "纽约都会",
    "world.group.6": "热带海岸",
    "world.group.7": "未来之城",
    // Player tokens
    "world.token.0": "帆船",
    "world.token.1": "猫咪",
    "world.token.2": "火箭",
    "world.token.3": "跑车",
    "world.token.4": "热气球",
    "world.token.5": "飞鸟",
    // Classic Bon Chance and City Post cards
    "world.card.chance-0.title": "下一站，星港",
    "world.card.chance-0.body": "前往星港中心。",
    "world.card.chance-1.title": "重新出发",
    "world.card.chance-1.body": "前往启程广场，领取 200。",
    "world.card.chance-2.title": "大道邀约",
    "world.card.chance-2.body": "前往香榭大道，经过起点领取 200。",
    "world.card.chance-3.title": "花见之约",
    "world.card.chance-3.body": "前往京都花见，经过起点领取 200。",
    "world.card.chance-4.title": "搭上特别列车",
    "world.card.chance-4.body": "前往下一个铁路站。若归别人所有，支付两倍铁路租金。",
    "world.card.chance-5.title": "列车惊喜",
    "world.card.chance-5.body": "前往下一个铁路站。若归别人所有，支付两倍铁路租金。",
    "world.card.chance-6.title": "城市能源考察",
    "world.card.chance-6.body": "前往下一个公共事业。若归别人所有，重新掷骰，支付点数的 10 倍。",
    "world.card.chance-7.title": "投资分红",
    "world.card.chance-7.body": "银行向你支付 50。",
    "world.card.chance-8.title": "旅行通行证",
    "world.card.chance-8.body": "保留此卡，可以免费出狱或与其他玩家交易。",
    "world.card.chance-9.title": "走错了路",
    "world.card.chance-9.body": "后退三格，并处理落点事件。",
    "world.card.chance-10.title": "手续有误",
    "world.card.chance-10.body": "直接前往拘留所，不领取经过起点的奖励。",
    "world.card.chance-11.title": "修缮街区",
    "world.card.chance-11.body": "每栋房屋支付 25，每座酒店支付 100。",
    "world.card.chance-12.title": "超速罚单",
    "world.card.chance-12.body": "向银行支付 15。",
    "world.card.chance-13.title": "海岸旅行",
    "world.card.chance-13.body": "前往海岸列车，经过起点领取 200。",
    "world.card.chance-14.title": "朋友聚餐",
    "world.card.chance-14.body": "向每位其他玩家支付 50。",
    "world.card.chance-15.title": "投资到期",
    "world.card.chance-15.body": "银行向你支付 150。",
    "world.card.chest-0.title": "回到出发地",
    "world.card.chest-0.body": "前往启程广场，领取 200。",
    "world.card.chest-1.title": "银行更正",
    "world.card.chest-1.body": "银行向你支付 200。",
    "world.card.chest-2.title": "健康检查",
    "world.card.chest-2.body": "向银行支付 50。",
    "world.card.chest-3.title": "售出纪念品",
    "world.card.chest-3.body": "银行向你支付 50。",
    "world.card.chest-4.title": "自由通行",
    "world.card.chest-4.body": "保留此卡，可以免费出狱或与其他玩家交易。",
    "world.card.chest-5.title": "需要协助调查",
    "world.card.chest-5.body": "直接前往拘留所，不领取经过起点的奖励。",
    "world.card.chest-6.title": "假期基金到期",
    "world.card.chest-6.body": "银行向你支付 100。",
    "world.card.chest-7.title": "退税到账",
    "world.card.chest-7.body": "银行向你支付 20。",
    "world.card.chest-8.title": "生日快乐",
    "world.card.chest-8.body": "每位其他玩家向你支付 10。",
    "world.card.chest-9.title": "保险到期",
    "world.card.chest-9.body": "银行向你支付 100。",
    "world.card.chest-10.title": "医院账单",
    "world.card.chest-10.body": "向银行支付 100。",
    "world.card.chest-11.title": "进修学费",
    "world.card.chest-11.body": "向银行支付 50。",
    "world.card.chest-12.title": "顾问酬劳",
    "world.card.chest-12.body": "银行向你支付 25。",
    "world.card.chest-13.title": "街道维修",
    "world.card.chest-13.body": "每栋房屋支付 40，每座酒店支付 115。",
    "world.card.chest-14.title": "摄影比赛奖",
    "world.card.chest-14.body": "银行向你支付 10。",
    "world.card.chest-15.title": "远方的礼物",
    "world.card.chest-15.body": "银行向你支付 100。",
    // Chance and Fate events that differ from the classic cards
    "world.event.free.title": "免费出狱",
    "world.event.free.body": "保留此卡。自己的回合开始时免费出狱；可自愿交易，用后回原牌堆底。",
    "world.event.chance-10.body": "直接前往监狱，不领取经过起点的奖励。",
    "world.event.chest-5.body": "直接前往监狱，不领取经过起点的奖励。",
    "world.event.item.title": "随行锦囊",
    "world.event.item.body": "获得一张普通道具，下个正常回合开始后可用。道具抽空时本次不补发。",
    "world.event.delay.title": "改签补偿",
    "world.event.delay.body": "航班改签，银行补偿你 50。",
    "world.event.luggage.title": "行李超重",
    "world.event.luggage.body": "向银行支付行李托运费 50。",
    "world.event.walk.title": "步行小路",
    "world.event.walk.body": "前进三格，正常处理落点；经过起点照常领 200。",
    "world.event.choice.title": "临时行程",
    "world.event.choice.body":
      "选择领取银行补贴 25，或前进 1–3 格并正常处理落点。经过起点照常领 200。",
    "world.event.neighbors.title": "帮邻居搬家",
    "world.event.neighbors.body": "完成搬家帮工，从银行领取酬劳 50。",
    "world.event.rescue.title": "救助小动物",
    "world.event.rescue.body": "向银行支付救助物资费用 25。",
    "world.event.fair.title": "街区义卖",
    "world.event.fair.body": "义卖摊位结余，银行向你支付 25。",
    "world.event.local.title": "街角小店",
    "world.event.local.body": "本地购物返现，银行向你支付 25。",
    // Item cards: the original item rules, then Chance and Fate
    "world.item.bait.title": "调包地契",
    "world.item.bait.body":
      "选择自己与一位对手的各一块地产交换；双方都不能属于完整同色组。建筑随产权转移。",
    "world.item.fraud.title": "低价收购",
    "world.item.fraud.body":
      "付给地主印刷地价的一半，买下其一块不属于完整同色组的地产。接收抵押地另付利息。",
    "world.item.bribe.title": "地契回扣",
    "world.item.bribe.body": "每位其他玩家付给你 10 × 你当前持有的地产数量。",
    "world.item.arrest.title": "当场举报",
    "world.item.arrest.body":
      "取消刚打出的普通牌，并将那张牌的使用者送进由你看管的超级监狱。反制牌也可被反制。",
    "world.item.zoning.title": "建设许可",
    "world.item.zoning.body":
      "任选自己一块未抵押的彩色地产，免费增加最多两栋房屋，最多到四房。无需踩中，不可借此升级酒店；受银行库存限制。",
    "world.item.evict.title": "房东请离场",
    "world.item.evict.body": "你即将交租时使用：免除本笔租金，把地主送入由你看管的超级监狱。",
    "world.item.framed.title": "转移嫌疑",
    "world.item.framed.body":
      "你即将入狱时，改送另一位玩家去同一监狱。同一转移链不能再次选中已被指向的人。",
    "world.item.insider.title": "双份换约",
    "world.item.insider.body":
      "将自己的两块地产与同一位对手的两块地产交换；任何选中地产都不能属于完整同色组。",
    "world.item.loan.title": "出狱过路费",
    "world.item.loan.body":
      "另一位玩家办妥出狱手续时，让其额外付给你 150。原出狱费或交牌仍照常结算。",
    "world.item.launder.title": "特价地契",
    "world.item.launder.body": "支付银行 50，买下棋盘上任意一块无主地产。",
    "world.item.lam.title": "自由行程",
    "world.item.lam.body":
      "替代本回合首次掷骰，正向前往任意格并处理落点。经过或到达起点领 200；选择原位置会绕行一圈。",
    "world.item.petty.title": "顺走地契",
    "world.item.petty.body":
      "别人买地或拍卖成交后，立即取走刚获得的地产。也可响应卡牌付费购买；交换或无偿获赠不触发。",
    "world.item.pocket.title": "摸走纸钞",
    "world.item.pocket.body":
      "从每位其他玩家的现金中，随机抽取一张实际持有的纸钞。没有纸钞的玩家跳过。",
    "world.item.hike.title": "临时涨租",
    "world.item.hike.body":
      "你即将收租时，将这笔租金翻倍。与完整同色组的 ×2 不叠加，已经翻倍时不能使用。",
    "world.item.snitch.title": "送你进去",
    "world.item.snitch.body": "将另一位玩家送入由你看管的超级监狱。",
    "world.item.stick.title": "反向收租",
    "world.item.stick.body": "你即将交租时，改由地主向你支付这笔最终租金。每笔租金只能反向一次。",
    "world.item.swindle.title": "以地换地",
    "world.item.swindle.body":
      "交还自己一块没有建筑、未抵押的地产，换取任意一块无主地产，不补差价。",
    "world.item.train.title": "下一站劫案",
    "world.item.train.body":
      "替代首次掷骰，前进至下一座车站。无主则免费取得；已有他人持有则由车站主人付租给你。经过起点领 200。",
    "world.item.trespass.title": "寻找空地",
    "world.item.trespass.body":
      "替代首次掷骰，前往下一块无主地产，可原价购买或交付拍卖。经过起点领 200。",
    "world.item.auction.title": "银行补贴",
    "world.item.auction.body": "免费取得一块无主地产，银行再支付给你该地的印刷价格。",
    "world.item.blackmail.title": "两种开价",
    "world.item.blackmail.body": "选择：每位其他玩家各付你 50，或指定一位玩家付你 150。",
    "world.item.caper.title": "全桌通牒",
    "world.item.caper.body":
      "每位其他玩家依次选择付给你 100，或进入由你看管的超级监狱。拒付不会直接判破产。",
    "world.item.cook.title": "账面魔术",
    "world.item.cook.body": "先交给银行 1，再从银行领取 500，净收入 499。",
    "world.item.forgery.title": "拿走产权",
    "world.item.forgery.body": "直接取得另一位玩家的一块地产，可以拆散完整同色组；建筑随产权转移。",
    "world.item.scam.title": "一元收购",
    "world.item.scam.body": "支付地主 1，买下其一块不属于完整同色组的地产。接收抵押地另付利息。",
    "world.item.greasy.title": "整组买断",
    "world.item.greasy.body":
      "付给一位对手 500，买下其拥有的一整个完整同色组；建筑保留，抵押费用另计。",
    "world.item.identity.title": "交换钱包",
    "world.item.identity.body": "与一位其他玩家交换全部现金和对应纸钞；地产与手牌不交换。",
    "world.item.long.title": "酒店特许",
    "world.item.long.body":
      "任选自己一块未抵押的彩色地产，直接免费放置一座酒店，已有房屋归还银行。可以从空地开始；需有酒店库存。",
    "world.item.obstruct.title": "撤销行动",
    "world.item.obstruct.body":
      "取消刚打出的普通牌或超级牌。反制牌也可以成为目标，后打出的牌先结算。",
    "world.item.robbery.title": "趁虚而入",
    "world.item.robbery.body":
      "从每位当前被关押的其他玩家各取走一块地产。有地产者都需选择一块，允许拆完整同色组。",
    "world.item.shoplift.title": "偷走手牌",
    "world.item.shoplift.body":
      "从每位其他玩家手中随机抽一张普通牌；没有普通牌者跳过。获得后须等自己的下一正常回合才能使用。",
    "world.item.b-arrest.title": "当场举报",
    "world.item.b-arrest.body":
      "取消刚打出的一张道具。没有额外罚款或入狱惩罚；也能反制另一张举报。",
    "world.item.b-zoning.title": "建设许可",
    "world.item.b-zoning.body":
      "在自己一块未抵押街道远程建一栋房，支付正常建造费减 50。最多四房，不可升级酒店，仍受银行库存限制。",
    "world.item.b-launder.title": "特价地契",
    "world.item.b-launder.body":
      "落在无主地产、尚未购买时使用：按地价减 50 买下本次落点。不适用于拍卖或远程买地。",
    "world.item.b-lam.title": "自由行程",
    "world.item.b-lam.body":
      "替代本回合首次掷骰，选择前进 1–6 格，正常处理落点。经过起点照常领取 200；不能选择原地绕圈。",
    "world.item.b-pocket.title": "摸走纸钞",
    "world.item.b-pocket.body":
      "向一名玩家收取最多 50。对方现金不足时只收现有现金，不要求抵押或因此破产。",
    "world.item.b-stick.title": "租金减免",
    "world.item.b-stick.body":
      "在自己付租前，减免本次租金，最多 100；不足 100 则免付。不倒收房东的钱，同一笔租金只能减免一次。",
    "world.item.b-train.title": "搭乘列车",
    "world.item.b-train.body":
      "替代本回合首次掷骰，前往下一座车站。按正常价格购买、拍卖或付租，不免费拿地。经过起点照常领 200。",
    "world.item.b-bribe.title": "邻里回馈",
    "world.item.b-bribe.body":
      "从银行领取 50。可在自己的筹款阶段使用；金额不随地产数或玩家人数增加。",
    // When an item card can be played
    "world.timing.active": "自己的回合",
    "world.timing.move": "替代首次掷骰",
    "world.timing.counter": "回应出牌",
    "world.timing.rent": "租金结算前",
    "world.timing.jail": "即将入狱",
    "world.timing.purchase": "别人买地后",
    "world.timing.release": "别人出狱时",
    "world.timing.free": "回合开始时出狱",
    // Space names that differ in the item-card versions
    "world.jailSpace.chance": "机会",
    "world.jailSpace.chest": "命运",
    "world.jailSpace.jail": "监狱 / 探访",
    "world.jailSpace.goJail": "前往监狱",
    "world.jailSpace.normalJail": "前往普通监狱",
    "world.jailSpace.superJail": "入狱格 / 超级监狱",
    "world.jailSpace.escape": "逃脱骰",
    "world.jailSpace.heist": "抢劫骰",
  },
  {
    // Board spaces, with the names printed on the board
    "world.space.0": "Bon Voyage",
    "world.space.1": "Positano",
    "world.space.2": "City Post",
    "world.space.3": "Santorini",
    "world.space.4": "Income Tax",
    "world.space.5": "Coast Express",
    "world.space.6": "Copenhagen",
    "world.space.7": "Bon Chance",
    "world.space.8": "Stockholm",
    "world.space.9": "Helsinki",
    "world.space.10": "Jail",
    "world.space.11": "Kyoto",
    "world.space.12": "Solar Works",
    "world.space.13": "Osaka",
    "world.space.14": "Tokyo",
    "world.space.15": "Orient Express",
    "world.space.16": "Marrakesh",
    "world.space.17": "City Post",
    "world.space.18": "Petra",
    "world.space.19": "Dubai",
    "world.space.20": "Take a Breath",
    "world.space.21": "Montmartre",
    "world.space.22": "Bon Chance",
    "world.space.23": "Seine",
    "world.space.24": "Champs-Élysées",
    "world.space.25": "Continental",
    "world.space.26": "Brooklyn",
    "world.space.27": "Broadway",
    "world.space.28": "Water Works",
    "world.space.29": "Fifth Avenue",
    "world.space.30": "Go to Jail",
    "world.space.31": "Bali",
    "world.space.32": "Honolulu",
    "world.space.33": "City Post",
    "world.space.34": "Gold Coast",
    "world.space.35": "Aurora Express",
    "world.space.36": "Bon Chance",
    "world.space.37": "Sky Gardens",
    "world.space.38": "Luxury Tax",
    "world.space.39": "Star Harbor",
    // Color groups
    "world.group.0": "Mediterranean Towns",
    "world.group.1": "Nordic Harbors",
    "world.group.2": "Cherry Blossom Quarter",
    "world.group.3": "Desert Bazaar",
    "world.group.4": "Paris Boulevards",
    "world.group.5": "New York City",
    "world.group.6": "Tropical Coast",
    "world.group.7": "City of Tomorrow",
    // Player tokens
    "world.token.0": "Sailboat",
    "world.token.1": "Cat",
    "world.token.2": "Rocket",
    "world.token.3": "Sports Car",
    "world.token.4": "Hot-Air Balloon",
    "world.token.5": "Bird",
    // Classic Bon Chance and City Post cards
    "world.card.chance-0.title": "Next Stop, Star Harbor",
    "world.card.chance-0.body": "Advance to Star Harbor.",
    "world.card.chance-1.title": "Fresh Start",
    "world.card.chance-1.body": "Advance to Bon Voyage. Collect 200.",
    "world.card.chance-2.title": "Boulevard Invitation",
    "world.card.chance-2.body": "Advance to Champs-Élysées. If you pass Bon Voyage, collect 200.",
    "world.card.chance-3.title": "Cherry Blossom Date",
    "world.card.chance-3.body": "Advance to Kyoto. If you pass Bon Voyage, collect 200.",
    "world.card.chance-4.title": "Special Train",
    "world.card.chance-4.body":
      "Advance to the next railroad. If someone owns it, pay them twice the rent.",
    "world.card.chance-5.title": "Train Surprise",
    "world.card.chance-5.body":
      "Advance to the next railroad. If someone owns it, pay them twice the rent.",
    "world.card.chance-6.title": "Energy Study Tour",
    "world.card.chance-6.body":
      "Advance to the next utility. If someone owns it, roll again and pay them 10 times the roll.",
    "world.card.chance-7.title": "Dividend",
    "world.card.chance-7.body": "The Bank pays you 50.",
    "world.card.chance-8.title": "Travel Pass",
    "world.card.chance-8.body":
      "Keep this card. Use it to get out of jail free, or trade it to another player.",
    "world.card.chance-9.title": "Wrong Turn",
    "world.card.chance-9.body": "Go back three spaces and resolve where you land.",
    "world.card.chance-10.title": "Paperwork Error",
    "world.card.chance-10.body": "Go directly to Jail. Do not collect 200 for passing Bon Voyage.",
    "world.card.chance-11.title": "Neighborhood Repairs",
    "world.card.chance-11.body": "Pay 25 for each house and 100 for each hotel.",
    "world.card.chance-12.title": "Speeding Ticket",
    "world.card.chance-12.body": "Pay the Bank 15.",
    "world.card.chance-13.title": "Coastal Trip",
    "world.card.chance-13.body": "Advance to Coast Express. If you pass Bon Voyage, collect 200.",
    "world.card.chance-14.title": "Dinner with Friends",
    "world.card.chance-14.body": "Pay each other player 50.",
    "world.card.chance-15.title": "Investment Matures",
    "world.card.chance-15.body": "The Bank pays you 150.",
    "world.card.chest-0.title": "Back to the Start",
    "world.card.chest-0.body": "Advance to Bon Voyage. Collect 200.",
    "world.card.chest-1.title": "Bank Correction",
    "world.card.chest-1.body": "The Bank pays you 200.",
    "world.card.chest-2.title": "Health Checkup",
    "world.card.chest-2.body": "Pay the Bank 50.",
    "world.card.chest-3.title": "Souvenirs Sold",
    "world.card.chest-3.body": "The Bank pays you 50.",
    "world.card.chest-4.title": "Free Passage",
    "world.card.chest-4.body":
      "Keep this card. Use it to get out of jail free, or trade it to another player.",
    "world.card.chest-5.title": "Help with an Inquiry",
    "world.card.chest-5.body": "Go directly to Jail. Do not collect 200 for passing Bon Voyage.",
    "world.card.chest-6.title": "Holiday Fund Matures",
    "world.card.chest-6.body": "The Bank pays you 100.",
    "world.card.chest-7.title": "Tax Refund",
    "world.card.chest-7.body": "The Bank pays you 20.",
    "world.card.chest-8.title": "Happy Birthday",
    "world.card.chest-8.body": "Each other player pays you 10.",
    "world.card.chest-9.title": "Insurance Matures",
    "world.card.chest-9.body": "The Bank pays you 100.",
    "world.card.chest-10.title": "Hospital Bill",
    "world.card.chest-10.body": "Pay the Bank 100.",
    "world.card.chest-11.title": "Course Fees",
    "world.card.chest-11.body": "Pay the Bank 50.",
    "world.card.chest-12.title": "Consulting Fee",
    "world.card.chest-12.body": "The Bank pays you 25.",
    "world.card.chest-13.title": "Street Repairs",
    "world.card.chest-13.body": "Pay 40 for each house and 115 for each hotel.",
    "world.card.chest-14.title": "Photo Contest Prize",
    "world.card.chest-14.body": "The Bank pays you 10.",
    "world.card.chest-15.title": "A Gift from Afar",
    "world.card.chest-15.body": "The Bank pays you 100.",
    // Chance and Fate events that differ from the classic cards
    "world.event.free.title": "Get Out of Jail Free",
    "world.event.free.body":
      "Keep this card. Get out of jail free at the start of your turn. You may trade it. Once used, it goes to the bottom of its deck.",
    "world.event.chance-10.body": "Go directly to jail. Do not collect 200 for passing Bon Voyage.",
    "world.event.chest-5.body": "Go directly to jail. Do not collect 200 for passing Bon Voyage.",
    "world.event.item.title": "Travel Kit",
    "world.event.item.body":
      "Take a regular item card. You can use it once your next regular turn starts. If the item deck is empty, you get nothing this time.",
    "world.event.delay.title": "Rebooking Refund",
    "world.event.delay.body": "Your flight was rebooked. The Bank pays you 50.",
    "world.event.luggage.title": "Excess Baggage",
    "world.event.luggage.body": "Pay the Bank 50 for checked baggage.",
    "world.event.walk.title": "Footpath",
    "world.event.walk.body":
      "Move ahead three spaces and resolve where you land. Collect 200 as usual if you pass Bon Voyage.",
    "world.event.choice.title": "Change of Plans",
    "world.event.choice.body":
      "Choose: collect a 25 subsidy from the Bank, or move ahead 1–3 spaces and resolve where you land. Collect 200 as usual if you pass Bon Voyage.",
    "world.event.neighbors.title": "Moving Day",
    "world.event.neighbors.body": "You helped a neighbor move. Collect 50 from the Bank.",
    "world.event.rescue.title": "Animal Rescue",
    "world.event.rescue.body": "Pay the Bank 25 for rescue supplies.",
    "world.event.fair.title": "Block Charity Sale",
    "world.event.fair.body": "Your charity stall had money left over. The Bank pays you 25.",
    "world.event.local.title": "Corner Shop",
    "world.event.local.body": "Cashback for shopping locally. The Bank pays you 25.",
    // Item cards: the original item rules, then Chance and Fate
    "world.item.bait.title": "Deed Swap",
    "world.item.bait.body":
      "Swap one of your properties for one of an opponent's. Neither may be part of a full color group. Buildings go with the deed.",
    "world.item.fraud.title": "Lowball Offer",
    "world.item.fraud.body":
      "Pay the owner half the printed price to buy one of their properties that isn't part of a full color group. Mortgaged property costs extra interest.",
    "world.item.bribe.title": "Deed Kickback",
    "world.item.bribe.body": "Each other player pays you 10 × the number of properties you own.",
    "world.item.arrest.title": "Caught in the Act",
    "world.item.arrest.body":
      "Cancel the regular card just played and send its player to your Super Jail. Counter cards can be countered too.",
    "world.item.zoning.title": "Building Permit",
    "world.item.zoning.body":
      "Choose one of your unmortgaged color properties and add up to two free houses, to a maximum of four. You don't need to land there. You can't build a hotel this way, and the Bank's supply still applies.",
    "world.item.evict.title": "Evict the Landlord",
    "world.item.evict.body":
      "Play when you are about to pay rent: you skip this rent and send the owner to your Super Jail.",
    "world.item.framed.title": "Shift the Blame",
    "world.item.framed.body":
      "Play when you are about to go to jail: another player goes to the same jail instead. Nobody already pointed at in this chain can be picked again.",
    "world.item.insider.title": "Double Swap",
    "world.item.insider.body":
      "Swap two of your properties for two of the same opponent's. None of them may be part of a full color group.",
    "world.item.loan.title": "Release Toll",
    "world.item.loan.body":
      "When another player gets out of jail, they also pay you 150. Their usual jail fee or card is still settled as normal.",
    "world.item.launder.title": "Bargain Deed",
    "world.item.launder.body": "Pay the Bank 50 to buy any unowned property on the board.",
    "world.item.lam.title": "Pick Your Route",
    "world.item.lam.body":
      "Instead of your first roll this turn, move forward to any space and resolve it. Collect 200 if you pass or land on Bon Voyage. Picking your own space takes you once around the board.",
    "world.item.petty.title": "Snatch the Deed",
    "world.item.petty.body":
      "Right after someone buys a property or wins an auction, take that property. Also works on a paid purchase made with a card. Trades and gifts don't trigger it.",
    "world.item.pocket.title": "Pickpocket",
    "world.item.pocket.body":
      "Take one random bill from each other player's cash. Players with no bills are skipped.",
    "world.item.hike.title": "Rent Hike",
    "world.item.hike.body":
      "When you are about to collect rent, double it. Doesn't stack with the full color group ×2 and can't be used once the rent is already doubled.",
    "world.item.snitch.title": "Lock Them Up",
    "world.item.snitch.body": "Send another player to your Super Jail.",
    "world.item.stick.title": "Reverse Rent",
    "world.item.stick.body":
      "When you are about to pay rent, the owner pays you that final amount instead. Each rent can only be reversed once.",
    "world.item.swindle.title": "Land Swap",
    "world.item.swindle.body":
      "Give back one of your unmortgaged properties with no buildings and take any unowned property, with no difference paid.",
    "world.item.train.title": "Next-Stop Heist",
    "world.item.train.body":
      "Instead of your first roll, advance to the next railroad. If it's unowned, take it free. If someone owns it, the owner pays you rent. Collect 200 if you pass Bon Voyage.",
    "world.item.trespass.title": "Find Open Land",
    "world.item.trespass.body":
      "Instead of your first roll, move to the next unowned property. Buy it at the printed price or send it to auction. Collect 200 if you pass Bon Voyage.",
    "world.item.auction.title": "Bank Subsidy",
    "world.item.auction.body":
      "Take an unowned property free, and the Bank also pays you its printed price.",
    "world.item.blackmail.title": "Two Offers",
    "world.item.blackmail.body":
      "Choose: every other player pays you 50, or one player you name pays you 150.",
    "world.item.caper.title": "Ultimatum",
    "world.item.caper.body":
      "Each other player in turn chooses to pay you 100 or go to your Super Jail. Refusing to pay never makes anyone bankrupt by itself.",
    "world.item.cook.title": "Creative Accounting",
    "world.item.cook.body": "Pay the Bank 1, then collect 500 from the Bank, for 499 in total.",
    "world.item.forgery.title": "Seize the Deed",
    "world.item.forgery.body":
      "Take one of another player's properties. This can break up a full color group. Buildings go with the deed.",
    "world.item.scam.title": "One-Coin Buyout",
    "world.item.scam.body":
      "Pay the owner 1 to buy one of their properties that isn't part of a full color group. Mortgaged property costs extra interest.",
    "world.item.greasy.title": "Buy the Set",
    "world.item.greasy.body":
      "Pay an opponent 500 to buy a full color group they own. Buildings stay; mortgage costs are extra.",
    "world.item.identity.title": "Swap Wallets",
    "world.item.identity.body":
      "Swap all your cash, and the bills that make it up, with another player. Properties and cards aren't swapped.",
    "world.item.long.title": "Hotel Franchise",
    "world.item.long.body":
      "Choose one of your unmortgaged color properties and place a hotel there free. Any houses go back to the Bank. Works on empty land; needs a hotel in the Bank's supply.",
    "world.item.obstruct.title": "Overruled",
    "world.item.obstruct.body":
      "Cancel the regular or super card just played. Counter cards can be targeted too; the last card played resolves first.",
    "world.item.robbery.title": "Kick Them While Down",
    "world.item.robbery.body":
      "Take one property from each other player who is in jail. Everyone jailed who owns property must give one; full color groups can be broken up.",
    "world.item.shoplift.title": "Card Thief",
    "world.item.shoplift.body":
      "Take one random regular card from each other player's hand. Players without one are skipped. You can use them once your next regular turn starts.",
    "world.item.b-arrest.title": "Caught in the Act",
    "world.item.b-arrest.body":
      "Cancel the item card just played. No fine and no jail. It can also counter another Caught in the Act.",
    "world.item.b-zoning.title": "Building Permit",
    "world.item.b-zoning.body":
      "Build one house on one of your unmortgaged streets from anywhere, paying the usual cost minus 50. Up to four houses, no hotel, and the Bank's supply still applies.",
    "world.item.b-launder.title": "Bargain Deed",
    "world.item.b-launder.body":
      "Use when you land on an unowned property and haven't bought it yet: buy it for its price minus 50. Not for auctions or buying from afar.",
    "world.item.b-lam.title": "Pick Your Route",
    "world.item.b-lam.body":
      "Instead of your first roll this turn, move ahead 1–6 spaces and resolve where you land. Collect 200 as usual if you pass Bon Voyage. You can't go all the way around.",
    "world.item.b-pocket.title": "Pickpocket",
    "world.item.b-pocket.body":
      "Collect up to 50 from one player. If they have less, take what they have; they never need to mortgage or go bankrupt over it.",
    "world.item.b-stick.title": "Rent Relief",
    "world.item.b-stick.body":
      "Before you pay rent, cut it by up to 100. Rent under 100 is waived. The owner never pays you, and each rent can only be cut once.",
    "world.item.b-train.title": "Take the Train",
    "world.item.b-train.body":
      "Instead of your first roll this turn, move to the next railroad. Buy it, auction it or pay rent as usual; you don't get it free. Collect 200 as usual if you pass Bon Voyage.",
    "world.item.b-bribe.title": "Neighborhood Rebate",
    "world.item.b-bribe.body":
      "Collect 50 from the Bank. You can use it while raising money. The amount doesn't grow with properties or players.",
    // When an item card can be played
    "world.timing.active": "Your turn",
    "world.timing.move": "Instead of your first roll",
    "world.timing.counter": "In response to a card",
    "world.timing.rent": "Before rent is settled",
    "world.timing.jail": "About to go to jail",
    "world.timing.purchase": "After someone buys",
    "world.timing.release": "When someone leaves jail",
    "world.timing.free": "Leave jail at turn start",
    // Space names that differ in the item-card versions
    "world.jailSpace.chance": "Chance",
    "world.jailSpace.chest": "Fate",
    "world.jailSpace.jail": "Jail / Just Visiting",
    "world.jailSpace.goJail": "Go to Jail",
    "world.jailSpace.normalJail": "Go to Regular Jail",
    "world.jailSpace.superJail": "Go to Jail / Super Jail",
    "world.jailSpace.escape": "Escape Die",
    "world.jailSpace.heist": "Heist Die",
  },
);
export type WorldCardKey = keyof typeof worldCards.zh;

/**
 * The keys for a classic card, a Chance and Fate event or an item card, by id.
 * Chance and Fate reuses the classic card ids, with some wording changed, so
 * classic games ask for the classic text.
 */
export function cardTextKeys(id: string, classic = false): { title: string; body: string } {
  const base = id.split("#")[0];
  const event = classic ? undefined : balancedEvent(base);
  if (!event) {
    if (`world.card.${base}.title` in worldCards.zh)
      return { title: `world.card.${base}.title`, body: `world.card.${base}.body` };
    return { title: `world.item.${base}.title`, body: `world.item.${base}.body` };
  }
  if (event.effect === "free")
    return { title: "world.event.free.title", body: "world.event.free.body" };
  if (event.effect === "item")
    return { title: "world.event.item.title", body: "world.event.item.body" };
  const own = base.replace(/^v2-(chance|chest)-/, "");
  const title =
    `world.event.${own}.title` in worldCards.zh
      ? `world.event.${own}.title`
      : `world.card.${base}.title`;
  const body =
    `world.event.${own}.body` in worldCards.zh
      ? `world.event.${own}.body`
      : `world.card.${base}.body`;
  return { title, body };
}
