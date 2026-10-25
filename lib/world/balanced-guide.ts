import { createBalanced, player, apply, type Game, type Action } from "./game";
import { change } from "./banknotes";
import { balancedEvent } from "./balanced-cards";
import type { Lesson, LessonMove } from "./tutorial";
import { diceRng } from "./tutorial";
const m = (type: string, extra: Partial<Action> = {}, actor = 0, dice?: number[]): LessonMove => ({
  actor,
  action: { type, ...extra },
  dice,
});
const passes = (except = -1) =>
  [0, 1, 2].filter((p) => p !== except).map((p) => m("respond-pass", {}, p));
function grant(g: Game, p: number, type: string) {
  const id = type + "#0";
  g.j!.normal = g.j!.normal.filter((c) => c !== id);
  g.players[p].cards.push(id);
  g.j!.readyAt[id] = g.j!.ownTurns[p];
}
function free(g: Game, p = 0) {
  const id = "chance-8";
  g.decks.chance = g.decks.chance.filter((c) => c !== id);
  g.players[p].cards.push(id);
  g.j!.readyAt[id] = 0;
  return id;
}
function cash(g: Game, p: number, n: number) {
  g.players[p].cash = n;
  g.j!.notes[p] = change(n);
}
function base() {
  let g = createBalanced("WORLD-DEMO", player("demo-you", "你"), 3, diceRng());
  g.players.push(player("demo-1", "小岚", 1), player("demo-2", "阿澈", 2));
  g.players.forEach((p) => (p.ready = true));
  g = apply(g, g.players[0].id, { type: "start" }, diceRng([6, 2, 1]));
  g.current = 0;
  g.j!.starter = 0;
  g.events = [];
  g.eventSeq = 0;
  g.log = ["教学棋桌 · 两位模拟玩家会依次行动。"];
  return g;
}
function jailed(g: Game, attempts = 0) {
  g.players[0].jail = 1;
  g.players[0].position = 10;
  g.j!.prison[0] = { kind: "normal", sender: null, stays: attempts, collected: [] };
}
function draw(g: Game, id: string, pos?: number) {
  const deck = balancedEvent(id)!.deck;
  g.decks[deck] = [id, ...g.decks[deck].filter((c) => c !== id)];
  g.draw = deck;
  g.phase = "card";
  g.j!.resume = "card";
  g.players[0].position = pos ?? (deck === "chance" ? 7 : 2);
}
export function balancedLessons(): Lesson[] {
  const list: Lesson[] = [];
  const add = (
    title: string,
    chapter: string,
    text: string,
    tip: string,
    prepare: string,
    setup: (g: Game) => void,
    moves: LessonMove[],
  ) => {
    const g = base();
    setup(g);
    list.push({ title, chapter, text, tip, prepare, game: g, moves });
  };
  add(
    "第一步：掷骰前进",
    "01 · 开局与地产",
    "点击红圈中的掷骰子。所有格子都能查看，正式对局也有同样的选项。",
    "每人 1500，开局没有道具。这里固定骰点，方便练习。",
    "固定 1 + 2，前往圣托里尼。",
    () => {},
    [m("roll", {}, 0, [1, 2])],
  );
  add(
    "买下本次落点",
    "01 · 开局与地产",
    "买下圣托里尼，观察现金与产权变化。",
    "新版没有顺走地契，购买完成即转移产权。刚买的地不能当场付费升级。",
    "你已落在无主的圣托里尼。",
    (g) => {
      g.players[0].position = 3;
      g.phase = "buy";
      g.j!.resume = "buy";
    },
    [m("buy")],
  );
  add(
    "观察两位朋友的完整回合",
    "01 · 开局与地产",
    "结束回合，观察两位朋友掷骰和买地。留意棋子落点和现金变化。",
    "自己的回合可以建设和交易；有适用道具时才能回应。看完朋友的操作会回到你的回合。",
    "小岚前往车站，阿澈前往北欧地产；教学玩家自动行动。",
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
    },
    [
      m("end"),
      m("roll", {}, 1, [1, 4]),
      m("buy", {}, 1),
      m("end", {}, 1),
      m("roll", {}, 2, [1, 5]),
      m("buy", {}, 2),
      m("end", {}, 2),
    ],
  );
  add(
    "不买就公开拍卖",
    "01 · 开局与地产",
    "选择交给银行拍卖。你也能参与竞价。",
    "最低从 1 开始，每次至少增加 1；不可超过手头现金。退出本次后不能再加入。",
    "东京银座无人持有。",
    (g) => {
      g.players[0].position = 14;
      g.phase = "buy";
      g.j!.resume = "buy";
    },
    [m("auction")],
  );
  add(
    "赢得一场拍卖",
    "01 · 开局与地产",
    "保持出价 10，确认竞价，等两位朋友退出，观察产权转移。",
    "刚拍下的地不能追加普通建设。",
    "东京银座正在拍卖。",
    (g) => {
      g.phase = "auction";
      g.j!.resume = "auction";
      g.auction = { tile: 14, bid: 0, leader: null, passed: [] };
    },
    [m("bid", { bid: 10 }), m("pass", {}, 1), m("pass", {}, 2)],
  );
  add(
    "落点与自动付租",
    "01 · 开局与地产",
    "掷骰到小岚的地产，观察租金转账。",
    "抵押地不收租；完整同色组仅空地租金翻倍，建筑按地契收租。",
    "小岚拥有圣托里尼，有一栋房，租金 20。",
    (g) => {
      g.deeds[3] = { owner: 1, level: 1, mortgaged: false };
    },
    [m("roll", {}, 0, [1, 2])],
  );
  add(
    "经过起点领 200",
    "01 · 开局与地产",
    "掷骰经过起点，观察现金增加。",
    "只有正向经过或到达起点领钱；被关进监狱的瞬移不领。",
    "从第 38 格前进三格。",
    (g) => {
      g.players[0].position = 38;
    },
    [m("roll", {}, 0, [1, 2])],
  );
  add(
    "踩中自己的地，付费升一级",
    "02 · 建设与资金",
    "先掷骰踩中圣托里尼，再点击红圈“升级一次”。",
    "不要求同色、不要求均匀。每次真实落点仅有一次付费升级机会。",
    "你只有圣托里尼，没有同色另一块地。",
    (g) => {
      g.deeds[3].owner = 0;
    },
    [m("roll", {}, 0, [1, 2]), m("build", { tile: 3 })],
  );
  add(
    "双骰加掷仍属同一回合",
    "02 · 建设与资金",
    "掷出双骰，踩中自己的地升级一次，再点击继续双骰加掷。",
    "双骰先完整处理落点，再获得额外投掷。新拿到的牌仍要等下个正常回合才能用，移动牌也不能替代这次加掷。",
    "你在 1 号格，拥有圣托里尼；固定 1 + 1。",
    (g) => {
      g.players[0].position = 1;
      g.deeds[3].owner = 0;
    },
    [m("roll", {}, 0, [1, 1]), m("build", { tile: 3 }), m("end")],
  );
  add(
    "建设机会不能留着远程用",
    "02 · 建设与资金",
    "本次不在自己的地产上，结束回合。下方地契仍能查看，但付费升级不可用。",
    "打开地契、交易得到地产、停在原处等回合，都不会产生新的建设机会。",
    "你在中央公园，拥有远处的圣托里尼。",
    (g) => {
      g.players[0].position = 20;
      g.phase = "manage";
      g.j!.resume = "manage";
      g.deeds[3].owner = 0;
    },
    [m("end")],
  );
  add(
    "四栋房升级酒店",
    "02 · 建设与资金",
    "在本次踩中的波西塔诺支付 50，升级酒店。",
    "取走一座酒店、归还四栋房。银行只有 32 栋房和 12 座酒店；缺货就不能建设。",
    "波西塔诺已有四房，本次落点给出一次建设机会。",
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.players[0].position = 1;
      g.deeds[1] = { owner: 0, level: 4, mortgaged: false };
      g.j!.build = { player: 0, tile: 1 };
    },
    [m("build", { tile: 1 })],
  );
  add(
    "售回建筑筹现金",
    "02 · 建设与资金",
    "点选波西塔诺，再售回一层建筑。",
    "每层按建造成本一半售回，不要求均匀。酒店降为四房需银行有四房；否则可售回本地全部建筑。",
    "波西塔诺有两房，每层售回 25。",
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.deeds[1] = { owner: 0, level: 2, mortgaged: false };
    },
    [m("sell", { tile: 1 })],
  );
  add(
    "卖完这块地的建筑后即可抵押",
    "02 · 建设与资金",
    "抵押圣托里尼获得 30。同组另一块地有房也不影响。",
    "抵押地自己不收租；其他同色地仍可以计入整组加成。",
    "圣托里尼无房；波西塔诺有房。",
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.deeds[3].owner = 0;
      g.deeds[1] = { owner: 0, level: 2, mortgaged: false };
    },
    [m("mortgage", { tile: 3 })],
  );
  add(
    "赎回恢复收租",
    "02 · 建设与资金",
    "赎回圣托里尼，支付本金 30 加利息 3。",
    "利息为抵押本金的 10%，不足一元向上取整。",
    "圣托里尼已经抵押。",
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.deeds[3] = { owner: 0, level: 0, mortgaged: true };
    },
    [m("redeem", { tile: 3 })],
  );
  add(
    "带着房屋一起交易",
    "03 · 交易与事件",
    "打开交易，按预填方案付 100 换小岚的圣托里尼。她会接受。",
    "建筑随产权转移；双方确认时重新检查资产与费用，不会只扣钱不转地。",
    "小岚持有带一房的圣托里尼。",
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.deeds[3] = { owner: 1, level: 1, mortgaged: false };
    },
    [m("offer", { to: 1, give: [], want: [3], cashGive: 100, cashWant: 0 }), m("accept", {}, 1)],
  );
  add(
    "收到报价，决定是否接受",
    "03 · 交易与事件",
    "阅读小岚的报价，然后点击接受交易。",
    "正式对局也可拒绝；每人手牌保密，持牌者可以把已可用的道具加入自己发起的报价。",
    "小岚出 120 换你的波西塔诺。",
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.deeds[1].owner = 0;
      g.offer = {
        id: "guide-offer",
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
    [m("accept", { id: "guide-offer" })],
  );
  add(
    "接收抵押地产",
    "03 · 交易与事件",
    "选择保留抵押，先付 3 利息。",
    "也可当场支付 33 赎回。保留后将来赎回，仍需再付本金与一次利息。",
    "你刚接收到已抵押的圣托里尼。",
    (g) => {
      g.deeds[3] = { owner: 0, level: 0, mortgaged: true };
      g.phase = "choice";
      g.j!.resume = "manage";
      g.j!.prompt = { kind: "mortgage", player: 0, tile: 3 };
    },
    [m("choose", { choice: "keep" })],
  );
  add(
    "车站按持有数量收租",
    "03 · 交易与事件",
    "前往小岚的车站，观察租金结算。",
    "拥有 1 / 2 / 3 / 4 座时，租金为 25 / 50 / 100 / 200。",
    "小岚拥有 5、15 两座车站；本次到 5。",
    (g) => {
      g.deeds[5].owner = g.deeds[15].owner = 1;
    },
    [m("roll", {}, 0, [1, 4])],
  );
  add(
    "公共事业按骰点收费",
    "03 · 交易与事件",
    "掷出两点，到达电站，观察支付 20。",
    "一家公共事业收骰点 ×4，两家 ×10。移动牌没有数字骰时会另掷租金骰。",
    "从 10 到 12，小岚同时拥有电站和水务。",
    (g) => {
      g.players[0].position = 10;
      g.deeds[12].owner = g.deeds[28].owner = 1;
    },
    [m("roll", {}, 0, [1, 1])],
  );

  add(
    "翻开机会，而不是事件骰",
    "04 · 机会与命运",
    "翻开投资分红，看看银行付给你 50。",
    "各堆开局洗牌，之后抽顶牌，执行后回底部；不是每次独立重抽。",
    "本次机会顶牌固定为投资分红。",
    (g) => draw(g, "chance-7"),
    [m("draw")],
  );
  add(
    "命运奖励一张普通道具",
    "04 · 机会与命运",
    "翻开随行锦囊，观察新牌的等待标记。",
    "每堆 24 张，其中 4 张奖励普通道具；初始约 16.7%。经过或进入监狱不发牌。",
    "固定一张随行锦囊，奖励仍从普通道具堆顶部领取。",
    (g) => draw(g, "v2-chest-item-0"),
    [m("draw")],
  );
  add(
    "后退三格，继续抽命运",
    "04 · 机会与命运",
    "先翻机会，后退到命运，再翻开命运。",
    "移动事件要完整处理落点，后退经过起点不领钱。",
    "从 36 后退到 33，第二张固定退税到账。",
    (g) => {
      draw(g, "chest-7", 33);
      draw(g, "chance-9", 36);
    },
    [m("draw"), m("draw")],
  );
  add(
    "临时行程：自己选一次",
    "04 · 机会与命运",
    "翻开临时行程，再选择领取 25。",
    "也可以前进 1–3 格，界面会显示各个落点；正式对局可以自由选。",
    "固定新增的临时行程事件，本步练习领取补贴。",
    (g) => draw(g, "v2-chance-choice"),
    [m("draw"), m("choose", { choice: "cash" })],
  );
  add(
    "税格恢复正常税金",
    "04 · 机会与命运",
    "掷骰落到所得税，观察支付 200。",
    "所得税 200，奢侈税 100；现金不足会先筹款。这些格子不再送人入狱。",
    "从 1 前进三格，固定 1 + 2。",
    (g) => {
      g.players[0].position = 1;
    },
    [m("roll", {}, 0, [1, 2])],
  );
  add(
    "修缮按房屋与酒店分别计算",
    "04 · 机会与命运",
    "翻开修缮街区，支付 150。",
    "两栋房各 25，一座酒店 100；酒店不再额外计四房。",
    "预设波西塔诺两房、圣托里尼一酒店。",
    (g) => {
      g.deeds[1] = { owner: 0, level: 2, mortgaged: false };
      g.deeds[3] = { owner: 0, level: 5, mortgaged: false };
      draw(g, "chance-11");
    },
    [m("draw")],
  );
  add(
    "入狱和路过监狱不同",
    "05 · 监狱",
    "掷出两点，落在前往监狱格。",
    "直接到 10 号监狱，不领工资、不发牌，取消本次对子加掷；普通路过 10 号无事发生。",
    "从 28 前进两格。",
    (g) => {
      g.players[0].position = 28;
    },
    [m("roll", {}, 0, [1, 1])],
  );
  add(
    "对子出狱，不额外加掷",
    "05 · 监狱",
    "选择尝试掷对子，按 2 + 2 前往东京银座。",
    "用这次骰点移动，不另外再掷一次；下次正常回合才刷新主动道具次数。",
    "你已在监狱，本次固定 2 + 2。",
    (g) => jailed(g),
    [m("roll", {}, 0, [2, 2])],
  );
  add(
    "前两次失败可以再等",
    "05 · 监狱",
    "尝试掷对子；没有成功，结束回合。",
    "留狱不发道具。下个回合仍可付 50、用卡或继续尝试对子。",
    "第一次出狱尝试固定 1 + 2。",
    (g) => jailed(g),
    [m("roll", {}, 0, [1, 2]), m("end")],
  );
  add(
    "第三次失败须付费并移动",
    "05 · 监狱",
    "尝试第三次，支付 50 后按刚才的三点移动。",
    "现金不足先筹款，付清后继续同一次移动，不重掷。",
    "已有两次失败，第三次固定 1 + 2。",
    (g) => jailed(g, 2),
    [m("roll", {}, 0, [1, 2])],
  );
  add(
    "主动付 50 出狱",
    "05 · 监狱",
    "支付 50，恢复正常掷骰。",
    "付费出狱后可以掷对子加掷，也可以用一张移动道具替代首次掷骰。",
    "你在监狱，现金足够。",
    (g) => jailed(g),
    [m("bail")],
  );
  add(
    "免费出狱卡留到需要时",
    "05 · 监狱",
    "使用免费出狱卡，观察它从手中移回机会牌堆。",
    "这是保留的事件卡，不占主动道具次数；允许交易，用后回原堆底。",
    "预设你在监狱，持有机会牌堆的免费出狱卡。",
    (g) => {
      jailed(g);
      free(g);
    },
    [m("jail-card", { card: "chance-8" })],
  );
  add(
    "移动道具只前进六格以内",
    "06 · 普通道具",
    "打开自由行程，按预填选择前进一格。朋友会确认，然后你可以升级落点。",
    "移动道具占本回合唯一主动次数，替代首次掷骰。选项只列前方 1–6 格。",
    "给一张已可用的自由行程；波西塔诺归你。",
    (g) => {
      grant(g, 0, "b-lam");
      g.deeds[1].owner = 0;
    },
    [m("play", { card: "b-lam#0", tile: 1 }), ...passes(0), m("build", { tile: 1 })],
  );
  add(
    "建一栋，按正常价减 50",
    "06 · 普通道具",
    "使用建设许可，在京都花见远程建一栋，支付 50。",
    "这里正常造价 100，优惠后 50；最多四房，不能免费盖酒店。",
    "你在起点，京都花见归你，给一张可用建设许可。",
    (g) => {
      grant(g, 0, "b-zoning");
      g.deeds[11].owner = 0;
    },
    [m("play", { card: "b-zoning#0", tile: 11 }), ...passes(0)],
  );
  add(
    "优惠只用于本次落点买地",
    "06 · 普通道具",
    "打开特价地契，以 350 买下星港中心。",
    "正常地价 400，减免 50；不能远程买地，不适用于拍卖。普通买地按钮仍然保留。",
    "你已落在无主星港中心，给一张可用特价地契。",
    (g) => {
      g.players[0].position = 39;
      g.phase = "buy";
      g.j!.resume = "buy";
      grant(g, 0, "b-launder");
    },
    [m("play", { card: "b-launder#0" }), ...passes(0)],
  );
  add(
    "减免租金，不倒收房东的钱",
    "06 · 普通道具",
    "使用租金减免。朋友确认后，再确认支付剩余 200。",
    "本次租金 300，减免上限 100；响应牌不占主动次数，同一笔只能减免一次。",
    "小岚东京银座有两房，教学预设你正要付租并持有减免牌。",
    (g) => {
      grant(g, 0, "b-stick");
      g.deeds[14] = { owner: 1, level: 2, mortgaged: false };
      g.phase = "response";
      g.j!.resume = "manage";
      g.j!.prompt = { kind: "rent", player: 0, owner: 1, tile: 14, amount: 300, boosted: false };
      g.j!.deadline = Date.now() + 20000;
    },
    [m("play", { card: "b-stick#0" }), ...passes(0), ...passes()],
  );
  add(
    "举报只取消道具，没有额外惩罚",
    "06 · 普通道具",
    "小岚会打出摸走纸钞。使用当场举报，取消这次收款。",
    "举报也可被反制，后出的先结算。不把任何人送进监狱。",
    "小岚持有摸走纸钞，你持有举报，都是已可用教学牌。",
    (g) => {
      g.current = 1;
      grant(g, 1, "b-pocket");
      grant(g, 0, "b-arrest");
    },
    [m("play", { card: "b-pocket#0", to: 0 }, 1), m("play", { card: "b-arrest#0" }), ...passes(0)],
  );
  add(
    "回合结束保留六张",
    "06 · 普通道具",
    "结束回合，然后勾选建设许可并弃掉。",
    "仅回合结束检查上限，普通道具回普通堆，免费出狱卡回对应事件堆。",
    "为展示操作预设七张可用道具，正式对局开局不发牌。",
    (g) => {
      ["b-arrest", "b-zoning", "b-launder", "b-lam", "b-pocket", "b-stick", "b-bribe"].forEach(
        (id) => grant(g, 0, id),
      );
      g.phase = "manage";
      g.j!.resume = "manage";
    },
    [m("end"), m("discard", { cards: ["b-zoning#0"] })],
  );
  add(
    "现金不够，抵押再支付",
    "07 · 结算与胜负",
    "抵押圣托里尼得到 30，再支付欠款。",
    "现金不足不等于破产；可卖房、抵押、自愿交易，自己的回合也能用合法收款牌。",
    "你欠小岚 200，现金 180，有一块未抵押空地。",
    (g) => {
      cash(g, 0, 180);
      g.deeds[3].owner = 0;
      g.debts = [{ from: 0, to: 1, amount: 200, reason: "教学租金" }];
      g.phase = "debt";
      g.j!.resume = "manage";
    },
    [m("mortgage", { tile: 3 }), m("pay")],
  );
  add(
    "首位破产，全桌比较资产",
    "07 · 结算与胜负",
    "结束回合，观察小岚踩中酒店并无法偿还。没有可用租金减免时直接付款。",
    "首位确认破产即结算。其他人按现金、地产与建筑原价、监狱扣分比较，不再继续淘汰到一人。",
    "你有星港酒店；小岚只有 20，没有其他资产；这是结局教学预设。",
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.deeds[39] = { owner: 0, level: 5, mortgaged: false };
      g.players[1].position = 36;
      cash(g, 1, 20);
    },
    [m("end"), m("roll", {}, 1, [1, 2]), m("bankrupt", {}, 1)],
  );
  add(
    "地产卖光后的第十轮",
    "07 · 结算与胜负",
    "结束这一轮，查看最终资产分。教学结束后即可和朋友开局。",
    "全部地产首次同时有主后，先结束触发当轮，再走十个完整轮次。不因地产归还银行而重置。",
    "跳到约定的最后一轮末尾；阿澈和小岚会自动结束自己的回合。",
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.j!.round = 11;
      g.j!.finalRound = 11;
      g.players[1].position = g.players[2].position = 17;
      Object.values(g.deeds).forEach((d, i) => (d.owner = i % 3));
    },
    [
      m("end"),
      m("roll", {}, 1, [1, 2]),
      m("end", {}, 1),
      m("roll", {}, 2, [1, 2]),
      m("end", {}, 2),
    ],
  );
  return list;
}
