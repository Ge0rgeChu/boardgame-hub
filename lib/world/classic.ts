import { SPACES, GROUPS, CARDS, cardById, groupSpaces } from "./data";
import type { JailState } from "./jail-types";
export type Phase =
  | "lobby"
  | "roll"
  | "manage"
  | "buy"
  | "card"
  | "auction"
  | "debt"
  | "mortgage"
  | "finished"
  | "response"
  | "choice"
  | "discard";
export type Player = {
  id: string;
  key: string;
  name: string;
  color: number;
  token: number;
  cash: number;
  position: number;
  jail: number;
  out: boolean;
  ready: boolean;
  cards: string[];
};
export type Deed = { owner: number | null; level: number; mortgaged: boolean };
export type Debt = { from: number; to: number | null; amount: number; reason: string };
export type Event = {
  id: number;
  type: "roll" | "move" | "money" | "card" | "build" | "buy" | "jail" | "trade";
  player: number;
  from?: number;
  to?: number;
  path?: number[];
  dice?: number[];
  amount?: number;
  text: string;
  card?: string;
};
export type Offer = {
  id: string;
  from: number;
  to: number;
  give: number[];
  want: number[];
  cashGive: number;
  cashWant: number;
  cardGive: string[];
  cardWant: string[];
};
export type Auction = { tile: number; bid: number; leader: number | null; passed: number[] };
export type Game = {
  j?: JailState;
  kind: "world";
  code: string;
  capacity: number;
  host: string;
  revision: number;
  phase: Phase;
  players: Player[];
  current: number;
  turn: number;
  dice: number[];
  doubles: number;
  extra: boolean;
  deeds: Record<number, Deed>;
  decks: Record<"chance" | "chest", string[]>;
  draw: "chance" | "chest" | null;
  lastCard: string | null;
  debts: Debt[];
  afterDebt: { phase: "manage" | "roll"; move?: number };
  auction: Auction | null;
  auctions: number[];
  mortgages: { player: number; tiles: number[] } | null;
  offer: Offer | null;
  events: Event[];
  eventSeq: number;
  log: string[];
  chat: { name: string; text: string; time: number }[];
  receipts: { id: string; actor: string }[];
  winner: number | null;
};
export type View = Omit<Game, "decks" | "receipts" | "players"> & {
  players: Omit<Player, "key">[];
  self: number;
  deckCounts: Record<"chance" | "chest", number>;
};
export type Action = {
  type: string;
  tile?: number;
  bid?: number;
  token?: number;
  text?: string;
  to?: number;
  give?: number[];
  want?: number[];
  cashGive?: number;
  cashWant?: number;
  cardGive?: string[];
  cardWant?: string[];
  id?: string;
  redeem?: boolean;
  card?: string;
  count?: number;
  choice?: string;
  cards?: string[];
};
export function random() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 4294967296;
}
function shuffle<T>(items: T[], rng: () => number) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function player(key: string, name: string, color = 0): Player {
  return {
    id: crypto.randomUUID(),
    key,
    name,
    color,
    token: color,
    cash: 1500,
    position: 0,
    jail: 0,
    out: false,
    ready: false,
    cards: [],
  };
}
export function create(code: string, host: Player, capacity: number, rng = random): Game {
  return {
    kind: "world",
    code,
    capacity,
    host: host.id,
    revision: 0,
    phase: "lobby",
    players: [host],
    current: 0,
    turn: 1,
    dice: [],
    doubles: 0,
    extra: false,
    deeds: Object.fromEntries(
      SPACES.filter((s) => s.price).map((s) => [s.id, { owner: null, level: 0, mortgaged: false }]),
    ),
    decks: {
      chance: shuffle(
        CARDS.filter((c) => c.deck === "chance").map((c) => c.id),
        rng,
      ),
      chest: shuffle(
        CARDS.filter((c) => c.deck === "chest").map((c) => c.id),
        rng,
      ),
    },
    draw: null,
    lastCard: null,
    debts: [],
    afterDebt: { phase: "manage" },
    auction: null,
    auctions: [],
    mortgages: null,
    offer: null,
    events: [],
    eventSeq: 0,
    log: ["欢迎来到世界巡游。"],
    chat: [],
    receipts: [],
    winner: null,
  };
}
export function project(g: Game, id: string): View {
  const { decks, receipts, players, ...publicGame } = g;
  return {
    ...publicGame,
    players: players.map(({ key, ...p }) => p),
    self: players.findIndex((p) => p.id === id),
    deckCounts: { chance: decks.chance.length, chest: decks.chest.length },
  };
}
function must(condition: unknown, message: string): asserts condition {
  if (!condition) throw Error(message);
}
function log(g: Game, text: string) {
  g.log = [...g.log, text].slice(-70);
}
function event(g: Game, data: Omit<Event, "id">) {
  g.events = [...g.events, { ...data, id: ++g.eventSeq }].slice(-36);
  log(g, data.text);
}
export function stock(g: Pick<Game, "deeds">) {
  const d = Object.values(g.deeds);
  return {
    houses: 32 - d.reduce((n, v) => n + (v.level < 5 ? v.level : 0), 0),
    hotels: 12 - d.filter((v) => v.level === 5).length,
  };
}
export function mortgageCost(tile: number, redeem = true) {
  const principal = SPACES[tile].price! / 2;
  return (redeem ? principal : 0) + Math.ceil(principal / 10);
}
export function complete(g: Pick<Game, "deeds">, p: number, tile: number) {
  return (
    SPACES[tile]?.kind === "street" && groupSpaces(tile).every((s) => g.deeds[s.id].owner === p)
  );
}
export function rent(
  g: Pick<Game, "deeds">,
  tile: number,
  dice = 7,
  special: "rail" | "utility" | null = null,
) {
  const d = g.deeds[tile],
    s = SPACES[tile];
  if (!d || d.owner === null || d.mortgaged) return 0;
  if (s.kind === "street")
    return s.rent![d.level] * (d.level === 0 && complete(g, d.owner, tile) ? 2 : 1);
  const count = SPACES.filter((x) => x.kind === s.kind && g.deeds[x.id].owner === d.owner).length;
  return s.kind === "rail"
    ? 25 * 2 ** (count - 1) * (special === "rail" ? 2 : 1)
    : dice * (special === "utility" || count === 2 ? 10 : 4);
}
export function liquidValue(g: { players: { cash: number }[]; deeds: Game["deeds"] }, p: number) {
  return (
    g.players[p].cash +
    SPACES.reduce((n, s) => {
      const d = g.deeds[s.id];
      return (
        n +
        (d?.owner === p
          ? (!d.mortgaged ? s.price! / 2 : 0) +
            (s.group === undefined ? 0 : (d.level * GROUPS[s.group].cost) / 2)
          : 0)
      );
    }, 0)
  );
}
export function netWorth(g: { players: { cash: number }[]; deeds: Game["deeds"] }, p: number) {
  return (
    g.players[p].cash +
    SPACES.reduce((n, s) => {
      const d = g.deeds[s.id];
      return (
        n +
        (d?.owner === p
          ? s.price! * (d.mortgaged ? 0.5 : 1) +
            (s.group === undefined ? 0 : d.level * GROUPS[s.group].cost)
          : 0)
      );
    }, 0)
  );
}
function live(g: Game) {
  return g.players.map((p, i) => (p.out ? -1 : i)).filter((i) => i >= 0);
}
function advance(g: Game) {
  g.offer = null;
  g.extra = false;
  g.doubles = 0;
  g.dice = [];
  g.lastCard = null;
  do {
    g.current = (g.current + 1) % g.players.length;
    g.turn++;
  } while (g.players[g.current].out);
  g.phase = "roll";
}
function win(g: Game) {
  const remaining = live(g);
  if (remaining.length === 1) {
    g.phase = "finished";
    g.winner = remaining[0];
    g.auction = null;
    g.auctions = [];
    g.debts = [];
    g.mortgages = null;
    log(g, `${g.players[remaining[0]].name} 成为最后一位城市大亨。`);
    return true;
  }
  return false;
}
function money(g: Game, from: number | null, to: number | null, amount: number, reason: string) {
  if (from !== null) g.players[from].cash -= amount;
  if (to !== null) g.players[to].cash += amount;
  event(g, {
    type: "money",
    player: from ?? to!,
    from: from ?? undefined,
    to: to ?? undefined,
    amount,
    text: reason,
  });
}
function settle(g: Game) {
  while (g.debts.length) {
    const d = g.debts[0];
    if (g.players[d.from].out || (d.to !== null && g.players[d.to].out)) {
      g.debts.shift();
      continue;
    }
    if (g.players[d.from].cash < d.amount) {
      g.phase = "debt";
      return;
    }
    money(g, d.from, d.to, d.amount, `${g.players[d.from].name} 支付 ${d.amount} · ${d.reason}`);
    g.debts.shift();
  }
  g.phase = g.afterDebt.phase;
  if (g.afterDebt.move !== undefined && !g.players[g.current].out) {
    const steps = g.afterDebt.move;
    g.afterDebt = { phase: "manage" };
    move(g, g.current, steps);
    land(g);
  }
  if (g.players[g.current].out) advance(g);
}
function charge(g: Game, debts: Debt[], after: Game["afterDebt"] = { phase: "manage" }) {
  g.afterDebt = after;
  g.debts.push(...debts.filter((d) => d.amount > 0));
  settle(g);
}
function move(g: Game, p: number, steps: number, collect = true) {
  const person = g.players[p],
    from = person.position,
    path: number[] = [];
  for (let i = 1; i <= Math.abs(steps); i++) path.push((from + Math.sign(steps) * i + 80) % 40);
  person.position = (from + steps + 80) % 40;
  if (steps > 0 && collect && path.includes(0))
    money(g, null, p, 200, `${person.name} 经过启程广场，领取 200。`);
  event(g, {
    type: "move",
    player: p,
    from,
    to: person.position,
    path,
    text: `${person.name} 来到${SPACES[person.position].name}。`,
  });
}
function jail(g: Game, p: number) {
  const person = g.players[p];
  person.position = 10;
  person.jail = 1;
  g.extra = false;
  g.doubles = 0;
  g.phase = "manage";
  event(g, { type: "jail", player: p, to: 10, text: `${person.name} 进入拘留所，本次行动结束。` });
}
function land(g: Game, special: "rail" | "utility" | null = null, rng = random) {
  const p = g.current,
    s = SPACES[g.players[p].position],
    d = g.deeds[s.id];
  g.phase = "manage";
  if (d) {
    if (d.owner === null) g.phase = "buy";
    else if (d.owner !== p && !d.mortgaged) {
      let total = g.dice.reduce((n, x) => n + x, 0);
      if (special === "utility") {
        const dice = [1 + Math.floor(rng() * 6), 1 + Math.floor(rng() * 6)];
        total = dice[0] + dice[1];
        event(g, {
          type: "roll",
          player: p,
          dice,
          text: `公共事业租金骰：${dice.join(" + ")} = ${total}。`,
        });
      }
      charge(g, [
        { from: p, to: d.owner, amount: rent(g, s.id, total, special), reason: `${s.name}租金` },
      ]);
    }
  } else if (s.kind === "chance" || s.kind === "chest") {
    g.draw = s.kind;
    g.phase = "card";
  } else if (s.kind === "tax")
    charge(g, [{ from: p, to: null, amount: s.amount!, reason: s.name }]);
  else if (s.kind === "go-jail") jail(g, p);
}
function draw(g: Game, rng: () => number) {
  const deck = g.draw!,
    id = g.decks[deck].shift()!,
    c = cardById(id),
    p = g.current;
  g.draw = null;
  g.lastCard = id;
  g.phase = "manage";
  event(g, {
    type: "card",
    player: p,
    card: id,
    text: `${g.players[p].name} · ${c.title}：${c.body}`,
  });
  if (c.effect === "free") {
    g.players[p].cards.push(id);
    return;
  }
  g.decks[deck].push(id);
  if (c.effect === "move") {
    move(g, p, (c.value - g.players[p].position + 40) % 40 || 40);
    land(g, null, rng);
  } else if (c.effect === "back") {
    move(g, p, -c.value, false);
    land(g, null, rng);
  } else if (c.effect === "jail") jail(g, p);
  else if (c.effect === "money") {
    if (c.value >= 0) money(g, null, p, c.value, c.title);
    else charge(g, [{ from: p, to: null, amount: -c.value, reason: c.title }]);
  } else if (c.effect === "rail" || c.effect === "utility") {
    let steps = 1;
    while (SPACES[(g.players[p].position + steps) % 40].kind !== c.effect) steps++;
    move(g, p, steps);
    land(g, c.effect, rng);
  } else if (c.effect === "repairs") {
    const amount = Object.values(g.deeds).reduce(
      (n, d) => n + (d.owner === p ? (d.level === 5 ? c.hotel! : d.level * c.value) : 0),
      0,
    );
    charge(g, [{ from: p, to: null, amount, reason: c.title }]);
  } else if (c.effect === "each")
    charge(
      g,
      live(g)
        .filter((i) => i !== p)
        .map((i) => ({
          from: c.value > 0 ? i : p,
          to: c.value > 0 ? p : i,
          amount: Math.abs(c.value),
          reason: c.title,
        })),
    );
}
function openAuction(g: Game, tile: number) {
  g.auction = { tile, bid: 0, leader: null, passed: [] };
  g.phase = "auction";
  g.offer = null;
  log(g, `${SPACES[tile].name} 开始拍卖，所有未破产玩家均可竞价。`);
}
function nextAuction(g: Game) {
  if (win(g)) return;
  if (g.auctions.length) openAuction(g, g.auctions.shift()!);
  else if (g.debts.length) settle(g);
  else if (g.players[g.current].out) advance(g);
  else g.phase = "manage";
}
function finishAuction(g: Game) {
  const a = g.auction!;
  if (a.leader !== null) {
    money(
      g,
      a.leader,
      null,
      a.bid,
      `${g.players[a.leader].name} 以 ${a.bid} 拍下${SPACES[a.tile].name}。`,
    );
    g.deeds[a.tile] = { owner: a.leader, level: 0, mortgaged: false };
  } else log(g, `${SPACES[a.tile].name} 无人竞价，留在银行。`);
  g.auction = null;
  nextAuction(g);
}
function management(g: Game, p: number) {
  must(!["lobby", "finished", "auction", "mortgage"].includes(g.phase), "先完成当前事件。");
  if (g.phase === "debt") must(g.debts[0].from === p, "请等待欠款玩家处理资产。");
}
function transferable(g: Game, p: number, tiles: number[]) {
  must(
    Array.isArray(tiles) && tiles.length <= 28 && new Set(tiles).size === tiles.length,
    "地产选择无效。",
  );
  for (const t of tiles) {
    must(Number.isInteger(t) && g.deeds[t]?.owner === p, "只能交易自己拥有的地产。");
    if (SPACES[t].kind === "street")
      must(
        groupSpaces(t).every((s) => g.deeds[s.id].level === 0),
        "同色街区有建筑时不能交易地产。",
      );
  }
}
function validateOffer(g: Game, o: Offer) {
  must(
    Number.isInteger(o.to) && g.players[o.to] && !g.players[o.to].out && o.to !== o.from,
    "请选择另一位在场玩家。",
  );
  transferable(g, o.from, o.give);
  transferable(g, o.to, o.want);
  for (const n of [o.cashGive, o.cashWant])
    must(Number.isSafeInteger(n) && n >= 0 && n <= 10000000, "交易金额无效。");
  must(
    g.players[o.from].cash >= o.cashGive && g.players[o.to].cash >= o.cashWant,
    "一方现金不足，报价已失效。",
  );
  for (const [p, cards] of [
    [o.from, o.cardGive],
    [o.to, o.cardWant],
  ] as [number, string[]][]) {
    must(
      Array.isArray(cards) &&
        cards.length <= 2 &&
        new Set(cards).size === cards.length &&
        cards.every((c) => g.players[p].cards.includes(c)),
      "通行卡选择无效。",
    );
  }
  must(
    o.give.length +
      o.want.length +
      o.cashGive +
      o.cashWant +
      o.cardGive.length +
      o.cardWant.length >
      0,
    "请选择交易内容。",
  );
}
function receiveMortgages(g: Game, p: number, tiles: number[]) {
  if (tiles.length) {
    g.mortgages = { player: p, tiles };
    g.phase = "mortgage";
  } else if (g.debts.length) settle(g);
  else if (g.players[g.current].out) advance(g);
  else g.phase = "manage";
}
function bankrupt(g: Game, p: number) {
  const debt = g.debts[0];
  must(debt?.from === p && liquidValue(g, p) < debt.amount, "仍可通过卖房或抵押偿付，请先筹款。");
  const person = g.players[p],
    creditor = debt.to;
  const owned = SPACES.filter((s) => g.deeds[s.id]?.owner === p);
  for (const s of owned) {
    const d = g.deeds[s.id];
    if (s.group !== undefined) person.cash += (d.level * GROUPS[s.group].cost) / 2;
    d.level = 0;
    d.owner = creditor;
    if (creditor === null) d.mortgaged = false;
  }
  if (creditor !== null) {
    money(
      g,
      p,
      creditor,
      person.cash,
      `${person.name} 的剩余资产交给 ${g.players[creditor].name}。`,
    );
    g.players[creditor].cards.push(...person.cards);
  } else {
    person.cash = 0;
    g.auctions.push(...owned.map((s) => s.id));
    for (const id of person.cards) g.decks[cardById(id).deck].push(id);
  }
  person.cards = [];
  person.out = true;
  g.offer = null;
  g.debts.shift();
  log(g, `${person.name} 已破产退出。`);
  if (win(g)) return;
  if (creditor !== null)
    receiveMortgages(
      g,
      creditor,
      owned.filter((s) => g.deeds[s.id].mortgaged).map((s) => s.id),
    );
  else nextAuction(g);
}
export function apply(input: Game, id: string, a: Action, rng = random): Game {
  must(a && typeof a === "object" && typeof a.type === "string", "无效操作。");
  const g = structuredClone(input),
    p = g.players.findIndex((x) => x.id === id);
  must(p >= 0, "请先加入棋桌。");
  const me = g.players[p];
  if (a.type === "chat") {
    must(
      typeof a.text === "string" && a.text.trim().length > 0 && a.text.trim().length <= 180,
      "消息请输入 1–180 字。",
    );
    g.chat = [...g.chat, { name: me.name, text: a.text.trim(), time: Date.now() }].slice(-60);
    return g;
  }
  if (a.type === "leave") {
    must(g.phase === "lobby", "对局已经开始，座位将保留以便重连。");
    g.players.splice(p, 1);
    if (g.host === id && g.players.length) g.host = g.players[0].id;
    return g;
  }
  if (a.type === "ready" || a.type === "token") {
    must(g.phase === "lobby", "对局已开始。");
    if (a.type === "ready") me.ready = !me.ready;
    else {
      must(
        Number.isInteger(a.token) &&
          a.token! >= 0 &&
          a.token! < 6 &&
          !g.players.some((x, i) => i !== p && x.token === a.token),
        "这个棋子已有人使用。",
      );
      me.token = a.token!;
    }
    return g;
  }
  if (a.type === "start") {
    must(g.phase === "lobby" && g.host === id, "由房主开始游戏。");
    must(g.players.length >= 2 && g.players.every((x) => x.ready), "至少两人，并且所有人准备好。");
    g.players = shuffle(g.players, rng);
    g.current = Math.floor(rng() * g.players.length);
    g.phase = "roll";
    log(g, `座位顺序已随机，${g.players[g.current].name} 先行。每人起始 1500。`);
    return g;
  }
  must(g.phase !== "lobby" && g.phase !== "finished" && !me.out, "当前不能执行这个操作。");
  if (["build", "sell", "sell-group", "mortgage", "redeem"].includes(a.type)) {
    management(g, p);
    const t = a.tile!,
      s = SPACES[t],
      d = g.deeds[t];
    must(Number.isInteger(t) && d?.owner === p, "请选择自己的地产。");
    const group = s.kind === "street" ? groupSpaces(t) : [];
    if (a.type === "build") {
      must(!g.debts.length, "先偿清欠款。");
      must(
        s.kind === "street" && complete(g, p, t) && group.every((x) => !g.deeds[x.id].mortgaged),
        "集齐整组并解除全部抵押后才能建造。",
      );
      must(
        d.level < 5 && d.level === Math.min(...group.map((x) => g.deeds[x.id].level)),
        "需要均匀建造。",
      );
      const available = stock(g);
      must(
        d.level === 4 ? available.hotels > 0 : available.houses > 0,
        "银行建筑已用完，请等待其他玩家售回。",
      );
      const cost = GROUPS[s.group!].cost;
      must(me.cash >= cost, "现金不足。");
      me.cash -= cost;
      d.level++;
      event(g, {
        type: "build",
        player: p,
        to: t,
        text: `${me.name} 在${s.name}${d.level === 5 ? "升级酒店" : "建造房屋"}。`,
      });
    } else if (a.type === "sell") {
      must(
        d.level > 0 && d.level === Math.max(...group.map((x) => g.deeds[x.id].level)),
        "需要均匀出售建筑。",
      );
      must(d.level !== 5 || stock(g).houses >= 4, "银行不足四栋房屋，请选择整组售回建筑。");
      d.level--;
      me.cash += GROUPS[s.group!].cost / 2;
      log(g, `${me.name} 售回${s.name}的一层建筑。`);
    } else if (a.type === "sell-group") {
      must(
        group.some((x) => g.deeds[x.id].level > 0),
        "这组没有建筑。",
      );
      const value = group.reduce(
        (n, x) => n + (g.deeds[x.id].level * GROUPS[s.group!].cost) / 2,
        0,
      );
      group.forEach((x) => (g.deeds[x.id].level = 0));
      me.cash += value;
      log(g, `${me.name} 售回整组建筑，获得 ${value}。`);
    } else if (a.type === "mortgage") {
      must(
        !d.mortgaged && group.every((x) => g.deeds[x.id].level === 0),
        "请先售回整组建筑，且不能重复抵押。",
      );
      d.mortgaged = true;
      me.cash += s.price! / 2;
      log(g, `${me.name} 抵押${s.name}，获得 ${s.price! / 2}。`);
    } else {
      const cost = mortgageCost(s.id);
      must(!g.debts.length && d.mortgaged && me.cash >= cost, "需要足够现金赎回，并先清偿欠款。");
      me.cash -= cost;
      d.mortgaged = false;
      log(g, `${me.name} 赎回${s.name}。`);
    }
    return g;
  }
  if (a.type === "offer") {
    management(g, p);
    must(!g.offer, "先处理或撤回现有报价。");
    const o: Offer = {
      id: crypto.randomUUID(),
      from: p,
      to: a.to!,
      give: a.give ?? [],
      want: a.want ?? [],
      cashGive: a.cashGive ?? 0,
      cashWant: a.cashWant ?? 0,
      cardGive: a.cardGive ?? [],
      cardWant: a.cardWant ?? [],
    };
    validateOffer(g, o);
    g.offer = o;
    return g;
  }
  if (a.type === "accept" || a.type === "reject") {
    const o = g.offer;
    must(o && o.id === a.id, "报价已经失效。");
    must(p === o.to || (a.type === "reject" && p === o.from), "只有报价双方能处理。");
    must(!["auction", "mortgage"].includes(g.phase), "先完成当前事件。");
    if (a.type === "accept") {
      validateOffer(g, o);
      const fee = (tiles: number[]) =>
        tiles.reduce((n, t) => n + (g.deeds[t].mortgaged ? mortgageCost(t, false) : 0), 0);
      must(
        g.players[o.from].cash - o.cashGive + o.cashWant >= fee(o.want) &&
          g.players[o.to].cash - o.cashWant + o.cashGive >= fee(o.give),
        "接收抵押地产还需立即支付 10% 抵押利息，请调整报价。",
      );
      for (const [from, to, tiles, cards, cash] of [
        [o.from, o.to, o.give, o.cardGive, o.cashGive],
        [o.to, o.from, o.want, o.cardWant, o.cashWant],
      ] as [number, number, number[], string[], number][]) {
        g.players[from].cash -= cash;
        g.players[to].cash += cash;
        tiles.forEach((t) => (g.deeds[t].owner = to));
        g.players[from].cards = g.players[from].cards.filter((c) => !cards.includes(c));
        g.players[to].cards.push(...cards);
      }
      g.players[o.from].cash -= fee(o.want);
      g.players[o.to].cash -= fee(o.give);
      event(g, {
        type: "trade",
        player: p,
        text: `${g.players[o.from].name} 与 ${g.players[o.to].name} 完成交易；抵押地产按保留抵押支付利息。`,
      });
    }
    g.offer = null;
    return g;
  }
  if (a.type === "bid" || a.type === "pass") {
    must(g.phase === "auction" && g.auction, "现在没有拍卖。");
    const q = g.auction;
    must(!q.passed.includes(p) && q.leader !== p, "你已退出或目前领先。");
    if (a.type === "bid") {
      must(
        Number.isSafeInteger(a.bid) && a.bid! > q.bid && a.bid! <= me.cash,
        "出价必须高于当前价，且不超过现金。",
      );
      q.bid = a.bid!;
      q.leader = p;
      log(g, `${me.name} 出价 ${a.bid}。`);
    } else q.passed.push(p);
    if (live(g).every((i) => q.passed.includes(i) || q.leader === i)) finishAuction(g);
    return g;
  }
  if (a.type === "transfer-mortgage") {
    must(g.phase === "mortgage" && g.mortgages?.player === p, "等待接收地产的玩家处理抵押。");
    const m = g.mortgages!,
      t = m.tiles[0],
      cost = mortgageCost(t, !!a.redeem);
    must(me.cash >= cost, "现金不足，请先选择保留抵押；若连利息也不足，需处理欠款。");
    me.cash -= cost;
    if (a.redeem) g.deeds[t].mortgaged = false;
    m.tiles.shift();
    if (!m.tiles.length) {
      g.mortgages = null;
      if (g.debts.length) settle(g);
      else if (me.out || g.players[g.current].out) advance(g);
      else g.phase = "manage";
    }
    return g;
  }
  if (a.type === "mortgage-debt") {
    must(g.phase === "mortgage" && g.mortgages?.player === p, "当前没有接收抵押。");
    const m = g.mortgages!,
      amount = m.tiles.reduce((n, t) => n + mortgageCost(t, false), 0);
    g.mortgages = null;
    g.debts.unshift({ from: p, to: null, amount, reason: "接收抵押地产的利息" });
    g.phase = "debt";
    return g;
  }
  if (a.type === "pay") {
    must(g.phase === "debt" && g.debts[0].from === p, "没有需要你支付的欠款。");
    must(me.cash >= g.debts[0].amount, "现金不足，请卖房、抵押或交易筹款。");
    settle(g);
    return g;
  }
  if (a.type === "bankrupt") {
    must(g.phase === "debt", "只有无法偿债时才能破产。");
    bankrupt(g, p);
    return g;
  }
  must(p === g.current, "请等待你的回合。");
  if (a.type === "roll") {
    must(g.phase === "roll", "请先处理当前事件。");
    g.offer = null;
    g.lastCard = null;
    const dice = [1 + Math.floor(rng() * 6), 1 + Math.floor(rng() * 6)],
      sum = dice[0] + dice[1],
      double = dice[0] === dice[1];
    g.dice = dice;
    event(g, {
      type: "roll",
      player: p,
      dice,
      text: `${me.name} 掷出 ${dice.join(" + ")} = ${sum}。`,
    });
    if (me.jail) {
      g.extra = false;
      if (double) {
        me.jail = 0;
        move(g, p, sum);
        land(g, null, rng);
      } else if (me.jail >= 3) {
        me.jail = 0;
        charge(g, [{ from: p, to: null, amount: 50, reason: "第三次未掷出双骰，支付保释金" }], {
          phase: "manage",
          move: sum,
        });
      } else {
        me.jail++;
        g.phase = "manage";
        log(g, "未掷出双骰，本回合仍在拘留所。");
      }
    } else {
      g.doubles = double ? g.doubles + 1 : 0;
      g.extra = double;
      if (g.doubles === 3) jail(g, p);
      else {
        move(g, p, sum);
        land(g, null, rng);
      }
    }
    return g;
  }
  if (a.type === "bail" || a.type === "jail-card") {
    must(g.phase === "roll" && me.jail > 0, "只可在狱中掷骰前使用。");
    if (a.type === "bail") {
      must(me.cash >= 50, "请先筹到 50。");
      me.cash -= 50;
    } else {
      must(me.cards.length, "你没有出狱卡。");
      const id = me.cards.shift()!;
      g.decks[cardById(id).deck].push(id);
    }
    me.jail = 0;
    log(g, `${me.name} 已离开拘留所，可以掷骰。`);
    return g;
  }
  if (a.type === "buy" || a.type === "auction") {
    must(g.phase === "buy", "当前没有待购买地产。");
    const t = me.position;
    if (a.type === "auction") openAuction(g, t);
    else {
      must(me.cash >= SPACES[t].price!, "现金不足，可以发起拍卖。");
      me.cash -= SPACES[t].price!;
      g.deeds[t].owner = p;
      g.phase = "manage";
      event(g, { type: "buy", player: p, to: t, text: `${me.name} 购入${SPACES[t].name}。` });
    }
    return g;
  }
  if (a.type === "draw") {
    must(g.phase === "card" && g.draw, "没有待抽取的卡。");
    draw(g, rng);
    return g;
  }
  if (a.type === "end") {
    must(g.phase === "manage" && !g.debts.length, "请先处理当前事件。");
    if (g.extra && !me.jail) {
      g.phase = "roll";
      g.offer = null;
    } else advance(g);
    return g;
  }
  throw Error("无法识别这个操作。");
}
