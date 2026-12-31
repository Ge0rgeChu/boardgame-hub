import { bundle, translate, type Lang, type Params } from "../i18n/core";

/**
 * Catan (海屿) tutorial text in both languages: the base tutorial, the 5–6
 * player tutorial, the Seafarers lessons, their practice friends and the
 * tutorial chrome. Chinese strings are the original copy. English follows the
 * CATAN rules wording; see docs/i18n-glossary.md.
 *
 * Scene text is keyed `<scene>.<field>` (title, body, task, tip, result,
 * preparation); see guideText().
 */
export const isleTutorial = bundle(
  {
    // Practice friends, by seat
    "isle.tut.name.0": "你",
    "isle.tut.name.1": "海风",
    "isle.tut.name.2": "松林",
    "isle.tut.name.3": "星野",
    "isle.tut.name.4": "麦浪",
    "isle.tut.name.5": "潮汐",
    "isle.tut.err.target": "先完成红圈标出的教学目标。其他选项会保留，正式对局时可以自由选择。",

    // Base tutorial
    "isle.tut.base.ch1": "01 开局放置",
    "isle.tut.base.ch2": "02 生产与建设",
    "isle.tut.base.ch3": "03 交易与卡牌",
    "isle.tut.base.ch4": "04 强盗与异常",
    "isle.tut.base.ch5": "05 荣誉与胜利",
    "isle.tut.base.welcome.title": "认识棋桌与开局顺序",
    "isle.tut.base.welcome.body":
      "海风和松林会陪你走过一场引导对局。你按照目标做操作，系统演示朋友的行动；不用同时记住所有规则。",
    "isle.tut.base.welcome.task": "认识棋桌，开始第一组村庄与道路。",
    "isle.tut.base.welcome.tip":
      "这是独立教学：骰点、资源和部分局面固定，部分章节会重设练习资源；不会影响线上房间。你可以暂停，也可以按章节复习。",
    "isle.tut.base.welcome.result": "准备出发。",
    "isle.tut.base.firstSettlement.title": "先把村庄放在一个交点",
    "isle.tut.base.firstSettlement.body":
      "红圈所在的交点靠近木材港口。村庄会收取相邻地形的资源；开局免费，不扣手牌。",
    "isle.tut.base.firstSettlement.task": "保留全部合法交点，这次点击红圈中的交点放置第一座村庄。",
    "isle.tut.base.firstSettlement.tip":
      "六边形的角是建筑位置，边是道路位置。所有建筑之间至少隔两条边。",
    "isle.tut.base.firstSettlement.result": "第一座村庄落成。它的港口以后可以帮你优惠兑换木材。",
    "isle.tut.base.firstRoad.title": "道路必须连接刚放下的村庄",
    "isle.tut.base.firstRoad.body": "每人先放一座村庄，再放一条相邻道路。道路帮助你向新交点扩张。",
    "isle.tut.base.firstRoad.task": "点击发光的虚线，放下第一条道路。",
    "isle.tut.base.firstRoad.tip": "开局道路免费。之后修路通常需要 1 木材 + 1 砖块。",
    "isle.tut.base.firstRoad.result": "轮到海风，然后是松林。",
    "isle.tut.base.setupWatch.title": "看朋友落子：先正序，再倒序",
    "isle.tut.base.setupWatch.body":
      "海风、松林依次放第一组。到最后一位后，顺序反转：松林、海风、你放第二组。留意棋盘上的落子和当前玩家。",
    "isle.tut.base.setupWatch.task": "观察两位朋友自动完成他们的开局。",
    "isle.tut.base.setupWatch.tip":
      "三人顺序是：你 → 海风 → 松林 → 松林 → 海风 → 你。只按第二座村庄领取起始资源。",
    "isle.tut.base.setupWatch.result": "两位朋友都放好了。现在轮到你的第二组。",
    "isle.tut.base.secondSettlement.title": "第二座村庄，带来起始手牌",
    "isle.tut.base.secondSettlement.body":
      "这次放置后，周围每块非沙漠地形都给你 1 张资源。不需要等到掷骰。",
    "isle.tut.base.secondSettlement.task": "在发光交点放置第二座村庄。",
    "isle.tut.base.secondSettlement.tip":
      "第一座村庄不额外发起始资源。自己的两座开局村庄不需要连接。",
    "isle.tut.base.secondSettlement.result": "起始资源已经放进你的手牌。",
    "isle.tut.base.secondRoad.title": "完成开局的最后一条道路",
    "isle.tut.base.secondRoad.body": "连接第二座村庄。随后正式轮流掷骰，大家都从 2 分起步。",
    "isle.tut.base.secondRoad.task": "放置高亮道路，完成开局。",
    "isle.tut.base.secondRoad.tip": "这个位置还留有扩张空间，稍后你会沿路建起第三座村庄。",
    "isle.tut.base.secondRoad.result": "开局完成。你、海风、松林都拥有两座村庄、两条道路。",
    "isle.tut.base.roll.title": "你掷骰，三个人一起收资源",
    "isle.tut.base.roll.body":
      "这次固定掷出 {n}。你们三人都在同一块地形旁有村庄，观察资源从地图飞向对应玩家。",
    "isle.tut.base.roll.task": "点击掷骰，观察三位玩家的资源变化。",
    "isle.tut.base.roll.tip":
      "生产对所有玩家生效，与谁掷骰无关。只有邻接数字相符地块的建筑会收取资源。",
    "isle.tut.base.roll.result":
      "每座相邻村庄收取 1 张资源。数字下的圆点越多，正常随机掷骰时越容易产出。",
    "isle.tut.base.buyRoad.title": "付费修建道路",
    "isle.tut.base.buyRoad.body":
      "我们准备了 1 木材和 1 砖块。两个费用图标都亮起时，资源已经足够。",
    "isle.tut.base.buyRoad.task": "选择建造栏的道路，再点击红圈中的边，观察费用扣除。",
    "isle.tut.base.buyRoad.tip": "道路必须接入自己的道路或建筑，不能穿过对手的村庄。",
    "isle.tut.base.buyRoad.preparation": "教学补给：你的手牌设为 1 木材 + 1 砖块。",
    "isle.tut.base.buyRoad.result": "木材和砖块回到银行。新的道路通向了可以建村的空交点。",
    "isle.tut.base.buySettlement.title": "有路，还要满足建筑间距",
    "isle.tut.base.buySettlement.body":
      "新村庄连接自己的道路，并与每个人的建筑保持间距。系统只会高亮合法位置。",
    "isle.tut.base.buySettlement.task": "支付四种资源，在高亮交点建村庄。",
    "isle.tut.base.buySettlement.tip": "不合法的位置不会发光。资源齐了，也不代表每个空交点都能建。",
    "isle.tut.base.buySettlement.preparation": "教学补给：你的手牌补齐建村所需的四种资源。",
    "isle.tut.base.buySettlement.result": "第三座村庄建成，你增加了 1 分。",
    "isle.tut.base.city.title": "城市替换村庄，收入也翻倍",
    "isle.tut.base.city.body":
      "升级要付 2 麦子 + 3 矿石。城市值 2 分；因为替换了原本 1 分的村庄，所以净增加 1 分。",
    "isle.tut.base.city.task": "点击你的第一座村庄，把它升级为城市。",
    "isle.tut.base.city.tip": "城市不能直接放在空地。被替换的村庄棋子会回到你的供应中。",
    "isle.tut.base.city.preparation": "教学补给：你的手牌补齐升级城市的费用。",
    "isle.tut.base.city.result": "你现在有 4 分。下一回合看看城市的产出。",
    "isle.tut.base.othersRoll.title": "其他玩家掷骰，你也会获得资源",
    "isle.tut.base.othersRoll.body":
      "你结束回合，海风掷出 {n}。你的城市这次拿 2 张，朋友的村庄各拿 1 张。",
    "isle.tut.base.othersRoll.task": "让海风开始回合，观察自己的资源栏。",
    "isle.tut.base.othersRoll.tip": "别人掷骰时也会自动发放资源，不用点击领取。",
    "isle.tut.base.othersRoll.result": "不是你的回合也有收入。城市已经开始带来更多资源。",
    "isle.tut.base.acceptOffer.title": "海风提出了一笔交易",
    "isle.tut.base.acceptOffer.body":
      "海风愿意付出 1 羊毛，换你的 1 麦子。报价会标出你要付出的麦子，以及你会得到的羊毛。",
    "isle.tut.base.acceptOffer.task": "接受这笔报价，观察双方同时交换资源。",
    "isle.tut.base.acceptOffer.tip": "交易至少包含当前玩家。此时海风在行动，所以你可以与海风交易。",
    "isle.tut.base.acceptOffer.preparation": "教学设定：你有麦子，海风有羊毛，并向你发来报价。",
    "isle.tut.base.acceptOffer.result": "交易成功。双方的资源同时更新，不需要互相手动转交。",
    "isle.tut.base.counter.title": "不满意价格，可以还价",
    "isle.tut.base.counter.body":
      "海风想用 1 砖块换你 2 木材。你决定只出 1 木材；调整数量并发送反报价，海风会接受。",
    "isle.tut.base.counter.task": "把“付出木材”调到 1，再发送还价。",
    "isle.tut.base.counter.tip":
      "非当前玩家只能向当前玩家报价。双方都要付出资源，不能赠送或交易发展卡。",
    "isle.tut.base.counter.preparation": "教学设定：海风再次报价，这次想用 1 砖块换 2 木材。",
    "isle.tut.base.counter.result": "你们以 1 木材换 1 砖块成交。别人回合里也可以主动还价。",
    "isle.tut.base.pineBuilds.title": "观察松林修路和购买发展卡",
    "isle.tut.base.pineBuilds.body":
      "海风结束回合，松林掷骰、支付木材与砖块修路，再买一张发展卡。你能看到新道路和发展卡数量，但看不到他的卡面。然后轮到你。",
    "isle.tut.base.pineBuilds.task": "观察松林修路、买卡和结束回合。",
    "isle.tut.base.pineBuilds.tip": "购买卡牌不是公开卡种。动画也不会把别人的新卡面展示给你。",
    "isle.tut.base.pineBuilds.preparation": "教学补给：松林获得修路与购买发展卡所需资源。",
    "isle.tut.base.pineBuilds.result":
      "松林延伸了道路，并持有 1 张未公开的发展卡。现在是你的回合，先掷骰。",
    "isle.tut.base.newTurn.title": "新的回合，先完成掷骰",
    "isle.tut.base.newTurn.body":
      "在进入交易和建造前，先掷骰并处理结果。手里的旧发展卡可以在掷骰前使用，但这次先掷骰。",
    "isle.tut.base.newTurn.task": "掷骰，让回合进入交易建造阶段。",
    "isle.tut.base.newTurn.tip": "骰子为教学预设。正式房间中的两枚骰子由服务器独立随机生成。",
    "isle.tut.base.newTurn.result": "现在可以交易、建造或购买发展卡。",
    "isle.tut.base.harbor.title": "使用 2:1 木材港口",
    "isle.tut.base.harbor.body":
      "你在木材专属港口拥有城市，所以 2 木材就能换 1 张其他资源。普通银行需要 4 张。",
    "isle.tut.base.harbor.task": "确认使用 2 木材兑换 1 矿石。",
    "isle.tut.base.harbor.tip":
      "专属港口只优惠对应资源。城市和村庄都能使用；只有道路经过不算拥有港口。",
    "isle.tut.base.harbor.preparation": "教学补给：你的手牌设为 2 木材。",
    "isle.tut.base.harbor.result": "2:1 兑换完成。港口自动按你拥有的最佳比例计算。",
    "isle.tut.base.buyDev.title": "买一张卡，但暂时不能打出",
    "isle.tut.base.buyDev.body":
      "支付羊毛、麦子、矿石各 1 张。这次教学会抽到骑士；先看清它的效果和使用时机。",
    "isle.tut.base.buyDev.task": "购买发展卡，查看属于你的骑士卡面。",
    "isle.tut.base.buyDev.tip": "新买的行动卡不能在同一回合使用。胜利点卡是例外，会自动计分。",
    "isle.tut.base.buyDev.preparation": "教学补给与牌序：已备好购买费用，下一张固定为骑士。",
    "isle.tut.base.buyDev.result": "骑士收入手牌。它现在标为“新购”，等下次你的回合再使用。",
    "isle.tut.base.waitKnight.title": "等两位朋友行动后，再用这张卡",
    "isle.tut.base.waitKnight.body":
      "你结束回合。海风和松林分别掷骰、收资源，然后结束回合。你的骑士已经不是本回合新买的卡。",
    "isle.tut.base.waitKnight.task": "观看朋友们完成一轮。",
    "isle.tut.base.waitKnight.tip":
      "自己的回合每次最多使用 1 张行动发展卡。掷骰前用了，掷骰后就不能再用另一张。",
    "isle.tut.base.waitKnight.result": "轮到你了。这次可以在掷骰前打出骑士。",
    "isle.tut.base.playKnight.title": "先打骑士，再掷骰",
    "isle.tut.base.playKnight.body":
      "骑士会移动强盗并偷取资源，也计入已打出的骑士数量。它不会让任何人弃掉一半手牌。",
    "isle.tut.base.playKnight.task": "使用上一回合买到的骑士。",
    "isle.tut.base.playKnight.tip":
      "本回合的行动发展卡次数会被占用。完成移动和偷牌后，仍需要正常掷骰。",
    "isle.tut.base.playKnight.result": "骑士已经打出。现在必须移动强盗。",
    "isle.tut.base.moveRobber.title": "移动强盗，再挑一位相邻对手",
    "isle.tut.base.moveRobber.body":
      "点击发光地块移动强盗，再选择海风，随机拿走他的一张资源。不能指定偷哪种。",
    "isle.tut.base.moveRobber.task": "先移动强盗，再在棋盘下方选择海风。",
    "isle.tut.base.moveRobber.tip":
      "被占据的地块停止生产。偷取的资源类型只体现在相关玩家自己的手牌中。",
    "isle.tut.base.moveRobber.preparation": "教学设定：海风手中有可偷取的资源。",
    "isle.tut.base.moveRobber.result": "偷取完成，没有人因此弃牌。接下来正常掷骰。",
    "isle.tut.base.seven.title": "这次掷出 7：多人需要弃牌",
    "isle.tut.base.seven.body":
      "你有 9 张，海风有 8 张，松林有 7 张。掷出 7 后，你和海风各弃 4 张；松林不弃。发展卡不计入数量。",
    "isle.tut.base.seven.task": "掷出教学骰点 7，进入弃牌阶段。",
    "isle.tut.base.seven.tip": "只有资源总数大于 7 才弃一半，向下取整。9 ÷ 2 向下取整是 4。",
    "isle.tut.base.seven.preparation": "教学手牌设定：你 9 张、海风 8 张、松林 7 张。",
    "isle.tut.base.seven.result": "本次不生产。请先处理弃牌，暂时不能交易或建造。",
    "isle.tut.base.discard.title": "自己选弃哪些，等待大家完成",
    "isle.tut.base.discard.body":
      "从你的手牌中选出任意 4 张归还银行。你确认后，海风也会弃掉他的 4 张。所有人完成后才能移动强盗。",
    "isle.tut.base.discard.task": "选择合计 4 张资源，确认弃牌。",
    "isle.tut.base.discard.tip":
      "留下什么由你决定。界面会显示已选数量；本教学不限时，你可以慢慢选择。正式计时对局超时后会自动弃牌。",
    "isle.tut.base.discard.result": "你和海风都完成了弃牌。现在轮到当前玩家移动强盗。",
    "isle.tut.base.sharedRobber.title": "把强盗放到大家共同生产的地块",
    "isle.tut.base.sharedRobber.body":
      "为了演示封锁效果，这次把强盗移到先前三人都收过资源的地块，再从海风拿 1 张资源。",
    "isle.tut.base.sharedRobber.task": "移动强盗到高亮地块，再选择海风。",
    "isle.tut.base.sharedRobber.tip":
      "实际对局中，通常要权衡封锁谁的收入；这次特意选择共同地块做对照。",
    "isle.tut.base.sharedRobber.result": "7 的处理全部完成，恢复交易建造阶段。",
    "isle.tut.base.blocked.title": "同样的骰点，现在却没有收入",
    "isle.tut.base.blocked.body":
      "你结束回合，海风再次掷出 {n}。这块地形被强盗封锁，因此城市和村庄都无法从它获得资源。",
    "isle.tut.base.blocked.task": "观察海风掷骰，比较之前的丰收。",
    "isle.tut.base.blocked.tip":
      "强盗封锁整块地形，所有玩家都受影响。其他未被封锁、同数字的地形仍照常生产。",
    "isle.tut.base.blocked.result": "没有资源从被封锁的地块飞出。骰点相同，收入也可能不同。",
    "isle.tut.base.bankShort.title": "银行缺货，也可能暂时拿不到",
    "isle.tut.base.bankShort.body":
      "这一节移开强盗，但让对应资源在银行只剩 1 张。三位玩家都应该领取，银行无法满足大家，因此本次这种资源不发放。",
    "isle.tut.base.bankShort.task": "观察松林掷出同一个点数，查看银行和收获结果。",
    "isle.tut.base.bankShort.tip":
      "如果只有一个玩家应得这种资源，他可以领取银行剩余的部分。其他类型资源不受影响。",
    "isle.tut.base.bankShort.preparation":
      "教学局面：强盗回到沙漠；对应资源银行仅剩 1 张，其余 18 张在松林手中。",
    "isle.tut.base.bankShort.result": "银行缺货不会凭空生成资源。实际对局仍始终只有每种 19 张。",
    "isle.tut.base.longestRoad.title": "第五段连起来，获得最长道路",
    "isle.tut.base.longestRoad.body":
      "这一节把你的连续道路准备到 4 段。再修高亮的一条，就会达到至少 5 段，获得 2 分奖励。",
    "isle.tut.base.longestRoad.task": "修下第五段连续道路。",
    "isle.tut.base.longestRoad.tip":
      "分叉不能简单相加，每条边只能计一次。对手的村庄可能截断道路；别人严格更长时会夺走奖励。",
    "isle.tut.base.longestRoad.preparation":
      "教学局面：你的连通道路已延伸至 4 段，手牌补齐一次修路费用。",
    "isle.tut.base.longestRoad.result":
      "你拿到了最长道路，增加 2 分。平手时，原持有者通常保留奖励。",
    "isle.tut.base.largestArmy.title": "第三张骑士，建立最大军队",
    "isle.tut.base.largestArmy.body":
      "这一节将你已打出的骑士数设为 2。再使用一张，便达到 3 张并获得最大骑士军队的 2 分。",
    "isle.tut.base.largestArmy.task": "使用骑士，观察军队标记和分数。",
    "isle.tut.base.largestArmy.tip":
      "只算已经打出的骑士。手里存着的骑士不算；别人要严格超过你才会夺走奖励。",
    "isle.tut.base.largestArmy.preparation": "教学局面：你已打出 2 张骑士，并持有 1 张旧骑士。",
    "isle.tut.base.largestArmy.result": "最大骑士军队属于你。现在还要完成这张骑士的移动与偷牌。",
    "isle.tut.base.finishKnight.title": "荣誉到手，仍要完成卡牌效果",
    "isle.tut.base.finishKnight.body":
      "拿到军队奖励后，骑士的移动和偷牌还没有结束。完成当前事件后，才能继续买卡。",
    "isle.tut.base.finishKnight.task": "移动强盗到高亮地块，再选择海风。",
    "isle.tut.base.finishKnight.tip": "系统会引导你完成每个强制步骤；不能中途跳到交易或普通建造。",
    "isle.tut.base.finishKnight.result": "现在恢复交易与建造。最后来认识隐藏胜利点。",
    "isle.tut.base.vpWin.title": "胜利点卡与 10 分获胜",
    "isle.tut.base.vpWin.body":
      "你有 8 个公开分和 1 张隐藏胜利点卡，自己的分数显示为 9。这次再买到一张胜利点卡，就会在自己的回合立即达到 10 分。",
    "isle.tut.base.vpWin.task": "购买最后这张教学发展卡，达到 10 分。",
    "isle.tut.base.vpWin.tip":
      "胜利点不需要主动使用，不受“新买当回合不可用”和“一回合一张行动卡”限制。",
    "isle.tut.base.vpWin.preparation":
      "教学局面：你保留 1 张隐藏胜利点；费用已备好，下一张固定为胜利点。",
    "isle.tut.base.vpWin.result": "10 分！你在自己的回合获胜，隐藏卡牌现在公开。",
    "isle.tut.base.done.title": "基础教学完成",
    "isle.tut.base.done.body":
      "你练习了开局、共享生产、建造、城市、报价与还价、港口、发展卡、强盗、多人弃牌、银行缺货、荣誉和胜利。正式对局中，可以按自己的判断选择位置、交易和用牌。",
    "isle.tut.base.done.task": "返回首页，邀请朋友一起开局。",
    "isle.tut.base.done.tip":
      "修路、丰收、垄断等卡牌的完整使用方法可以在“玩法手册”的发展卡章节随时查阅。本教学练习骑士与胜利点，不逐张演练所有卡种。",
    "isle.tut.base.done.result": "基础教学完成。",

    // 5–6 player tutorial
    "isle.tut.paired.ch1": "01 配对回合",
    "isle.tut.paired.ch2": "02 亲自额外行动",
    "isle.tut.paired.ch3": "03 用卡与获胜",
    "isle.tut.paired.intro.title": "5–6 人版：配对回合与额外行动",
    "isle.tut.paired.intro.body":
      "直接来到六人实战棋桌：开局落子已完成，主玩家也已掷骰。地图扩大到 30 块、2 片沙漠，仍只有 1 个强盗；资源每类 24 张，发展卡 34 张。建造费用、弃牌门槛和 10 分获胜不变。",
    "isle.tut.paired.intro.task": "先看棋盘上方的 Ⅰ / Ⅱ 标记。你是主玩家，星野是额外行动者。",
    "isle.tut.paired.intro.tip": "这是差异教学；不会重复基础建造、掷骰或所有发展卡的用法。",
    "isle.tut.paired.intro.preparation":
      "六位玩家已完成初始建筑，本次生产已结算；教学手牌和骰点固定。",
    "isle.tut.paired.handoff.title": "结束后，先给第 3 位朋友行动",
    "isle.tut.paired.handoff.body":
      "你完成主行动后，先轮到顺序往后数第 3 位的星野：你 → 海风 → 松林 → 星野。此时主回合还没有传给海风。",
    "isle.tut.paired.handoff.task": "点击「结束回合」，观察 Ⅱ 标记亮起；星野不用再掷骰。",
    "isle.tut.paired.handoff.tip": "六个人不是同时建造。只有当前亮起标记的玩家可以行动。",
    "isle.tut.paired.handoff.result": "现在由星野进行额外行动。他没有掷骰，也没有再次生产。",
    "isle.tut.paired.friendExtra.title": "朋友兑换、修路，再交回主顺序",
    "isle.tut.paired.friendExtra.body":
      "星野用银行或港口兑换后修一条路，再结束额外行动。随后主标记从你传给海风，额外标记从星野传给麦浪。",
    "isle.tut.paired.friendExtra.task": "观察星野完成兑换、修路；接着海风进入掷骰阶段。",
    "isle.tut.paired.friendExtra.tip":
      "额外行动可以海运交易、建造、买发展卡和使用 1 张旧行动卡；不能与任何朋友交易。",
    "isle.tut.paired.friendExtra.result": "海风接过主回合，需要掷骰；他的配对玩家变为麦浪。",
    "isle.tut.paired.yourExtra.title": "这次轮到你拿 Ⅱ 标记",
    "isle.tut.paired.yourExtra.body":
      "时间快进到星野的主行动末尾。星野的第 3 位是你，因此他结束后，你直接进入额外行动。界面与正式对局完全相同。",
    "isle.tut.paired.yourExtra.task":
      "观察星野结束；留意你收到行动提示，计时对局会给你完整的一段操作时间。",
    "isle.tut.paired.yourExtra.tip":
      "你这次不用掷骰，不能对朋友报价，但不必等到自己的主回合才能建设。",
    "isle.tut.paired.yourExtra.preparation": "快进到星野主行动末尾；给你兑换和买卡所需资源。",
    "isle.tut.paired.yourExtra.result": "轮到你额外行动。骰子处明确标为“不掷骰”。",
    "isle.tut.paired.maritime.title": "朋友交易暂停，海运兑换继续",
    "isle.tut.paired.maritime.body":
      "打开真实交易窗口：与朋友交易的页签仍显示，但此阶段不能点。银行与自己已拥有的港口仍按正常比例工作。",
    "isle.tut.paired.maritime.task": "点击「交易」，用 {rate} 木材换 1 矿石，再确认兑换。",
    "isle.tut.paired.maritime.tip":
      "其他玩家在你的额外行动期间也不能向你报价；不能绕过限制通过对方发起交易。",
    "isle.tut.paired.maritime.result": "兑换成功。这个限制只针对玩家之间的交易。",
    "isle.tut.paired.buyDev.title": "额外行动也能买发展卡",
    "isle.tut.paired.buyDev.body":
      "支付正常费用购买一张发展卡。教学固定为骑士；它在这次额外行动仍算“新购”，不能立即使用。",
    "isle.tut.paired.buyDev.task": "购买「发展卡」，查看骑士卡面，再查看手牌。",
    "isle.tut.paired.buyDev.tip":
      "额外行动与主行动分别算使用时机：这次买到的卡，下次自己的主行动就可以用。",
    "isle.tut.paired.buyDev.preparation": "教学牌序：下一张固定为骑士；其余对局状态保持。",
    "isle.tut.paired.buyDev.result": "骑士已入手，当前仍不能打出。下一次自己的主行动即可使用。",
    "isle.tut.paired.whoNext.title": "你的额外行动结束，谁接着掷骰？",
    "isle.tut.paired.whoNext.body":
      "答案是星野后面的麦浪。额外行动不会改变原本主回合的顺序。麦浪、潮汐完成各自配对回合后，你才接到主标记。",
    "isle.tut.paired.whoNext.task": "点击「结束额外行动」，观看两组配对轮换，直到你的主行动开始。",
    "isle.tut.paired.whoNext.tip":
      "主顺序一直是：你 → 海风 → 松林 → 星野 → 麦浪 → 潮汐。额外行动只是插在相邻主回合之间。",
    "isle.tut.paired.whoNext.result": "你拿到主标记。现在可以先使用刚才买到的骑士，再正常掷骰。",
    "isle.tut.paired.playKnight.title": "同一张新卡，跨到主行动就能用",
    "isle.tut.paired.playKnight.body":
      "这张骑士是在你的额外行动买到的，现在已进入你的下一次主行动，因此可以使用。反过来，主行动买的卡，也可以在你下一次额外行动使用。",
    "isle.tut.paired.playKnight.task": "打开「发展卡」手牌，选择骑士并确认使用。",
    "isle.tut.paired.playKnight.tip":
      "每次主行动和每次额外行动，各最多使用 1 张行动发展卡；同一阶段新买的卡仍不能立即用。",
    "isle.tut.paired.playKnight.result": "骑士已经打出。主行动和额外行动分别计算卡牌使用时机。",
    "isle.tut.paired.robber.title": "卡牌效果照旧，不会跳过主回合掷骰",
    "isle.tut.paired.robber.body":
      "这次选一个没有对手建筑的地块移动强盗。骑士效果完成后，界面回到主回合的掷骰阶段；基础版的处理方式完全保留。",
    "isle.tut.paired.robber.task": "点击红圈地块完成骑士效果，确认右上角重新出现「掷骰子」。",
    "isle.tut.paired.robber.tip":
      "在额外行动使用骑士，效果完成后则回到额外行动，不会多获得一次掷骰。",
    "isle.tut.paired.robber.result":
      "回到正常主回合的掷骰阶段。卡牌效果与基础版相同，改变的是可用时机。",
    "isle.tut.paired.win.title": "额外行动达到 10 分，立即获胜",
    "isle.tut.paired.win.body":
      "来到一个临近结束的教学局面：你有 4 座城市和 1 座村庄，共 9 分。正在进行你的额外行动，下一张卡固定为胜利点。",
    "isle.tut.paired.win.task": "购买「发展卡」，让总分从 9 变为 10，直接赢下这局。",
    "isle.tut.paired.win.tip":
      "不用等到自己的主回合。主玩家若先到 10 分，也会立即结束，配对玩家不再行动。",
    "isle.tut.paired.win.preparation":
      "教学终局预设：你的合法建筑调至 9 分，给足购买费用，下一张固定为胜利点。",
    "isle.tut.paired.win.result": "你在额外行动获得第 10 分，对局立即结束。",
    "isle.tut.paired.done.title": "扩展规则已练完，邀请更多朋友",
    "isle.tut.paired.done.body":
      "5 人和 6 人使用同一张 30 地块地图、相同资源与卡堆。5 人时，第 3 位照样按座位循环数：A → D、B → E、C → A、D → B、E → C。初始建筑仍正序再倒序，随机开局没有第六人的中立村庄。",
    "isle.tut.paired.done.task":
      "记住三个区别：主行动后配对玩家行动；额外行动不掷骰、不与朋友交易；用卡与胜利都能在额外行动发生。",
    "isle.tut.paired.done.tip":
      "桌上始终显示两位玩家的角色与下一主玩家。不熟的细节可以查阅手册「5–6 人扩展」。",
    "isle.tut.paired.done.result": "差异教学完成。",

    // Seafarers guide (the source of the basics and first four scenario lessons)
    "isle.tut.sea.tip":
      "教学骰点、牌序与部分局面固定。全部选项保留；本步只执行红圈目标，正式对局可自由选择。",
    "isle.tut.sea.result": "这一步完成。点击红圈中的下一步，继续练习。",
    "isle.tut.sea.ch1": "01 出海",
    "isle.tut.sea.ch2": "02 航线与登陆",
    "isle.tut.sea.ch3": "03 金矿与海盗",
    "isle.tut.sea.ch4": "04 三种新地图",
    "isle.tut.sea.ch5": "05 开桌前",
    "isle.tut.sea.intro.title": "航海家：从沿海村庄启航",
    "isle.tut.sea.intro.body":
      "这次海风、松林陪你练习基础卡坦之外的规则。第一段在新海岸，后面会切换到群岛、迷雾和沙漠的独立练习。",
    "isle.tut.sea.intro.task": "先看场景条：本场景 14 分获胜，首次在新岛定居额外得 2 分。",
    "isle.tut.sea.coast.title": "在主岛选择沿海村庄",
    "isle.tut.sea.coast.body":
      "新海岸开局只能在主岛。靠海的村庄让你可以从这里造船；所有合法交点都保留。",
    "isle.tut.sea.coast.task": "点击红圈交点，预览并确认村庄。",
    "isle.tut.sea.setupShip.title": "开局可以选道路，也可以选船",
    "isle.tut.sea.setupShip.body":
      "道路和船两个选项都在。本次免费选择船，让航线直接从自己的村庄出发。",
    "isle.tut.sea.setupShip.task": "先点击「船」，再点红圈边，确认建造。",
    "isle.tut.sea.friendsSetup.title": "两位朋友也在规划航线",
    "isle.tut.sea.friendsSetup.body":
      "仍是先正序、再倒序。留意海风和松林的沿海建筑及各自颜色的船；港口的大帆船是兑换标记，不是玩家的船。",
    "isle.tut.sea.friendsSetup.task": "观察两位朋友完成开局。",
    "isle.tut.sea.second.title": "完成第二组，领取起始资源",
    "isle.tut.sea.second.body":
      "第二座村庄正常领取资源，船不额外提供资源。船和道路不能直接换接，中间要有自己的建筑。",
    "isle.tut.sea.second.task": "先确认村庄，再选择船并确认。",
    "isle.tut.sea.paidShip.title": "付费延长航线",
    "isle.tut.sea.paidShip.body":
      "正式造船花 1 木材＋1 羊毛，和道路的费用不同。刚造的船本次不能移动。",
    "isle.tut.sea.paidShip.task": "点击建造栏的「船」，点红圈，确认费用。",
    "isle.tut.sea.paidShip.preparation": "快进到你的行动阶段，给足航海练习资源；银行同步扣除。",
    "isle.tut.sea.friendsRoll.title": "朋友掷骰，海上也按正常顺序轮流行动",
    "isle.tut.sea.friendsRoll.body":
      "不是所有人同时造船。你结束后，海风和松林各自掷骰、行动，再轮到你。",
    "isle.tut.sea.friendsRoll.task": "结束回合，观察朋友的骰子与资源结算。",
    "isle.tut.sea.moveShip.title": "免费调整一艘旧船",
    "isle.tut.sea.moveShip.body":
      "这艘船已跨过一个回合，并位于开放航线末端。每次行动最多移动一艘；不是把整条航线重新摆放。",
    "isle.tut.sea.moveShip.task": "点击「移动旧船」，依次点红圈旧位置、新位置，再确认。",
    "isle.tut.sea.goldRoute.title": "向金矿岛延伸航线",
    "isle.tut.sea.goldRoute.body":
      "把航线接到金矿岛岸边。每段都正常付费；红圈会随着路线延伸向前移动。",
    "isle.tut.sea.goldRoute.task": "依次造船到达小岛。每次都先选船，再预览确认。",
    "isle.tut.sea.landing.title": "首次登岛：村庄加额外奖励",
    "isle.tut.sea.landing.body":
      "在这个新岛建村庄，正常得 1 分，并额外得 2 分。不是只有全桌第一个登岛的人能拿奖励。",
    "isle.tut.sea.landing.task": "选择「村庄」，在红圈确认登陆。",
    "isle.tut.sea.goldCity.title": "航线封闭，金矿城市能选两张",
    "isle.tut.sea.goldCity.body":
      "连接两处自己的建筑后，这条航线封闭，不能再拆船。升级金矿旁的村庄，观察之后的双份产出。",
    "isle.tut.sea.goldCity.task": "选择「城市」，升级刚才的金矿村庄。",
    "isle.tut.sea.friendGold.title": "朋友掷中金矿，你也能领取",
    "isle.tut.sea.friendGold.body":
      "海风掷中金矿数字。先结算普通资源，再由应领金矿资源的玩家选择；你不用等自己的回合。",
    "isle.tut.sea.friendGold.task": "观察骰子与产出，接着在弹窗中选择资源。",
    "isle.tut.sea.friendGold.preparation": "把回合切到海风的掷骰阶段，骰点固定为金矿数字。",
    "isle.tut.sea.goldChoice.title": "亲自选择金矿资源",
    "isle.tut.sea.goldChoice.body":
      "这座城市应领 2 张。可以同种，也可以各选一种；可选项显示银行库存和你现有的手牌。",
    "isle.tut.sea.goldChoice.task": "自由选择合计 2 张资源，点击领取。",
    "isle.tut.sea.seven.title": "七点：先弃牌，再决定强盗或海盗",
    "isle.tut.sea.seven.body":
      "航海家仍遵守超过七张弃一半。你与海风都持有 8 张，要各弃 4 张；先完成弃牌，才能移动棋子。",
    "isle.tut.sea.seven.task": "掷骰，然后在真实弃牌窗口操作。",
    "isle.tut.sea.seven.preparation": "预设你和海风各有 8 张，固定掷出 7。",
    "isle.tut.sea.discards.title": "双方弃牌",
    "isle.tut.sea.discards.body": "你可以自行挑选 4 张；海风随后会自动提交他的弃牌。",
    "isle.tut.sea.discards.task": "选满 4 张并确认，再观察海风弃牌。",
    "isle.tut.sea.pirate.title": "这次选择海盗",
    "isle.tut.sea.pirate.body":
      "海盗封锁海域边上的船，并可从邻接船主中偷取。这里只看船，单有沿海村庄并不构成被偷条件。",
    "isle.tut.sea.pirate.task": "点击「移动海盗」，再点击红圈海域。",
    "isle.tut.sea.steal.title": "从船主处随机拿一张",
    "isle.tut.sea.steal.body":
      "海风在这片海域边上有船，因此可以被选中。被偷的资源类型只让相关玩家知道。",
    "isle.tut.sea.steal.task": "选择海风，完成偷取。",
    "isle.tut.sea.roadCard.title": "修路卡也可以造船",
    "isle.tut.sea.roadCard.body":
      "这张旧修路卡可以免费放两个棋子，道路和船可以混用。费用栏保留，但本次由卡牌支付。",
    "isle.tut.sea.roadCard.task": "打开发展卡，选择修路并使用。",
    "isle.tut.sea.roadCard.preparation": "给一张旧修路卡；清空手牌，演示免费建造。",
    "isle.tut.sea.roadShip.title": "免费道路与免费船各一个",
    "isle.tut.sea.roadShip.body":
      "同一张卡连续完成两次放置，不能在两次之间插入付费建村庄。路线换接仍需要自己的建筑。",
    "isle.tut.sea.roadShip.task": "先选择道路并确认，再切换船并确认。",
    "isle.tut.sea.islands.title": "群岛：哪些岛是你的家园？",
    "isle.tut.sea.islands.body":
      "开局村庄所在岛属于自己的家园，首次去其他岛定居才有 2 分奖励。朋友的家园可能与你不同。三至四人四座岛，五至六人六座岛。",
    "isle.tut.sea.islands.task": "看你和朋友的出生位置，以及目标 13 分。",
    "isle.tut.sea.islands.preparation": "切换为群岛独立练习，开局建筑已放好。",
    "isle.tut.sea.leaveHome.title": "离开家园，开发另一座岛",
    "isle.tut.sea.leaveHome.body":
      "新岛不必是无人的岛。只要不是你开局的家园，并且你此前没在这里定居，就有首次奖励。",
    "isle.tut.sea.leaveHome.task": "沿红圈造船，抵达其他岛屿。",
    "isle.tut.sea.islandBonus.title": "确认群岛奖励",
    "isle.tut.sea.islandBonus.body":
      "一个岛只给你一次首次定居奖励，再建第二个村庄不会重复给 2 分。",
    "isle.tut.sea.islandBonus.task": "在红圈建立新村庄，观察你的得分。",
    "isle.tut.sea.fogLand.title": "迷雾：不知道下一块是什么",
    "isle.tut.sea.fogLand.body":
      "这张地图有真实的未知区域。探索到陆地会得到 1 张相应资源，金矿可以自选；正式对局使用随机牌堆，本次先展示陆地。",
    "isle.tut.sea.fogLand.task": "沿红圈造船，观察迷雾揭开和资源变化。",
    "isle.tut.sea.fogLand.preparation": "切换迷雾练习，教学首张探索牌固定为砖块。",
    "isle.tut.sea.fogSea.title": "也可能发现海域",
    "isle.tut.sea.fogSea.body":
      "海域没有数字，也不给资源。不要把每次探索都当成收益；迷雾场景不靠登岛额外加分，目标为 12 分。",
    "isle.tut.sea.fogSea.task": "继续造船，观察这次发现海域。",
    "isle.tut.sea.fogSea.preparation": "下一张探索牌固定为海域，其余牌序保持。",
    "isle.tut.sea.desert.title": "穿越沙漠：陆路与海路都能拓展",
    "isle.tut.sea.desert.body":
      "沙漠另一侧的区域也算新区域，首次定居给 2 分。道路可以穿过沙漠，船不可以建在两块陆地之间；也可从海上绕行。",
    "isle.tut.sea.desert.task": "先在红圈修一条路，对照船按钮能选择的位置。",
    "isle.tut.sea.desert.preparation": "切换穿越沙漠独立练习，放好开局建筑并补足资源。",
    "isle.tut.sea.done.title": "四个场景，分别开局",
    "isle.tut.sea.done.body":
      "新海岸 14 分、群岛 13 分、迷雾 12 分、穿越沙漠 14 分。达到目标时须轮到自己；五至六人的主行动与额外行动均可获胜。",
    "isle.tut.sea.done.task": "完成后创建房间，选择航海家与场景，邀请朋友加入。",

    // Seafarers scenario guide (the source of the last five scenario lessons)
    "isle.tut.adv.tip":
      "这部分只练习各场景的差异。棋盘、操作和规则引擎与实战相同；教学局面和骰点预先安排。",
    "isle.tut.adv.result": "本步完成，点击红圈中的下一步。",
    "isle.tut.adv.ch6": "06 部族的礼物",
    "isle.tut.adv.ch7": "07 布匹贸易",
    "isle.tut.adv.ch8": "08 海盗与攻城",
    "isle.tut.adv.ch9": "09 奇迹竞赛",
    "isle.tut.adv.ch10": "10 随机新世界",
    "isle.tut.adv.tribes.title": "遗忘的部族：奖励在船的落点",
    "isle.tut.adv.tribes.body":
      "外围领地不允许定居。三类标记分别奖励 1 分、暗置发展卡和可迁移港口。接下来练习最后一段航程。",
    "isle.tut.adv.tribes.task": "查看地图外侧的奖章、书本和港口标记。",
    "isle.tut.adv.tribes.preparation": "切换到部族场景，已按规则完成三人开局。",
    "isle.tut.adv.medal.title": "驶到奖章所在的边",
    "isle.tut.adv.medal.body":
      "船必须落在标记的边上，接近这块地形还不够。奖章只能领一次，其他玩家再到这里不会重复得分。",
    "isle.tut.adv.medal.task": "选择船，确认红圈这一段。",
    "isle.tut.adv.medal.preparation":
      "预先建好通向奖励的合法航线，资源由银行提供；最后一段由你完成。",
    "isle.tut.adv.devGift.title": "取得部族赠送的发展卡",
    "isle.tut.adv.devGift.body":
      "这张卡只有你能看见。领取方式虽不同，行动卡仍要等下次自己的行动才能使用；胜利点立即计分。",
    "isle.tut.adv.devGift.task": "造船领取，查看卡面后关闭窗口。",
    "isle.tut.adv.devGift.preparation": "换到发展卡奖励附近的独立练习局面。",
    "isle.tut.adv.portGift.title": "领取可迁移港口",
    "isle.tut.adv.portGift.body":
      "取得港口后，有合法位置就要立即搬到自己的沿海建筑旁；没有位置才可以暂存。",
    "isle.tut.adv.portGift.task": "先造船领取港口。",
    "isle.tut.adv.portGift.preparation": "换到港口奖励附近，保留自己的沿海开局建筑。",
    "isle.tut.adv.placePort.title": "亲自把港口搬回海岸",
    "isle.tut.adv.placePort.body":
      "新港口要和已有港口留出至少一条边。放置后兑换比例立即生效，随后回到领取前的行动。",
    "isle.tut.adv.placePort.task": "点击红圈海岸边，再确认放置港口。",
    "isle.tut.adv.cloth.title": "卡坦布匹：要放第三组建筑",
    "isle.tut.adv.cloth.body":
      "这局前两组建筑不领取起始资源。现在按正序放第三组，只从这座村庄领取资源。中央村落不能殖民。",
    "isle.tut.adv.cloth.task": "选择第三座村庄的位置，再接船或道路。",
    "isle.tut.adv.cloth.preparation": "切换到卡坦布匹，模拟朋友已完成前两轮，所有人的资源仍为零。",
    "isle.tut.adv.third.title": "从第三座村庄收起始资源",
    "isle.tut.adv.third.body":
      "所有合法位置都保留，这次用红圈位置练习。接好路线后，两位朋友会接着放第三组。",
    "isle.tut.adv.third.task": "确认村庄，然后按红圈连接路线。",
    "isle.tut.adv.friends.title": "朋友完成三轮开局",
    "isle.tut.adv.friends.body": "海风和松林也只有第三座村庄会发资源；每人总共三座村庄。",
    "isle.tut.adv.friends.task": "观察两位朋友放置与资源变化。",
    "isle.tut.adv.connect.title": "接通村落，建立布匹贸易",
    "isle.tut.adv.connect.body":
      "这条船线从自己的建筑接到村落。连通立刻获得 1 匹布，村落库存从 5 降到 4；船线就此封闭。",
    "isle.tut.adv.connect.task": "造最后一艘船，观察库存和你的布匹栏。",
    "isle.tut.adv.connect.preparation": "预先铺好通向最近村落的合法航线，只差最后一段。",
    "isle.tut.adv.clothRoll.title": "朋友掷骰，你的村落也产布",
    "isle.tut.adv.clothRoll.body":
      "村落数字和地形数字分别结算。第二匹布到手后，你的布匹分数变成 1 分；它们不进入资源手牌。",
    "isle.tut.adv.clothRoll.task": "观察海风的骰子和布匹数量。",
    "isle.tut.adv.clothRoll.preparation": "轮到海风掷骰，固定为已连通村落的数字。",
    "isle.tut.adv.clothPirate.title": "有贸易伙伴后，可以动海盗",
    "isle.tut.adv.clothPirate.body":
      "你已经建立村落贸易，现在可以移动海盗。海风在目标海域有船，而且持有一匹布。",
    "isle.tut.adv.clothPirate.task": "切换海盗，点红圈海域。",
    "isle.tut.adv.clothPirate.preparation":
      "设置七点处理完弃牌后的局面，给海风一匹来自村落库存的布和一艘相邻船。",
    "isle.tut.adv.stealCloth.title": "这次偷布，不偷资源",
    "isle.tut.adv.stealCloth.body": "卡坦布匹可在资源与布匹之间选择。偷布不会暴露对方的资源类型。",
    "isle.tut.adv.stealCloth.task": "点击「海风 · 偷 1 匹布」。",
    "isle.tut.adv.soldOut.title": "五个村落售罄，本次行动结束时结算",
    "isle.tut.adv.soldOut.body":
      "这是一条独立结束条件，不必等有人到 14 分。结算先比总分，再比布匹；你的布匹分数已显示在面板里。",
    "isle.tut.adv.soldOut.task": "结束回合，查看包含布匹的得分复盘。",
    "isle.tut.adv.soldOut.preparation": "快进到五个村落各卖完 5 匹布的局面，库存总量保持不变。",
    "isle.tut.adv.warship.title": "海盗群岛：先把普通船升级",
    "isle.tut.adv.warship.body":
      "骑士在这里不移动强盗，而是升级靠近主岛的普通船。要塞占用你的一枚村庄棋子，夺回前不生产，也不计分。",
    "isle.tut.adv.warship.task": "打开发展卡，使用旧骑士。",
    "isle.tut.adv.warship.preparation": "切换海盗群岛，完成三人开局，并从牌堆预留一张旧骑士。",
    "isle.tut.adv.fleet.title": "先移动舰队，再生产",
    "isle.tut.adv.fleet.body":
      "两颗骰子较小值决定移动距离和海盗战力。你已有三艘战船，面对战力一的袭击会得到一张自选资源。",
    "isle.tut.adv.fleet.task": "观察海风掷骰以及舰队的目的地。",
    "isle.tut.adv.fleet.preparation":
      "预设一条合法远征航线和三艘战船，安排舰队下一步靠近你的起始村庄。",
    "isle.tut.adv.fleetReward.title": "击退海盗的奖励要先选",
    "isle.tut.adv.fleetReward.body":
      "这次奖励发生在普通生产之前，领取后才会结算这次的三点资源。即使不是自己的回合也必须选择。",
    "isle.tut.adv.fleetReward.task": "自由选一张资源并领取。",
    "isle.tut.adv.siegeLose.title": "攻城失败会损失末端船",
    "isle.tut.adv.siegeLose.body":
      "路线已经接到自己的要塞。结束行动自动掷一颗战斗骰；普通船也能连航线，但不会增加战力。",
    "isle.tut.adv.siegeLose.task": "结束回合，看清战斗骰与损失的两艘船。",
    "isle.tut.adv.siegeLose.preparation": "独立攻城练习：完整远征航线、零艘战船，战斗骰固定为 2。",
    "isle.tut.adv.siegeTie.title": "战力相同也会失去一艘船",
    "isle.tut.adv.siegeTie.body":
      "进攻要塞时必须严格大于海盗战力才获胜。平局会损失一艘，这和舰队防御的平局无损失不同。",
    "isle.tut.adv.siegeTie.task": "结束回合，比较两艘战船与骰点 2。",
    "isle.tut.adv.siegeTie.preparation": "重新准备同一条合法航线，预设两艘战船。",
    "isle.tut.adv.siegeWin.title": "战船更多，削去一层防御",
    "isle.tut.adv.siegeWin.body":
      "这次战船数量超过战斗骰。要塞有三层，需要三次成功攻城；每次攻击后都结束行动。",
    "isle.tut.adv.siegeWin.task": "结束回合，看要塞防御减少一层。",
    "isle.tut.adv.siegeWin.preparation": "再次重置完整航线，并预设足够的战船。",
    "isle.tut.adv.claim.title": "先满足条件，再领取独占奇迹",
    "isle.tut.adv.claim.body":
      "你已有两座城市，满足大剧院的条件。领取不花资源，但每人只能领取一座；其他人之后不能领取同一座。",
    "isle.tut.adv.claim.task": "在棋盘下方的大剧院卡面点击「领取奇迹」。",
    "isle.tut.adv.claim.preparation":
      "切换到奇迹场景，预设两座自己的城市和四级建设所需资源；银行同步扣除。",
    "isle.tut.adv.level1.title": "每一级付相同的五张资源",
    "isle.tut.adv.level1.body":
      "大剧院每级花 1 砖、1 木、3 羊。建设进度不会增加胜利点；它决定另一条获胜路线。",
    "isle.tut.adv.level1.task": "在大剧院卡面点击「建造第 1 级」。",
    "isle.tut.adv.moreLevels.title": "同一次行动，可以继续建",
    "isle.tut.adv.moreLevels.body": "有足够资源就能在同一次行动建多级，不需要每级等一个回合。",
    "isle.tut.adv.moreLevels.task": "依次建造第二、三级，观察手牌和四格进度。",
    "isle.tut.adv.level4.title": "完成第四级，不满十分也能赢",
    "isle.tut.adv.level4.body":
      "奇迹完成即获胜；另一条条件是至少 10 分且进度严格领先所有人。只到 10 分而进度落后，不能赢。",
    "isle.tut.adv.level4.task": "建造第四级，查看最终结果。",
    "isle.tut.adv.world.title": "新世界：先轮流放港口",
    "isle.tut.adv.world.body":
      "海陆与数字已经随机生成。每次展示一个随机港口，由当前玩家选择海岸位置；全部放完才开始放初始村庄。",
    "isle.tut.adv.world.task": "查看港口类型，点击红圈海岸，再确认放置。",
    "isle.tut.adv.world.preparation":
      "切换到随机新世界，使用固定随机种子方便练习；线上每局重新随机。",
    "isle.tut.adv.ports.title": "朋友也会选择，依次放完所有港口",
    "isle.tut.adv.ports.body":
      "海风、松林和你轮流放置，港口不能紧贴。你的回合仍保留所有合法海岸，这次依照红圈练习。",
    "isle.tut.adv.ports.task": "轮到你时选红圈海岸并确认，其他时间观察朋友。",
    "isle.tut.adv.home.title": "港口就位，选择自己的家园岛",
    "isle.tut.adv.home.body":
      "现在恢复正常的两轮开局。初始村庄所在岛是你的家园，之后首次在其他岛建村庄额外得 1 分。",
    "isle.tut.adv.home.task": "选择红圈村庄位置并确认。",
    "isle.tut.adv.done.title": "九个场景，仍是一局选一个",
    "isle.tut.adv.done.body":
      "你可以回到章节练习某一种特殊机制。在线建房时选择场景和人数，所有朋友使用同一地图与胜利条件。",
    "isle.tut.adv.done.task": "练习结束，返回首页创建房间。",

    // Seafarers lessons: one per scenario, plus the sailing basics
    "isle.tut.lesson.basics.title": "出海小练习",
    "isle.tut.lesson.basics.summary": "已经会基础卡坦，只补上船、金矿和海盗的操作。",
    "isle.tut.lesson.basics.h1": "船怎么建、怎么移动",
    "isle.tut.lesson.basics.h2": "金矿自选资源与海盗",
    "isle.tut.lesson.basics.h3": "修路卡也能造船",
    "isle.tut.lesson.basics.goal": "学会出海新增的操作即可，不用打完整局",
    "isle.tut.lesson.shores.title": "新海岸",
    "isle.tut.lesson.shores.summary": "从主岛出海，在新岛建第一座村庄。",
    "isle.tut.lesson.shores.h1": "开局都在主岛",
    "isle.tut.lesson.shores.h2": "自己首次登上每座新岛，额外得2分",
    "isle.tut.lesson.shores.h3": "目标14分",
    "isle.tut.lesson.shores.goal": "自己的行动中达到14分",
    "isle.tut.lesson.islands.title": "群岛",
    "isle.tut.lesson.islands.summary": "认清自己的家园岛，再向别的岛发展。",
    "isle.tut.lesson.islands.h1": "开局所在的岛是自己的家园",
    "isle.tut.lesson.islands.h2": "首次在其他岛建村，额外得2分",
    "isle.tut.lesson.islands.h3": "目标13分",
    "isle.tut.lesson.islands.goal": "自己的行动中达到13分",
    "isle.tut.lesson.fog.title": "迷雾群岛",
    "isle.tut.lesson.fog.summary": "沿未知海域探索，边航行边发现地图。",
    "isle.tut.lesson.fog.h1": "路线延伸时揭开迷雾",
    "isle.tut.lesson.fog.h2": "发现陆地领1张资源，不是胜利点",
    "isle.tut.lesson.fog.h3": "目标12分，没有登岛加分",
    "isle.tut.lesson.fog.goal": "自己的行动中达到12分",
    "isle.tut.lesson.desert.title": "穿越沙漠",
    "isle.tut.lesson.desert.summary": "把沙漠另一侧看成一个可以开发的新区域。",
    "isle.tut.lesson.desert.h1": "道路能穿过沙漠",
    "isle.tut.lesson.desert.h2": "首次在新区域建村，额外得2分",
    "isle.tut.lesson.desert.h3": "也能出海绕行，目标14分",
    "isle.tut.lesson.desert.goal": "自己的行动中达到14分",
    "isle.tut.lesson.tribes.title": "遗忘的部族",
    "isle.tut.lesson.tribes.summary": "把船接到礼物所在的边，领取一次奖励。",
    "isle.tut.lesson.tribes.h1": "外围部族领地不能建村",
    "isle.tut.lesson.tribes.h2": "礼物有分数、发展卡和港口三种",
    "isle.tut.lesson.tribes.h3": "港口能搬回自己的海岸，目标13分",
    "isle.tut.lesson.tribes.goal": "自己的行动中达到13分",
    "isle.tut.lesson.cloth.title": "卡坦布匹",
    "isle.tut.lesson.cloth.summary": "用船接通村落，让布匹成为新的得分来源。",
    "isle.tut.lesson.cloth.h1": "开局放三组建筑，第三座才给资源",
    "isle.tut.lesson.cloth.h2": "接通村落领布，每2匹布得1分",
    "isle.tut.lesson.cloth.h3": "14分获胜，或五个村落售罄后结算",
    "isle.tut.lesson.cloth.goal": "达到14分；或五个村落售罄，在行动结束时比较总分和布匹",
    "isle.tut.lesson.pirates.title": "海盗群岛",
    "isle.tut.lesson.pirates.summary": "把船升级为战船，沿航线夺回自己的要塞。",
    "isle.tut.lesson.pirates.h1": "骑士改为升级战船",
    "isle.tut.lesson.pirates.h2": "舰队战力看两颗骰子的较小值",
    "isle.tut.lesson.pirates.h3": "达到10分，并夺回自己的要塞",
    "isle.tut.lesson.pirates.goal": "自己的行动中达到10分，并已夺回自己的要塞",
    "isle.tut.lesson.wonders.title": "卡坦奇迹",
    "isle.tut.lesson.wonders.summary": "选择一座奇迹，把资源投入它的四级建设。",
    "isle.tut.lesson.wonders.h1": "满足条件后独占一座奇迹",
    "isle.tut.lesson.wonders.h2": "有资源就能在同一次行动连续升级",
    "isle.tut.lesson.wonders.h3": "四级完成，或10分且奇迹进度严格领先",
    "isle.tut.lesson.wonders.goal": "完成奇迹四级；或达到10分且奇迹进度严格领先所有人",
    "isle.tut.lesson.world.title": "新世界",
    "isle.tut.lesson.world.summary": "先为随机地图放好港口，再照基础规则开局。",
    "isle.tut.lesson.world.h1": "海陆和数字每局重新生成",
    "isle.tut.lesson.world.h2": "开局前轮流放港口",
    "isle.tut.lesson.world.h3": "首次在新岛建村额外得1分，目标12分",
    "isle.tut.lesson.world.goal": "自己的行动中达到12分",
    "isle.tut.lesson.tip":
      "已会的生产、交易和建造照常使用。本节的局面与骰点预先安排，正式对局仍由你自由决定。",
    "isle.tut.lesson.result": "这一步完成了，继续本场景的下一步。",
    "isle.tut.lesson.prepared": "已准备到这一节的练习局面，只练眼前的新操作。",
    "isle.tut.lesson.introChapter": "00 本节只学这些",
    "isle.tut.lesson.introTitle": "{title}：先看这一局有什么不同",
    "isle.tut.lesson.introRest": "其他基础卡坦规则照常使用，不需要先学完别的场景。",
    "isle.tut.lesson.introTip": "{list}。",
    "isle.tut.lesson.introResult": "准备好了，就开始这一小节。",
    "isle.tut.lesson.listSep": "；",
    "isle.tut.lesson.except.cloth": "本场不评最长航线。",
    "isle.tut.lesson.except.pirates":
      "本场没有强盗，也不评最长航线或最大骑士军队；骑士改为升级战船。",
    "isle.tut.lesson.except.wonders": "本场不使用海盗。",
    "isle.tut.lesson.outroChapter": "{n} 本节完成",
    "isle.tut.lesson.outroBasics": "{title}完成",
    "isle.tut.lesson.outroScenario": "{title}练习完成",
    "isle.tut.lesson.outroBody": "记住这一局的区别就够了：{list}。",
    "isle.tut.lesson.outroTipBasics":
      "这些是常用航海操作。卡坦布匹、海盗群岛和卡坦奇迹的特别规定，请看各自场景的小教程。",
    "isle.tut.lesson.outroTip":
      "每局只选一个场景，刚学的特别规则只用于这一局；其他场景可以以后再看。",
    "isle.tut.lesson.outroResult": "本节已完成。",
    "isle.tut.lesson.b.ch1": "01 造船",
    "isle.tut.lesson.b.ship": "船花1木材和1羊毛。船与道路换接时，中间要有自己的村庄或城市。",
    "isle.tut.lesson.b.ch2": "02 移船",
    "isle.tut.lesson.b.move":
      "每次行动可免费移动一艘旧船，只能选开放航线末端；刚造的船和封闭航线上的船不能移。",
    "isle.tut.lesson.b.ch3": "03 金矿",
    "isle.tut.lesson.b.goldFriend":
      "金矿不产金色资源，而是让你自选普通资源。村庄领1张，城市领2张；别人掷中也能领。",
    "isle.tut.lesson.b.goldChoice":
      "这座城市可以领2张，可选同种，也可各选一种。只能从银行现有资源中选择。",
    "isle.tut.lesson.b.ch4": "04 海盗",
    "isle.tut.lesson.b.pirate":
      "7点仍先处理弃牌；需要移动强盗时，也能选择海盗。海盗封锁相邻船只，并从相邻船主处偷牌。",
    "isle.tut.lesson.b.steal":
      "海风在这片海域边上有船，所以能被选中；只有沿海村庄，没有相邻船，不算海盗的目标。",
    "isle.tut.lesson.b.piratePrep":
      "海风已按规则把一艘船接到开阔海域，建船资源由银行提供；弃牌已处理完，现在练习移动海盗。",
    "isle.tut.lesson.b.ch5": "05 修路卡",
    "isle.tut.lesson.b.roadCard": "修路卡仍免费放两个棋子，现在可以选择道路、船，或各一个。",
    "isle.tut.lesson.b.roadShip":
      "先放一道路，再放一艘船。两次放置之间不能插入普通建造，船与路的连接仍要经过自己的建筑。",
    "isle.tut.lesson.shores.ch": "01 登上新岛",
    "isle.tut.lesson.shores.route": "开局都在主岛。现在只差最后一段船，就能把航线接到新岛岸边。",
    "isle.tut.lesson.shores.prep":
      "前面的航线已按规则建好，资源已备好；这里只练最后一艘船和新岛建村。",
    "isle.tut.lesson.shores.landing":
      "村庄照常得1分，自己首次在这座新岛建村再加2分。每个人都能领取自己的首次奖励。",
    "isle.tut.lesson.islands.ch": "01 离开家园",
    "isle.tut.lesson.islands.leave":
      "自己开局村庄所在的岛是家园。只要不是自己的家园，就算别人已在那里定居，也可以获得新岛奖励。",
    "isle.tut.lesson.islands.bonus":
      "这座村庄照常得1分，再拿首次定居的2分。同一个岛只给自己一次额外奖励。",
    "isle.tut.lesson.fog.ch": "01 揭开迷雾",
    "isle.tut.lesson.fog.land":
      "船到达未知区域时揭开地形。这次发现砖块地，立即领1张砖块；发现普通陆地给资源，不加分。",
    "isle.tut.lesson.fog.sea":
      "这次发现海域，没有数字，也不领资源。本场景没有登岛加分，按12分目标发展即可。",
    "isle.tut.lesson.desert.ch": "01 穿过沙漠",
    "isle.tut.lesson.desert.road.title": "把路接到沙漠另一侧",
    "isle.tut.lesson.desert.road.body":
      "基础版的道路照常使用。沙漠不生产资源，但道路能穿过它，接到另一侧的新区域。",
    "isle.tut.lesson.desert.road.task": "沿红圈修好最后一段道路。",
    "isle.tut.lesson.desert.road.preparation":
      "前半段道路已按规则铺好，资源已准备好；这里只练最后一段和建村。",
    "isle.tut.lesson.desert.settle.title": "在新区域建村，领取额外2分",
    "isle.tut.lesson.desert.settle.body":
      "村庄本身照常得1分。第一次在这个新区域建村，再额外得2分；同一区域不会重复领取。",
    "isle.tut.lesson.desert.settle.task": "在红圈交点建村，看看分数和场景奖励。",
    "isle.tut.lesson.scenarioChapter": "01 {name}",

    // What the tutorial asks for at each move (taskFor in src/components/isle/tutorial.tsx)
    "isle.tut.task.seaFriend": "{name}正在行动，观察棋盘与资源变化。",
    "isle.tut.task.seaRoll": "点击「掷骰子」，观察两颗骰子与资源结算。",
    "isle.tut.task.seaEnd": "点击「结束回合」，让朋友继续行动。",
    "isle.tut.task.seaShip": "选择「船」，点红圈里的边，查看预览并确认建造。",
    "isle.tut.task.seaRoad": "选择「道路」，点红圈里的边，查看预览并确认建造。",
    "isle.tut.task.pairedFriend": "{name}正在行动。{task}",
    "isle.tut.task.friend": "{name}正在行动，留意棋盘、手牌数量和对局记录。",
    "isle.tut.task.setupSettlement":
      "所有合法交点都已显示。这次请点击红圈里的交点，查看预览，再点击「确认建造」。",
    "isle.tut.task.settlement":
      "先点击下方「村庄」，再点击棋盘上红圈中的交点，查看预览并确认建造。",
    "isle.tut.task.setupRoad": "相邻道路都已显示，请点击红圈里的那一条，查看预览并确认建造。",
    "isle.tut.task.road": "先点击下方「道路」，再点击红圈中的边，查看费用，再确认建造。",
    "isle.tut.task.city": "先点击下方「城市」，再点击红圈里的村庄，查看预览，再确认建造。",
    "isle.tut.task.roll": "点击棋桌右上方的「掷骰子」，观察骰点和所有玩家的收获。",
    "isle.tut.task.end": "点击棋桌右上方的「结束回合」，朋友们会接着行动。",
    "isle.tut.task.accept": "在「桌上报价」找到海风的报价，点击红圈标出的「接受交易」。",
    "isle.tut.task.offer": "点击「交易」→「与朋友交易」：付出 1 木材，想要 1 砖块，再发送报价。",
    "isle.tut.task.bank": "点击「交易」→「银行与港口」：付出木材、获得矿石，确认 2:1 兑换。",
    "isle.tut.task.development": "点击下方建造栏的「发展卡」购买，再查看新卡、收入手牌。",
    "isle.tut.task.playDev": "打开资源右侧的「发展卡」手牌，选择旧骑士，再确认使用。",
    "isle.tut.task.robber": "所有可移动地块都已显示。这次点击红圈中的地块，移动强盗。",
    "isle.tut.task.steal": "在棋盘下方选择「海风」，随机拿走他的一张资源。",
    "isle.tut.task.discard": "在弃牌窗口自由选择合计 4 张资源，再确认弃牌。海风随后也会弃牌。",

    // What the friends say as they act (friendSays in src/components/isle/tutorial.tsx)
    "isle.tut.say.settlement": "我把村庄放在这里，争取多收几种资源。",
    "isle.tut.say.setupRoad": "接上一条路，准备往岛上走。",
    "isle.tut.say.road": "用一张木材和砖块，把我的路再延长一段。",
    "isle.tut.say.development": "我买一张发展卡。先保密，下个回合再考虑使用。",
    "isle.tut.say.accept": "一木材换一砖块，可以，成交！",
    "isle.tut.say.discard": "我也超过七张了，选好四张归还银行。",
    "isle.tut.say.end": "我的回合结束，换下一位。",
    "isle.tut.say.chatReply": "收到。先完成红圈标出的操作。",

    // Tutorial chrome (src/components/isle/tutorial.tsx)
    "isle.tut.ui.invite": "邀请朋友开局",
    "isle.tut.ui.friendFailed": "朋友的操作未完成，请重练本节。",
    "isle.tut.ui.finishGoal": "请先完成当前目标。",
    "isle.tut.ui.stepDoneToast": "本步已完成，点击教学栏的「下一步」。",
    "isle.tut.ui.stepDoneTable": "本步已完成。先关闭弹窗，再在教学栏点击「下一步」。",
    "isle.tut.ui.aria": "正式棋桌引导教学",
    "isle.tut.ui.paired": "扩展教学",
    "isle.tut.ui.base": "新手教学",
    "isle.tut.ui.pairedNote": "已会基础版 · 只学 5–6 人差异",
    "isle.tut.ui.seaBasicsNote": "已会基础版 · 认识航海新规则",
    "isle.tut.ui.seaNote": "已会基础版 · 只练这一关",
    "isle.tut.ui.baseNote": "两位模拟朋友 · 实战棋桌",
    "isle.tut.ui.otherScenario": "选择其他场景",
    "isle.tut.ui.saveExit": "保存并退出",
    "isle.tut.ui.chapters": "教学章节",
    "isle.tut.ui.resume": "继续第 {n} 步",
    "isle.tut.ui.start": "开始练习",
    "isle.tut.ui.next": "下一步",
    "isle.tut.ui.watching": "观察棋桌变化…",
    "isle.tut.ui.locate": "定位当前操作",
    "isle.tut.ui.seaDetails": "补充说明",
    "isle.tut.ui.details": "本步讲解与规则",
    "isle.tut.ui.preset": "含教学预设",
    "isle.tut.ui.previous": "上一步",
    "isle.tut.ui.restart": "重练",

    // Seafarers lesson menu (src/components/isle/seafarers-tutorial.tsx)
    "isle.tut.menu.chooseScenario": "选择一个场景",
    "isle.tut.menu.createRoom": "创建「{name}」房间",
    "isle.tut.menu.back": "返回卡坦岛",
    "isle.tut.menu.eyebrow": "已会基础卡坦岛",
    "isle.tut.menu.title": "这次，想去哪里？",
    "isle.tut.menu.lead": "一局只玩一个场景。选你想玩的那一关，只学它多出来的规则。",
    "isle.tut.menu.last": "回到上次的「{title}」",
    "isle.tut.menu.basicsTitle": "第一次出海？先认识船",
    "isle.tut.menu.basicsBody": "造船、移动旧船、金矿和海盗各练一次。已经会了，就直接选场景。",
    "isle.tut.menu.basicsButton": "航海入门",
    "isle.tut.menu.grid": "九个独立场景教程",
    "isle.tut.menu.completed": "练习完成",
    "isle.tut.menu.learnAria": "学习{name}",
    "isle.tut.menu.again": "再练一次",
    "isle.tut.menu.learn": "学习这个场景",
    "isle.tut.menu.note":
      "按顺序体验会逐步遇到新玩法，也可以直接挑选。每个场景单独保存进度，学完会回到自己的开房选项。",
  },
  {
    "isle.tut.name.0": "You",
    "isle.tut.name.1": "Breeze",
    "isle.tut.name.2": "Pine",
    "isle.tut.name.3": "Star",
    "isle.tut.name.4": "Wheat",
    "isle.tut.name.5": "Tide",
    "isle.tut.err.target":
      "Finish the circled tutorial goal first. The other options stay visible, and in real games you can choose freely.",

    // Base tutorial
    "isle.tut.base.ch1": "01 Setup",
    "isle.tut.base.ch2": "02 Production and building",
    "isle.tut.base.ch3": "03 Trading and cards",
    "isle.tut.base.ch4": "04 The robber and special cases",
    "isle.tut.base.ch5": "05 Awards and victory",
    "isle.tut.base.welcome.title": "Meet the table and the setup order",
    "isle.tut.base.welcome.body":
      "Breeze and Pine will play a guided game with you. You follow the goals, and the tutorial plays your friends' moves. You don't need to remember every rule at once.",
    "isle.tut.base.welcome.task":
      "Get to know the table, then place your first settlement and road.",
    "isle.tut.base.welcome.tip":
      "This tutorial stands on its own: dice, resources and some positions are fixed, and some chapters reset your practice resources. It never affects online rooms. You can pause anytime and revisit any chapter.",
    "isle.tut.base.welcome.result": "Ready to go.",
    "isle.tut.base.firstSettlement.title": "Place a settlement on an intersection",
    "isle.tut.base.firstSettlement.body":
      "The circled intersection is next to a lumber harbor. A settlement collects resources from the terrain around it. During setup it's free, so no cards are spent.",
    "isle.tut.base.firstSettlement.task":
      "All legal intersections stay available, but this time click the circled one to place your first settlement.",
    "isle.tut.base.firstSettlement.tip":
      "The corners of the hexes are building spots, and the edges are road spots. Buildings must always be at least two edges apart.",
    "isle.tut.base.firstSettlement.result":
      "Your first settlement is built. Its harbor will later let you trade Lumber at a better rate.",
    "isle.tut.base.firstRoad.title": "The road must touch the settlement you just placed",
    "isle.tut.base.firstRoad.body":
      "Everyone places one settlement, then one road next to it. Roads let you expand toward new intersections.",
    "isle.tut.base.firstRoad.task": "Click the glowing dashed edge to place your first road.",
    "isle.tut.base.firstRoad.tip":
      "Setup roads are free. After that, a road usually costs 1 Lumber + 1 Brick.",
    "isle.tut.base.firstRoad.result": "Now it's Breeze's turn, then Pine's.",
    "isle.tut.base.setupWatch.title": "Watch your friends: in order, then in reverse",
    "isle.tut.base.setupWatch.body":
      "Breeze and Pine place their first pair in turn. After the last player, the order reverses: Pine, Breeze, then you place a second pair. Keep an eye on the board and on whose turn it is.",
    "isle.tut.base.setupWatch.task": "Watch your two friends finish their setup.",
    "isle.tut.base.setupWatch.tip":
      "With three players the order is: You → Breeze → Pine → Pine → Breeze → You. Starting resources come only from your second settlement.",
    "isle.tut.base.setupWatch.result": "Both friends are done. Now place your second pair.",
    "isle.tut.base.secondSettlement.title": "Your second settlement brings starting cards",
    "isle.tut.base.secondSettlement.body":
      "When you place it, every non-desert hex around it gives you 1 resource. No need to wait for a roll.",
    "isle.tut.base.secondSettlement.task":
      "Place your second settlement on the glowing intersection.",
    "isle.tut.base.secondSettlement.tip":
      "Your first settlement gives no starting resources. Your two setup settlements don't need to be connected.",
    "isle.tut.base.secondSettlement.result": "Your starting resources are in your hand.",
    "isle.tut.base.secondRoad.title": "Place your last setup road",
    "isle.tut.base.secondRoad.body":
      "Connect it to your second settlement. Then regular turns with dice begin, and everyone starts with 2 points.",
    "isle.tut.base.secondRoad.task": "Place the highlighted road to finish setup.",
    "isle.tut.base.secondRoad.tip":
      "There's still room to grow here. Soon you'll build a third settlement along this road.",
    "isle.tut.base.secondRoad.result":
      "Setup is done. You, Breeze and Pine each have two settlements and two roads.",
    "isle.tut.base.roll.title": "You roll, and all three of you collect",
    "isle.tut.base.roll.body":
      "This roll is fixed at {n}. All three of you have a settlement next to the same hex. Watch the resources fly from the map to each player.",
    "isle.tut.base.roll.task": "Click to roll, and watch all three players' resources change.",
    "isle.tut.base.roll.tip":
      "Production works for every player, no matter who rolls. Only buildings next to a hex with the rolled number collect.",
    "isle.tut.base.roll.result":
      "Each adjacent settlement collects 1 resource. The more dots under a number, the more often it comes up in normal random rolls.",
    "isle.tut.base.buyRoad.title": "Pay to build a road",
    "isle.tut.base.buyRoad.body":
      "We've given you 1 Lumber and 1 Brick. When both cost icons light up, you have enough.",
    "isle.tut.base.buyRoad.task":
      "Choose Road in the build bar, then click the circled edge and watch the cost get paid.",
    "isle.tut.base.buyRoad.tip":
      "A road must connect to your own road or building, and it can't pass through an opponent's settlement.",
    "isle.tut.base.buyRoad.preparation":
      "Tutorial supplies: your hand is set to 1 Lumber + 1 Brick.",
    "isle.tut.base.buyRoad.result":
      "The Lumber and Brick go back to the bank. Your new road reaches an empty intersection where you can build.",
    "isle.tut.base.buySettlement.title": "You need a road, and room between buildings",
    "isle.tut.base.buySettlement.body":
      "A new settlement must connect to your road and keep its distance from everyone's buildings. Only legal spots are highlighted.",
    "isle.tut.base.buySettlement.task":
      "Pay the four resources and build a settlement on the highlighted intersection.",
    "isle.tut.base.buySettlement.tip":
      "Illegal spots don't glow. Having the resources doesn't mean every empty intersection is buildable.",
    "isle.tut.base.buySettlement.preparation":
      "Tutorial supplies: your hand now has the four resources a settlement needs.",
    "isle.tut.base.buySettlement.result": "Your third settlement is built. You gain 1 point.",
    "isle.tut.base.city.title": "A city replaces a settlement and doubles its income",
    "isle.tut.base.city.body":
      "Upgrading costs 2 Grain + 3 Ore. A city is worth 2 points; since it replaces a 1-point settlement, you gain 1 point overall.",
    "isle.tut.base.city.task": "Click your first settlement to upgrade it to a city.",
    "isle.tut.base.city.tip":
      "A city can't go on an empty spot. The replaced settlement piece goes back to your supply.",
    "isle.tut.base.city.preparation": "Tutorial supplies: your hand now has the cost of a city.",
    "isle.tut.base.city.result": "You now have 4 points. Next turn, see what the city produces.",
    "isle.tut.base.othersRoll.title": "When others roll, you collect too",
    "isle.tut.base.othersRoll.body":
      "You end your turn and Breeze rolls {n}. Your city gets 2 cards this time, and each friend's settlement gets 1.",
    "isle.tut.base.othersRoll.task": "Let Breeze start their turn and watch your resource bar.",
    "isle.tut.base.othersRoll.tip":
      "Resources are handed out automatically on other players' rolls too. You don't need to click to collect.",
    "isle.tut.base.othersRoll.result":
      "You earn even when it isn't your turn, and your city is already bringing in more.",
    "isle.tut.base.acceptOffer.title": "Breeze has a trade offer",
    "isle.tut.base.acceptOffer.body":
      "Breeze will give 1 Wool for 1 of your Grain. The offer shows the Grain you'd give and the Wool you'd get.",
    "isle.tut.base.acceptOffer.task":
      "Accept the offer and watch both sides swap resources at once.",
    "isle.tut.base.acceptOffer.tip":
      "Every trade must include the current player. It's Breeze's turn, so you can trade with Breeze.",
    "isle.tut.base.acceptOffer.preparation":
      "Tutorial setup: you have Grain, and Breeze has Wool and has sent you an offer.",
    "isle.tut.base.acceptOffer.result":
      "Trade done. Both hands update at the same time; nobody hands cards over manually.",
    "isle.tut.base.counter.title": "Don't like the price? Make a counteroffer",
    "isle.tut.base.counter.body":
      "Breeze wants 2 of your Lumber for 1 Brick. You'll only give 1 Lumber: change the amount and send a counteroffer, and Breeze will accept.",
    "isle.tut.base.counter.task": "Set the Lumber you give to 1, then send the counteroffer.",
    "isle.tut.base.counter.tip":
      "When it isn't your turn, you can only make offers to the current player. Both sides must give resources: no gifts, and no trading development cards.",
    "isle.tut.base.counter.preparation":
      "Tutorial setup: Breeze makes another offer, this time 1 Brick for 2 Lumber.",
    "isle.tut.base.counter.result":
      "You trade 1 Lumber for 1 Brick. You can make counteroffers on other players' turns too.",
    "isle.tut.base.pineBuilds.title": "Watch Pine build a road and buy a development card",
    "isle.tut.base.pineBuilds.body":
      "Breeze ends their turn. Pine rolls, pays Lumber and Brick for a road, then buys a development card. You can see the new road and their card count, but not the card itself. Then it's your turn.",
    "isle.tut.base.pineBuilds.task": "Watch Pine build a road, buy a card and end their turn.",
    "isle.tut.base.pineBuilds.tip":
      "Buying a card doesn't reveal what it is, and the animation never shows you anyone else's new card.",
    "isle.tut.base.pineBuilds.preparation":
      "Tutorial supplies: Pine gets the resources for a road and a development card.",
    "isle.tut.base.pineBuilds.result":
      "Pine extended their road and holds 1 hidden development card. It's your turn now: roll first.",
    "isle.tut.base.newTurn.title": "A new turn: roll first",
    "isle.tut.base.newTurn.body":
      "Before trading and building, roll the dice and resolve the result. You may play an older development card before rolling, but this time just roll.",
    "isle.tut.base.newTurn.task": "Roll the dice to move on to trading and building.",
    "isle.tut.base.newTurn.tip":
      "The dice are preset for the tutorial. In real rooms, the server rolls both dice independently at random.",
    "isle.tut.base.newTurn.result": "Now you can trade, build or buy a development card.",
    "isle.tut.base.harbor.title": "Use the 2:1 lumber harbor",
    "isle.tut.base.harbor.body":
      "You have a city on the lumber harbor, so 2 Lumber gets you 1 of any other resource. The bank normally takes 4.",
    "isle.tut.base.harbor.task": "Trade 2 Lumber for 1 Ore.",
    "isle.tut.base.harbor.tip":
      "A special harbor only discounts its own resource. Cities and settlements can both use it; a road passing by doesn't count.",
    "isle.tut.base.harbor.preparation": "Tutorial supplies: your hand is set to 2 Lumber.",
    "isle.tut.base.harbor.result":
      "2:1 trade done. Trades automatically use the best rate your harbors give you.",
    "isle.tut.base.buyDev.title": "Buy a card, but you can't play it yet",
    "isle.tut.base.buyDev.body":
      "Pay 1 Wool, 1 Grain and 1 Ore. In this tutorial you'll draw a Knight; take a look at what it does and when you can play it.",
    "isle.tut.base.buyDev.task": "Buy a development card and look at your new Knight.",
    "isle.tut.base.buyDev.tip":
      "A development card can't be played on the turn you buy it. Victory Point cards are the exception: they count automatically.",
    "isle.tut.base.buyDev.preparation":
      "Tutorial supplies and deck order: the cost is ready, and the next card is a Knight.",
    "isle.tut.base.buyDev.result":
      "The Knight goes into your hand. It's marked as new, so play it on your next turn.",
    "isle.tut.base.waitKnight.title": "Let your friends play, then use the card",
    "isle.tut.base.waitKnight.body":
      "You end your turn. Breeze and Pine each roll, collect and end their turns. Your Knight is no longer a card bought this turn.",
    "isle.tut.base.waitKnight.task": "Watch your friends finish a round.",
    "isle.tut.base.waitKnight.tip":
      "You may play at most 1 development card on your turn. If you play one before rolling, you can't play another after.",
    "isle.tut.base.waitKnight.result":
      "It's your turn. This time you can play the Knight before rolling.",
    "isle.tut.base.playKnight.title": "Play the Knight, then roll",
    "isle.tut.base.playKnight.body":
      "A Knight moves the robber and steals a resource, and it counts toward your played Knights. It does not make anyone discard half their hand.",
    "isle.tut.base.playKnight.task": "Play the Knight you bought last turn.",
    "isle.tut.base.playKnight.tip":
      "This uses up your development card for the turn. After moving the robber and stealing, you still roll as usual.",
    "isle.tut.base.playKnight.result": "Knight played. Now you must move the robber.",
    "isle.tut.base.moveRobber.title": "Move the robber, then pick an adjacent opponent",
    "isle.tut.base.moveRobber.body":
      "Click a glowing hex to move the robber, then choose Breeze to take 1 random resource from them. You can't pick which kind.",
    "isle.tut.base.moveRobber.task": "Move the robber, then choose Breeze below the board.",
    "isle.tut.base.moveRobber.tip":
      "The hex with the robber stops producing. Only the two players involved see which resource was stolen.",
    "isle.tut.base.moveRobber.preparation": "Tutorial setup: Breeze has resources to steal.",
    "isle.tut.base.moveRobber.result": "Steal done, and nobody discarded. Now roll as usual.",
    "isle.tut.base.seven.title": "A 7 this time: several players discard",
    "isle.tut.base.seven.body":
      "You have 9 cards, Breeze has 8 and Pine has 7. On a 7, you and Breeze each discard 4; Pine keeps everything. Development cards don't count.",
    "isle.tut.base.seven.task": "Roll the tutorial's 7 to start discarding.",
    "isle.tut.base.seven.tip":
      "Only players with more than 7 resources discard half, rounded down. Half of 9, rounded down, is 4.",
    "isle.tut.base.seven.preparation": "Tutorial hands: you have 9 cards, Breeze 8 and Pine 7.",
    "isle.tut.base.seven.result":
      "Nothing is produced this time. Discard first; you can't trade or build yet.",
    "isle.tut.base.discard.title": "Choose your own discards, then wait for everyone",
    "isle.tut.base.discard.body":
      "Pick any 4 cards from your hand to return to the bank. After you confirm, Breeze discards their 4 too. The robber moves only after everyone is done.",
    "isle.tut.base.discard.task": "Select 4 resources in total and confirm.",
    "isle.tut.base.discard.tip":
      "What you keep is up to you, and the screen shows how many you've selected. There's no time limit in the tutorial, so take your time. In timed games, cards are discarded for you when time runs out.",
    "isle.tut.base.discard.result":
      "You and Breeze have both discarded. Now the current player moves the robber.",
    "isle.tut.base.sharedRobber.title": "Put the robber on the hex you all share",
    "isle.tut.base.sharedRobber.body":
      "To show how blocking works, move the robber to the hex all three of you collected from earlier, then take 1 resource from Breeze.",
    "isle.tut.base.sharedRobber.task":
      "Move the robber to the highlighted hex, then choose Breeze.",
    "isle.tut.base.sharedRobber.tip":
      "In a real game you'd weigh whose income to block. Here we pick the shared hex on purpose, for comparison.",
    "isle.tut.base.sharedRobber.result":
      "The 7 is fully resolved. You're back to trading and building.",
    "isle.tut.base.blocked.title": "Same number, but no income this time",
    "isle.tut.base.blocked.body":
      "You end your turn and Breeze rolls {n} again. The robber blocks that hex, so no city or settlement collects from it.",
    "isle.tut.base.blocked.task": "Watch Breeze roll and compare with the earlier harvest.",
    "isle.tut.base.blocked.tip":
      "The robber blocks the whole hex for every player. Other unblocked hexes with the same number still produce.",
    "isle.tut.base.blocked.result":
      "No resources fly from the blocked hex. The same roll can bring different income.",
    "isle.tut.base.bankShort.title": "When the bank runs short, you may get nothing",
    "isle.tut.base.bankShort.body":
      "This time the robber moves away, but the bank has only 1 card left of that resource. All three players are owed some, and the bank can't cover everyone, so none of that resource is handed out.",
    "isle.tut.base.bankShort.task":
      "Watch Pine roll the same number, then check the bank and the harvest.",
    "isle.tut.base.bankShort.tip":
      "If only one player is owed that resource, they take whatever the bank has left. Other resources aren't affected.",
    "isle.tut.base.bankShort.preparation":
      "Tutorial setup: the robber is back in the desert. The bank has only 1 card of that resource; Pine holds the other 18.",
    "isle.tut.base.bankShort.result":
      "A short bank doesn't create resources out of thin air. A real game always has exactly 19 of each.",
    "isle.tut.base.longestRoad.title": "Connect a fifth road for Longest Road",
    "isle.tut.base.longestRoad.body":
      "Your continuous road has been extended to 4 segments for this step. Build the highlighted one to reach at least 5 and earn 2 bonus points.",
    "isle.tut.base.longestRoad.task": "Build your fifth connected road.",
    "isle.tut.base.longestRoad.tip":
      "Branches don't add up: each edge counts only once. An opponent's settlement can break your road, and anyone with a strictly longer road takes the award.",
    "isle.tut.base.longestRoad.preparation":
      "Tutorial setup: your connected road now has 4 segments, and your hand has the cost of one more.",
    "isle.tut.base.longestRoad.result":
      "You have Longest Road, worth 2 points. On a tie, the current holder usually keeps it.",
    "isle.tut.base.largestArmy.title": "A third Knight earns Largest Army",
    "isle.tut.base.largestArmy.body":
      "For this step, your played Knights are set to 2. Play one more to reach 3 and earn 2 points for Largest Army.",
    "isle.tut.base.largestArmy.task": "Play the Knight and watch the army marker and your score.",
    "isle.tut.base.largestArmy.tip":
      "Only played Knights count, not the ones in your hand. Another player needs strictly more to take the award.",
    "isle.tut.base.largestArmy.preparation":
      "Tutorial setup: you've played 2 Knights and hold 1 older Knight.",
    "isle.tut.base.largestArmy.result":
      "Largest Army is yours. Now finish this Knight's robber move and steal.",
    "isle.tut.base.finishKnight.title": "Award earned, but finish the card first",
    "isle.tut.base.finishKnight.body":
      "After you take the army award, the Knight's robber move and steal still need to happen. Finish them before buying cards.",
    "isle.tut.base.finishKnight.task":
      "Move the robber to the highlighted hex, then choose Breeze.",
    "isle.tut.base.finishKnight.tip":
      "The game walks you through each required step. You can't skip ahead to trading or building.",
    "isle.tut.base.finishKnight.result":
      "Trading and building are back. Last up: hidden Victory Points.",
    "isle.tut.base.vpWin.title": "Victory Point cards and winning at 10",
    "isle.tut.base.vpWin.body":
      "You have 8 public points and 1 hidden Victory Point card, so your own score shows 9. Buy one more Victory Point card and you reach 10 points on your turn.",
    "isle.tut.base.vpWin.task": "Buy the last tutorial development card to reach 10 points.",
    "isle.tut.base.vpWin.tip":
      "Victory Points don't need to be played, so the rules about new cards and one card per turn don't apply to them.",
    "isle.tut.base.vpWin.preparation":
      "Tutorial setup: you keep 1 hidden Victory Point. The cost is ready, and the next card is a Victory Point.",
    "isle.tut.base.vpWin.result":
      "10 points! You win on your own turn, and your hidden cards are revealed.",
    "isle.tut.base.done.title": "Basic tutorial complete",
    "isle.tut.base.done.body":
      "You've practiced setup, shared production, building, cities, offers and counteroffers, harbors, development cards, the robber, discarding, a short bank, awards and winning. In real games, where you build, how you trade and which cards you play are all up to you.",
    "isle.tut.base.done.task": "Go back home and invite friends to a game.",
    "isle.tut.base.done.tip":
      "Road Building, Year of Plenty, Monopoly and the other cards are explained in the development card chapter of the rulebook. This tutorial practices the Knight and Victory Point, not every card.",
    "isle.tut.base.done.result": "Basic tutorial complete.",

    // 5–6 player tutorial
    "isle.tut.paired.ch1": "01 Paired turns",
    "isle.tut.paired.ch2": "02 Your extra turn",
    "isle.tut.paired.ch3": "03 Cards and winning",
    "isle.tut.paired.intro.title": "5–6 players: paired turns and extra turns",
    "isle.tut.paired.intro.body":
      "You're at a six-player table: setup is done and the main player has already rolled. The map grows to 30 hexes with 2 deserts, but there's still 1 robber. There are 24 cards of each resource and 34 development cards. Building costs, the discard limit and winning at 10 points stay the same.",
    "isle.tut.paired.intro.task":
      "First, look at the Ⅰ / Ⅱ markers above the board. You're the main player, and Star takes the extra turn.",
    "isle.tut.paired.intro.tip":
      "This tutorial covers only the differences. It doesn't repeat basic building, rolling or every development card.",
    "isle.tut.paired.intro.preparation":
      "All six players have placed their starting buildings, and this roll's production is done. Tutorial hands and dice are fixed.",
    "isle.tut.paired.handoff.title": "When you finish, the 3rd player after you acts first",
    "isle.tut.paired.handoff.body":
      "After your main turn, the player 3 seats after you, Star, goes next: You → Breeze → Pine → Star. The main turn hasn't passed to Breeze yet.",
    "isle.tut.paired.handoff.task":
      'Click "End turn" and watch the Ⅱ marker light up. Star doesn\'t roll again.',
    "isle.tut.paired.handoff.tip":
      "Six players don't build at the same time. Only the player whose marker is lit can act.",
    "isle.tut.paired.handoff.result":
      "Star is taking the extra turn now. They don't roll, and nothing is produced again.",
    "isle.tut.paired.friendExtra.title": "Your friend trades, builds a road, then hands back",
    "isle.tut.paired.friendExtra.body":
      "Star trades with the bank or a harbor, builds a road, then ends the extra turn. The main marker passes from you to Breeze, and the extra marker passes from Star to Wheat.",
    "isle.tut.paired.friendExtra.task":
      "Watch Star trade and build a road; then Breeze moves on to rolling.",
    "isle.tut.paired.friendExtra.tip":
      "On an extra turn you may make maritime trades, build, buy development cards and play 1 older development card. You can't trade with other players.",
    "isle.tut.paired.friendExtra.result":
      "Breeze takes the main turn and needs to roll; their paired player is now Wheat.",
    "isle.tut.paired.yourExtra.title": "This time you get the Ⅱ marker",
    "isle.tut.paired.yourExtra.body":
      "We jump ahead to the end of Star's main turn. The player 3 seats after Star is you, so when Star ends, your extra turn starts right away. The screen is exactly the same as in a real game.",
    "isle.tut.paired.yourExtra.task":
      "Watch Star end their turn, and notice the prompt that it's your move. In timed games you get a full turn's worth of time.",
    "isle.tut.paired.yourExtra.tip":
      "You don't roll this time and can't make offers to friends, but you don't have to wait for your main turn to build.",
    "isle.tut.paired.yourExtra.preparation":
      "Jumped ahead to the end of Star's main turn. You have the resources to trade and buy a card.",
    "isle.tut.paired.yourExtra.result":
      "It's your extra turn. The dice area clearly shows there's no roll.",
    "isle.tut.paired.maritime.title": "Trading with friends pauses, maritime trade goes on",
    "isle.tut.paired.maritime.body":
      "Open the real trade window: the tab for trading with players is still shown, but you can't use it now. The bank and any harbors you own work at their normal rates.",
    "isle.tut.paired.maritime.task": 'Click "Trade", trade {rate} Lumber for 1 Ore and confirm.',
    "isle.tut.paired.maritime.tip":
      "Other players can't make you offers during your extra turn either, so there's no getting around the limit by having them start the trade.",
    "isle.tut.paired.maritime.result":
      "Trade done. The limit only applies to trades between players.",
    "isle.tut.paired.buyDev.title": "You can buy development cards on an extra turn",
    "isle.tut.paired.buyDev.body":
      "Pay the usual cost for a development card. The tutorial gives you a Knight; it still counts as new during this extra turn, so you can't play it right away.",
    "isle.tut.paired.buyDev.task":
      "Buy a development card, look at the Knight, then check your hand.",
    "isle.tut.paired.buyDev.tip":
      "Main turns and extra turns count separately for playing cards: a card bought now can be played on your next main turn.",
    "isle.tut.paired.buyDev.preparation":
      "Tutorial deck order: the next card is a Knight. Everything else stays as it was.",
    "isle.tut.paired.buyDev.result":
      "You have the Knight but can't play it yet. You can use it on your next main turn.",
    "isle.tut.paired.whoNext.title": "Your extra turn is over. Who rolls next?",
    "isle.tut.paired.whoNext.body":
      "Wheat, the player after Star. Extra turns don't change the main turn order. After Wheat and Tide finish their paired turns, the main marker comes to you.",
    "isle.tut.paired.whoNext.task":
      'Click "End extra turn" and watch two paired turns go by until your main turn starts.',
    "isle.tut.paired.whoNext.tip":
      "The main order is always: You → Breeze → Pine → Star → Wheat → Tide. Extra turns just slot in between neighboring main turns.",
    "isle.tut.paired.whoNext.result":
      "You have the main marker. You can play the Knight you just bought, then roll as usual.",
    "isle.tut.paired.playKnight.title": "A new card is ready once your main turn comes",
    "isle.tut.paired.playKnight.body":
      "You bought this Knight on your extra turn, and now it's your next main turn, so you can play it. It works the other way too: a card bought on a main turn can be played on your next extra turn.",
    "isle.tut.paired.playKnight.task":
      'Open your "Development cards", choose the Knight and confirm.',
    "isle.tut.paired.playKnight.tip":
      "You may play at most 1 development card on each main turn and each extra turn. A card bought during the same turn still can't be played right away.",
    "isle.tut.paired.playKnight.result":
      "Knight played. Main turns and extra turns are counted separately for playing cards.",
    "isle.tut.paired.robber.title": "Card effects are unchanged, and you still roll",
    "isle.tut.paired.robber.body":
      "This time, move the robber to a hex with no opponent buildings. After the Knight resolves, you're back at the roll step of your main turn, exactly as in the base game.",
    "isle.tut.paired.robber.task":
      'Click the circled hex to finish the Knight, and check that "Roll dice" appears again at the top right.',
    "isle.tut.paired.robber.tip":
      "If you play a Knight on an extra turn, you return to the extra turn afterward; you don't get an extra roll.",
    "isle.tut.paired.robber.result":
      "Back at the roll step of a normal main turn. Card effects match the base game; only the timing changes.",
    "isle.tut.paired.win.title": "Reach 10 points on an extra turn and win at once",
    "isle.tut.paired.win.body":
      "We jump to a tutorial position near the end: you have 4 cities and 1 settlement, 9 points in total. It's your extra turn, and the next card is a Victory Point.",
    "isle.tut.paired.win.task":
      "Buy a development card to go from 9 to 10 points and win the game.",
    "isle.tut.paired.win.tip":
      "You don't need to wait for your main turn. If the main player reaches 10 first, the game also ends right away and the paired player doesn't act.",
    "isle.tut.paired.win.preparation":
      "Tutorial endgame: your buildings are set to 9 points, you have the cost of a card, and the next card is a Victory Point.",
    "isle.tut.paired.win.result":
      "You scored your 10th point on an extra turn, and the game ends immediately.",
    "isle.tut.paired.done.title": "Extension rules done. Invite more friends",
    "isle.tut.paired.done.body":
      "5 and 6 players use the same 30-hex map, resources and decks. With 5 players you still count 3 seats around the table: A → D, B → E, C → A, D → B, E → C. Starting buildings still go in order and then in reverse, and a random setup adds no neutral settlements for an empty sixth seat.",
    "isle.tut.paired.done.task":
      "Remember three differences: the paired player acts after each main turn; extra turns have no roll and no trading with players; cards and wins can both happen on extra turns.",
    "isle.tut.paired.done.tip":
      'The table always shows both players\' roles and the next main player. For details, see "5–6 Player Extension" in the rulebook.',
    "isle.tut.paired.done.result": "Extension tutorial complete.",

    // Seafarers guide
    "isle.tut.sea.tip":
      "Tutorial dice, card order and some positions are fixed. All options stay visible, but this step only accepts the circled goal; in real games you choose freely.",
    "isle.tut.sea.result": 'Step complete. Click the circled "Next step" to keep practicing.',
    "isle.tut.sea.ch1": "01 Setting sail",
    "isle.tut.sea.ch2": "02 Routes and landings",
    "isle.tut.sea.ch3": "03 Gold and the pirate",
    "isle.tut.sea.ch4": "04 Three new maps",
    "isle.tut.sea.ch5": "05 Before you play",
    "isle.tut.sea.intro.title": "Seafarers: set sail from a coastal settlement",
    "isle.tut.sea.intro.body":
      "This time Breeze and Pine help you practice the rules beyond base Catan. The first part is in Heading for New Shores; later you'll switch to separate practice for The Four Islands, The Fog Islands and Through the Desert.",
    "isle.tut.sea.intro.task":
      "First look at the scenario bar: this scenario is won at 14 points, and your first settlement on a new island earns 2 extra points.",
    "isle.tut.sea.coast.title": "Choose a coastal settlement on the main island",
    "isle.tut.sea.coast.body":
      "In Heading for New Shores you start only on the main island. A settlement by the sea lets you build ships from there. All legal intersections stay available.",
    "isle.tut.sea.coast.task":
      "Click the circled intersection, then preview and confirm the settlement.",
    "isle.tut.sea.setupShip.title": "In setup, choose a road or a ship",
    "isle.tut.sea.setupShip.body":
      "Both options are there. This time take a free ship, so your route sets out right from your settlement.",
    "isle.tut.sea.setupShip.task": 'Click "Ship", then the circled edge, and confirm.',
    "isle.tut.sea.friendsSetup.title": "Your friends plan their routes too",
    "isle.tut.sea.friendsSetup.body":
      "It's still in order, then in reverse. Watch Breeze's and Pine's coastal buildings and their ships in each player's color. The big sailing ships at harbors are trade markers, not player ships.",
    "isle.tut.sea.friendsSetup.task": "Watch your two friends finish setup.",
    "isle.tut.sea.second.title": "Finish your second pair and collect starting resources",
    "isle.tut.sea.second.body":
      "Your second settlement collects resources as usual; ships give none. Ships and roads can't connect directly: one of your buildings must sit between them.",
    "isle.tut.sea.second.task": "Confirm the settlement, then choose Ship and confirm.",
    "isle.tut.sea.paidShip.title": "Pay to extend your route",
    "isle.tut.sea.paidShip.body":
      "A ship costs 1 Lumber + 1 Wool, which is different from a road. A ship you just built can't move this turn.",
    "isle.tut.sea.paidShip.task":
      'Click "Ship" in the build bar, then the circled edge, and confirm the cost.',
    "isle.tut.sea.paidShip.preparation":
      "Jumped ahead to your action phase with plenty of resources for sailing practice; the bank is adjusted to match.",
    "isle.tut.sea.friendsRoll.title": "Friends roll, and turns at sea go in the usual order",
    "isle.tut.sea.friendsRoll.body":
      "Players don't all build ships at once. After you end your turn, Breeze and Pine each roll and play, then it's your turn again.",
    "isle.tut.sea.friendsRoll.task": "End your turn and watch your friends' dice and production.",
    "isle.tut.sea.moveShip.title": "Move an older ship for free",
    "isle.tut.sea.moveShip.body":
      "This ship has been in place for a full round and sits at the open end of a route. You may move at most one ship per turn; you don't rearrange the whole route.",
    "isle.tut.sea.moveShip.task":
      'Click "Move ship", click the circled old spot and then the new spot, and confirm.',
    "isle.tut.sea.goldRoute.title": "Extend your route to the gold island",
    "isle.tut.sea.goldRoute.body":
      "Bring your route to the shore of the island with the gold field. Each ship is paid for as usual, and the circle moves ahead as the route grows.",
    "isle.tut.sea.goldRoute.task":
      "Build ships one at a time until you reach the island. Each time, choose Ship first, then preview and confirm.",
    "isle.tut.sea.landing.title": "First landing: a settlement plus a bonus",
    "isle.tut.sea.landing.body":
      "Build a settlement on this new island for the usual 1 point plus 2 extra points. The bonus isn't only for the first player at the table to land.",
    "isle.tut.sea.landing.task": 'Choose "Settlement" and confirm the landing at the circle.',
    "isle.tut.sea.goldCity.title": "A closed route, and a gold field city picks two",
    "isle.tut.sea.goldCity.body":
      "Once it links two of your buildings, this route is closed and its ships can't be moved. Upgrade the settlement by the gold field and watch it produce double later.",
    "isle.tut.sea.goldCity.task": 'Choose "City" and upgrade the settlement by the gold field.',
    "isle.tut.sea.friendGold.title": "A friend rolls the gold field, and you collect too",
    "isle.tut.sea.friendGold.body":
      "Breeze rolls the gold field's number. Regular resources are handed out first, then each player owed gold picks resources. You don't wait for your own turn.",
    "isle.tut.sea.friendGold.task":
      "Watch the dice and production, then pick resources in the pop-up.",
    "isle.tut.sea.friendGold.preparation":
      "It's now Breeze's roll, fixed at the gold field's number.",
    "isle.tut.sea.goldChoice.title": "Pick your gold field resources",
    "isle.tut.sea.goldChoice.body":
      "This city is owed 2 cards. They can be the same or different; the choices show the bank's stock and your current hand.",
    "isle.tut.sea.goldChoice.task": "Pick any 2 resources in total and collect them.",
    "isle.tut.sea.seven.title": "A 7: discard first, then choose robber or pirate",
    "isle.tut.sea.seven.body":
      "Seafarers still makes players with more than 7 cards discard half. You and Breeze each have 8, so each of you discards 4. Discards come before any piece moves.",
    "isle.tut.sea.seven.task": "Roll, then use the real discard window.",
    "isle.tut.sea.seven.preparation":
      "You and Breeze each start with 8 cards, and the roll is fixed at 7.",
    "isle.tut.sea.discards.title": "Both of you discard",
    "isle.tut.sea.discards.body":
      "You choose your own 4 cards; then Breeze submits their discards automatically.",
    "isle.tut.sea.discards.task": "Select 4 cards and confirm, then watch Breeze discard.",
    "isle.tut.sea.pirate.title": "Choose the pirate this time",
    "isle.tut.sea.pirate.body":
      "The pirate blocks the ships along its sea hex and can steal from one of their owners. Only ships count here; a coastal settlement alone doesn't make someone a target.",
    "isle.tut.sea.pirate.task": 'Click "Move pirate", then the circled sea hex.',
    "isle.tut.sea.steal.title": "Take a random card from a ship owner",
    "isle.tut.sea.steal.body":
      "Breeze has a ship along this sea hex, so you can choose them. Only the two players involved know which resource was stolen.",
    "isle.tut.sea.steal.task": "Choose Breeze to steal.",
    "isle.tut.sea.roadCard.title": "Road Building can build ships too",
    "isle.tut.sea.roadCard.body":
      "This older Road Building card places two free pieces, and you can mix roads and ships. The cost bar is still there, but the card pays this time.",
    "isle.tut.sea.roadCard.task": "Open your development cards, choose Road Building and play it.",
    "isle.tut.sea.roadCard.preparation":
      "You get an older Road Building card, and your hand is emptied to show the free building.",
    "isle.tut.sea.roadShip.title": "One free road and one free ship",
    "isle.tut.sea.roadShip.body":
      "The card places both pieces back to back: you can't pay for a settlement in between. Switching between roads and ships still needs one of your buildings.",
    "isle.tut.sea.roadShip.task": "Choose Road and confirm, then switch to Ship and confirm.",
    "isle.tut.sea.islands.title": "The Four Islands: which islands are home?",
    "isle.tut.sea.islands.body":
      "The island with your starting settlements is your home, and only your first settlement on another island earns the 2-point bonus. Your friends' homes may differ from yours. 3–4 players use four islands; 5–6 players use six.",
    "isle.tut.sea.islands.task":
      "Look at where you and your friends started, and at the 13-point goal.",
    "isle.tut.sea.islands.preparation":
      "Switched to separate practice for The Four Islands, with starting buildings placed.",
    "isle.tut.sea.leaveHome.title": "Leave home and develop another island",
    "isle.tut.sea.leaveHome.body":
      "A new island doesn't have to be empty. As long as it isn't your home and you haven't settled there before, you get the first-settlement bonus.",
    "isle.tut.sea.leaveHome.task": "Build ships along the circles to reach another island.",
    "isle.tut.sea.islandBonus.title": "Claim the island bonus",
    "isle.tut.sea.islandBonus.body":
      "Each island gives you the first-settlement bonus only once; a second settlement there doesn't earn another 2 points.",
    "isle.tut.sea.islandBonus.task": "Build the new settlement at the circle and watch your score.",
    "isle.tut.sea.fogLand.title": "Fog: you don't know what's next",
    "isle.tut.sea.fogLand.body":
      "This map has truly unknown areas. Discovering land gives you 1 matching resource, and a gold field lets you choose. Real games use a random stack; this time we show land first.",
    "isle.tut.sea.fogLand.task":
      "Build ships along the circles and watch the fog lift and your resources change.",
    "isle.tut.sea.fogLand.preparation":
      "Switched to fog practice. The first tile you discover is fixed as a brick hex.",
    "isle.tut.sea.fogSea.title": "You might find sea, too",
    "isle.tut.sea.fogSea.body":
      "Sea has no number and gives no resources, so not every discovery pays off. The Fog Islands has no island bonus; the goal is 12 points.",
    "isle.tut.sea.fogSea.task": "Keep building ships and watch this one reveal sea.",
    "isle.tut.sea.fogSea.preparation":
      "The next tile you discover is fixed as sea; the rest of the order is unchanged.",
    "isle.tut.sea.desert.title": "Through the Desert: expand by land or by sea",
    "isle.tut.sea.desert.body":
      "The area across the desert counts as new too, and your first settlement there earns 2 points. Roads can cross the desert, but ships can't be built between two land hexes. You can also sail around.",
    "isle.tut.sea.desert.task":
      "Build a road at the circle, and compare where the Ship button lets you build.",
    "isle.tut.sea.desert.preparation":
      "Switched to separate practice for Through the Desert, with starting buildings placed and resources topped up.",
    "isle.tut.sea.done.title": "Four scenarios, each its own game",
    "isle.tut.sea.done.body":
      "Heading for New Shores: 14 points. The Four Islands: 13. The Fog Islands: 12. Through the Desert: 14. You must reach the goal on your own turn; with 5–6 players you can win on a main turn or an extra turn.",
    "isle.tut.sea.done.task":
      "When you're done, create a room, choose Seafarers and a scenario, and invite friends.",

    // Seafarers scenario guide
    "isle.tut.adv.tip":
      "This part practices only what's different in each scenario. The board, controls and rules engine are the same as in real games; tutorial positions and dice are preset.",
    "isle.tut.adv.result": 'Step complete. Click the circled "Next step".',
    "isle.tut.adv.ch6": "06 Gifts of the tribe",
    "isle.tut.adv.ch7": "07 Cloth trade",
    "isle.tut.adv.ch8": "08 Pirates and sieges",
    "isle.tut.adv.ch9": "09 The wonder race",
    "isle.tut.adv.ch10": "10 A random New World",
    "isle.tut.adv.tribes.title": "The Forgotten Tribe: rewards where your ships land",
    "isle.tut.adv.tribes.body":
      "The outer lands can't be settled. The three kinds of markers give 1 point, a face-down development card, or a harbor you can move. Next, practice the last leg of a voyage.",
    "isle.tut.adv.tribes.task":
      "Look at the medal, book and harbor markers around the edge of the map.",
    "isle.tut.adv.tribes.preparation":
      "Switched to The Forgotten Tribe, with a three-player setup done by the rules.",
    "isle.tut.adv.medal.title": "Sail to the medal's edge",
    "isle.tut.adv.medal.body":
      "Your ship has to land on the marked edge; being near the hex isn't enough. Each medal can be claimed once, and players who reach it later don't score again.",
    "isle.tut.adv.medal.task": "Choose Ship and confirm the circled segment.",
    "isle.tut.adv.medal.preparation":
      "A legal route to the reward is already built with resources from the bank; you finish the last segment.",
    "isle.tut.adv.devGift.title": "A development card from the tribe",
    "isle.tut.adv.devGift.body":
      "Only you can see this card. Even though you got it differently, a card like a Knight still waits until your next turn to be played; a Victory Point scores right away.",
    "isle.tut.adv.devGift.task":
      "Build the ship to collect it, look at the card, then close the window.",
    "isle.tut.adv.devGift.preparation":
      "Switched to a separate practice position near a development card reward.",
    "isle.tut.adv.portGift.title": "Collect a movable harbor",
    "isle.tut.adv.portGift.body":
      "Once you get the harbor, you must move it next to one of your coastal buildings right away if there's a legal spot. Only if there isn't can you hold on to it.",
    "isle.tut.adv.portGift.task": "Build the ship to collect the harbor.",
    "isle.tut.adv.portGift.preparation":
      "Switched to a position near a harbor reward, keeping your coastal starting buildings.",
    "isle.tut.adv.placePort.title": "Bring the harbor to your coast",
    "isle.tut.adv.placePort.body":
      "The new harbor must be at least one edge away from other harbors. Its trade rate applies as soon as it's placed, and then you go back to what you were doing.",
    "isle.tut.adv.placePort.task": "Click the circled coastal edge, then confirm the harbor.",
    "isle.tut.adv.cloth.title": "Cloth for Catan: place a third pair",
    "isle.tut.adv.cloth.body":
      "In this scenario your first two settlements give no starting resources. Now place a third pair, in order; only this settlement collects. The central villages can't be settled.",
    "isle.tut.adv.cloth.task": "Choose a spot for your third settlement, then add a ship or road.",
    "isle.tut.adv.cloth.preparation":
      "Switched to Cloth for Catan. Your friends have finished the first two rounds, and everyone still has zero resources.",
    "isle.tut.adv.third.title": "Collect starting resources from your third settlement",
    "isle.tut.adv.third.body":
      "All legal spots stay available; this time practice at the circled one. After you connect your route, your two friends place their third pairs.",
    "isle.tut.adv.third.task": "Confirm the settlement, then connect the route at the circle.",
    "isle.tut.adv.friends.title": "Your friends finish three rounds of setup",
    "isle.tut.adv.friends.body":
      "Breeze and Pine also get resources only from their third settlement. Each player has three settlements in all.",
    "isle.tut.adv.friends.task": "Watch your two friends place pieces and collect resources.",
    "isle.tut.adv.connect.title": "Reach a village and start the cloth trade",
    "isle.tut.adv.connect.body":
      "This line of ships runs from your building to a village. Connecting earns 1 cloth right away, the village's supply drops from 5 to 4, and the route is now closed.",
    "isle.tut.adv.connect.task": "Build the last ship and watch the supply and your cloth.",
    "isle.tut.adv.connect.preparation":
      "A legal route to the nearest village is already laid; only the last segment is missing.",
    "isle.tut.adv.clothRoll.title": "A friend rolls, and your village makes cloth",
    "isle.tut.adv.clothRoll.body":
      "Village numbers and hex numbers are resolved separately. With your second cloth, your cloth is worth 1 point. Cloth never goes into your resource hand.",
    "isle.tut.adv.clothRoll.task": "Watch Breeze's dice and your cloth count.",
    "isle.tut.adv.clothRoll.preparation":
      "It's Breeze's roll, fixed at the number of your connected village.",
    "isle.tut.adv.clothPirate.title": "With a trading partner, you can move the pirate",
    "isle.tut.adv.clothPirate.body":
      "You're trading with a village now, so you can move the pirate. Breeze has a ship at the target sea hex and holds one cloth.",
    "isle.tut.adv.clothPirate.task": "Switch to the pirate and click the circled sea hex.",
    "isle.tut.adv.clothPirate.preparation":
      "Set to just after a 7 with discards done. Breeze has one cloth from a village's supply and an adjacent ship.",
    "isle.tut.adv.stealCloth.title": "Steal cloth this time, not resources",
    "isle.tut.adv.stealCloth.body":
      "In Cloth for Catan you can steal either a resource or cloth. Stealing cloth doesn't reveal what resources the other player has.",
    "isle.tut.adv.stealCloth.task": 'Click "Breeze · Steal 1 cloth".',
    "isle.tut.adv.soldOut.title": "Five villages sold out: scoring after this turn",
    "isle.tut.adv.soldOut.body":
      "This is a separate way for the game to end, without anyone reaching 14 points. Total score is compared first, then cloth; your cloth points already show in the panel.",
    "isle.tut.adv.soldOut.task": "End your turn and see the score review, cloth included.",
    "isle.tut.adv.soldOut.preparation":
      "Jumped to a position where five villages have each sold all 5 cloth; the total supply is unchanged.",
    "isle.tut.adv.warship.title": "The Pirate Islands: upgrade a ship first",
    "isle.tut.adv.warship.body":
      "Here a Knight doesn't move the robber; it upgrades a regular ship near the main island to a warship. A fortress holds one of your settlement pieces; until you recapture it, it doesn't produce or score.",
    "isle.tut.adv.warship.task": "Open your development cards and play the older Knight.",
    "isle.tut.adv.warship.preparation":
      "Switched to The Pirate Islands with a three-player setup done, and one older Knight set aside from the deck for you.",
    "isle.tut.adv.fleet.title": "The fleet moves first, then production",
    "isle.tut.adv.fleet.body":
      "The lower of the two dice sets how far the pirate fleet moves and how strong it is. You already have three warships, so against a raid of strength 1 you get a resource of your choice.",
    "isle.tut.adv.fleet.task": "Watch Breeze roll and where the fleet ends up.",
    "isle.tut.adv.fleet.preparation":
      "A legal expedition route and three warships are preset, and the fleet's next move takes it next to your starting settlement.",
    "isle.tut.adv.fleetReward.title": "Choose your reward for beating the pirates first",
    "isle.tut.adv.fleetReward.body":
      "This reward comes before normal production; the roll of 3 pays out only after you collect it. You must choose even when it isn't your turn.",
    "isle.tut.adv.fleetReward.task": "Choose any one resource and collect it.",
    "isle.tut.adv.siegeLose.title": "A failed siege costs the ships at the end",
    "isle.tut.adv.siegeLose.body":
      "Your route already reaches your fortress. Ending your turn rolls one battle die automatically. Regular ships can extend the route but add no strength.",
    "isle.tut.adv.siegeLose.task":
      "End your turn and see the battle die and the two ships you lose.",
    "isle.tut.adv.siegeLose.preparation":
      "Separate siege practice: a full expedition route, zero warships, and the battle die fixed at 2.",
    "isle.tut.adv.siegeTie.title": "A tie still costs you a ship",
    "isle.tut.adv.siegeTie.body":
      "To beat a fortress, your strength must be strictly higher than the pirates'. A tie loses one ship, unlike defending against the fleet, where a tie costs nothing.",
    "isle.tut.adv.siegeTie.task": "End your turn and compare your two warships with the roll of 2.",
    "isle.tut.adv.siegeTie.preparation": "The same legal route is set up again with two warships.",
    "isle.tut.adv.siegeWin.title": "More warships take down one layer of defense",
    "isle.tut.adv.siegeWin.body":
      "This time you have more warships than the battle die shows. A fortress has three layers, so it takes three successful attacks, and each attack ends your turn.",
    "isle.tut.adv.siegeWin.task": "End your turn and watch the fortress lose one layer of defense.",
    "isle.tut.adv.siegeWin.preparation":
      "The full route is reset again, with enough warships preset.",
    "isle.tut.adv.claim.title": "Meet the requirement, then claim a wonder of your own",
    "isle.tut.adv.claim.body":
      "You have two cities, which meets the Grand Theater's requirement. Claiming costs nothing, but each player can claim only one wonder, and nobody else can claim it afterward.",
    "isle.tut.adv.claim.task": 'On the Grand Theater card below the board, click "Claim wonder".',
    "isle.tut.adv.claim.preparation":
      "Switched to The Wonders of Catan with two of your own cities and the resources for all four levels; the bank is adjusted to match.",
    "isle.tut.adv.level1.title": "Every level costs the same five cards",
    "isle.tut.adv.level1.body":
      "Each level of the Grand Theater costs 1 Brick, 1 Lumber and 3 Wool. Building progress doesn't add Victory Points; it opens a different way to win.",
    "isle.tut.adv.level1.task": 'On the Grand Theater card, click "Build level 1".',
    "isle.tut.adv.moreLevels.title": "Keep building on the same turn",
    "isle.tut.adv.moreLevels.body":
      "With enough resources you can build several levels in one turn; you don't wait a turn per level.",
    "isle.tut.adv.moreLevels.task":
      "Build levels 2 and 3, and watch your hand and the four-step progress bar.",
    "isle.tut.adv.level4.title": "Finish level 4 and win, even under 10 points",
    "isle.tut.adv.level4.body":
      "Completing the wonder wins the game. The other way to win is at least 10 points with strictly more wonder progress than everyone else; 10 points with less progress doesn't win.",
    "isle.tut.adv.level4.task": "Build level 4 and see the result.",
    "isle.tut.adv.world.title": "The New World: take turns placing harbors",
    "isle.tut.adv.world.body":
      "Land, sea and numbers are generated at random. Each time a random harbor is drawn, the current player chooses a spot on the coast. Starting settlements come only after all harbors are placed.",
    "isle.tut.adv.world.task": "Check the harbor type, click the circled coast and confirm.",
    "isle.tut.adv.world.preparation":
      "Switched to a random New World with a fixed seed for practice; online games are random every time.",
    "isle.tut.adv.ports.title": "Your friends choose too, until all harbors are placed",
    "isle.tut.adv.ports.body":
      "Breeze, Pine and you take turns, and harbors can't be right next to each other. On your turn every legal coast is still available; this time practice at the circle.",
    "isle.tut.adv.ports.task":
      "On your turn, choose the circled coast and confirm; otherwise watch your friends.",
    "isle.tut.adv.home.title": "Harbors placed: choose your home island",
    "isle.tut.adv.home.body":
      "Now the usual two rounds of setup begin. The island with your starting settlements is your home, and your first settlement on each other island earns 1 extra point.",
    "isle.tut.adv.home.task": "Choose the circled settlement spot and confirm.",
    "isle.tut.adv.done.title": "Nine scenarios, still one per game",
    "isle.tut.adv.done.body":
      "You can go back to any chapter to practice a special mechanic. When you create a room online, choose the scenario and player count; everyone plays the same map and victory conditions.",
    "isle.tut.adv.done.task": "Practice complete. Go back home and create a room.",

    // Seafarers lessons
    "isle.tut.lesson.basics.title": "Sailing basics",
    "isle.tut.lesson.basics.summary":
      "You already know base Catan. This adds just ships, gold fields and the pirate.",
    "isle.tut.lesson.basics.h1": "how to build and move ships",
    "isle.tut.lesson.basics.h2": "gold fields that let you choose resources, and the pirate",
    "isle.tut.lesson.basics.h3": "Road Building can build ships too",
    "isle.tut.lesson.basics.goal": "Just learn the new sailing moves; no need to finish a game",
    "isle.tut.lesson.shores.title": "Heading for New Shores",
    "isle.tut.lesson.shores.summary":
      "Sail from the main island and build your first settlement on a new one.",
    "isle.tut.lesson.shores.h1": "everyone starts on the main island",
    "isle.tut.lesson.shores.h2": "your first settlement on each new island earns 2 extra points",
    "isle.tut.lesson.shores.h3": "the goal is 14 points",
    "isle.tut.lesson.shores.goal": "Reach 14 points on your own turn",
    "isle.tut.lesson.islands.title": "The Four Islands",
    "isle.tut.lesson.islands.summary": "Know your home island, then expand to the others.",
    "isle.tut.lesson.islands.h1": "the island where you start is your home",
    "isle.tut.lesson.islands.h2": "your first settlement on each other island earns 2 extra points",
    "isle.tut.lesson.islands.h3": "the goal is 13 points",
    "isle.tut.lesson.islands.goal": "Reach 13 points on your own turn",
    "isle.tut.lesson.fog.title": "The Fog Islands",
    "isle.tut.lesson.fog.summary": "Explore unknown waters and reveal the map as you sail.",
    "isle.tut.lesson.fog.h1": "the fog lifts as your routes grow",
    "isle.tut.lesson.fog.h2": "discovering land gives 1 resource, not a Victory Point",
    "isle.tut.lesson.fog.h3": "the goal is 12 points, with no island bonus",
    "isle.tut.lesson.fog.goal": "Reach 12 points on your own turn",
    "isle.tut.lesson.desert.title": "Through the Desert",
    "isle.tut.lesson.desert.summary": "Treat the land across the desert as a new area to develop.",
    "isle.tut.lesson.desert.h1": "roads can cross the desert",
    "isle.tut.lesson.desert.h2": "your first settlement in a new area earns 2 extra points",
    "isle.tut.lesson.desert.h3": "you can also sail around; the goal is 14 points",
    "isle.tut.lesson.desert.goal": "Reach 14 points on your own turn",
    "isle.tut.lesson.tribes.title": "The Forgotten Tribe",
    "isle.tut.lesson.tribes.summary": "Bring a ship to the edge with a gift to claim it once.",
    "isle.tut.lesson.tribes.h1": "the tribe's outer lands can't be settled",
    "isle.tut.lesson.tribes.h2": "gifts are points, development cards or harbors",
    "isle.tut.lesson.tribes.h3": "harbors move to your own coast; the goal is 13 points",
    "isle.tut.lesson.tribes.goal": "Reach 13 points on your own turn",
    "isle.tut.lesson.cloth.title": "Cloth for Catan",
    "isle.tut.lesson.cloth.summary": "Connect villages by ship and turn cloth into points.",
    "isle.tut.lesson.cloth.h1":
      "you place three pairs in setup, and only the third settlement gives resources",
    "isle.tut.lesson.cloth.h2": "connected villages give cloth, and every 2 cloth is worth 1 point",
    "isle.tut.lesson.cloth.h3": "win at 14 points, or score when five villages sell out",
    "isle.tut.lesson.cloth.goal":
      "Reach 14 points, or when five villages sell out, compare scores and cloth at the end of that turn",
    "isle.tut.lesson.pirates.title": "The Pirate Islands",
    "isle.tut.lesson.pirates.summary":
      "Upgrade ships to warships and sail out to recapture your fortress.",
    "isle.tut.lesson.pirates.h1": "Knights upgrade ships to warships instead",
    "isle.tut.lesson.pirates.h2": "the fleet's strength is the lower of the two dice",
    "isle.tut.lesson.pirates.h3": "reach 10 points and recapture your fortress",
    "isle.tut.lesson.pirates.goal":
      "Reach 10 points on your own turn, with your fortress recaptured",
    "isle.tut.lesson.wonders.title": "The Wonders of Catan",
    "isle.tut.lesson.wonders.summary": "Choose a wonder and pour resources into its four levels.",
    "isle.tut.lesson.wonders.h1": "meet a requirement to claim a wonder of your own",
    "isle.tut.lesson.wonders.h2": "with enough resources you can build several levels in one turn",
    "isle.tut.lesson.wonders.h3":
      "win with all four levels, or with 10 points and strictly the most wonder progress",
    "isle.tut.lesson.wonders.goal":
      "Finish all four levels of your wonder, or reach 10 points with strictly more wonder progress than everyone",
    "isle.tut.lesson.world.title": "The New World",
    "isle.tut.lesson.world.summary":
      "Place harbors on a random map first, then set up as in the base game.",
    "isle.tut.lesson.world.h1": "land, sea and numbers are new every game",
    "isle.tut.lesson.world.h2": "players take turns placing harbors before setup",
    "isle.tut.lesson.world.h3":
      "your first settlement on each new island earns 1 extra point; the goal is 12 points",
    "isle.tut.lesson.world.goal": "Reach 12 points on your own turn",
    "isle.tut.lesson.tip":
      "Production, trading and building work as you already know. This lesson's positions and dice are preset; in real games every choice is yours.",
    "isle.tut.lesson.result": "Step complete. Go on to the next step of this scenario.",
    "isle.tut.lesson.prepared":
      "The practice position for this step is ready, so you can focus on the new move.",
    "isle.tut.lesson.introChapter": "00 What this lesson covers",
    "isle.tut.lesson.introTitle": "{title}: what's different this game",
    "isle.tut.lesson.introRest":
      "All other base Catan rules apply, and you don't need to finish any other scenario first.",
    "isle.tut.lesson.introTip": "This lesson covers: {list}.",
    "isle.tut.lesson.introResult": "Start this lesson whenever you're ready.",
    "isle.tut.lesson.listSep": "; ",
    "isle.tut.lesson.except.cloth": "Longest Trade Route isn't awarded in this scenario.",
    "isle.tut.lesson.except.pirates":
      "There's no robber, and neither Longest Trade Route nor Largest Army is awarded; Knights upgrade ships to warships instead.",
    "isle.tut.lesson.except.wonders": "The pirate isn't used in this scenario.",
    "isle.tut.lesson.outroChapter": "{n} Lesson complete",
    "isle.tut.lesson.outroBasics": "{title}: complete",
    "isle.tut.lesson.outroScenario": "{title}: practice complete",
    "isle.tut.lesson.outroBody": "Just remember what's different in this game: {list}.",
    "isle.tut.lesson.outroTipBasics":
      "These are the everyday sailing moves. For the special rules of Cloth for Catan, The Pirate Islands and The Wonders of Catan, see each scenario's short tutorial.",
    "isle.tut.lesson.outroTip":
      "Each game uses one scenario, and the special rules you just learned apply only to it. You can look at the other scenarios later.",
    "isle.tut.lesson.outroResult": "Lesson complete.",
    "isle.tut.lesson.b.ch1": "01 Building ships",
    "isle.tut.lesson.b.ship":
      "A ship costs 1 Lumber and 1 Wool. Where ships and roads meet, one of your settlements or cities must sit between them.",
    "isle.tut.lesson.b.ch2": "02 Moving ships",
    "isle.tut.lesson.b.move":
      "Each turn you may move one older ship for free, only from the open end of a route. Ships built this turn and ships on closed routes can't move.",
    "isle.tut.lesson.b.ch3": "03 Gold fields",
    "isle.tut.lesson.b.goldFriend":
      "A gold field doesn't produce gold; it lets you choose regular resources. A settlement takes 1 and a city takes 2, even when someone else rolls.",
    "isle.tut.lesson.b.goldChoice":
      "This city takes 2 cards, the same or different. You can only choose what the bank has in stock.",
    "isle.tut.lesson.b.ch4": "04 The pirate",
    "isle.tut.lesson.b.pirate":
      "On a 7, discards still come first. When you'd move the robber, you can move the pirate instead. The pirate blocks adjacent ships and steals from their owners.",
    "isle.tut.lesson.b.steal":
      "Breeze has a ship along this sea hex, so you can choose them. A coastal settlement without an adjacent ship isn't a pirate target.",
    "isle.tut.lesson.b.piratePrep":
      "Breeze has built a ship into open water by the rules, with resources from the bank. Discards are done; now practice moving the pirate.",
    "isle.tut.lesson.b.ch5": "05 Road Building",
    "isle.tut.lesson.b.roadCard":
      "Road Building still places two free pieces, and now they can be roads, ships, or one of each.",
    "isle.tut.lesson.b.roadShip":
      "Place a road first, then a ship. You can't build anything else in between, and roads and ships still connect only through your own building.",
    "isle.tut.lesson.shores.ch": "01 Landing on a new island",
    "isle.tut.lesson.shores.route":
      "Everyone starts on the main island. One more ship and your route reaches the new island's shore.",
    "isle.tut.lesson.shores.prep":
      "The route so far is built by the rules and your resources are ready; just practice the last ship and the new settlement.",
    "isle.tut.lesson.shores.landing":
      "The settlement scores 1 point as usual, plus 2 for your first settlement on this new island. Every player can earn their own first-landing bonus.",
    "isle.tut.lesson.islands.ch": "01 Leaving home",
    "isle.tut.lesson.islands.leave":
      "The island with your starting settlements is home. Any island that isn't your home earns the new island bonus, even if someone else already settled there.",
    "isle.tut.lesson.islands.bonus":
      "This settlement scores 1 point as usual, plus 2 for settling here first. Each island gives you the bonus only once.",
    "isle.tut.lesson.fog.ch": "01 Lifting the fog",
    "isle.tut.lesson.fog.land":
      "When a ship reaches the unknown, the terrain is revealed. This time it's a brick hex, so you get 1 Brick right away. Land gives resources, not points.",
    "isle.tut.lesson.fog.sea":
      "This time it's sea: no number and no resources. This scenario has no island bonus; just play toward the 12-point goal.",
    "isle.tut.lesson.desert.ch": "01 Crossing the desert",
    "isle.tut.lesson.desert.road.title": "Build your road across the desert",
    "isle.tut.lesson.desert.road.body":
      "Roads work just like in the base game. The desert produces nothing, but roads can cross it to reach the new area on the other side.",
    "isle.tut.lesson.desert.road.task": "Build the last road at the circle.",
    "isle.tut.lesson.desert.road.preparation":
      "The first stretch of road is built by the rules and resources are ready; just practice the last road and the settlement.",
    "isle.tut.lesson.desert.settle.title": "Settle the new area for 2 extra points",
    "isle.tut.lesson.desert.settle.body":
      "The settlement scores 1 point as usual. Your first settlement in this new area earns 2 extra points; you can't earn it twice in the same area.",
    "isle.tut.lesson.desert.settle.task":
      "Build a settlement at the circled intersection and check your score and the scenario bonus.",
    "isle.tut.lesson.scenarioChapter": "01 {name}",

    // What the tutorial asks for at each move
    "isle.tut.task.seaFriend": "{name} is taking their turn. Watch the board and resources change.",
    "isle.tut.task.seaRoll": 'Click "Roll dice" and watch the two dice and the production.',
    "isle.tut.task.seaEnd": 'Click "End turn" to let your friends play.',
    "isle.tut.task.seaShip":
      'Choose "Ship", click the circled edge, check the preview and confirm.',
    "isle.tut.task.seaRoad":
      'Choose "Road", click the circled edge, check the preview and confirm.',
    "isle.tut.task.pairedFriend": "{name} is taking their turn. {task}",
    "isle.tut.task.friend":
      "{name} is taking their turn. Watch the board, the card counts and the game log.",
    "isle.tut.task.setupSettlement":
      'All legal intersections are shown. This time click the circled one, check the preview, then click "Confirm build".',
    "isle.tut.task.settlement":
      'Click "Settlement" below, then the circled intersection on the board. Check the preview and confirm.',
    "isle.tut.task.setupRoad":
      "All adjacent roads are shown. Click the circled one, check the preview and confirm.",
    "isle.tut.task.road": 'Click "Road" below, then the circled edge. Check the cost and confirm.',
    "isle.tut.task.city":
      'Click "City" below, then the circled settlement. Check the preview and confirm.',
    "isle.tut.task.roll":
      'Click "Roll dice" at the top right of the table and watch the roll and everyone\'s harvest.',
    "isle.tut.task.end":
      'Click "End turn" at the top right of the table, and your friends will play next.',
    "isle.tut.task.accept":
      'Find Breeze\'s offer on the table and click the circled "Accept trade".',
    "isle.tut.task.offer":
      'Click "Trade" → "Trade with players": give 1 Lumber, ask for 1 Brick, then send the offer.',
    "isle.tut.task.bank":
      'Click "Trade" → "Trade with the bank": give Lumber, get Ore, and confirm the 2:1 trade.',
    "isle.tut.task.development":
      "Buy a development card from the build bar below, then look at the new card and add it to your hand.",
    "isle.tut.task.playDev":
      'Open "Development cards" to the right of your resources, choose the older Knight and confirm.',
    "isle.tut.task.robber":
      "All hexes the robber can move to are shown. This time click the circled hex to move it.",
    "isle.tut.task.steal": 'Choose "Breeze" below the board to take 1 random resource from them.',
    "isle.tut.task.discard":
      "In the discard window, choose any 4 resources and confirm. Breeze will discard next.",

    // What the friends say as they act
    "isle.tut.say.settlement": "I'll put my settlement here to collect a few different resources.",
    "isle.tut.say.setupRoad": "Adding a road so I can head inland.",
    "isle.tut.say.road": "One Lumber and one Brick to stretch my road a bit further.",
    "isle.tut.say.development":
      "I'm buying a development card. It's a secret for now; I'll think about using it next turn.",
    "isle.tut.say.accept": "One Lumber for one Brick? Deal!",
    "isle.tut.say.discard": "I'm over seven cards too, so four go back to the bank.",
    "isle.tut.say.end": "That's my turn. Next player!",
    "isle.tut.say.chatReply": "Got it. Let's finish the circled step first.",

    // Tutorial chrome
    "isle.tut.ui.invite": "Invite friends to play",
    "isle.tut.ui.friendFailed": "Your friend's move didn't go through. Please restart this step.",
    "isle.tut.ui.finishGoal": "Finish the current goal first.",
    "isle.tut.ui.stepDoneToast": 'This step is done. Click "Next step" in the tutorial bar.',
    "isle.tut.ui.stepDoneTable":
      'This step is done. Close the pop-up, then click "Next step" in the tutorial bar.',
    "isle.tut.ui.aria": "Guided tutorial on the real table",
    "isle.tut.ui.paired": "5–6 player tutorial",
    "isle.tut.ui.base": "Beginner tutorial",
    "isle.tut.ui.pairedNote": "You know the base game · Only what changes with 5–6 players",
    "isle.tut.ui.seaBasicsNote": "You know the base game · Meet the new sailing rules",
    "isle.tut.ui.seaNote": "You know the base game · Just this scenario",
    "isle.tut.ui.baseNote": "Two practice friends · The real table",
    "isle.tut.ui.otherScenario": "Choose another scenario",
    "isle.tut.ui.saveExit": "Save and exit",
    "isle.tut.ui.chapters": "Tutorial chapters",
    "isle.tut.ui.resume": "Continue from step {n}",
    "isle.tut.ui.start": "Start practice",
    "isle.tut.ui.next": "Next step",
    "isle.tut.ui.watching": "Watching the table…",
    "isle.tut.ui.locate": "Show me where",
    "isle.tut.ui.seaDetails": "More details",
    "isle.tut.ui.details": "About this step and the rules",
    "isle.tut.ui.preset": "Includes tutorial presets",
    "isle.tut.ui.previous": "Previous",
    "isle.tut.ui.restart": "Restart step",

    // Seafarers lesson menu
    "isle.tut.menu.chooseScenario": "Choose a scenario",
    "isle.tut.menu.createRoom": 'Create a "{name}" room',
    "isle.tut.menu.back": "Back to Catan",
    "isle.tut.menu.eyebrow": "You know base Catan",
    "isle.tut.menu.title": "Where to this time?",
    "isle.tut.menu.lead":
      "Each game uses one scenario. Pick the one you want to play and learn only the rules it adds.",
    "isle.tut.menu.last": 'Back to "{title}"',
    "isle.tut.menu.basicsTitle": "First time at sea? Meet the ships",
    "isle.tut.menu.basicsBody":
      "Practice building and moving ships, gold fields and the pirate once each. Already know them? Pick a scenario.",
    "isle.tut.menu.basicsButton": "Sailing basics",
    "isle.tut.menu.grid": "Nine separate scenario tutorials",
    "isle.tut.menu.completed": "Practice complete",
    "isle.tut.menu.learnAria": "Learn {name}",
    "isle.tut.menu.again": "Practice again",
    "isle.tut.menu.learn": "Learn this scenario",
    "isle.tut.menu.note":
      "Going in order introduces new mechanics step by step, but you can pick any scenario. Each one saves its own progress, and when you finish you'll go to its room options.",
  },
);

export type IsleTutorialKey = keyof typeof isleTutorial.zh;

/** One tutorial string in the given language. */
export const tutorialText = (lang: Lang, key: IsleTutorialKey, params?: Params) =>
  translate(isleTutorial, lang, key, params);

/** The practice friends' names by seat: 你, 海风, 松林, 星野, 麦浪, 潮汐 in Chinese. */
export const practiceName = (lang: Lang, seat: number) =>
  tutorialText(lang, `isle.tut.name.${seat}` as IsleTutorialKey);

type GuideField = "title" | "body" | "task" | "tip" | "result" | "preparation";

/**
 * A scene's text, from the keys `<id>.title`, `<id>.body` and so on. Title, body
 * and task are required; the other fields are filled in only when their key exists.
 */
export function guideText(lang: Lang, id: string, params?: Params) {
  const get = (field: GuideField) => {
    const key = `${id}.${field}`;
    return key in isleTutorial.zh ? tutorialText(lang, key as IsleTutorialKey, params) : undefined;
  };
  const need = (field: GuideField) => {
    const text = get(field);
    if (text === undefined) throw Error(`Missing tutorial text: ${id}.${field}`);
    return text;
  };
  const tip = get("tip"),
    result = get("result"),
    preparation = get("preparation");
  return {
    title: need("title"),
    body: need("body"),
    task: need("task"),
    ...(tip !== undefined ? { tip } : {}),
    ...(result !== undefined ? { result } : {}),
    ...(preparation !== undefined ? { preparation } : {}),
  };
}
