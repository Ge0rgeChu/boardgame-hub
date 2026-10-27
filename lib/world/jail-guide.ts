import { createJail, player, apply, type Game, type Action } from "./game";
import { change } from "./banknotes";
import { tickJail } from "./jail";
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
  const id = `${type}#0`;
  g.players.forEach((v) => (v.cards = v.cards.filter((c) => c !== id)));
  g.j!.normal = g.j!.normal.filter((c) => c !== id);
  g.j!.super = g.j!.super.filter((c) => c !== id);
  g.players[p].cards.push(id);
  g.j!.readyAt[id] = g.j!.ownTurns[p];
}
function cash(g: Game, p: number, n: number) {
  g.players[p].cash = n;
  g.j!.notes[p] = change(n);
}
function base() {
  let g = createJail("WORLD-DEMO", player("demo-you", "你"), 3, diceRng([3, 1, 6, 2, 5, 4]));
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
function jailed(g: Game, p: number, kind: "normal" | "super") {
  g.phase = "response";
  g.j!.deadline = 1;
  g.j!.prompt = {
    kind: "jail",
    player: p,
    prison: kind,
    sender: kind === "super" ? 1 : null,
    chain: [p],
  };
  const next = tickJail(g, Infinity, diceRng())!;
  Object.assign(g, next);
  g.events = [];
  g.eventSeq = 0;
  g.phase = "roll";
  g.j!.resume = "roll";
}
export function jailLessons(): Lesson[] {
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
    "各有 1500 和两张可立即使用的普通牌。这里固定骰点，方便练习。",
    "固定 1 + 2，前往圣托里尼。",
    () => {},
    [m("roll", {}, 0, [1, 2])],
  );
  add(
    "买地与购买响应",
    "01 · 开局与地产",
    "买下圣托里尼，然后在响应窗口点击“不出牌，继续结算”。",
    "买地后有人可以使用顺走地契；大家确认或 20 秒结束后才继续。刚买的地不能当场付费升级。",
    "你已落在无主的圣托里尼。",
    (g) => {
      g.players[0].position = 3;
      g.phase = "buy";
      g.j!.resume = "buy";
    },
    [m("buy"), ...passes()],
  );
  add(
    "观察两位朋友的完整回合",
    "01 · 开局与地产",
    "结束回合，观察两位朋友掷骰和买地。出现红圈响应按钮时，确认继续。",
    "任何人的购买、收租和入狱都可能给你响应机会。看完朋友的操作会回到你的回合。",
    "小岚前往车站，阿澈前往北欧地产；教学玩家自动行动。",
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
    },
    [
      m("end"),
      m("roll", {}, 1, [1, 4]),
      m("buy", {}, 1),
      ...passes(),
      m("end", {}, 1),
      m("roll", {}, 2, [1, 5]),
      m("buy", {}, 2),
      ...passes(),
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
    "保持出价 10，确认竞价，等两位朋友退出，再确认购买响应。",
    "拍卖所得也会触发购买响应，刚拍下的地不能追加普通建设。",
    "东京银座正在拍卖。",
    (g) => {
      g.phase = "auction";
      g.j!.resume = "auction";
      g.auction = { tile: 14, bid: 0, leader: null, passed: [] };
    },
    [m("bid", { bid: 10 }), m("pass", {}, 1), m("pass", {}, 2), ...passes()],
  );
  add(
    "交租之前可以回应",
    "01 · 开局与地产",
    "掷骰到小岚的地产，确认不使用道具，看租金转账。",
    "抵押地不收租；完整同色组在所有建筑等级都租金翻倍。翻倍效果不会相乘。",
    "小岚拥有圣托里尼，有一栋房，租金 20。",
    (g) => {
      g.deeds[3] = { owner: 1, level: 1, mortgaged: false };
    },
    [m("roll", {}, 0, [1, 2]), ...passes()],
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
    "逃脱骰与新牌等待期",
    "03 · 交易与事件",
    "投掷逃脱骰，获得两张牌。留意手牌上“下一正常回合可用”。",
    "逃脱骰六面：1 牌、1 牌、2 牌、入狱、入狱、入狱。双骰加掷不会提前解锁新牌。",
    "固定逃脱骰第三面，抽两张。",
    (g) => {
      g.phase = "card";
      g.j!.resume = "card";
      g.draw = "chance";
      g.players[0].position = 7;
    },
    [m("event-roll", {}, 0, [3])],
  );
  add(
    "抢劫骰拿到现金",
    "03 · 交易与事件",
    "投掷抢劫骰，观察银行支付 200。",
    "六面为 100、200、50、50、入狱、入狱；不是旧版的机会命运抽牌。",
    "固定抢劫骰第二面。",
    (g) => {
      g.phase = "card";
      g.j!.resume = "card";
      g.draw = "chest";
      g.players[0].position = 2;
    },
    [m("event-roll", {}, 0, [2])],
  );
  add(
    "车站按持有数量收租",
    "03 · 交易与事件",
    "前往小岚的车站，再确认租金结算。",
    "拥有 1 / 2 / 3 / 4 座时，租金为 25 / 50 / 100 / 200。",
    "小岚拥有 5、15 两座车站；本次到 5。",
    (g) => {
      g.deeds[5].owner = g.deeds[15].owner = 1;
    },
    [m("roll", {}, 0, [1, 4]), ...passes()],
  );
  add(
    "公共事业按骰点收费",
    "03 · 交易与事件",
    "掷出两点，到达电站，再确认支付 20。",
    "一家公共事业收骰点 ×4，两家 ×10。移动牌没有数字骰时会另掷租金骰。",
    "从 10 到 12，小岚同时拥有电站和水务。",
    (g) => {
      g.players[0].position = 10;
      g.deeds[12].owner = g.deeds[28].owner = 1;
    },
    [m("roll", {}, 0, [1, 1]), ...passes()],
  );
  add(
    "入狱格与入狱响应",
    "04 · 两种监狱",
    "掷骰到入狱格。先确认不出牌，再看棋子进入普通监狱并领牌。",
    "4、30、38 都会送入普通监狱。直接入狱不拿起点奖励，也不重复拿路过监狱的牌。",
    "从 1 前进三格到 4。",
    (g) => {
      g.players[0].position = 1;
    },
    [m("roll", {}, 0, [1, 2]), ...passes()],
  );
  add(
    "路过监狱也可以拿牌",
    "04 · 两种监狱",
    "从第 9 格前往电站，途中经过监狱并拿一张普通牌。",
    "正常路过或停在 10 号格拿一张牌，不会因此被关押。新牌等到你的下个正常回合可用。",
    "固定 1 + 2，从 9 经过 10 到 12。",
    (g) => {
      g.players[0].position = 9;
    },
    [m("roll", {}, 0, [1, 2])],
  );
  add(
    "连续第三次双骰直接入狱",
    "04 · 两种监狱",
    "再掷一次双骰，确认入狱响应。观察棋子不执行第三次移动。",
    "进入普通监狱后，没有额外投掷；入狱仍会领取一张普通牌。",
    "教学预设已经连续两次双骰，本次固定 3 + 3。",
    (g) => {
      g.doubles = 2;
      g.j!.initialRoll = false;
      g.players[0].position = 20;
    },
    [m("roll", {}, 0, [3, 3]), ...passes()],
  );
  add(
    "留狱也有选择",
    "04 · 两种监狱",
    "选择再留狱一次，领取一张普通牌。",
    "入狱时领一张；之后两次自己的回合可留狱各领一张。第三次必须出狱。",
    "你已在普通监狱，尚未主动留狱。",
    (g) => jailed(g, 0, "normal"),
    [m("stay")],
  );
  add(
    "支付普通出狱费",
    "04 · 两种监狱",
    "支付 100 出狱，再确认出狱响应。",
    "普通出狱费给银行，不靠双骰出狱。离开后从 10 号格正常掷骰。",
    "你在普通监狱并有足够现金。",
    (g) => jailed(g, 0, "normal"),
    [m("bail"), ...passes()],
  );
  add(
    "超级监狱：交牌或付 300",
    "04 · 两种监狱",
    "交出本次关押所得全部超级牌，然后确认出狱响应。",
    "也可支付 300 给送你入狱的人。任一关押所得牌已用、被偷或转让，就只能支付现金。",
    "你在小岚看管的超级监狱，本次所得牌仍全部在手。",
    (g) => jailed(g, 0, "super"),
    [m("bail-cards"), ...passes()],
  );
  add(
    "第三次必须出狱",
    "04 · 两种监狱",
    "支付 100，结束关押，再确认出狱响应。",
    "此时不再有留狱按钮，也不会再领一张牌。出狱费不足会先进入筹款。",
    "你在普通监狱，已经留狱两次。",
    (g) => {
      jailed(g, 0, "normal");
      g.j!.prison[0].stays = 2;
    },
    [m("bail"), ...passes()],
  );
  add(
    "移动牌替代首次掷骰",
    "05 · 道具与反制",
    "打开红圈中的自由行程，选定波西塔诺并出牌。朋友确认后，你可以在落点付费升级。",
    "移动牌只能代替首次掷骰，不能替代双骰加掷。真正到达自己的地产也给一次升级机会。",
    "给你一张已可用的自由行程，并预填目标。",
    (g) => {
      grant(g, 0, "lam");
      g.deeds[1].owner = 0;
    },
    [m("play", { card: "lam#0", tile: 1 }), ...passes(0), m("build", { tile: 1 })],
  );
  add(
    "建造牌是远程建设例外",
    "05 · 道具与反制",
    "打开建设许可，按预填方案在波西塔诺免费加两栋房。",
    "这张牌不用踩中，不用集齐颜色；最多到四房，不能跨成酒店。普通付费升级仍须踩地。",
    "你在起点，远处波西塔诺归你；给一张已可用的建设许可。",
    (g) => {
      grant(g, 0, "zoning");
      g.deeds[1].owner = 0;
    },
    [m("play", { card: "zoning#0", tile: 1, count: 2 }), ...passes(0)],
  );
  add(
    "酒店特许直接建酒店",
    "05 · 道具与反制",
    "使用酒店特许，在空地波西塔诺直接放置一座免费酒店。",
    "同样不要求踩中或同色，但银行必须还有酒店。建筑也会计入最终资产分。",
    "给你一块空地和一张已可用的酒店特许。",
    (g) => {
      grant(g, 0, "long");
      g.deeds[1].owner = 0;
    },
    [m("play", { card: "long#0", tile: 1 }), ...passes(0)],
  );
  add(
    "反向收租与多层反制",
    "05 · 道具与反制",
    "先使用反向收租。小岚会举报你；再用撤销行动反制举报。最后确认这笔租金。",
    "后出的牌先结算：撤销举报后，反向收租仍生效，你收 20；不会再被举报送进超级监狱。",
    "你正应付小岚 20 租金，三张教学道具均已可用。",
    (g) => {
      grant(g, 0, "stick");
      grant(g, 1, "arrest");
      grant(g, 0, "obstruct");
      g.phase = "response";
      g.j!.resume = "manage";
      g.j!.prompt = { kind: "rent", player: 0, owner: 1, tile: 3, amount: 20, boosted: false };
    },
    [
      m("play", { card: "stick#0" }),
      m("play", { card: "arrest#0" }, 1),
      m("play", { card: "obstruct#0" }),
      ...passes(0),
      ...passes(),
    ],
  );
  add(
    "把即将入狱的嫌疑转走",
    "05 · 道具与反制",
    "使用转移嫌疑，指定小岚。朋友确认后，再确认新的入狱结算。",
    "同一转移链不能重复指向同一个人，避免无限互相转移。",
    "你即将入普通监狱，给一张已可用的转移嫌疑。",
    (g) => {
      grant(g, 0, "framed");
      g.phase = "response";
      g.j!.resume = "manage";
      g.j!.prompt = { kind: "jail", player: 0, prison: "normal", sender: null, chain: [0] };
    },
    [m("play", { card: "framed#0", to: 1 }), ...passes(0), ...passes()],
  );
  add(
    "事件给出的两种结果",
    "05 · 道具与反制",
    "面对小岚的全桌通牒，选择进入超级监狱，保留现金。然后确认入狱。",
    "也可支付 100。拒付并不直接破产；入狱会拿到一张超级牌。",
    "小岚的通牒已生效，轮到你选择。",
    (g) => {
      g.phase = "choice";
      g.j!.resume = "manage";
      g.j!.prompt = { kind: "caper", player: 0, sender: 1 };
    },
    [m("choose", { choice: "jail" }), ...passes()],
  );
  add(
    "回合结束整理手牌",
    "06 · 结算与胜负",
    "先结束回合，再在手牌中选择弃掉“建设许可”，保留六张。",
    "手牌上限在正常回合结束检查，刚抽到超过六张时不会立即丢弃。弃牌回对应牌堆底。",
    "预设七张已可用的手牌；这里只要求弃指定的一张以展示操作。",
    (g) => {
      for (const p of g.players)
        for (const id of p.cards) {
          g.j![jailCardDeck(id)].push(id);
        }
      g.players.forEach((p) => (p.cards = []));
      ["bait", "bribe", "framed", "zoning", "cook", "long", "obstruct"].forEach((id) =>
        grant(g, 0, id),
      );
      g.phase = "manage";
      g.j!.resume = "manage";
    },
    [m("end"), m("discard", { cards: ["zoning#0"] })],
  );
  add(
    "现金不够，抵押再支付",
    "06 · 结算与胜负",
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
    "06 · 结算与胜负",
    "结束回合，观察小岚踩中酒店并无法偿还。轮到你回应时确认继续。",
    "首位确认破产即结算。其他人按现金、地产与建筑原价、监狱扣分比较，不再继续淘汰到一人。",
    "你有星港酒店；小岚只有 20，没有其他资产；这是结局教学预设。",
    (g) => {
      g.phase = "manage";
      g.j!.resume = "manage";
      g.deeds[39] = { owner: 0, level: 5, mortgaged: false };
      g.players[1].position = 36;
      cash(g, 1, 20);
    },
    [m("end"), m("roll", {}, 1, [1, 2]), ...passes(), m("bankrupt", {}, 1)],
  );
  add(
    "地产卖光后的第十轮",
    "06 · 结算与胜负",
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
function jailCardDeck(id: string) {
  return [
    "auction",
    "blackmail",
    "caper",
    "cook",
    "forgery",
    "scam",
    "greasy",
    "identity",
    "long",
    "obstruct",
    "robbery",
    "shoplift",
  ].includes(id.split("#")[0])
    ? "super"
    : "normal";
}
