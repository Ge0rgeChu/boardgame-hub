import { create, player, apply, type Game, type Action } from "./game";
export type LessonMove = { actor: number; action: Action; dice?: number[] };
export type Lesson = {
  title: string;
  chapter: string;
  text: string;
  tip: string;
  prepare: string;
  game: Game;
  moves: LessonMove[];
};
export function diceRng(values: number[] = [2, 3]) {
  let i = 0;
  return () => ((values[i++ % values.length] ?? 1) - 0.5) / 6;
}
function base() {
  const g = create("WORLD-DEMO", player("demo-you", "你"), 3, () => 0.4);
  g.players.push(player("demo-1", "小岚", 1), player("demo-2", "阿澈", 2));
  g.players.forEach((p) => (p.ready = true));
  g.phase = "roll";
  g.current = 0;
  return g;
}
const move = (
  type: string,
  extra: Partial<Action> = {},
  actor = 0,
  dice?: number[],
): LessonMove => ({ actor, action: { type, ...extra }, dice });
export function lessons(): Lesson[] {
  const result: Lesson[] = [];
  function add(
    title: string,
    chapter: string,
    text: string,
    tip: string,
    prepare: string,
    setup: (g: Game) => void,
    moves: LessonMove[],
  ) {
    const g = base();
    setup(g);
    result.push({ title, chapter, text, tip, prepare, game: g, moves });
  }
  add(
    "掷出你的第一步",
    "01 · 初到世界",
    "你和两位朋友各有 1500。先点击红圈中的“掷骰子”，观察两颗骰子与逐格移动。",
    "棋盘上所有地块都可以点击查看地契，右侧显示本回合要做的事。",
    "本步固定掷出 1 + 2，抵达圣托里尼。",
    () => {},
    [move("roll", {}, 0, [1, 2])],
  );
  add(
    "拥有第一张地契",
    "01 · 初到世界",
    "没有主人的地块，可以按标价购买。买下圣托里尼。",
    "现金减少 60，地产栏出现新地契，棋盘上会显示你的所有权。",
    "你已来到圣托里尼，等待购买。",
    (g) => {
      g.players[0].position = 3;
      g.phase = "buy";
    },
    [move("buy")],
  );
  add(
    "把棋桌交给朋友",
    "01 · 初到世界",
    "结束回合，然后观察小岚掷骰、买地，再轮到阿澈。",
    "对手的走格、支出和地产都是公开信息；每个人有独立的座位。",
    "你的回合结束；两位朋友各演示一次行动。",
    (g) => {
      g.phase = "manage";
      g.deeds[3].owner = 0;
    },
    [
      move("end"),
      move("roll", {}, 1, [2, 4]),
      move("buy", {}, 1),
      move("end", {}, 1),
      move("roll", {}, 2, [1, 4]),
      move("buy", {}, 2),
      move("end", {}, 2),
    ],
  );
  add(
    "不买，也要拍卖",
    "02 · 地产与拍卖",
    "决定不按原价购买时，地产会进入全桌拍卖。你也可以参与。",
    "拍卖从任意正整数开始，最高价领先；其他玩家都退出后成交。",
    "你在东京银座，选择交给银行拍卖。",
    (g) => {
      g.players[0].position = 14;
      g.phase = "buy";
    },
    [move("auction")],
  );
  add(
    "为地产报一个价",
    "02 · 地产与拍卖",
    "在出价框输入 10，再确认出价。观察另外两位朋友退出。",
    "一旦退出，本轮不能重新加入。出价不得超过手头现金。",
    "东京银座正在拍卖；教学使用 10 的首轮出价。",
    (g) => {
      g.phase = "auction";
      g.auction = { tile: 14, bid: 0, leader: null, passed: [] };
    },
    [move("bid", { bid: 10 }), move("pass", {}, 1), move("pass", {}, 2)],
  );
  add(
    "来到朋友的地产",
    "02 · 地产与拍卖",
    "落在别人未抵押的地产上会自动付租金。掷骰观察现金流向。",
    "地契列出了所有建筑等级的租金，集齐同色空地会让基础租金翻倍。",
    "阿澈拥有京都花见；你位于赫尔辛基，固定前进两格。",
    (g) => {
      g.players[0].position = 9;
      g.deeds[11].owner = 2;
    },
    [move("roll", {}, 0, [1, 1])],
  );
  add(
    "经过起点，领取 200",
    "02 · 地产与拍卖",
    "掷骰绕过启程广场，观察银行发放 200。",
    "被直接送入拘留所不算经过起点，不领取奖励。",
    "你在第 38 格，本次走三格。",
    (g) => {
      g.players[0].position = 38;
    },
    [move("roll", {}, 0, [1, 2])],
  );
  add(
    "集齐街区，建第一栋房",
    "03 · 建造与资金",
    "你拥有地中海的两块地。点击波西塔诺的地契，再建造一栋房屋。",
    "同一组必须均匀建造；任何一块仍抵押时整组不能建。",
    "两块地都归你、没有抵押；本步目标波西塔诺。",
    (g) => {
      g.phase = "manage";
      g.deeds[1].owner = 0;
      g.deeds[3].owner = 0;
    },
    [move("build", { tile: 1 })],
  );
  add(
    "均匀开发整组街区",
    "03 · 建造与资金",
    "波西塔诺已有一栋，下一栋要建在圣托里尼。",
    "两块地的建筑等级不能相差超过一层；卖房也要从最高层开始。",
    "波西塔诺一栋、圣托里尼零栋。",
    (g) => {
      g.phase = "manage";
      g.deeds[1] = { owner: 0, level: 1, mortgaged: false };
      g.deeds[3].owner = 0;
    },
    [move("build", { tile: 3 })],
  );
  add(
    "把四栋房升级成酒店",
    "03 · 建造与资金",
    "选择波西塔诺并升级酒店，四栋房屋会回到银行。",
    "酒店是第五层；银行共有 32 栋房屋、12 座酒店，售完就要等别人售回。",
    "整组地产均已有四栋房屋。",
    (g) => {
      g.phase = "manage";
      [1, 3].forEach((t) => (g.deeds[t] = { owner: 0, level: 4, mortgaged: false }));
    },
    [move("build", { tile: 1 })],
  );
  add(
    "卖房筹款",
    "03 · 建造与资金",
    "选择波西塔诺，售回一层建筑。",
    "房屋和酒店按原建筑成本的一半售回。酒店降为四栋需要银行有四栋房屋。",
    "波西塔诺两栋、圣托里尼一栋。",
    (g) => {
      g.phase = "manage";
      [1, 3].forEach((t) => (g.deeds[t] = { owner: 0, level: t === 1 ? 2 : 1, mortgaged: false }));
    },
    [move("sell", { tile: 1 })],
  );
  add(
    "抵押暂时不用的地产",
    "03 · 建造与资金",
    "抵押圣托里尼，立即得到 30。",
    "抵押期间不收租。抵押街区前，整组的建筑都必须售回。",
    "圣托里尼归你，整组没有建筑。",
    (g) => {
      g.phase = "manage";
      g.deeds[3].owner = 0;
    },
    [move("mortgage", { tile: 3 })],
  );
  add(
    "赎回地产恢复收租",
    "03 · 建造与资金",
    "赎回圣托里尼，支付本金 30 加 10% 利息，也就是 33。",
    "现金不足时不会自动贷款；只能抵押自己已有的地产。",
    "圣托里尼已抵押，你有足够现金。",
    (g) => {
      g.phase = "manage";
      g.deeds[3] = { owner: 0, level: 0, mortgaged: true };
    },
    [move("redeem", { tile: 3 })],
  );
  add(
    "谈一笔双赢的交易",
    "04 · 交易与奇遇",
    "打开交易，按教学预填的方案给小岚 100，换取圣托里尼。",
    "交易必须由对方接受，才能同时转移现金和资产。建有房屋的街区需先卖房。",
    "小岚拥有圣托里尼；交易对象和报价已预填。",
    (g) => {
      g.phase = "manage";
      g.deeds[3].owner = 1;
    },
    [
      move("offer", { to: 1, give: [], want: [3], cashGive: 100, cashWant: 0 }),
      move("accept", {}, 1),
    ],
  );
  add(
    "收到朋友的报价",
    "04 · 交易与奇遇",
    "小岚希望用 120 买下你的波西塔诺。阅读双方给出的内容，再接受。",
    "你也可以拒绝；正式游戏里不会替你自动接受交易。",
    "本步演示接受报价，报价由小岚发出。",
    (g) => {
      g.phase = "manage";
      g.deeds[1].owner = 0;
      g.offer = {
        id: "lesson-offer",
        from: 1,
        to: 0,
        give: [],
        want: [1],
        cashGive: 120,
        cashWant: 0,
        cardGive: [],
        cardWant: [],
      };
    },
    [move("accept", { id: "lesson-offer" })],
  );
  add(
    "翻开一张旅行奇遇",
    "04 · 交易与奇遇",
    "点击棋盘中央红圈中的旅行奇遇牌堆，或操作区的“翻开事件卡”，看见卡面、说明和到账动画。",
    "两种牌堆各 16 张。抽完执行后放回牌堆底；出狱卡留在手里。",
    "本次固定抽到投资分红，获得 50。",
    (g) => {
      g.phase = "card";
      g.draw = "chance";
      g.decks.chance = ["chance-7", ...g.decks.chance.filter((c) => c !== "chance-7")];
    },
    [move("draw")],
  );
  add(
    "卡片也会让你走格",
    "04 · 交易与奇遇",
    "这张卡让你后退三格；到达新的事件格后还要继续处理。",
    "不能只移动棋子就结束，新的落点仍需买地、交租或抽卡。",
    "你在第 36 格，奇遇卡固定为后退三格，会到城市来信。",
    (g) => {
      g.phase = "card";
      g.draw = "chance";
      g.players[0].position = 36;
      g.decks.chance = ["chance-9", ...g.decks.chance.filter((c) => c !== "chance-9")];
    },
    [move("draw"), move("draw")],
  );
  add(
    "铁路组成交通网络",
    "04 · 交易与奇遇",
    "落在小岚的车站上。她拥有两座铁路，租金为 50。",
    "拥有 1/2/3/4 座铁路，租金分别为 25/50/100/200。",
    "你位于税格，固定前进 11 格；小岚拥有两座车站。",
    (g) => {
      g.players[0].position = 4;
      [5, 15].forEach((t) => (g.deeds[t].owner = 1));
    },
    [move("roll", {}, 0, [5, 6])],
  );
  add(
    "公共事业看骰点",
    "04 · 交易与奇遇",
    "掷骰来到光能电站。小岚同时拥有电站和水务，租金是骰点总和的 10 倍。",
    "只有一家公共事业时为 4 倍；特定奇遇卡会要求重掷租金骰。",
    "从拘留所探访格前进两格，租金 20。",
    (g) => {
      g.players[0].position = 10;
      [12, 28].forEach((t) => (g.deeds[t].owner = 1));
    },
    [move("roll", {}, 0, [1, 1])],
  );
  add(
    "税金与免费休息",
    "04 · 交易与奇遇",
    "前进到所得税格，向银行支付 200。",
    "税款交银行；中央公园没有奖金，也没有费用。",
    "从起点固定前进四格。",
    () => {},
    [move("roll", {}, 0, [1, 3])],
  );
  add(
    "双骰带来额外行动",
    "05 · 拘留与风险",
    "这次是连续第三次双骰，将直接进入拘留所。",
    "普通双骰先处理落点，再继续掷骰；第三次双骰直接入狱。",
    "教学预设你此前已连续掷出两次双骰。",
    (g) => {
      g.doubles = 2;
      g.players[0].position = 20;
    },
    [move("roll", {}, 0, [3, 3])],
  );
  add(
    "支付保释金",
    "05 · 拘留与风险",
    "掷骰前可以支付 50，正常离开拘留所。",
    "拘留期间仍然可以收租、交易和建造。",
    "你处于拘留所，尚未掷骰。",
    (g) => {
      g.players[0].position = 10;
      g.players[0].jail = 1;
    },
    [move("bail")],
  );
  add(
    "保留的卡终于派上用场",
    "05 · 拘留与风险",
    "使用免费出狱卡，卡片将回到原牌堆底部。",
    "这张卡也可以放进玩家交易中。",
    "你在拘留所，持有一张城市来信出狱卡。",
    (g) => {
      g.players[0].position = 10;
      g.players[0].jail = 1;
      g.players[0].cards = ["chest-4"];
      g.decks.chest = g.decks.chest.filter((c) => c !== "chest-4");
    },
    [move("jail-card")],
  );
  add(
    "在拘留所尝试双骰",
    "05 · 拘留与风险",
    "双骰成功，按本次点数前进；这一次没有额外投掷。",
    "第三次仍失败时，必须付 50，然后按刚才的骰点走格。",
    "本步固定掷出 3 + 3。",
    (g) => {
      g.players[0].position = 10;
      g.players[0].jail = 2;
    },
    [move("roll", {}, 0, [3, 3])],
  );
  add(
    "第三次没掷出双骰",
    "05 · 拘留与风险",
    "再次失败，会支付 50 并按这次骰点移动。",
    "如果 50 也付不起，游戏会先进入筹款流程，偿清后再走格。",
    "本步是第三次尝试，固定掷出 2 + 3。",
    (g) => {
      g.players[0].position = 10;
      g.players[0].jail = 3;
    },
    [move("roll", {}, 0, [2, 3])],
  );
  add(
    "现金不足，先想办法",
    "06 · 偿债与胜负",
    "你欠银行 200，现金只有 180。抵押圣托里尼获得 30，再支付欠款。",
    "现金不足不等于破产。可以卖房、抵押或交易筹款。",
    "教学预设一笔所得税欠款与一块可抵押地产。",
    (g) => {
      g.phase = "debt";
      g.players[0].cash = 180;
      g.deeds[3].owner = 0;
      g.debts = [{ from: 0, to: null, amount: 200, reason: "所得税" }];
    },
    [move("mortgage", { tile: 3 }), move("pay")],
  );
  add(
    "接收抵押的遗产",
    "06 · 偿债与胜负",
    "选择立即赎回小岚转来的圣托里尼，支付 33。",
    "若保留抵押，先付 3 利息；以后赎回仍需另付 33。",
    "模拟破产后的抵押地产接收。",
    (g) => {
      g.phase = "mortgage";
      g.deeds[3] = { owner: 0, level: 0, mortgaged: true };
      g.mortgages = { player: 0, tiles: [3] };
    },
    [move("transfer-mortgage", { redeem: true })],
  );
  add(
    "公园里，休息一下",
    "06 · 偿债与胜负",
    "走到中央公园，观察现金不变。",
    "这里既不收钱，也不发税金奖金。",
    "从城市来信格固定前进三格。",
    (g) => {
      g.players[0].position = 17;
    },
    [move("roll", {}, 0, [1, 2])],
  );
  add(
    "地块也能直接送你入狱",
    "06 · 偿债与胜负",
    "落在临时拘留格，棋子会直接移到拘留所。",
    "即使这次掷出双骰，入狱后也不会再掷。",
    "从第 28 格前进两格。",
    (g) => {
      g.players[0].position = 28;
    },
    [move("roll", {}, 0, [1, 1])],
  );
  add(
    "没有双骰，再等一回合",
    "06 · 偿债与胜负",
    "第一次尝试没有双骰，仍留在拘留所，然后结束回合。",
    "失败的投掷不移动。下回合仍可交保释金或用出狱卡。",
    "本次固定掷出 1 + 2。",
    (g) => {
      g.players[0].position = 10;
      g.players[0].jail = 1;
    },
    [move("roll", {}, 0, [1, 2]), move("end")],
  );
  add(
    "欠银行的破产清算",
    "06 · 偿债与胜负",
    "你已无法凑足欠款。确认破产，观察银行将两块地产逐一拍卖给朋友。",
    "破产后仍可旁观。向银行破产时，地产抵押会解除，出狱卡回牌堆。",
    "这是破产演示：现金为零，只有两块低价地产，却欠银行 500。",
    (g) => {
      g.phase = "debt";
      g.players[0].cash = 0;
      [1, 3].forEach((t) => (g.deeds[t].owner = 0));
      g.debts = [{ from: 0, to: null, amount: 500, reason: "教学清算" }];
    },
    [
      move("bankrupt"),
      move("bid", { bid: 30 }, 1),
      move("pass", {}, 2),
      move("bid", { bid: 40 }, 2),
      move("pass", {}, 1),
    ],
  );
  add(
    "最后留下的人获胜",
    "06 · 偿债与胜负",
    "结束回合，观察两位朋友分别落在你的酒店、确认无力偿还并退出。",
    "欠玩家时资产转给债权人；欠银行时地产回收后逐块拍卖。",
    "这是用于演示结局的教学预设：你拥有星港酒店，两位朋友各剩 20。",
    (g) => {
      g.phase = "manage";
      g.deeds[39] = { owner: 0, level: 5, mortgaged: false };
      g.deeds[37] = { owner: 0, level: 5, mortgaged: false };
      [1, 2].forEach((i) => {
        g.players[i].position = 36;
        g.players[i].cash = 20;
      });
    },
    [
      move("end"),
      move("roll", {}, 1, [1, 2]),
      move("bankrupt", {}, 1),
      move("roll", {}, 2, [1, 2]),
      move("bankrupt", {}, 2),
    ],
  );
  return result;
}
export function resolvedMove(g: Game, m: LessonMove) {
  return m.action.type === "accept" && g.offer ? { ...m.action, id: g.offer.id } : m.action;
}
export function matchesLessonAction(expected: Action, actual: Action) {
  return (
    Object.entries(expected).every(([key, value]) => {
      const supplied = actual[key as keyof Action];
      return Array.isArray(value)
        ? Array.isArray(supplied) &&
            JSON.stringify([...value].sort()) === JSON.stringify([...supplied].sort())
        : supplied === value;
    }) &&
    (["cardGive", "cardWant"] as const).every(
      (key) => expected[key] !== undefined || !actual[key]?.length,
    )
  );
}
export function stepLesson(g: Game, m: LessonMove, action = resolvedMove(g, m)) {
  return apply(g, g.players[m.actor].id, action, diceRng(m.dice));
}
