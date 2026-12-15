import { bundle } from "../i18n/core";

/**
 * World Tour rule manuals in both languages: the classic manual
 * (world.book.classic.*), Chance and Fate (world.book.balanced.*) and the
 * original item rules (world.book.jail.*), plus the tabs, search and property
 * catalog they share. Chinese strings are the original copy. English follows
 * docs/i18n-glossary.md. Space, group and card names come from `worldCards`
 * in ./card-text.
 */
export const worldBook = bundle(
  {
    // Shared by the three manuals
    "world.book.tab.rules": "规则",
    "world.book.tab.properties": "地产图鉴",
    "world.book.searchLabel": "搜索大富翁手册",
    "world.book.chapter": "章节 {n}",
    "world.book.empty": "没有找到相关内容。可以试试「租金」「出狱」或卡牌名称。",
    "world.book.emptyShort": "没有找到相关内容。",
    "world.book.clearSearch": "清除搜索",
    "world.book.clearFilters": "清除筛选",
    // Property catalog
    "world.book.prop.price": "购买 {price} · 抵押 {mortgage}",
    "world.book.prop.build": " · 建筑 {cost}",
    "world.book.prop.buildLevel": " · 每级建筑 {cost}",
    "world.book.prop.rent": "租金：{rents}",
    "world.book.prop.railRent": "租金：25 / 50 / 100 / 200",
    "world.book.prop.utilityRent": "租金：骰点 ×4 或 ×10",
    "world.book.prop.levels": "空地 / 1房 / 2房 / 3房 / 4房 / 酒店：{rents}",
    "world.book.prop.setRent": "完整同色组：{rents}",
    "world.book.prop.setRentAll": "完整同色组各档租金：{rents}",
    // Shown in English under a property's name, where Chinese shows the board's English name
    "world.book.prop.rail": "铁路",
    "world.book.prop.utility": "公共事业",
    // Classic manual
    "world.book.classic.tab.cards": "全部事件卡",
    "world.book.classic.search": "搜索：拍卖、酒店、出狱、抵押…",
    "world.book.classic.source": "参考",
    "world.book.classic.sourceLink": "Hasbro 经典版规则",
    "world.book.classic.sourceEnd":
      "· 原创地图、地名与卡片文案。本项目是非官方的朋友桌游实现。线上差异已在对应章节标明。",
    // Chance and Fate manual
    "world.book.balanced.tab.events": "机会与命运",
    "world.book.balanced.tab.items": "普通道具",
    "world.book.balanced.search": "搜索：出狱、优惠、维修、卡牌名称…",
    "world.book.balanced.intro":
      "机会与命运 · 每人 1500，开局不发道具。保留踩地建设，整组仅空地租金翻倍。",
    "world.book.balanced.deck": "事件牌堆",
    "world.book.balanced.deck.all": "全部 48 张",
    "world.book.balanced.deck.chance": "机会 24 张",
    "world.book.balanced.deck.chest": "命运 24 张",
    "world.book.balanced.itemsIntro":
      "8 种 · 21 张。道具使用后回普通牌堆底，只有随行锦囊能再次抽出。",
    "world.book.balanced.copies": "牌堆中 {count} 张",
    "world.book.balanced.source1": "经典事件与出狱、租金参考",
    "world.book.balanced.sourceLink1": "Hasbro 说明书",
    "world.book.balanced.source2": "；社区题材参考",
    "world.book.balanced.sourceLink2": "2021 命运牌更新公告",
    "world.book.balanced.sourceEnd": "。新增八张事件、道具数值和踩地建设为本站改编，非官方产品。",
    // Original item rules manual
    "world.book.jail.tab.items": "全部道具牌",
    "world.book.jail.search": "搜索：踩地、反制、超级监狱、卡牌名称…",
    "world.book.jail.intro":
      "世界巡游 · 踩地建设 / Go to Jail 道具改版。每人 1500；不要求整组即可踩地升级；整组所有等级租金 ×2；建造牌可远程生效。新建房间默认使用此版。",
    "world.book.jail.deck": "牌堆",
    "world.book.jail.deck.all": "全部 31 种 · 44 张",
    "world.book.jail.deck.normal": "普通 19 种 · 32 张",
    "world.book.jail.deck.super": "超级 12 种 · 12 张",
    "world.book.jail.copies": "牌堆中 {count} 张 · {timing}",
    "world.book.jail.source": "参考",
    "world.book.jail.sourceLink1": "Hasbro Go to Jail",
    "world.book.jail.sourceSep1": "、",
    "world.book.jail.sourceLink2": "经典版说明书",
    "world.book.jail.sourceSep2": "及",
    "world.book.jail.sourceLink3": "实体卡片照片与数量记录",
    "world.book.jail.sourceEnd": "。中文说明与美术为原创，非官方产品。",
    // Classic manual chapters
    "world.book.classic.c0.title": "开局与目标",
    "world.book.classic.c0.p0":
      "2–6 位玩家各持 1500，从启程广场开始。系统随机决定第一位玩家，然后依座次轮流行动。其他玩家全部破产、只剩你时获胜。现金是游戏币，不涉及现实货币。",
    "world.book.classic.c0.p1":
      "同一浏览器的座位会保存；刷新和短暂断网后可重连。清除 Cookie、换设备或换浏览器不能接管原座位。正式房间没有自动托管或回合倒计时，离开的朋友需要回来完成操作。",
    "world.book.classic.c1.title": "一个回合怎么走",
    "world.book.classic.c1.p0":
      "先处理需要立即结算的事件，再管理资产或交易。点击掷骰，按总点数前进；落点可能买地、付租、纳税或抽卡。处理完后结束回合。",
    "world.book.classic.c1.p1":
      "掷出双骰，处理落点后还能再掷；连续第三次双骰直接入狱。经过或到达启程广场领取 200；直接入狱不领取。普通落在拘留所只是探访。",
    "world.book.classic.c2.title": "购买与拍卖",
    "world.book.classic.c2.p0":
      "落在无主地产，可按地契价格购买；如果拒绝或现金不足，须交给银行拍卖。包括拒绝购买的人在内，所有未破产玩家都能竞价。",
    "world.book.classic.c2.p1":
      "线上采用出价/退出流程：任何正整数均可作为首价，之后必须加价且不超过现金。最高价玩家无需操作，直到其他人都退出。无人出价则地产留在银行。没有限时，退出本次后不能重新加入。",
    "world.book.classic.c3.title": "租金、铁路与公共事业",
    "world.book.classic.c3.p0":
      "系统会自动向落点玩家收租。抵押地不收租；拥有整组同色街区时，未开发地产的基础租金翻倍。同组有抵押地时，其他未抵押空地仍享受翻倍。",
    "world.book.classic.c3.p1":
      "铁路按持有数量收取 25 / 50 / 100 / 200。公共事业：一家收本次骰点 ×4，两家 ×10。特殊奇遇会把铁路租金翻倍，或重新掷骰计算公共事业租金。每张地契可点击查看完整价格表。",
    "world.book.classic.c4.title": "建房与酒店",
    "world.book.classic.c4.p0":
      "拥有整组、全部解除抵押后，可按每组建造成本购买房屋。必须均匀建设：从当前建筑最少的地块开始加一层。四栋房屋可升级一座酒店，四栋房屋归还银行。",
    "world.book.classic.c4.p1":
      "银行只提供 32 栋房屋和 12 座酒店，用完要等别人售回。建筑在本版按服务器接收顺序购买，暂未加入多人争抢最后建筑的拍卖。该处与实体规则不同。",
    "world.book.classic.c5.title": "卖房、抵押与赎回",
    "world.book.classic.c5.p0":
      "卖建筑按原成本的一半收回，且从同组最高的地块逐层出售。酒店降级需银行能提供四栋房屋；不够时可整组售回建筑。抵押地产前，整组所有建筑须售回。",
    "world.book.classic.c5.p1":
      "抵押获得地价的一半；赎回支付抵押本金加 10% 利息。不能贷款给别的玩家，不能给银行卖地，只能抵押、交易或破产清算。",
    "world.book.classic.c6.title": "玩家交易",
    "world.book.classic.c6.p0":
      "可以组合交换现金、未开发地产、免费出狱卡。发起人提出方案，对方接受后才同时成交，也能拒绝或撤回。报价接受时会重新检查现金、所有权和建筑状态。",
    "world.book.classic.c6.p1":
      "本版交易抵押地产默认保留抵押：接收者立即支付抵押本金的 10% 利息，以后赎回再付本金与 10% 利息。破产接收抵押地产时，可当场选择赎回或保留。实体游戏交易也可约定当场赎回，本版可通过先赎回后交易达成。",
    "world.book.classic.c7.title": "拘留所与免费出狱卡",
    "world.book.classic.c7.p0":
      "被“临时拘留”格、入狱卡或第三次双骰送入拘留所，本次行动结束。掷骰前可交 50 保释或使用出狱卡；也可尝试双骰，最多三次。",
    "world.book.classic.c7.p1":
      "在拘留所掷出双骰，按点数移动，但没有额外投掷。第三次失败必须交 50，再按本次点数移动。现金不够先筹款。在拘留所仍可收租、交易和管理地产。",
    "world.book.classic.c8.title": "欠款、破产与胜负",
    "world.book.classic.c8.p0":
      "现金不足会停在筹款阶段。你可以卖建筑、抵押或交易，再支付欠款。仍有足够变现资产时，不能直接宣告破产。",
    "world.book.classic.c8.p1":
      "无力偿还玩家：建筑半价售回，现金、地产与出狱卡归债权人；抵押利息由接收人处理。无力偿还银行：卡片回牌堆、地产解除抵押，逐块向剩余玩家拍卖。只剩一人时获胜。",
    "world.book.classic.c9.title": "卡片与特别地块",
    "world.book.classic.c9.p0":
      "旅行奇遇和城市来信各 16 张，开局洗牌。每次从顶端抽一张，执行后放到底部；出狱卡留在手里，使用后才放回。卡片移动也要处理新落点。",
    "world.book.classic.c9.p1":
      "所得税固定 200，奢侈税固定 100。中央公园没有奖金，所有税款进入银行。银行现金无限；界面会显示玩家现金和地产估值，帮助你评估交易。",
    // Chance and Fate manual chapters
    "world.book.balanced.c0.title": "开局与目标",
    "world.book.balanced.c0.p0":
      "2–6 位玩家各有 1500 现金，开局没有道具。掷争先骰决定首位，随后按座次行动。全桌有人确认破产，或全部地产第一次售出后再完成十个完整轮次，按资产结算。",
    "world.book.balanced.c0.p1":
      "这是保留踩地建设的本站改编：采用机会、命运和经典出狱方式，但不是原版的均匀建设、最后一人存活模式。现金仅为游戏币。",
    "world.book.balanced.c1.title": "一个完整回合",
    "world.book.balanced.c1.p0":
      "回合开始先处理出狱，再掷两颗骰子前进，也可用移动道具替代首次掷骰。买地、纳税、抽事件、付租等必须先处理，再结束回合。正向经过或到达起点领 200；后退、直接入狱不领。",
    "world.book.balanced.c1.p1":
      "对子可在落点处理完后继续掷骰。连续第三次对子直接入狱，不执行这次移动。对子加掷仍属同一正常回合：不重置主动道具次数，也不让新道具提前可用。",
    "world.book.balanced.c2.title": "购买与全桌拍卖",
    "world.book.balanced.c2.p0":
      "落在无主地产可以按地价买下。拒绝或现金不足就交银行拍卖，包括刚拒买的玩家也能参与。首价最低 1，此后至少加 1，不能超过现金。",
    "world.book.balanced.c2.p1":
      "出价后等其他人加价或退出；最高出价者不能退出。退出本次拍卖不能重进，无人出价就保留在银行。刚买或拍下的地不能当场普通升级。特价地契只用于正常落点购买，不用于拍卖。",
    "world.book.balanced.c3.title": "租金与完整同色组",
    "world.book.balanced.c3.p0":
      "完整同色组只让未开发空地的租金翻倍。有房屋或酒店时，直接使用地契相应档位，不再次翻倍。例如星港酒店仍收 2000，不收 4000。抵押地产不收租，其他未抵押同色空地仍可享受整组加成。",
    "world.book.balanced.c3.p1":
      "车站拥有 1/2/3/4 座时租金 25/50/100/200；公共事业拥有一家为骰点 ×4，两家为 ×10。特殊机会列车事件收两倍车站租金，能源事件另掷骰按 ×10。移动道具没有骰点时，公共事业另掷租金骰。",
    "world.book.balanced.c3.p2":
      "租客持有已可用的租金减免时，付款前有回应窗口，最多减 100，同一笔只能生效一次。没有可用租金牌时系统直接转账。",
    "world.book.balanced.c4.title": "踩地建设、库存与售回",
    "world.book.balanced.c4.p0":
      "必须本次到达一块原本属于自己的未抵押街道，才可付费升一级。不要求集齐同色或均匀建设；点开远处地契、刚收到交易地产、留在原处都不产生升级机会。",
    "world.book.balanced.c4.p1":
      "银行共有 32 栋房屋、12 座酒店；四房后再付一次费用升级酒店，归还四房。建设许可例外：可远程建一栋房，正常费用减 50，最多四房。它占一次主动道具，但不替代普通踩地建设。",
    "world.book.balanced.c4.p2":
      "建筑按地契建造成本的一半售回。酒店降成四房需银行有四栋房；库存不足可售回本地全部建筑。建设优惠是固定 50，不改变地契原价和之后的售回价。",
    "world.book.balanced.c5.title": "抵押、交易与欠款",
    "world.book.balanced.c5.p0":
      "卖光该块地的建筑后可抵押，取得地价一半；不要求卖光同组其他地产。赎回支付抵押本金加 10% 利息，不足一元向上取整。",
    "world.book.balanced.c5.p1":
      "双方可自愿交易现金、地产和已可用道具，建筑随地产一起转移。接收抵押地可立即赎回，或先付 10% 利息保留抵押；之后赎回仍再付本金和利息。免费出狱卡可交易并用于出狱。",
    "world.book.balanced.c5.p2":
      "现金不足先筹款：卖房、抵押、自愿交易，自己的回合还可使用一张收款道具。只有可变现资产仍不足才允许破产。摸走纸钞最多收对方现有现金，不制造额外债务。",
    "world.book.balanced.c6.title": "机会与命运：如何抽牌",
    "world.book.balanced.c6.p0":
      "两堆各 24 张：16 张经典事件、4 张随行锦囊、4 张新增事件。开局各自随机洗牌，之后从顶部抽取，执行后放回原堆底；不是每次独立随机抽。免费出狱卡留在手里，用掉或弃掉后才回原堆。",
    "world.book.balanced.c6.p1":
      "随行锦囊让你从普通道具堆抽一张；这是唯一的普通道具发牌渠道。道具抽空则跳过，不额外补钱、不重新生成。初始牌堆奖励比例为 4/24，约 16.7%；出狱卡被持有时剩余牌堆的比例会变化。",
    "world.book.balanced.c6.p2":
      "事件移动后照常处理落点，可能买地、付租、入狱或继续抽另一堆。例如机会后退三格，从 36 到 33 会继续抽命运。修缮按自己全部房屋、酒店计费；酒店只计酒店费用，不再加四房费用。",
    "world.book.balanced.c6.p3":
      "临时行程可领取 25，或选前进 1–3 格。界面会显示每个落点，移动后正常处理；经过起点仍领 200。社区新增牌参考新版命运的生活题材，金额与文案为本站自定。",
    "world.book.balanced.c7.title": "普通道具：等待期与响应",
    "world.book.balanced.c7.p0":
      "仅 8 种普通道具、21 张实体牌，没有超级牌。刚获得或交易得到的普通道具，从你下个正常回合开始才可用。一个正常回合最多主动打一张，移动道具、购地优惠和建设许可都计算在内。被反制也用掉次数和牌。",
    "world.book.balanced.c7.p1":
      "租金减免和当场举报属于响应牌，不占主动次数。举报只取消栈顶那张道具，没有附加入狱惩罚，也可被另一张举报反制；后出的先结算。不能举报机会、命运事件。",
    "world.book.balanced.c7.p2":
      "道具声明后，所有人确认或 20 秒到期即结算。已确认放弃本次窗口不能再插入，出现新的出牌会开启新的响应窗口。回合结束手牌最多六张，包含保留的出狱卡；多出的牌由持牌者选弃，回各自牌堆底。",
    "world.book.balanced.c8.title": "监狱与免费出狱",
    "world.book.balanced.c8.p0":
      "只有前往监狱格、入狱事件或连续第三次对子会入狱，直接移动到 10 号格并取消加掷。普通经过或落在 10 号只是探访。经过、入狱、留狱都不发道具；没有超级监狱。",
    "world.book.balanced.c8.p1":
      "自己的回合开始时，可先支付 50 或使用免费出狱卡，然后正常掷骰。也可尝试对子：成功则出狱并按该次点数移动，但不额外加掷。",
    "world.book.balanced.c8.p2":
      "前两次没掷出对子就结束这回合；第三次失败必须先付 50，再按刚才的点数移动。现金不足先筹款，偿清后继续这次移动，不会重掷。出狱卡不受普通道具等待期和每回合一张限制。",
    "world.book.balanced.c9.title": "税格、休息与结算",
    "world.book.balanced.c9.p0":
      "所得税 200，奢侈税 100，都付给银行。中央公园只是免费休息，不领罚款奖池。",
    "world.book.balanced.c9.p1":
      "首位确认破产触发结算，破产者不参与胜负比较；其余人按现金 + 地产原价（抵押计一半）+ 建筑原价 − 尚未支付的出狱费 50 排名。相同时先比现金，再比未抵押地价，仍相同则共同获胜。",
    "world.book.balanced.c9.p2":
      "全部地产首次有主后，先结束触发当轮，再走十个完整轮次。倒计数不会因地产之后转手而重置；棋桌会显示最终轮次。",
    "world.book.balanced.c10.title": "联机、教学和版本",
    "world.book.balanced.c10.p0":
      "每人使用自己的浏览器，用昵称加入，无需账号。刷新、短暂断网后可恢复；清除 Cookie 或换设备不能接管原座位。除 20 秒响应窗口外，其余操作没有自动托管，离线玩家须返回。",
    "world.book.balanced.c10.p1":
      "教学使用真实棋桌和两个模拟玩家，固定骰点、预设手牌只用于教学，并逐步注明。其他选项保留，红圈指示本步允许的操作。",
    "world.book.balanced.c10.p2":
      "新房间和再开一局使用本版。更新前已经创建的房间保留原规则，避免中途更换卡牌效果；在旧房间打开手册仍会看到对应旧规则。",
    // Original item rules manual chapters
    "world.book.jail.c0.title": "准备与胜负",
    "world.book.jail.c0.p0":
      "2–6 人。每人现金 1500、两张可立即使用的普通道具，没有初始地产。共 32 张普通牌、12 张超级牌，合计 31 种效果。银行有 32 栋房、12 座酒店。各掷一骰争先，同最高点者重掷，然后按座次轮流。",
    "world.book.jail.c0.p1":
      "两种结局先到先算：首位玩家确认破产；或全部 28 块地产首次同时有主后，结束触发当轮，再完成十个完整的全桌轮次。之后即使有地产回到银行，倒数也不会重置。",
    "world.book.jail.c0.p2":
      "所有未破产者比较资产分：现金 + 未抵押地价 + 抵押地价的一半 + 建筑原价 − 未付出狱费。酒店按五次建造费计，免费建筑也计价值；普通监狱扣 100、超级监狱扣 300。并列先比现金，再比未抵押地价总额，仍同分则共同获胜。",
    "world.book.jail.c1.title": "一个正常回合",
    "world.book.jail.c1.p0":
      "先处理监狱选择；然后可使用已可用的主动牌、交易或管理资产。掷两颗骰移动，也可用一张移动牌替代本回合首次掷骰。依落点处理买地、租金、事件骰或建设。之后仍可用牌与管理资产，准备好后结束。",
    "world.book.jail.c1.p1":
      "双骰同点可在落点处理完后再次掷骰；连续第三次双骰直接进普通监狱，不执行第三次移动。加掷属于同一正常回合，新牌仍要等下个正常回合才能用，也不能用移动牌代替加掷。",
    "world.book.jail.c1.p2":
      "正向经过或准确停在启程广场领取 200，只算一次。被送进监狱的瞬移不领。中央公园无费用、无奖励，银行不积累停车奖金。",
    "world.book.jail.c2.title": "购买和拍卖",
    "world.book.jail.c2.p0":
      "踩到无主地产可按地契印刷价购买。拒绝或现金不足，就交给银行公开拍卖。所有玩家，包括拒买的人，都可竞价。最低出价 1，此后至少加 1，不能超过现金。",
    "world.book.jail.c2.p1":
      "最高出价者等其他人退出；剩自己时成交。退出本次后不能再次加入。全员退出而无人出价，地产留在银行。拍卖没有自动倒计时，需要玩家作出操作。",
    "world.book.jail.c2.p2":
      "原价买地、拍卖成交、付费收购卡都会给其他人购买响应机会；“顺走地契”可取走刚买的地。无偿获赠和交换不算购买。新购地产本次不产生普通建设机会。",
    "world.book.jail.c3.title": "踩地建设与卡牌例外",
    "world.book.jail.c3.p0":
      "普通建设必须真实落在当时已属于自己的彩色地产上。每次落点最多付费升一级：空地→一房→两房→三房→四房→酒店。可放弃，但机会不能存起来。铁路、公共事业和抵押地不能建房。",
    "world.book.jail.c3.p1":
      "不需要集齐同色，也不要求均匀。经过自己的地、停在原位、刚买下、刚拍下、落点之后交易得到，都不能普通建设。用移动牌真实到达自己的地，可以获得一次机会。",
    "world.book.jail.c3.p2":
      "每级支付该组建筑成本 50 / 100 / 150 / 200。四房升酒店归还四栋房、取一座酒店。库存不足不能建造。建筑库存按照服务器收到有效操作的顺序分配，没有建筑短缺拍卖。",
    "world.book.jail.c3.p3":
      "建设许可：免费在自己一块未抵押彩色地产增加一或两栋房，最多到四房，不能跨成酒店。酒店特许：在任意自己未抵押彩色地产直接免费放酒店，可从空地开始，原有房屋归还。两张都是允许远程建设的明确例外；受库存限制。可以先普通升级，再用建设牌。",
    "world.book.jail.c4.title": "租金与整组加成",
    "world.book.jail.c4.p0":
      "单块彩色地产按当前等级的印刷租金收取。拥有同一颜色全部地产时，该组所有等级租金 ×2。抵押地自己为零；其他未抵押同色地仍享整组倍率。",
    "world.book.jail.c4.p1":
      "临时涨租可以将尚未翻倍的租金 ×2，但不与整组叠成 ×4。已有整组加成时无法浪费此牌。星港中心酒店印刷租金 2000，完整组时 4000，不会变 8000。",
    "world.book.jail.c4.p2":
      "反向收租按最终有效金额由地主向租客付款，只反转一次、不再次翻倍。房东请离场免除本笔租金并送地主进超级监狱。响应结束后，系统按最终结果转账。",
    "world.book.jail.c4.p3":
      "铁路购买价 200；持有 1 / 2 / 3 / 4 座时每座租金 25 / 50 / 100 / 200。公共事业购买价 150；一家收移动骰点总和 ×4，两家 ×10。移动卡没有有效数字骰时，系统另掷两骰只用于租金。",
    "world.book.jail.c5.title": "卖房、抵押、债务",
    "world.book.jail.c5.p0":
      "每层建筑按原建造费的一半售回，不要求均匀。酒店降回四房，银行必须有四栋；否则可售回该地产全部建筑，收五次建造费的一半。",
    "world.book.jail.c5.p1":
      "抵押前只须售回这块地自己的建筑，不要求清空同色其他地。抵押得地价一半。赎回付本金 + 本金的 10% 利息，不足一元向上取整。",
    "world.book.jail.c5.p2":
      "现金不足会停在筹款阶段。欠款者可售房、抵押、自愿交易；在自己的回合，也可使用合法收款牌。不允许贷款或负现金买地。现金足够后点击支付。仍有足够可变现资产时不能宣告破产。",
    "world.book.jail.c5.p3":
      "无力偿付时，确认破产先结清手头可付现金，然后全桌结算；破产者不参加冠军排名。本模式不进行后续继承与破产地产拍卖。",
    "world.book.jail.c6.title": "玩家交易和产权转移",
    "world.book.jail.c6.p0":
      "可组合交换现金、地产、已可用的普通或超级牌。双方确认时重新核对所有权、金额、卡牌与接收抵押费用，核对无误后一起完成交换。建筑随地产保留。失去整组立即失去租金倍率。",
    "world.book.jail.c6.p1":
      "对手手牌保密。持牌者可把自己愿意给出的牌加入报价；希望得到某张牌时，可通过聊天协商，由持牌者发起该报价。接收的牌须等接收者下一个正常回合才能使用。",
    "world.book.jail.c6.p2":
      "接收抵押地可付本金和利息立即赎回，或仅付利息保留抵押；以后再赎回另计一次利息。付费强制收购必须先有足够现金支付价格与最低接收费用。免费夺地造成的利息也须按正常债务支付。",
    "world.book.jail.c6.p3":
      "调包地契、双份换约、低价收购、一元收购不能拆完整同色组。拿走产权、趁虚而入允许拆组；整组买断明确以 500 买走一整组。以地换地交还银行的地产须无建筑、未抵押。",
    "world.book.jail.c7.title": "普通监狱与超级监狱",
    "world.book.jail.c7.p0":
      "原税格 4、38 和入狱格 30 都送你进普通监狱（10 号格）。超级监狱放在 30 号角，只有卡牌可以送入。从超级监狱出狱后从 30 正常出发，这次不触发该格的入狱效果。",
    "world.book.jail.c7.p1":
      "进入监狱立即拿一张相应牌。之后两次自己的回合可选择留狱，各再领一张；第三次必须出狱，不再抽牌。普通出狱费 100 给银行；超级出狱费 300 给送你进去的玩家。本版不通过双骰出狱。",
    "world.book.jail.c7.p2":
      "超级出狱也可以交出本次关押拿到的全部超级牌。必须全部仍在手里，且此前一张也未使用、转让或被偷。即使牌之后又回到手上，也不能恢复交牌出狱资格。不能用光牌后空手离开。",
    "world.book.jail.c7.p3":
      "已经在同类监狱时再次被送入，不重置计数、也不重复发牌；普通转为超级则开始新关押记录。狱中可收租、交易、管理资产、使用合法牌，但没有普通踩地建设机会。",
    "world.book.jail.c7.p4":
      "正向经过或正常停在 10 号格，会拿一张普通牌。入狱瞬移只领入狱牌，不重复领路过牌。正常经过 30 不领超级牌。出狱时其他玩家可用出狱过路费，额外收 150，原费用或交牌不退。",
    "world.book.jail.c8.title": "两个事件骰",
    "world.book.jail.c8.p0":
      "逃脱骰位于原机会格：六个等概率面是普通牌 1、普通牌 1、普通牌 2、入普通监狱、入普通监狱、入普通监狱。",
    "world.book.jail.c8.p1":
      "抢劫骰位于原来信格：六个等概率面是领取 100、领取 200、领取 50、领取 50、入普通监狱、入普通监狱。所有奖励来自银行。",
    "world.book.jail.c8.p2":
      "本模式使用这两个事件骰和新道具牌；经典的 32 张即时机会／来信不混入。服务器产生骰点，所有玩家看到相同结果。",
    "world.book.jail.c9.title": "手牌、纸钞和使用时机",
    "world.book.jail.c9.p0":
      "开局两张牌立即可用。此后抽得、偷得、交易得、出狱交付得的牌，都要等接收者下一个正常回合才能使用。已可用的主动牌在自己合法行动阶段使用，不设每回合一张的额外限制；反应牌只在相应窗口使用。",
    "world.book.jail.c9.p1":
      "两种牌合计最多六张，在自己正常回合结束时选掉超额牌。使用或弃掉后回对应牌堆底。牌堆抽空就跳过剩余抽取，不复制牌，也不从别人手里补。",
    "world.book.jail.c9.p2":
      "摸走纸钞从每位对手实际持有的纸钞中随机抽一张，不是随机扣一个金额。初始面额：500、100、50 各两张；20 六张；10、5、1 各五张，共 27 张合计 1500。纸钞面额仅本人可见。",
    "world.book.jail.c9.p3":
      "付款自动使用现有纸钞，由银行找零；银行收入用通常面额组合给付。交换钱包连同全部纸钞交换。偷走手牌仅抽普通牌，不能抽超级牌。",
    "world.book.jail.c10.title": "回应、反制与目标选择",
    "world.book.jail.c10.p0":
      "出牌先验证目标、费用和库存，非法提交不扣钱、不扣牌。合法声明后进入全桌 20 秒响应窗口。每人可出适用的回应牌，或点击不出牌继续；全员确认会提前结算，超时视为放弃本窗口。新反制会开启新的响应窗口。",
    "world.book.jail.c10.p1":
      "当场举报只能取消普通牌，并把该牌使用者送入自己的超级监狱；撤销行动可以取消普通或超级牌。反制牌也可被反制，按后出先结算处理。例如 A 出牌、B 举报、C 撤销举报：A 的原牌继续，A 不会因被取消的举报而入狱。",
    "world.book.jail.c10.p2":
      "转移嫌疑只在本人即将入狱时用；同一转移链不能指向已经出现过的玩家。全桌通牒让每位对手依次选付 100 或进超级监狱，不因为选择入狱而判破产。",
    "world.book.jail.c10.p3":
      "出牌后目标与效果在棋桌和记录中公开；未出的手牌、纸钞组合、洗牌顺序保密。购买、入狱、租金和出狱响应结束后才继续后续事件。",
    "world.book.jail.c11.title": "联机、教学与版本说明",
    "world.book.jail.c11.p0":
      "创建房间后分享链接，朋友用昵称加入，各自选择棋子并准备，房主开始。无需登录。同一浏览器刷新或短暂断网可以继续；清除 Cookie、换浏览器或设备不能接管原座位。",
    "world.book.jail.c11.p1":
      "除 20 秒道具响应窗口外，操作回合和拍卖没有自动托管。若所有人离线，过期响应在下一次连接时结算，不会自动替玩家买地、弃牌或支付可选费用。",
    "world.book.jail.c11.p2":
      "新手教学使用与正式对局相同的棋桌和规则，由两位模拟玩家陪练。练习中的固定骰点、手牌和局面会在每一步注明。所有正式选项仍可查看，只有红圈要求的本步操作能修改教学局。完成后下一步按钮也会标红圈。",
    "world.book.jail.c11.p3":
      "这是基于 Monopoly 与 Go to Jail 实体版的非官方改编。踩地付费建设、所有等级整组翻倍、倍率不相乘、十轮结算、资产评分、部分时序和线上裁定是本网站的规则，不能当成官方原版。保留经典印刷价格、开局 1500 和卡牌固定金额；既有经典房间继续使用其旧规则。",
  },
  {
    // Shared by the three manuals
    "world.book.tab.rules": "Rules",
    "world.book.tab.properties": "Properties",
    "world.book.searchLabel": "Search the World Tour rules",
    "world.book.chapter": "Chapter {n}",
    "world.book.empty": 'Nothing found. Try "rent", "jail" or a card name.',
    "world.book.emptyShort": "Nothing found.",
    "world.book.clearSearch": "Clear search",
    "world.book.clearFilters": "Clear filters",
    // Property catalog
    "world.book.prop.price": "Price {price} · Mortgage {mortgage}",
    "world.book.prop.build": " · Buildings {cost} each",
    "world.book.prop.buildLevel": " · {cost} per building level",
    "world.book.prop.rent": "Rent: {rents}",
    "world.book.prop.railRent": "Rent: 25 / 50 / 100 / 200",
    "world.book.prop.utilityRent": "Rent: dice roll ×4 or ×10",
    "world.book.prop.levels":
      "No houses / 1 house / 2 houses / 3 houses / 4 houses / hotel: {rents}",
    "world.book.prop.setRent": "Full color group: {rents}",
    "world.book.prop.setRentAll": "Full color group, every level: {rents}",
    // Shown in English under a property's name, where Chinese shows the board's English name
    "world.book.prop.rail": "Railroad",
    "world.book.prop.utility": "Utility",
    // Classic manual
    "world.book.classic.tab.cards": "All cards",
    "world.book.classic.search": "Search: auction, hotel, jail, mortgage…",
    "world.book.classic.source": "Based on",
    "world.book.classic.sourceLink": "Hasbro's classic Monopoly rules",
    "world.book.classic.sourceEnd":
      "· Original map, place names and card text. This is an unofficial version made for playing with friends. Online differences are noted in the chapters they affect.",
    // Chance and Fate manual
    "world.book.balanced.tab.events": "Chance and Fate",
    "world.book.balanced.tab.items": "Regular items",
    "world.book.balanced.search": "Search: jail, discount, repairs, card names…",
    "world.book.balanced.intro":
      "Chance and Fate · 1500 each, no item cards at the start. Keeps build on landing; a full color group only doubles rent on empty streets.",
    "world.book.balanced.deck": "Event deck",
    "world.book.balanced.deck.all": "All 48 cards",
    "world.book.balanced.deck.chance": "Chance: 24 cards",
    "world.book.balanced.deck.chest": "Fate: 24 cards",
    "world.book.balanced.itemsIntro":
      "8 kinds · 21 cards. A used item goes to the bottom of the regular item deck, and only a Travel Kit can draw it again.",
    "world.book.balanced.copies": {
      one: "1 copy in the deck",
      other: "{count} copies in the deck",
    },
    "world.book.balanced.source1": "Classic events, jail and rent follow the",
    "world.book.balanced.sourceLink1": "Hasbro instructions",
    "world.book.balanced.source2": "; community themes follow the",
    "world.book.balanced.sourceLink2": "2021 Community Chest update announcement",
    "world.book.balanced.sourceEnd":
      ". The eight new events, the item values and build on landing are this site's own changes; not an official product.",
    // Original item rules manual
    "world.book.jail.tab.items": "All item cards",
    "world.book.jail.search": "Search: landing, counter, Super Jail, card names…",
    "world.book.jail.intro":
      "Monopoly-style · build on landing / Go to Jail item version. 1500 each; upgrade when you land, no full group needed; a full group doubles rent at every level; building cards work from anywhere. New rooms use this version by default.",
    "world.book.jail.deck": "Deck",
    "world.book.jail.deck.all": "All: 31 kinds · 44 cards",
    "world.book.jail.deck.normal": "Regular: 19 kinds · 32 cards",
    "world.book.jail.deck.super": "Super: 12 kinds · 12 cards",
    "world.book.jail.copies": {
      one: "1 copy in the deck · {timing}",
      other: "{count} copies in the deck · {timing}",
    },
    "world.book.jail.source": "Based on",
    "world.book.jail.sourceLink1": "Hasbro's Monopoly: Go to Jail",
    "world.book.jail.sourceSep1": ", the ",
    "world.book.jail.sourceLink2": "classic rules",
    "world.book.jail.sourceSep2": " and ",
    "world.book.jail.sourceLink3": "photos and counts of the physical cards",
    "world.book.jail.sourceEnd": ". The rules text and art are our own; not an official product.",
    // Classic manual chapters
    "world.book.classic.c0.title": "Setup and goal",
    "world.book.classic.c0.p0":
      "2–6 players each start with 1500 on Bon Voyage. The first player is chosen at random, then play goes around the table in seat order. You win when every other player is bankrupt. Cash is play money; no real money is involved.",
    "world.book.classic.c0.p1":
      "Your seat is saved in your browser, so you can reconnect after a refresh or a short drop. Clearing cookies or switching to another device or browser can't reclaim your seat. Real rooms have no autoplay and no turn timer; a friend who leaves has to come back to finish their move.",
    "world.book.classic.c1.title": "How a turn works",
    "world.book.classic.c1.p0":
      "First settle anything that must be resolved right away, then manage your property or trade. Roll the dice and move forward by the total; where you land, you may buy property, pay rent, pay tax or draw a card. When everything is settled, end your turn.",
    "world.book.classic.c1.p1":
      "If you roll doubles, roll again after resolving your space; a third doubles in a row sends you straight to Jail. Collect 200 when you pass or land on Bon Voyage, but not when you go directly to Jail. Simply landing on Jail means you are Just Visiting.",
    "world.book.classic.c2.title": "Buying and auctions",
    "world.book.classic.c2.p0":
      "When you land on an unowned property, you may buy it at the price on its title deed. If you decline or can't afford it, the Bank auctions it. Every player who isn't bankrupt can bid, including the one who declined.",
    "world.book.classic.c2.p1":
      "Online, auctions work by bidding or dropping out: any whole number can open, and each later bid must be higher and no more than your cash. The high bidder waits until everyone else drops out. If nobody bids, the property stays with the Bank. There is no time limit, and once you drop out of an auction you can't rejoin it.",
    "world.book.classic.c3.title": "Rent, railroads and utilities",
    "world.book.classic.c3.p0":
      "Rent is collected automatically from the player who lands. Mortgaged property collects no rent. If you own a full color group, the base rent on its unimproved streets doubles. If one street in the group is mortgaged, the other unmortgaged empty streets still get the double rent.",
    "world.book.classic.c3.p1":
      "Railroads charge 25 / 50 / 100 / 200 depending on how many the owner has. Utilities: with one, rent is this roll ×4; with both, ×10. Some Bon Chance cards double railroad rent or make you roll again for utility rent. Click any title deed to see its full price list.",
    "world.book.classic.c4.title": "Houses and hotels",
    "world.book.classic.c4.p0":
      "Once you own a full color group with nothing mortgaged, you can buy houses at that group's building cost. You must build evenly: add the next level to the street with the fewest buildings. Four houses can be upgraded to a hotel, and the four houses go back to the Bank.",
    "world.book.classic.c4.p1":
      "The Bank has only 32 houses and 12 hotels; when they run out, you wait until someone sells some back. In this version buildings go in the order the server receives the requests; there is no auction when several players want the last buildings. This differs from the physical rules.",
    "world.book.classic.c5.title": "Selling, mortgaging and unmortgaging",
    "world.book.classic.c5.p0":
      "Buildings sell back for half what they cost, one level at a time, starting with the tallest street in the group. Selling a hotel down to houses needs four houses in the Bank's supply; if there aren't enough, you can sell all the group's buildings back. Before you mortgage a property, every building in its group must be sold back.",
    "world.book.classic.c5.p1":
      "Mortgaging pays you half the property's price; to unmortgage, pay that amount plus 10% interest. You can't lend money to other players or sell property to the Bank; you can only mortgage it, trade it or lose it in bankruptcy.",
    "world.book.classic.c6.title": "Trading between players",
    "world.book.classic.c6.p0":
      "You can trade any mix of cash, unimproved properties and Get Out of Jail Free cards. One player proposes a deal, and it all happens at once when the other accepts; the offer can also be declined or withdrawn. Cash, ownership and buildings are checked again when an offer is accepted.",
    "world.book.classic.c6.p1":
      "In this version a mortgaged property stays mortgaged when traded: the receiver pays 10% interest on the mortgage right away, then pays the mortgage plus 10% when unmortgaging later. When you receive mortgaged property from a bankruptcy, you can unmortgage it on the spot or keep it mortgaged. In the physical game a trade can include unmortgaging on the spot; here, unmortgage first and then trade.",
    "world.book.classic.c7.title": "Jail and Get Out of Jail Free cards",
    "world.book.classic.c7.p0":
      "Landing on Go to Jail, drawing a go-to-jail card or rolling a third doubles sends you to Jail and ends your move. Before rolling, you can pay 50 or use a Get Out of Jail Free card, or try for doubles, up to three times.",
    "world.book.classic.c7.p1":
      "If you roll doubles in Jail, move by that roll, but you don't roll again. If your third try fails, you must pay 50 and then move by that roll. If you're short of cash, raise money first. In Jail you can still collect rent, trade and manage your property.",
    "world.book.classic.c8.title": "Debts, bankruptcy and winning",
    "world.book.classic.c8.p0":
      "If you can't pay, the game waits while you raise money. Sell buildings, mortgage or trade, then pay what you owe. While you still have enough to sell or mortgage, you can't declare bankruptcy.",
    "world.book.classic.c8.p1":
      "Bankrupt to a player: your buildings are sold back at half price, and your cash, properties and Get Out of Jail Free cards go to that player, who handles the mortgage interest. Bankrupt to the Bank: your cards go back to their decks, and your properties are unmortgaged and auctioned one by one to the remaining players. The last player left wins.",
    "world.book.classic.c9.title": "Cards and special spaces",
    "world.book.classic.c9.p0":
      "Bon Chance and City Post have 16 cards each, shuffled at the start. Draw from the top, follow the card, then put it on the bottom; a Get Out of Jail Free card stays in your hand until used. When a card moves you, resolve the space you land on.",
    "world.book.classic.c9.p1":
      "Income Tax is a flat 200 and Luxury Tax a flat 100. Take a Breath pays nothing; all taxes go to the Bank. The Bank never runs out of money. The screen shows each player's cash and property value to help you judge trades.",
    // Chance and Fate manual chapters
    "world.book.balanced.c0.title": "Setup and goal",
    "world.book.balanced.c0.p0":
      "2–6 players each start with 1500 cash and no item cards. Roll to decide who goes first, then play in seat order. The game is scored on assets when any player confirms bankruptcy, or after ten full rounds once every property has been sold for the first time.",
    "world.book.balanced.c0.p1":
      "This is our own variant that keeps build on landing: it uses Chance, Fate and the classic ways out of jail, but not the original's even building or last-player-standing finish. Cash is play money only.",
    "world.book.balanced.c1.title": "A full turn",
    "world.book.balanced.c1.p0":
      "At the start of your turn, deal with jail first, then roll two dice and move; a movement item can replace your first roll. Buying, taxes, events and rent must be settled before you end your turn. Collect 200 when you pass or land on Bon Voyage moving forward, but not when moving back or going directly to jail.",
    "world.book.balanced.c1.p1":
      "After doubles, roll again once your space is settled. A third doubles in a row sends you directly to jail without making that move. Extra rolls from doubles are part of the same regular turn: they don't reset your active item play, and new items don't become usable early.",
    "world.book.balanced.c2.title": "Buying and auctions",
    "world.book.balanced.c2.p0":
      "Land on an unowned property and you can buy it at its price. If you decline or can't afford it, the Bank auctions it, and the player who declined can bid too. The opening bid is at least 1, each later bid at least 1 more, and no bid can exceed your cash.",
    "world.book.balanced.c2.p1":
      "After bidding, wait for the others to raise or drop out; the high bidder can't drop out. Once you drop out you can't rejoin that auction, and if nobody bids the property stays with the Bank. A property you just bought or won can't get a regular upgrade on the spot. Bargain Deed only works for a normal purchase where you land, not in auctions.",
    "world.book.balanced.c3.title": "Rent and full color groups",
    "world.book.balanced.c3.p0":
      "A full color group only doubles the rent on unimproved streets. With houses or a hotel, use the matching rent on the title deed, without doubling. For example, a hotel on Star Harbor still charges 2000, not 4000. Mortgaged property collects no rent, but the group's other unmortgaged empty streets still get the bonus.",
    "world.book.balanced.c3.p1":
      "Railroads charge 25/50/100/200 when the owner has 1/2/3/4 of them; utilities charge the roll ×4 with one, ×10 with both. The special Chance train events charge double railroad rent, and the energy event rolls again for ×10. When a movement item leaves no dice roll, utility rent uses a separate roll.",
    "world.book.balanced.c3.p2":
      "If the player paying holds a usable Rent Relief, there is a response window before payment: it cuts up to 100, once per rent. With no usable rent card, the money moves straight away.",
    "world.book.balanced.c4.title": "Build on landing, supply and selling back",
    "world.book.balanced.c4.p0":
      "You can pay to add one level only when your move ends on an unmortgaged street you already owned. You don't need the full color group or to build evenly. Opening a deed from afar, receiving a property in a trade or staying where you are gives no upgrade.",
    "world.book.balanced.c4.p1":
      "The Bank has 32 houses and 12 hotels. After four houses, pay once more to upgrade to a hotel and return the four houses. Building Permit is the exception: build one house from anywhere for the usual cost minus 50, up to four houses. It counts as your active item, but doesn't replace the regular build on landing.",
    "world.book.balanced.c4.p2":
      "Buildings sell back for half the building cost on the deed. Selling a hotel down to four houses needs four houses in the Bank's supply; if there aren't enough, you can sell all of that street's buildings back. The building discount is a flat 50 and doesn't change the deed's cost or the later sale price.",
    "world.book.balanced.c5.title": "Mortgages, trades and debts",
    "world.book.balanced.c5.p0":
      "Once a street's own buildings are sold, you can mortgage it for half its price; the rest of the group doesn't need to be cleared. To unmortgage, pay the mortgage plus 10% interest, rounded up to a whole number.",
    "world.book.balanced.c5.p1":
      "Players can freely trade cash, properties and usable items; buildings go with the property. When you receive a mortgaged property, unmortgage it right away or pay 10% interest to keep it mortgaged; unmortgaging later costs the mortgage plus interest again. Get Out of Jail Free cards can be traded and used to leave jail.",
    "world.book.balanced.c5.p2":
      "If you're short of cash, raise money first: sell houses, mortgage or trade, and on your own turn you can also play one money item. You can only go bankrupt when what you could sell or mortgage still isn't enough. Pickpocket takes no more than the other player's cash and never creates extra debt.",
    "world.book.balanced.c6.title": "Chance and Fate: drawing cards",
    "world.book.balanced.c6.p0":
      "Each deck has 24 cards: 16 classic events, 4 Travel Kits and 4 new events. Both are shuffled at the start; draw from the top and put the card on the bottom of its deck once resolved, so it isn't a fresh random draw each time. A Get Out of Jail Free card stays in your hand and only returns to its deck when used or discarded.",
    "world.book.balanced.c6.p1":
      "A Travel Kit lets you draw one card from the regular item deck; it is the only way regular items are dealt. If the item deck is empty, you get nothing: no cash instead, and no new cards are made. In a full deck the odds are 4/24, about 16.7%; they change while someone holds a Get Out of Jail Free card.",
    "world.book.balanced.c6.p2":
      "After an event moves you, resolve where you land as usual: you may buy, pay rent, go to jail or draw from the other deck. For example, a Chance card that sends you back three spaces from 36 to 33 means drawing a Fate card. Repairs are charged on all your houses and hotels; a hotel costs only the hotel fee, not four houses on top.",
    "world.book.balanced.c6.p3":
      "Change of Plans lets you collect 25 or move ahead 1–3 spaces. The screen shows each possible space, and you resolve it as usual after moving; passing Bon Voyage still pays 200. The new community cards take their everyday themes from the newer Community Chest cards; the amounts and wording are our own.",
    "world.book.balanced.c7.title": "Regular items: waiting and responses",
    "world.book.balanced.c7.p0":
      "There are only 8 kinds of regular items, 21 cards in all, and no super cards. A regular item you just drew or got in a trade becomes usable from the start of your next regular turn. You can actively play at most one per regular turn, and movement items, Bargain Deed and Building Permit all count. A card that gets countered still uses up your play and the card.",
    "world.book.balanced.c7.p1":
      "Rent Relief and Caught in the Act are response cards and don't use your active play. Caught in the Act only cancels the card on top of the stack, with no jail penalty, and can itself be countered by another Caught in the Act; the last card played resolves first. Chance and Fate events can't be cancelled.",
    "world.book.balanced.c7.p2":
      "Once an item is announced, it resolves when everyone confirms or after 20 seconds. If you passed in this window you can't jump back in, but a new card played opens a new response window. At the end of a turn you can hold at most six cards, counting a Get Out of Jail Free card you keep; the holder chooses which extras to discard, and they go to the bottom of their decks.",
    "world.book.balanced.c8.title": "Jail and getting out",
    "world.book.balanced.c8.p0":
      "Only the Go to Jail space, a go-to-jail event or a third doubles in a row sends you to jail: you move straight to space 10 and lose any extra roll. Passing or simply landing on space 10 is Just Visiting. Passing, going to or staying in jail gives no items, and there is no Super Jail.",
    "world.book.balanced.c8.p1":
      "At the start of your turn, you can pay 50 or use a Get Out of Jail Free card, then roll as usual. Or try for doubles: if you roll them, you get out and move by that roll, but don't roll again.",
    "world.book.balanced.c8.p2":
      "If your first or second try misses, your turn ends. If the third fails, you must pay 50 and then move by that roll. If you're short, raise money first; once you've paid, the move goes ahead without a new roll. Get Out of Jail Free cards skip the regular item waiting period and the one-per-turn limit.",
    "world.book.balanced.c9.title": "Taxes, rest and final scoring",
    "world.book.balanced.c9.p0":
      "Income Tax is 200 and Luxury Tax 100, both paid to the Bank. Take a Breath is just a free rest; there is no jackpot of fines.",
    "world.book.balanced.c9.p1":
      "The first confirmed bankruptcy ends the game, and the bankrupt player isn't ranked. Everyone else is ranked by cash + property prices (half for mortgaged ones) + building costs − 50 for an unpaid jail fee. Ties go to more cash, then more unmortgaged property value; if still tied, those players share the win.",
    "world.book.balanced.c9.p2":
      "Once every property has an owner for the first time, the current round finishes and ten more full rounds are played. The countdown doesn't reset if properties later change hands; the table shows the final round.",
    "world.book.balanced.c10.title": "Online play, tutorial and versions",
    "world.book.balanced.c10.p0":
      "Everyone plays in their own browser and joins with a nickname; no account needed. You can pick up again after a refresh or a short drop, but clearing cookies or switching devices can't reclaim your seat. Apart from the 20-second response window, nothing is played for you; a player who goes offline has to come back.",
    "world.book.balanced.c10.p1":
      "The tutorial uses the real table and two practice players. Fixed dice and preset hands are for the tutorial only, and each step says so. All other options stay visible, and a red circle marks what this step lets you do.",
    "world.book.balanced.c10.p2":
      "New rooms and rematches use this version. Rooms created before the update keep their original rules so card effects don't change mid-game, and opening the rules in an old room still shows its old rules.",
    // Original item rules manual chapters
    "world.book.jail.c0.title": "Setup and winning",
    "world.book.jail.c0.p0":
      "2–6 players. Each starts with 1500 cash, two regular cards usable right away and no property. There are 32 regular cards and 12 super cards, 31 effects in all. The Bank has 32 houses and 12 hotels. Everyone rolls one die to go first, players tied for the highest roll again, then play goes in seat order.",
    "world.book.jail.c0.p1":
      "The game ends at whichever comes first: a player confirms bankruptcy; or, once all 28 properties have owners at the same time for the first time, that round finishes and ten more full rounds are played. The countdown doesn't reset even if a property later returns to the Bank.",
    "world.book.jail.c0.p2":
      "Every player who isn't bankrupt compares asset scores: cash + unmortgaged property prices + half the price of mortgaged ones + building costs − any unpaid jail fee. A hotel counts as five building costs, free buildings count too, and you lose 100 for regular Jail or 300 for Super Jail. Ties go to more cash, then more unmortgaged property value; if still tied, those players share the win.",
    "world.book.jail.c1.title": "A regular turn",
    "world.book.jail.c1.p0":
      "First make any jail choice; then you may play usable active cards, trade or manage your assets. Roll two dice and move, or play a movement card instead of your first roll this turn. Resolve where you land: buying, rent, an event die or building. You can still play cards and manage assets afterward, then end your turn when ready.",
    "world.book.jail.c1.p1":
      "After doubles, roll again once your space is settled; a third doubles in a row sends you straight to regular Jail without making the third move. Extra rolls belong to the same regular turn: new cards still wait for your next regular turn, and a movement card can't replace an extra roll.",
    "world.book.jail.c1.p2":
      "Collect 200 once when you pass or land exactly on Bon Voyage moving forward. Being sent to jail doesn't pay. Take a Breath has no cost and no reward; the Bank doesn't build up a parking jackpot.",
    "world.book.jail.c2.title": "Buying and auctions",
    "world.book.jail.c2.p0":
      "Land on an unowned property and you can buy it at the price printed on its deed. If you decline or can't afford it, the Bank auctions it openly. Every player can bid, including the one who declined. The lowest bid is 1, each later bid at least 1 more, and no bid can exceed your cash.",
    "world.book.jail.c2.p1":
      "The high bidder waits for the others to drop out and wins when nobody else is left. Once you drop out you can't rejoin. If everyone drops out without a bid, the property stays with the Bank. Auctions have no timer; players have to act.",
    "world.book.jail.c2.p2":
      "Buying at the printed price, winning an auction or buying with a paid card all give the others a chance to respond to the purchase; Snatch the Deed can take the property just bought. Gifts and swaps don't count as purchases. A newly bought property gives no regular build this time.",
    "world.book.jail.c3.title": "Build on landing and card exceptions",
    "world.book.jail.c3.p0":
      "A regular build needs you to actually land on a color property that was already yours. Each landing lets you pay for at most one level: empty → 1 house → 2 houses → 3 houses → 4 houses → hotel. You can skip it, but you can't save it for later. Railroads, utilities and mortgaged property can't be built on.",
    "world.book.jail.c3.p1":
      "You don't need the full color group, and you don't have to build evenly. Passing your own property, staying in place, having just bought it, having just won it at auction, or getting it in a trade after landing gives no regular build. Actually reaching your own property with a movement card does give you one.",
    "world.book.jail.c3.p2":
      "Each level costs the group's building cost of 50 / 100 / 150 / 200. Upgrading four houses to a hotel returns the four houses and takes a hotel. You can't build if the supply has run out. Buildings go in the order the server receives valid moves; there is no auction when buildings run short.",
    "world.book.jail.c3.p3":
      "Building Permit: add one or two free houses on one of your unmortgaged color properties, up to four houses, never jumping to a hotel. Hotel Franchise: place a free hotel on any of your unmortgaged color properties, even an empty one; any houses there go back. Both are explicit exceptions that let you build from anywhere, and both depend on the supply. You can do a regular upgrade first and then play a building card.",
    "world.book.jail.c4.title": "Rent and the color group bonus",
    "world.book.jail.c4.p0":
      "A color property charges the printed rent for its current level. If you own every property of a color, rent in that group is ×2 at every level. A mortgaged property charges nothing itself; the group's other unmortgaged properties still get the bonus.",
    "world.book.jail.c4.p1":
      "Rent Hike doubles rent that isn't doubled yet, but never stacks with the group bonus to make ×4. You can't waste it on rent that already has the group bonus. A hotel on Star Harbor has a printed rent of 2000, 4000 with the full group, and never 8000.",
    "world.book.jail.c4.p2":
      "Reverse Rent makes the owner pay the final rent to the visitor; it reverses only once and doesn't double again. Evict the Landlord cancels this rent and sends the owner to Super Jail. Once responses are over, the money moves according to the final result.",
    "world.book.jail.c4.p3":
      "Railroads cost 200; with 1 / 2 / 3 / 4 owned, each charges 25 / 50 / 100 / 200. Utilities cost 150; with one, rent is the total of your movement roll ×4, with both ×10. When a movement card leaves no usable dice roll, two dice are rolled just for the rent.",
    "world.book.jail.c5.title": "Selling, mortgages and debts",
    "world.book.jail.c5.p0":
      "Each building level sells back for half its building cost, and you don't need to sell evenly. To take a hotel back down to four houses, the Bank must have four houses; otherwise you can sell all of that property's buildings for half of five building costs.",
    "world.book.jail.c5.p1":
      "Before mortgaging, you only need to sell this property's own buildings, not the rest of its color group. A mortgage pays half the price. To unmortgage, pay that amount + 10% interest, rounded up to a whole number.",
    "world.book.jail.c5.p2":
      "If you can't pay, the game waits while you raise money. You can sell buildings, mortgage or trade, and on your own turn you may also play a money card if allowed. No loans, and no buying property with negative cash. Once you have enough, pay what you owe. You can't declare bankruptcy while you still have enough to sell or mortgage.",
    "world.book.jail.c5.p3":
      "If you can't pay, confirming bankruptcy first pays out whatever cash you have, then the whole table is scored; the bankrupt player isn't ranked. This mode has no handing over of assets and no auction of the bankrupt player's property.",
    "world.book.jail.c6.title": "Trades and changes of ownership",
    "world.book.jail.c6.p0":
      "You can trade any mix of cash, properties and usable regular or super cards. When both sides confirm, ownership, amounts, cards and mortgage costs are checked again, and if all is in order everything changes hands at once. Buildings stay with the property. Losing a full group loses its rent bonus at once.",
    "world.book.jail.c6.p1":
      "Opponents' hands are hidden. A player can add cards they're willing to give to an offer; if you want a certain card, ask in chat and let its holder make the offer. A card you receive can't be used until your next regular turn.",
    "world.book.jail.c6.p2":
      "When you receive a mortgaged property, pay the mortgage plus interest to unmortgage it at once, or pay only the interest to keep it mortgaged; unmortgaging later costs interest again. A paid forced purchase needs enough cash for the price and the minimum cost of receiving the property. Interest owed on a property taken for free is paid like any other debt.",
    "world.book.jail.c6.p3":
      "Deed Swap, Double Swap, Lowball Offer and One-Coin Buyout can't break up a full color group. Seize the Deed and Kick Them While Down can; Buy the Set buys a whole group for 500. The property you give back to the Bank with Land Swap must have no buildings and no mortgage.",
    "world.book.jail.c7.title": "Regular Jail and Super Jail",
    "world.book.jail.c7.p0":
      "The old tax spaces 4 and 38 and the Go to Jail space 30 all send you to regular Jail (space 10). Super Jail sits on the corner at 30, and only cards can send you there. When you leave Super Jail you start from 30 as normal, and that space doesn't send you to jail this time.",
    "world.book.jail.c7.p1":
      "Going to jail gives you one matching card at once. On your next two turns you may stay in jail and take another card each time; on the third you must leave and draw nothing. The regular jail fee of 100 goes to the Bank; the Super Jail fee of 300 goes to the player who sent you there. In this version, doubles don't get you out.",
    "world.book.jail.c7.p2":
      "You can also leave Super Jail by handing over every super card you got during this stay. They must all still be in your hand, and none may have been used, traded or stolen. Even if a card comes back to you later, you can't get that option back. You can't use the cards up and then leave empty-handed.",
    "world.book.jail.c7.p3":
      "Being sent to the kind of jail you're already in doesn't reset the count or deal more cards; moving from regular Jail to Super Jail starts a new stay. In jail you can collect rent, trade, manage assets and play allowed cards, but you get no regular build on landing.",
    "world.book.jail.c7.p4":
      "Passing or simply landing on space 10 moving forward gives you a regular card. Being sent to jail only gives the jail card, not the passing card as well. Passing 30 normally gives no super card. When you leave jail, another player can play Release Toll to charge you 150 more; your original fee or cards are not returned.",
    "world.book.jail.c8.title": "The two event dice",
    "world.book.jail.c8.p0":
      "The Escape Die sits on the old Chance spaces. Its six equally likely faces are: 1 regular card, 1 regular card, 2 regular cards, go to regular Jail, go to regular Jail, go to regular Jail.",
    "world.book.jail.c8.p1":
      "The Heist Die sits on the old City Post spaces. Its six equally likely faces are: collect 100, collect 200, collect 50, collect 50, go to regular Jail, go to regular Jail. All rewards come from the Bank.",
    "world.book.jail.c8.p2":
      "This mode uses these two event dice and the new item cards; the 32 classic Bon Chance and City Post cards are left out. The server rolls the dice, and every player sees the same result.",
    "world.book.jail.c9.title": "Hands, bills and timing",
    "world.book.jail.c9.p0":
      "Your two starting cards can be used right away. Any card you later draw, steal, get in a trade or are handed when someone leaves jail can't be used until your next regular turn. Usable active cards are played whenever you're allowed to act, with no one-per-turn limit; response cards are only played in their window.",
    "world.book.jail.c9.p1":
      "You can hold at most six cards of both kinds together; discard the extras at the end of your regular turn. Used or discarded cards go to the bottom of their deck. If a deck runs out, any remaining draws are skipped; cards are never copied or taken from other hands to fill in.",
    "world.book.jail.c9.p2":
      "Pickpocket takes one random bill from the bills each opponent actually holds, not a random amount. Starting bills: two each of 500, 100 and 50; six 20s; five each of 10, 5 and 1; 27 bills making 1500. Only you can see your bills.",
    "world.book.jail.c9.p3":
      "Payments use your bills automatically, and the Bank gives change; money from the Bank comes in the usual bills. Swap Wallets swaps all the bills too. Card Thief only takes regular cards, never super cards.",
    "world.book.jail.c10.title": "Responses, counters and targets",
    "world.book.jail.c10.p0":
      "When you play a card, its target, cost and supply are checked first; an invalid play costs no money and no card. A valid play opens a 20-second response window for the whole table. Each player may play a suitable response card or click to pass; once everyone confirms it resolves early, and running out of time counts as passing. A new counter opens a new response window.",
    "world.book.jail.c10.p1":
      "Caught in the Act can only cancel a regular card, and sends that card's player to your Super Jail; Overruled can cancel a regular or super card. Counter cards can be countered too, and the last card played resolves first. For example, A plays a card, B plays Caught in the Act, and C overrules B: A's card goes ahead, and A doesn't go to jail for the cancelled report.",
    "world.book.jail.c10.p2":
      "Shift the Blame is only for when you're about to go to jail yourself; the same chain can't point at a player already in it. Ultimatum makes each opponent in turn choose to pay 100 or go to Super Jail; choosing jail never makes anyone bankrupt.",
    "world.book.jail.c10.p3":
      "Once a card is played, its target and effect are shown on the table and in the log; unplayed hands, bill combinations and deck order stay hidden. Purchases, jailings, rent and releases go on only after their responses are over.",
    "world.book.jail.c11.title": "Online play, tutorial and versions",
    "world.book.jail.c11.p0":
      "Create a room and share the link; friends join with a nickname, each picks a token and gets ready, and the host starts. No sign-in needed. In the same browser you can carry on after a refresh or a short drop; clearing cookies or switching browsers or devices can't reclaim your seat.",
    "world.book.jail.c11.p1":
      "Apart from the 20-second card response window, turns and auctions are never played for you. If everyone goes offline, expired responses resolve at the next connection; the game never buys property, discards cards or pays optional fees for a player.",
    "world.book.jail.c11.p2":
      "The tutorial uses the same table and rules as a real game, with two practice players. Fixed dice, hands and positions are noted at every step. All the real options stay visible, but only the step circled in red can change the tutorial game. When you finish, the Next button is circled in red too.",
    "world.book.jail.c11.p3":
      "This is an unofficial adaptation of the physical Monopoly and Monopoly: Go to Jail games. Paid build on landing, group doubling at every level, bonuses that don't multiply, ten-round scoring, asset scores, some timing and online rulings are this site's own rules, not the official ones. The classic printed prices, the 1500 start and the fixed card amounts are kept; existing classic rooms keep their old rules.",
  },
);
export type WorldBookKey = keyof typeof worldBook.zh;
