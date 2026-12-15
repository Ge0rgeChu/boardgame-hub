import { bundle, translate, type Lang, type Params } from "../i18n/core";

/**
 * The World Tour tutorial (lib/world/balanced-guide.ts and
 * components/world/tutorial.tsx) in both languages. Chinese strings are the
 * original copy. English follows docs/i18n-glossary.md.
 */
export const worldTutorial = bundle(
  {
    // The tutorial screen
    "world.tutorial.heading": "新手教学",
    "world.tutorial.subheading": "两位模拟玩家 · 实战棋桌",
    "world.tutorial.saveExit": "保存并退出",
    "world.tutorial.done": "这一步完成了。",
    "world.tutorial.doneWaiting": " 等棋桌动画结束后继续。",
    "world.tutorial.watching": "观察{name}的行动…",
    "world.tutorial.finish": "去和朋友开局",
    "world.tutorial.next": "下一步",
    "world.tutorial.resume": "继续第 {n} 步",
    "world.tutorial.watchTable": "观察棋桌变化…",
    "world.tutorial.follow": "跟着红圈操作 ↓",
    "world.tutorial.details": "本步规则与教学预设",
    "world.tutorial.prepare": "教学预设：{text}",
    "world.tutorial.prev": "上一步",
    "world.tutorial.retry": "重练本步",
    "world.tutorial.chatOff": "教学棋桌中，两位朋友会自动演示。",
    "world.tutorial.wrongAction": "本步请先完成红圈提示的操作；其他选项在正式游戏里同样可用。",
    "world.tutorial.checkAction": "请检查操作。",
    // Practice players and the practice debt
    "world.tutorial.name.0": "你",
    "world.tutorial.name.1": "小岚",
    "world.tutorial.name.2": "阿澈",
    "world.tutorial.reason.rent": "教学租金",
    // Chapters
    "world.tutorial.chapter.1": "01 · 开局与地产",
    "world.tutorial.chapter.2": "02 · 建设与资金",
    "world.tutorial.chapter.3": "03 · 交易与事件",
    "world.tutorial.chapter.4": "04 · 机会与命运",
    "world.tutorial.chapter.5": "05 · 监狱",
    "world.tutorial.chapter.6": "06 · 普通道具",
    "world.tutorial.chapter.7": "07 · 结算与胜负",
    // Lessons, in order
    "world.tutorial.roll.title": "第一步：掷骰前进",
    "world.tutorial.roll.text": "点击红圈中的掷骰子。所有格子都能查看，正式对局也有同样的选项。",
    "world.tutorial.roll.tip": "每人 1500，开局没有道具。这里固定骰点，方便练习。",
    "world.tutorial.roll.prepare": "固定 1 + 2，前往圣托里尼。",
    "world.tutorial.buy.title": "买下本次落点",
    "world.tutorial.buy.text": "买下圣托里尼，观察现金与产权变化。",
    "world.tutorial.buy.tip": "新版没有顺走地契，购买完成即转移产权。刚买的地不能当场付费升级。",
    "world.tutorial.buy.prepare": "你已落在无主的圣托里尼。",
    "world.tutorial.watch.title": "观察两位朋友的完整回合",
    "world.tutorial.watch.text": "结束回合，观察两位朋友掷骰和买地。留意棋子落点和现金变化。",
    "world.tutorial.watch.tip":
      "自己的回合可以建设和交易；有适用道具时才能回应。看完朋友的操作会回到你的回合。",
    "world.tutorial.watch.prepare": "小岚前往车站，阿澈前往北欧地产；教学玩家自动行动。",
    "world.tutorial.auction.title": "不买就公开拍卖",
    "world.tutorial.auction.text": "选择交给银行拍卖。你也能参与竞价。",
    "world.tutorial.auction.tip":
      "最低从 1 开始，每次至少增加 1；不可超过手头现金。退出本次后不能再加入。",
    "world.tutorial.auction.prepare": "东京银座无人持有。",
    "world.tutorial.winAuction.title": "赢得一场拍卖",
    "world.tutorial.winAuction.text": "保持出价 10，确认竞价，等两位朋友退出，观察产权转移。",
    "world.tutorial.winAuction.tip": "刚拍下的地不能追加普通建设。",
    "world.tutorial.winAuction.prepare": "东京银座正在拍卖。",
    "world.tutorial.rent.title": "落点与自动付租",
    "world.tutorial.rent.text": "掷骰到小岚的地产，观察租金转账。",
    "world.tutorial.rent.tip": "抵押地不收租；完整同色组仅空地租金翻倍，建筑按地契收租。",
    "world.tutorial.rent.prepare": "小岚拥有圣托里尼，有一栋房，租金 20。",
    "world.tutorial.passGo.title": "经过起点领 200",
    "world.tutorial.passGo.text": "掷骰经过起点，观察现金增加。",
    "world.tutorial.passGo.tip": "只有正向经过或到达起点领钱；被关进监狱的瞬移不领。",
    "world.tutorial.passGo.prepare": "从第 38 格前进三格。",
    "world.tutorial.upgrade.title": "踩中自己的地，付费升一级",
    "world.tutorial.upgrade.text": "先掷骰踩中圣托里尼，再点击红圈“升级一次”。",
    "world.tutorial.upgrade.tip": "不要求同色、不要求均匀。每次真实落点仅有一次付费升级机会。",
    "world.tutorial.upgrade.prepare": "你只有圣托里尼，没有同色另一块地。",
    "world.tutorial.doubles.title": "双骰加掷仍属同一回合",
    "world.tutorial.doubles.text": "掷出双骰，踩中自己的地升级一次，再点击继续双骰加掷。",
    "world.tutorial.doubles.tip":
      "双骰先完整处理落点，再获得额外投掷。新拿到的牌仍要等下个正常回合才能用，移动牌也不能替代这次加掷。",
    "world.tutorial.doubles.prepare": "你在 1 号格，拥有圣托里尼；固定 1 + 1。",
    "world.tutorial.noRemote.title": "建设机会不能留着远程用",
    "world.tutorial.noRemote.text":
      "本次不在自己的地产上，结束回合。下方地契仍能查看，但付费升级不可用。",
    "world.tutorial.noRemote.tip":
      "打开地契、交易得到地产、停在原处等回合，都不会产生新的建设机会。",
    "world.tutorial.noRemote.prepare": "你在中央公园，拥有远处的圣托里尼。",
    "world.tutorial.hotel.title": "四栋房升级酒店",
    "world.tutorial.hotel.text": "在本次踩中的波西塔诺支付 50，升级酒店。",
    "world.tutorial.hotel.tip":
      "取走一座酒店、归还四栋房。银行只有 32 栋房和 12 座酒店；缺货就不能建设。",
    "world.tutorial.hotel.prepare": "波西塔诺已有四房，本次落点给出一次建设机会。",
    "world.tutorial.sell.title": "售回建筑筹现金",
    "world.tutorial.sell.text": "点选波西塔诺，再售回一层建筑。",
    "world.tutorial.sell.tip":
      "每层按建造成本一半售回，不要求均匀。酒店降为四房需银行有四房；否则可售回本地全部建筑。",
    "world.tutorial.sell.prepare": "波西塔诺有两房，每层售回 25。",
    "world.tutorial.mortgage.title": "卖完这块地的建筑后即可抵押",
    "world.tutorial.mortgage.text": "抵押圣托里尼获得 30。同组另一块地有房也不影响。",
    "world.tutorial.mortgage.tip": "抵押地自己不收租；其他同色地仍可以计入整组加成。",
    "world.tutorial.mortgage.prepare": "圣托里尼无房；波西塔诺有房。",
    "world.tutorial.redeem.title": "赎回恢复收租",
    "world.tutorial.redeem.text": "赎回圣托里尼，支付本金 30 加利息 3。",
    "world.tutorial.redeem.tip": "利息为抵押本金的 10%，不足一元向上取整。",
    "world.tutorial.redeem.prepare": "圣托里尼已经抵押。",
    "world.tutorial.trade.title": "带着房屋一起交易",
    "world.tutorial.trade.text": "打开交易，按预填方案付 100 换小岚的圣托里尼。她会接受。",
    "world.tutorial.trade.tip": "建筑随产权转移；双方确认时重新检查资产与费用，不会只扣钱不转地。",
    "world.tutorial.trade.prepare": "小岚持有带一房的圣托里尼。",
    "world.tutorial.offer.title": "收到报价，决定是否接受",
    "world.tutorial.offer.text": "阅读小岚的报价，然后点击接受交易。",
    "world.tutorial.offer.tip":
      "正式对局也可拒绝；每人手牌保密，持牌者可以把已可用的道具加入自己发起的报价。",
    "world.tutorial.offer.prepare": "小岚出 120 换你的波西塔诺。",
    "world.tutorial.takeMortgaged.title": "接收抵押地产",
    "world.tutorial.takeMortgaged.text": "选择保留抵押，先付 3 利息。",
    "world.tutorial.takeMortgaged.tip":
      "也可当场支付 33 赎回。保留后将来赎回，仍需再付本金与一次利息。",
    "world.tutorial.takeMortgaged.prepare": "你刚接收到已抵押的圣托里尼。",
    "world.tutorial.railroad.title": "车站按持有数量收租",
    "world.tutorial.railroad.text": "前往小岚的车站，观察租金结算。",
    "world.tutorial.railroad.tip": "拥有 1 / 2 / 3 / 4 座时，租金为 25 / 50 / 100 / 200。",
    "world.tutorial.railroad.prepare": "小岚拥有 5、15 两座车站；本次到 5。",
    "world.tutorial.utility.title": "公共事业按骰点收费",
    "world.tutorial.utility.text": "掷出两点，到达电站，观察支付 20。",
    "world.tutorial.utility.tip":
      "一家公共事业收骰点 ×4，两家 ×10。移动牌没有数字骰时会另掷租金骰。",
    "world.tutorial.utility.prepare": "从 10 到 12，小岚同时拥有电站和水务。",
    "world.tutorial.chance.title": "翻开机会，而不是事件骰",
    "world.tutorial.chance.text": "翻开投资分红，看看银行付给你 50。",
    "world.tutorial.chance.tip": "各堆开局洗牌，之后抽顶牌，执行后回底部；不是每次独立重抽。",
    "world.tutorial.chance.prepare": "本次机会顶牌固定为投资分红。",
    "world.tutorial.fateItem.title": "命运奖励一张普通道具",
    "world.tutorial.fateItem.text": "翻开随行锦囊，观察新牌的等待标记。",
    "world.tutorial.fateItem.tip":
      "每堆 24 张，其中 4 张奖励普通道具；初始约 16.7%。经过或进入监狱不发牌。",
    "world.tutorial.fateItem.prepare": "固定一张随行锦囊，奖励仍从普通道具堆顶部领取。",
    "world.tutorial.back3.title": "后退三格，继续抽命运",
    "world.tutorial.back3.text": "先翻机会，后退到命运，再翻开命运。",
    "world.tutorial.back3.tip": "移动事件要完整处理落点，后退经过起点不领钱。",
    "world.tutorial.back3.prepare": "从 36 后退到 33，第二张固定退税到账。",
    "world.tutorial.choice.title": "临时行程：自己选一次",
    "world.tutorial.choice.text": "翻开临时行程，再选择领取 25。",
    "world.tutorial.choice.tip": "也可以前进 1–3 格，界面会显示各个落点；正式对局可以自由选。",
    "world.tutorial.choice.prepare": "固定新增的临时行程事件，本步练习领取补贴。",
    "world.tutorial.tax.title": "税格恢复正常税金",
    "world.tutorial.tax.text": "掷骰落到所得税，观察支付 200。",
    "world.tutorial.tax.tip": "所得税 200，奢侈税 100；现金不足会先筹款。这些格子不再送人入狱。",
    "world.tutorial.tax.prepare": "从 1 前进三格，固定 1 + 2。",
    "world.tutorial.repairs.title": "修缮按房屋与酒店分别计算",
    "world.tutorial.repairs.text": "翻开修缮街区，支付 150。",
    "world.tutorial.repairs.tip": "两栋房各 25，一座酒店 100；酒店不再额外计四房。",
    "world.tutorial.repairs.prepare": "预设波西塔诺两房、圣托里尼一酒店。",
    "world.tutorial.goJail.title": "入狱和路过监狱不同",
    "world.tutorial.goJail.text": "掷出两点，落在前往监狱格。",
    "world.tutorial.goJail.tip":
      "直接到 10 号监狱，不领工资、不发牌，取消本次对子加掷；普通路过 10 号无事发生。",
    "world.tutorial.goJail.prepare": "从 28 前进两格。",
    "world.tutorial.jailDoubles.title": "对子出狱，不额外加掷",
    "world.tutorial.jailDoubles.text": "选择尝试掷对子，按 2 + 2 前往东京银座。",
    "world.tutorial.jailDoubles.tip":
      "用这次骰点移动，不另外再掷一次；下次正常回合才刷新主动道具次数。",
    "world.tutorial.jailDoubles.prepare": "你已在监狱，本次固定 2 + 2。",
    "world.tutorial.jailWait.title": "前两次失败可以再等",
    "world.tutorial.jailWait.text": "尝试掷对子；没有成功，结束回合。",
    "world.tutorial.jailWait.tip": "留狱不发道具。下个回合仍可付 50、用卡或继续尝试对子。",
    "world.tutorial.jailWait.prepare": "第一次出狱尝试固定 1 + 2。",
    "world.tutorial.jailThird.title": "第三次失败须付费并移动",
    "world.tutorial.jailThird.text": "尝试第三次，支付 50 后按刚才的三点移动。",
    "world.tutorial.jailThird.tip": "现金不足先筹款，付清后继续同一次移动，不重掷。",
    "world.tutorial.jailThird.prepare": "已有两次失败，第三次固定 1 + 2。",
    "world.tutorial.bail.title": "主动付 50 出狱",
    "world.tutorial.bail.text": "支付 50，恢复正常掷骰。",
    "world.tutorial.bail.tip": "付费出狱后可以掷对子加掷，也可以用一张移动道具替代首次掷骰。",
    "world.tutorial.bail.prepare": "你在监狱，现金足够。",
    "world.tutorial.jailCard.title": "免费出狱卡留到需要时",
    "world.tutorial.jailCard.text": "使用免费出狱卡，观察它从手中移回机会牌堆。",
    "world.tutorial.jailCard.tip": "这是保留的事件卡，不占主动道具次数；允许交易，用后回原堆底。",
    "world.tutorial.jailCard.prepare": "预设你在监狱，持有机会牌堆的免费出狱卡。",
    "world.tutorial.route.title": "移动道具只前进六格以内",
    "world.tutorial.route.text":
      "打开自由行程，按预填选择前进一格。朋友会确认，然后你可以升级落点。",
    "world.tutorial.route.tip": "移动道具占本回合唯一主动次数，替代首次掷骰。选项只列前方 1–6 格。",
    "world.tutorial.route.prepare": "给一张已可用的自由行程；波西塔诺归你。",
    "world.tutorial.permit.title": "建一栋，按正常价减 50",
    "world.tutorial.permit.text": "使用建设许可，在京都花见远程建一栋，支付 50。",
    "world.tutorial.permit.tip": "这里正常造价 100，优惠后 50；最多四房，不能免费盖酒店。",
    "world.tutorial.permit.prepare": "你在起点，京都花见归你，给一张可用建设许可。",
    "world.tutorial.bargain.title": "优惠只用于本次落点买地",
    "world.tutorial.bargain.text": "打开特价地契，以 350 买下星港中心。",
    "world.tutorial.bargain.tip":
      "正常地价 400，减免 50；不能远程买地，不适用于拍卖。普通买地按钮仍然保留。",
    "world.tutorial.bargain.prepare": "你已落在无主星港中心，给一张可用特价地契。",
    "world.tutorial.relief.title": "减免租金，不倒收房东的钱",
    "world.tutorial.relief.text": "使用租金减免。朋友确认后，再确认支付剩余 200。",
    "world.tutorial.relief.tip":
      "本次租金 300，减免上限 100；响应牌不占主动次数，同一笔只能减免一次。",
    "world.tutorial.relief.prepare": "小岚东京银座有两房，教学预设你正要付租并持有减免牌。",
    "world.tutorial.caught.title": "举报只取消道具，没有额外惩罚",
    "world.tutorial.caught.text": "小岚会打出摸走纸钞。使用当场举报，取消这次收款。",
    "world.tutorial.caught.tip": "举报也可被反制，后出的先结算。不把任何人送进监狱。",
    "world.tutorial.caught.prepare": "小岚持有摸走纸钞，你持有举报，都是已可用教学牌。",
    "world.tutorial.handLimit.title": "回合结束保留六张",
    "world.tutorial.handLimit.text": "结束回合，然后勾选建设许可并弃掉。",
    "world.tutorial.handLimit.tip":
      "仅回合结束检查上限，普通道具回普通堆，免费出狱卡回对应事件堆。",
    "world.tutorial.handLimit.prepare": "为展示操作预设七张可用道具，正式对局开局不发牌。",
    "world.tutorial.raise.title": "现金不够，抵押再支付",
    "world.tutorial.raise.text": "抵押圣托里尼得到 30，再支付欠款。",
    "world.tutorial.raise.tip":
      "现金不足不等于破产；可卖房、抵押、自愿交易，自己的回合也能用合法收款牌。",
    "world.tutorial.raise.prepare": "你欠小岚 200，现金 180，有一块未抵押空地。",
    "world.tutorial.bankrupt.title": "首位破产，全桌比较资产",
    "world.tutorial.bankrupt.text":
      "结束回合，观察小岚踩中酒店并无法偿还。没有可用租金减免时直接付款。",
    "world.tutorial.bankrupt.tip":
      "首位确认破产即结算。其他人按现金、地产与建筑原价、监狱扣分比较，不再继续淘汰到一人。",
    "world.tutorial.bankrupt.prepare":
      "你有星港酒店；小岚只有 20，没有其他资产；这是结局教学预设。",
    "world.tutorial.final.title": "地产卖光后的第十轮",
    "world.tutorial.final.text": "结束这一轮，查看最终资产分。教学结束后即可和朋友开局。",
    "world.tutorial.final.tip":
      "全部地产首次同时有主后，先结束触发当轮，再走十个完整轮次。不因地产归还银行而重置。",
    "world.tutorial.final.prepare": "跳到约定的最后一轮末尾；阿澈和小岚会自动结束自己的回合。",
  },
  {
    // The tutorial screen
    "world.tutorial.heading": "Tutorial",
    "world.tutorial.subheading": "Two practice players · Real game table",
    "world.tutorial.saveExit": "Save and exit",
    "world.tutorial.done": "Step done.",
    "world.tutorial.doneWaiting": " Continue once the table animation finishes.",
    "world.tutorial.watching": "Watch what {name} does…",
    "world.tutorial.finish": "Play with friends",
    "world.tutorial.next": "Next",
    "world.tutorial.resume": "Resume step {n}",
    "world.tutorial.watchTable": "Watch the table…",
    "world.tutorial.follow": "Follow the red circle ↓",
    "world.tutorial.details": "Rules and setup for this step",
    "world.tutorial.prepare": "Setup: {text}",
    "world.tutorial.prev": "Back",
    "world.tutorial.retry": "Redo this step",
    "world.tutorial.chatOff": "This is a practice table. Your two friends play on their own.",
    "world.tutorial.wrongAction":
      "For this step, do what the red circle shows first. The other options work the same way in a real game.",
    "world.tutorial.checkAction": "Please check your move.",
    // Practice players and the practice debt
    "world.tutorial.name.0": "You",
    "world.tutorial.name.1": "Mist",
    "world.tutorial.name.2": "Brook",
    "world.tutorial.reason.rent": "Practice rent",
    // Chapters
    "world.tutorial.chapter.1": "01 · Getting started and property",
    "world.tutorial.chapter.2": "02 · Building and money",
    "world.tutorial.chapter.3": "03 · Trades and other rents",
    "world.tutorial.chapter.4": "04 · Chance and Fate",
    "world.tutorial.chapter.5": "05 · Jail",
    "world.tutorial.chapter.6": "06 · Regular cards",
    "world.tutorial.chapter.7": "07 · Paying up and winning",
    // Lessons, in order
    "world.tutorial.roll.title": "Step one: roll and move",
    "world.tutorial.roll.text":
      "Click Roll the dice in the red circle. You can look at every space, and a real game gives you the same options.",
    "world.tutorial.roll.tip":
      "Everyone starts with 1500 and no item cards. The dice are fixed here so you can practice.",
    "world.tutorial.roll.prepare": "A fixed roll of 1 + 2 takes you to Santorini.",
    "world.tutorial.buy.title": "Buy where you land",
    "world.tutorial.buy.text": "Buy Santorini and watch your cash and title deeds change.",
    "world.tutorial.buy.tip":
      "This version has no Snatch the Deed: the deed is yours as soon as you buy it. You can't pay to upgrade a property on the visit you buy it.",
    "world.tutorial.buy.prepare": "You have landed on Santorini, which nobody owns.",
    "world.tutorial.watch.title": "Watch your two friends take a full turn",
    "world.tutorial.watch.text":
      "End your turn and watch your two friends roll and buy. Keep an eye on where their tokens land and how their cash changes.",
    "world.tutorial.watch.tip":
      "On your own turn you can build and trade; you can respond only when you hold a card that applies. After your friends move, it's your turn again.",
    "world.tutorial.watch.prepare":
      "Mist heads to Coast Express and Brook to Copenhagen. The practice players move on their own.",
    "world.tutorial.auction.title": "Don't buy? It goes to auction",
    "world.tutorial.auction.text": "Choose to let the Bank auction it. You can bid too.",
    "world.tutorial.auction.tip":
      "Bids start at 1 and go up by at least 1 each time, never above the cash you have. Once you drop out, you can't rejoin this auction.",
    "world.tutorial.auction.prepare": "Nobody owns Tokyo.",
    "world.tutorial.winAuction.title": "Win an auction",
    "world.tutorial.winAuction.text":
      "Keep your bid at 10, confirm it, wait for your two friends to drop out and watch the deed change hands.",
    "world.tutorial.winAuction.tip":
      "You can't add a regular build to a property you just won at auction.",
    "world.tutorial.winAuction.prepare": "Tokyo is up for auction.",
    "world.tutorial.rent.title": "Land and pay rent automatically",
    "world.tutorial.rent.text": "Roll onto Mist's property and watch the rent change hands.",
    "world.tutorial.rent.tip":
      "Mortgaged property collects no rent. A full color group doubles rent only on empty land; with buildings, rent follows the title deed.",
    "world.tutorial.rent.prepare": "Mist owns Santorini with one house. Rent is 20.",
    "world.tutorial.passGo.title": "Pass Bon Voyage, collect 200",
    "world.tutorial.passGo.text": "Roll past Bon Voyage and watch your cash go up.",
    "world.tutorial.passGo.tip":
      "You collect only when you move forward past or onto Bon Voyage. Being sent straight to jail doesn't pay.",
    "world.tutorial.passGo.prepare": "Move three spaces forward from space 38.",
    "world.tutorial.upgrade.title": "Land on your own property and pay to upgrade once",
    "world.tutorial.upgrade.text":
      "Roll onto Santorini first, then click “Upgrade once” in the red circle.",
    "world.tutorial.upgrade.tip":
      "You don't need the full color group or to build evenly. Each real landing gives you one chance to pay for an upgrade.",
    "world.tutorial.upgrade.prepare":
      "You own only Santorini, not the other property in its color group.",
    "world.tutorial.doubles.title": "A doubles reroll is still the same turn",
    "world.tutorial.doubles.text":
      "Roll doubles, land on your own property and upgrade once, then click to take your doubles reroll.",
    "world.tutorial.doubles.tip":
      "Doubles first resolve where you land, then give you another roll. Cards you just got still wait until your next regular turn, and a move card can't replace this reroll.",
    "world.tutorial.doubles.prepare":
      "You are on space 1 and own Santorini. A fixed roll of 1 + 1.",
    "world.tutorial.noRemote.title": "You can't save a building chance for later",
    "world.tutorial.noRemote.text":
      "You didn't land on your own property this time, so end your turn. You can still look at your title deeds below, but paying to upgrade isn't available.",
    "world.tutorial.noRemote.tip":
      "Opening a title deed, getting property in a trade or staying put until your turn: none of these gives you a new building chance.",
    "world.tutorial.noRemote.prepare": "You are on Take a Breath and own Santorini, far away.",
    "world.tutorial.hotel.title": "Four houses become a hotel",
    "world.tutorial.hotel.text":
      "Pay 50 on Positano, where you just landed, to upgrade to a hotel.",
    "world.tutorial.hotel.tip":
      "You take one hotel and return four houses. The Bank has only 32 houses and 12 hotels; when they run out, nobody can build.",
    "world.tutorial.hotel.prepare":
      "Positano already has four houses, and landing here gives you one building chance.",
    "world.tutorial.sell.title": "Sell buildings back for cash",
    "world.tutorial.sell.text": "Select Positano, then sell back one building.",
    "world.tutorial.sell.tip":
      "Each building sells back for half its cost, and you don't need to sell evenly. Turning a hotel back into four houses needs four houses in the Bank; otherwise you can sell back every building on that property.",
    "world.tutorial.sell.prepare": "Positano has two houses. Each sells back for 25.",
    "world.tutorial.mortgage.title": "Mortgage a property once its buildings are sold",
    "world.tutorial.mortgage.text":
      "Mortgage Santorini for 30. Houses on the other property in its color group don't matter.",
    "world.tutorial.mortgage.tip":
      "A mortgaged property collects no rent itself, but the other properties in its color group still count it toward the full group bonus.",
    "world.tutorial.mortgage.prepare": "Santorini has no houses; Positano does.",
    "world.tutorial.redeem.title": "Unmortgage to collect rent again",
    "world.tutorial.redeem.text": "Unmortgage Santorini: pay back the 30 plus 3 interest.",
    "world.tutorial.redeem.tip": "Interest is 10% of the mortgage, rounded up to a whole number.",
    "world.tutorial.redeem.prepare": "Santorini is already mortgaged.",
    "world.tutorial.trade.title": "Trade a property along with its houses",
    "world.tutorial.trade.text":
      "Open a trade and use the filled-in offer: pay 100 for Mist's Santorini. She will accept.",
    "world.tutorial.trade.tip":
      "Buildings go with the deed. Assets and costs are checked again when both players confirm, so you never pay without getting the property.",
    "world.tutorial.trade.prepare": "Mist owns Santorini with one house.",
    "world.tutorial.offer.title": "You got an offer: accept it or not?",
    "world.tutorial.offer.text": "Read Mist's offer, then click to accept the trade.",
    "world.tutorial.offer.tip":
      "In a real game you can also decline. Everyone's hand is secret; a player can add their own ready item cards to an offer they make.",
    "world.tutorial.offer.prepare": "Mist offers 120 for your Positano.",
    "world.tutorial.takeMortgaged.title": "Taking over a mortgaged property",
    "world.tutorial.takeMortgaged.text": "Choose to keep the mortgage and pay 3 interest now.",
    "world.tutorial.takeMortgaged.tip":
      "You could also pay 33 to unmortgage it right away. If you keep the mortgage, unmortgaging later still costs the mortgage plus interest once more.",
    "world.tutorial.takeMortgaged.prepare": "You have just received Santorini, which is mortgaged.",
    "world.tutorial.railroad.title": "Railroad rent depends on how many are owned",
    "world.tutorial.railroad.text": "Go to Mist's railroad and watch the rent being paid.",
    "world.tutorial.railroad.tip": "With 1 / 2 / 3 / 4 railroads, the rent is 25 / 50 / 100 / 200.",
    "world.tutorial.railroad.prepare":
      "Mist owns the railroads on spaces 5 and 15. This time you stop on 5.",
    "world.tutorial.utility.title": "Utility rent depends on the dice",
    "world.tutorial.utility.text": "Roll a 2, reach Solar Works and watch yourself pay 20.",
    "world.tutorial.utility.tip":
      "One utility charges 4 × the roll; both charge 10 ×. A move card has no number on the dice, so rent dice are rolled separately.",
    "world.tutorial.utility.prepare":
      "From space 10 to 12. Mist owns both Solar Works and Water Works.",
    "world.tutorial.chance.title": "Draw a Chance card, not an event die",
    "world.tutorial.chance.text": "Turn over Dividend and see the Bank pay you 50.",
    "world.tutorial.chance.tip":
      "Each deck is shuffled at the start. After that you draw the top card, and it goes to the bottom once resolved; each draw isn't a fresh random pick.",
    "world.tutorial.chance.prepare": "The top Chance card is set to Dividend.",
    "world.tutorial.fateItem.title": "Fate can give you a regular card",
    "world.tutorial.fateItem.text":
      "Turn over Travel Kit and look for the waiting mark on your new card.",
    "world.tutorial.fateItem.tip":
      "Each deck has 24 cards, and 4 of them give a regular card: about 16.7% at the start. Passing or going to jail gives no card.",
    "world.tutorial.fateItem.prepare":
      "A Travel Kit is set on top; the reward still comes from the top of the regular card deck.",
    "world.tutorial.back3.title": "Go back three spaces, then draw Fate",
    "world.tutorial.back3.text": "Turn over Chance first, go back to Fate, then turn over Fate.",
    "world.tutorial.back3.tip":
      "Move events fully resolve where you land. Going back past Bon Voyage doesn't pay.",
    "world.tutorial.back3.prepare": "Back from 36 to 33. The second card is set to Tax Refund.",
    "world.tutorial.choice.title": "Change of Plans: you choose",
    "world.tutorial.choice.text": "Turn over Change of Plans, then choose to collect 25.",
    "world.tutorial.choice.tip":
      "You could also move ahead 1–3 spaces, and the screen shows where each one lands. In a real game you choose freely.",
    "world.tutorial.choice.prepare":
      "The new Change of Plans event is set on top; this step practices taking the cash.",
    "world.tutorial.tax.title": "Tax spaces charge normal tax",
    "world.tutorial.tax.text": "Roll onto Income Tax and watch yourself pay 200.",
    "world.tutorial.tax.tip":
      "Income Tax is 200 and Luxury Tax is 100. If you're short on cash, you raise money first. These spaces no longer send anyone to jail.",
    "world.tutorial.tax.prepare": "Move three spaces from space 1, with a fixed roll of 1 + 2.",
    "world.tutorial.repairs.title": "Repairs count houses and hotels separately",
    "world.tutorial.repairs.text": "Turn over Neighborhood Repairs and pay 150.",
    "world.tutorial.repairs.tip":
      "25 for each of the two houses and 100 for the hotel; a hotel no longer also counts as four houses.",
    "world.tutorial.repairs.prepare": "Positano has two houses and Santorini has a hotel.",
    "world.tutorial.goJail.title": "Going to jail isn't the same as passing it",
    "world.tutorial.goJail.text": "Roll a 2 and land on Go to Jail.",
    "world.tutorial.goJail.tip":
      "You go straight to Jail on space 10: you don't collect 200, get no card, and lose this turn's doubles reroll. Just passing space 10 does nothing.",
    "world.tutorial.goJail.prepare": "Move two spaces from space 28.",
    "world.tutorial.jailDoubles.title": "Doubles get you out, with no extra roll",
    "world.tutorial.jailDoubles.text": "Choose to try for doubles and move with 2 + 2 to Tokyo.",
    "world.tutorial.jailDoubles.tip":
      "You move with this roll and don't roll again. Your active item card use resets on your next regular turn.",
    "world.tutorial.jailDoubles.prepare": "You are in jail. This roll is fixed at 2 + 2.",
    "world.tutorial.jailWait.title": "After the first two misses you can wait",
    "world.tutorial.jailWait.text": "Try for doubles. When it fails, end your turn.",
    "world.tutorial.jailWait.tip":
      "Staying in jail gives no item card. Next turn you can still pay 50, use a card or try for doubles again.",
    "world.tutorial.jailWait.prepare": "Your first try to get out is fixed at 1 + 2.",
    "world.tutorial.jailThird.title": "After the third miss, pay and move",
    "world.tutorial.jailThird.text":
      "Try a third time, then pay 50 and move the 3 spaces you just rolled.",
    "world.tutorial.jailThird.tip":
      "If you're short on cash, raise money first. Once you've paid, you finish the same move without rolling again.",
    "world.tutorial.jailThird.prepare": "You have missed twice. The third try is fixed at 1 + 2.",
    "world.tutorial.bail.title": "Pay 50 to get out of jail",
    "world.tutorial.bail.text": "Pay 50 and go back to rolling as usual.",
    "world.tutorial.bail.tip":
      "After paying, doubles still give you a reroll, and you can use a move card instead of your first roll.",
    "world.tutorial.bail.prepare": "You are in jail with enough cash.",
    "world.tutorial.jailCard.title": "Keep Get Out of Jail Free until you need it",
    "world.tutorial.jailCard.text":
      "Use the Get Out of Jail Free card and watch it go from your hand back to the Chance deck.",
    "world.tutorial.jailCard.tip":
      "It's an event card you keep, and it doesn't use up your active item card. You can trade it, and once used it goes to the bottom of its deck.",
    "world.tutorial.jailCard.prepare":
      "You are in jail and hold the Get Out of Jail Free card from the Chance deck.",
    "world.tutorial.route.title": "Move cards go up to six spaces ahead",
    "world.tutorial.route.text":
      "Open Pick Your Route and choose the filled-in move of one space. Your friends will confirm, then you can upgrade where you land.",
    "world.tutorial.route.tip":
      "A move card is your one active item card this turn and replaces your first roll. It only offers the 1–6 spaces ahead.",
    "world.tutorial.route.prepare": "You get a ready Pick Your Route card, and Positano is yours.",
    "world.tutorial.permit.title": "Build a house for 50 less",
    "world.tutorial.permit.text":
      "Use Building Permit to build a house on Kyoto from afar, paying 50.",
    "world.tutorial.permit.tip":
      "A house here normally costs 100, so you pay 50. Up to four houses, and no free hotel.",
    "world.tutorial.permit.prepare":
      "You are on Bon Voyage, Kyoto is yours and you get a ready Building Permit.",
    "world.tutorial.bargain.title": "The discount only buys where you landed",
    "world.tutorial.bargain.text": "Open Bargain Deed and buy Star Harbor for 350.",
    "world.tutorial.bargain.tip":
      "The usual price is 400, minus 50. You can't buy from afar, and it doesn't work in auctions. The normal buy button is still there.",
    "world.tutorial.bargain.prepare":
      "You have landed on Star Harbor, which nobody owns, and you get a ready Bargain Deed.",
    "world.tutorial.relief.title": "Rent Relief cuts rent but never pays you",
    "world.tutorial.relief.text":
      "Use Rent Relief. After your friends confirm, confirm paying the remaining 200.",
    "world.tutorial.relief.tip":
      "Rent here is 300 and the cut is at most 100. A response card doesn't use your active item card, and each rent can only be cut once.",
    "world.tutorial.relief.prepare":
      "Mist has two houses on Tokyo. You are about to pay rent and hold Rent Relief.",
    "world.tutorial.caught.title": "Caught in the Act only cancels a card, with no extra penalty",
    "world.tutorial.caught.text":
      "Mist will play Pickpocket. Use Caught in the Act to cancel the payment.",
    "world.tutorial.caught.tip":
      "Caught in the Act can be countered too; the last card played resolves first. Nobody is sent to jail.",
    "world.tutorial.caught.prepare":
      "Mist holds Pickpocket and you hold Caught in the Act, both ready to use.",
    "world.tutorial.handLimit.title": "Keep six cards at the end of your turn",
    "world.tutorial.handLimit.text": "End your turn, then tick Building Permit and discard it.",
    "world.tutorial.handLimit.tip":
      "The limit is checked only at the end of a turn. Regular cards go back to the regular deck; a Get Out of Jail Free card goes back to its event deck.",
    "world.tutorial.handLimit.prepare":
      "To show how it works, you get seven ready item cards. A real game deals none at the start.",
    "world.tutorial.raise.title": "Short on cash? Mortgage, then pay",
    "world.tutorial.raise.text": "Mortgage Santorini for 30, then pay what you owe.",
    "world.tutorial.raise.tip":
      "Being short on cash isn't bankruptcy. You can sell houses, mortgage or trade, and on your own turn you can also play cards that let you collect cash.",
    "world.tutorial.raise.prepare":
      "You owe Mist 200, have 180 in cash and own one empty property that isn't mortgaged.",
    "world.tutorial.bankrupt.title": "First bankruptcy: everyone compares assets",
    "world.tutorial.bankrupt.text":
      "End your turn and watch Mist land on your hotel and fail to pay. Without a Rent Relief to use, she just pays.",
    "world.tutorial.bankrupt.tip":
      "The game is scored as soon as the first player goes bankrupt. Everyone else compares cash, the printed price of their property and buildings, and jail penalties; play doesn't go on until one player is left.",
    "world.tutorial.bankrupt.prepare":
      "You have a hotel on Star Harbor; Mist has only 20 and nothing else. This setup shows how the game ends.",
    "world.tutorial.final.title": "Round ten after every property is sold",
    "world.tutorial.final.text":
      "Finish this round and see the final asset scores. After the tutorial you're ready to play with friends.",
    "world.tutorial.final.tip":
      "Once every property has an owner for the first time, the round in progress finishes and then ten more full rounds are played. It doesn't start over if property goes back to the Bank.",
    "world.tutorial.final.prepare":
      "Skipping to the end of the last round. Brook and Mist end their own turns.",
  },
);
export type WorldTutorialKey = keyof typeof worldTutorial.zh;

export const tutorialText = (lang: Lang, key: WorldTutorialKey, params?: Params) =>
  translate(worldTutorial, lang, key, params);

/** The practice players: 0 is you, 1 and 2 are the two friends. */
export const practiceName = (lang: Lang, seat: number) =>
  tutorialText(lang, `world.tutorial.name.${seat}` as WorldTutorialKey);
