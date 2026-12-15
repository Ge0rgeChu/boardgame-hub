import { SPACES, GROUPS, CARDS, cardById, groupSpaces } from "./data";
import type { JailState } from "./jail-types";
import type { Ref, RefParams } from "../i18n/core";
import {
  cardBodyRef,
  cardTitle,
  cardTitleRef,
  line,
  pushLog,
  reason,
  spaceRef,
  worldError,
  type Line,
  type WorldKey,
} from "./messages";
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
/** `reason` is the Chinese text older pages show; `reasonRef` is its key. */
export type Debt = {
  from: number;
  to: number | null;
  amount: number;
  reason: string;
  reasonRef?: Ref;
};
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
  /** The key and params `text` was made from. */
  k?: string;
  p?: RefParams;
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
  /** The key of each log line, aligned with the end of `log`; missing for older lines. */
  logRefs?: (Ref | null)[];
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
    log: [line("world.log.welcome").text],
    logRefs: [{ k: "world.log.welcome" }],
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
function must(condition: unknown, k: WorldKey): asserts condition {
  if (!condition) throw worldError(k);
}
function log(g: Game, l: Line) {
  pushLog(g, l, 70);
}
function event(g: Game, data: Omit<Event, "id" | "text" | "k" | "p">, l: Line) {
  g.events = [...g.events, { ...data, text: l.text, k: l.k, p: l.p, id: ++g.eventSeq }].slice(-36);
  log(g, l);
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
    log(g, line("world.log.lastTycoon", { name: g.players[remaining[0]].name }));
    return true;
  }
  return false;
}
function money(g: Game, from: number | null, to: number | null, amount: number, why: Line) {
  if (from !== null) g.players[from].cash -= amount;
  if (to !== null) g.players[to].cash += amount;
  event(
    g,
    {
      type: "money",
      player: from ?? to!,
      from: from ?? undefined,
      to: to ?? undefined,
      amount,
    },
    why,
  );
}
/** What a debt was for: its key when there is one, else the stored Chinese text. */
const debtReason = (d: Debt) => d.reasonRef ?? d.reason;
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
    money(
      g,
      d.from,
      d.to,
      d.amount,
      line("world.log.paid", {
        name: g.players[d.from].name,
        amount: d.amount,
        reason: debtReason(d),
      }),
    );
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
    money(g, null, p, 200, line("world.log.passGo", { name: person.name }));
  event(
    g,
    { type: "move", player: p, from, to: person.position, path },
    line("world.log.arrive", { name: person.name, space: spaceRef(person.position) }),
  );
}
function jail(g: Game, p: number) {
  const person = g.players[p];
  person.position = 10;
  person.jail = 1;
  g.extra = false;
  g.doubles = 0;
  g.phase = "manage";
  event(
    g,
    { type: "jail", player: p, to: 10 },
    line("world.log.toJailClassic", { name: person.name }),
  );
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
        event(
          g,
          { type: "roll", player: p, dice },
          line("world.log.utilityRollTotal", { dice: dice.join(" + "), total }),
        );
      }
      charge(g, [
        {
          from: p,
          to: d.owner,
          amount: rent(g, s.id, total, special),
          ...reason(line("world.reason.rent", { space: spaceRef(s.id) })),
        },
      ]);
    }
  } else if (s.kind === "chance" || s.kind === "chest") {
    g.draw = s.kind;
    g.phase = "card";
  } else if (s.kind === "tax")
    charge(g, [{ from: p, to: null, amount: s.amount!, ...reason(line(spaceRef(s.id).k)) }]);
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
  event(
    g,
    { type: "card", player: p, card: id },
    line("world.log.card", {
      name: g.players[p].name,
      title: cardTitleRef(id, true),
      body: cardBodyRef(id, true),
    }),
  );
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
    if (c.value >= 0) money(g, null, p, c.value, cardTitle(id, true));
    else charge(g, [{ from: p, to: null, amount: -c.value, ...reason(cardTitle(id, true)) }]);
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
    charge(g, [{ from: p, to: null, amount, ...reason(cardTitle(id, true)) }]);
  } else if (c.effect === "each")
    charge(
      g,
      live(g)
        .filter((i) => i !== p)
        .map((i) => ({
          from: c.value > 0 ? i : p,
          to: c.value > 0 ? p : i,
          amount: Math.abs(c.value),
          ...reason(cardTitle(id, true)),
        })),
    );
}
function openAuction(g: Game, tile: number) {
  g.auction = { tile, bid: 0, leader: null, passed: [] };
  g.phase = "auction";
  g.offer = null;
  log(g, line("world.log.auctionOpen", { space: spaceRef(tile) }));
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
      line("world.log.auctionWon", {
        name: g.players[a.leader].name,
        bid: a.bid,
        space: spaceRef(a.tile),
      }),
    );
    g.deeds[a.tile] = { owner: a.leader, level: 0, mortgaged: false };
  } else log(g, line("world.log.auctionUnsoldBank", { space: spaceRef(a.tile) }));
  g.auction = null;
  nextAuction(g);
}
function management(g: Game, p: number) {
  must(!["lobby", "finished", "auction", "mortgage"].includes(g.phase), "world.err.finishEvent");
  if (g.phase === "debt") must(g.debts[0].from === p, "world.err.waitDebtor");
}
function transferable(g: Game, p: number, tiles: number[]) {
  must(
    Array.isArray(tiles) && tiles.length <= 28 && new Set(tiles).size === tiles.length,
    "world.err.badProperty",
  );
  for (const t of tiles) {
    must(Number.isInteger(t) && g.deeds[t]?.owner === p, "world.err.tradeOwnOnly");
    if (SPACES[t].kind === "street")
      must(
        groupSpaces(t).every((s) => g.deeds[s.id].level === 0),
        "world.err.tradeBuildings",
      );
  }
}
function validateOffer(g: Game, o: Offer) {
  must(
    Number.isInteger(o.to) && g.players[o.to] && !g.players[o.to].out && o.to !== o.from,
    "world.err.pickActivePlayer",
  );
  transferable(g, o.from, o.give);
  transferable(g, o.to, o.want);
  for (const n of [o.cashGive, o.cashWant])
    must(Number.isSafeInteger(n) && n >= 0 && n <= 10000000, "world.err.tradeAmount");
  must(
    g.players[o.from].cash >= o.cashGive && g.players[o.to].cash >= o.cashWant,
    "world.err.offerCashShort",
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
      "world.err.badPass",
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
    "world.err.chooseTrade",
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
  must(debt?.from === p && liquidValue(g, p) < debt.amount, "world.err.canStillPay");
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
      line("world.log.assetsTo", { name: person.name, creditor: g.players[creditor].name }),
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
  log(g, line("world.log.bankrupt", { name: person.name }));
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
  must(a && typeof a === "object" && typeof a.type === "string", "world.err.invalidAction");
  const g = structuredClone(input),
    p = g.players.findIndex((x) => x.id === id);
  must(p >= 0, "world.err.joinTable");
  const me = g.players[p];
  if (a.type === "chat") {
    must(
      typeof a.text === "string" && a.text.trim().length > 0 && a.text.trim().length <= 180,
      "world.err.chatLength",
    );
    g.chat = [...g.chat, { name: me.name, text: a.text.trim(), time: Date.now() }].slice(-60);
    return g;
  }
  if (a.type === "leave") {
    must(g.phase === "lobby", "world.err.startedSeatKept");
    g.players.splice(p, 1);
    if (g.host === id && g.players.length) g.host = g.players[0].id;
    return g;
  }
  if (a.type === "ready" || a.type === "token") {
    must(g.phase === "lobby", "world.err.started");
    if (a.type === "ready") me.ready = !me.ready;
    else {
      must(
        Number.isInteger(a.token) &&
          a.token! >= 0 &&
          a.token! < 6 &&
          !g.players.some((x, i) => i !== p && x.token === a.token),
        "world.err.tokenTaken",
      );
      me.token = a.token!;
    }
    return g;
  }
  if (a.type === "start") {
    must(g.phase === "lobby" && g.host === id, "world.err.hostStarts");
    must(g.players.length >= 2 && g.players.every((x) => x.ready), "world.err.needReady");
    g.players = shuffle(g.players, rng);
    g.current = Math.floor(rng() * g.players.length);
    g.phase = "roll";
    log(g, line("world.log.orderClassic", { name: g.players[g.current].name }));
    return g;
  }
  must(g.phase !== "lobby" && g.phase !== "finished" && !me.out, "world.err.notNow");
  if (["build", "sell", "sell-group", "mortgage", "redeem"].includes(a.type)) {
    management(g, p);
    const t = a.tile!,
      s = SPACES[t],
      d = g.deeds[t];
    must(Number.isInteger(t) && d?.owner === p, "world.err.pickOwn");
    const group = s.kind === "street" ? groupSpaces(t) : [];
    if (a.type === "build") {
      must(!g.debts.length, "world.err.payDebtsFirst");
      must(
        s.kind === "street" && complete(g, p, t) && group.every((x) => !g.deeds[x.id].mortgaged),
        "world.err.needGroup",
      );
      must(
        d.level < 5 && d.level === Math.min(...group.map((x) => g.deeds[x.id].level)),
        "world.err.buildEvenly",
      );
      const available = stock(g);
      must(d.level === 4 ? available.hotels > 0 : available.houses > 0, "world.err.stockOutWait");
      const cost = GROUPS[s.group!].cost;
      must(me.cash >= cost, "world.err.noCash");
      me.cash -= cost;
      d.level++;
      event(
        g,
        { type: "build", player: p, to: t },
        line(d.level === 5 ? "world.log.buildHotel" : "world.log.buildHouse", {
          name: me.name,
          space: spaceRef(t),
        }),
      );
    } else if (a.type === "sell") {
      must(
        d.level > 0 && d.level === Math.max(...group.map((x) => g.deeds[x.id].level)),
        "world.err.sellEvenly",
      );
      must(d.level !== 5 || stock(g).houses >= 4, "world.err.fourHousesGroup");
      d.level--;
      me.cash += GROUPS[s.group!].cost / 2;
      log(g, line("world.log.sellOne", { name: me.name, space: spaceRef(t) }));
    } else if (a.type === "sell-group") {
      must(
        group.some((x) => g.deeds[x.id].level > 0),
        "world.err.groupNoBuildings",
      );
      const value = group.reduce(
        (n, x) => n + (g.deeds[x.id].level * GROUPS[s.group!].cost) / 2,
        0,
      );
      group.forEach((x) => (g.deeds[x.id].level = 0));
      me.cash += value;
      log(g, line("world.log.sellGroup", { name: me.name, value }));
    } else if (a.type === "mortgage") {
      must(
        !d.mortgaged && group.every((x) => g.deeds[x.id].level === 0),
        "world.err.sellGroupFirst",
      );
      d.mortgaged = true;
      me.cash += s.price! / 2;
      log(
        g,
        line("world.log.mortgageGot", { name: me.name, space: spaceRef(t), amount: s.price! / 2 }),
      );
    } else {
      const cost = mortgageCost(s.id);
      must(!g.debts.length && d.mortgaged && me.cash >= cost, "world.err.redeemNeedsCash");
      me.cash -= cost;
      d.mortgaged = false;
      log(g, line("world.log.redeem", { name: me.name, space: spaceRef(t) }));
    }
    return g;
  }
  if (a.type === "offer") {
    management(g, p);
    must(!g.offer, "world.err.offerPendingWithdraw");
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
    must(o && o.id === a.id, "world.err.offerExpired");
    must(p === o.to || (a.type === "reject" && p === o.from), "world.err.offerPartiesOnly");
    must(!["auction", "mortgage"].includes(g.phase), "world.err.finishEvent");
    if (a.type === "accept") {
      validateOffer(g, o);
      const fee = (tiles: number[]) =>
        tiles.reduce((n, t) => n + (g.deeds[t].mortgaged ? mortgageCost(t, false) : 0), 0);
      must(
        g.players[o.from].cash - o.cashGive + o.cashWant >= fee(o.want) &&
          g.players[o.to].cash - o.cashWant + o.cashGive >= fee(o.give),
        "world.err.tradeMortgageFee",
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
      event(
        g,
        { type: "trade", player: p },
        line("world.log.tradeClassic", { from: g.players[o.from].name, to: g.players[o.to].name }),
      );
    }
    g.offer = null;
    return g;
  }
  if (a.type === "bid" || a.type === "pass") {
    must(g.phase === "auction" && g.auction, "world.err.noAuction");
    const q = g.auction;
    must(!q.passed.includes(p) && q.leader !== p, "world.err.bidOutOrLeading");
    if (a.type === "bid") {
      must(
        Number.isSafeInteger(a.bid) && a.bid! > q.bid && a.bid! <= me.cash,
        "world.err.bidRange",
      );
      q.bid = a.bid!;
      q.leader = p;
      log(g, line("world.log.bid", { name: me.name, bid: a.bid! }));
    } else q.passed.push(p);
    if (live(g).every((i) => q.passed.includes(i) || q.leader === i)) finishAuction(g);
    return g;
  }
  if (a.type === "transfer-mortgage") {
    must(g.phase === "mortgage" && g.mortgages?.player === p, "world.err.waitMortgage");
    const m = g.mortgages!,
      t = m.tiles[0],
      cost = mortgageCost(t, !!a.redeem);
    must(me.cash >= cost, "world.err.keepMortgageFirst");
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
    must(g.phase === "mortgage" && g.mortgages?.player === p, "world.err.noMortgageTransfer");
    const m = g.mortgages!,
      amount = m.tiles.reduce((n, t) => n + mortgageCost(t, false), 0);
    g.mortgages = null;
    g.debts.unshift({
      from: p,
      to: null,
      amount,
      ...reason(line("world.reason.mortgageInterest")),
    });
    g.phase = "debt";
    return g;
  }
  if (a.type === "pay") {
    must(g.phase === "debt" && g.debts[0].from === p, "world.err.noDebtForYou");
    must(me.cash >= g.debts[0].amount, "world.err.raiseCash");
    settle(g);
    return g;
  }
  if (a.type === "bankrupt") {
    must(g.phase === "debt", "world.err.bankruptOnlyIfCant");
    bankrupt(g, p);
    return g;
  }
  must(p === g.current, "world.err.waitTurn");
  if (a.type === "roll") {
    must(g.phase === "roll", "world.err.handleEvent");
    g.offer = null;
    g.lastCard = null;
    const dice = [1 + Math.floor(rng() * 6), 1 + Math.floor(rng() * 6)],
      sum = dice[0] + dice[1],
      double = dice[0] === dice[1];
    g.dice = dice;
    event(
      g,
      { type: "roll", player: p, dice },
      line("world.log.rollClassic", { name: me.name, dice: dice.join(" + "), sum }),
    );
    if (me.jail) {
      g.extra = false;
      if (double) {
        me.jail = 0;
        move(g, p, sum);
        land(g, null, rng);
      } else if (me.jail >= 3) {
        me.jail = 0;
        charge(
          g,
          [{ from: p, to: null, amount: 50, ...reason(line("world.reason.bailClassic")) }],
          {
            phase: "manage",
            move: sum,
          },
        );
      } else {
        me.jail++;
        g.phase = "manage";
        log(g, line("world.log.stayClassic"));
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
    must(g.phase === "roll" && me.jail > 0, "world.err.onlyInJail");
    if (a.type === "bail") {
      must(me.cash >= 50, "world.err.raise50");
      me.cash -= 50;
    } else {
      must(me.cards.length, "world.err.noJailCard");
      const id = me.cards.shift()!;
      g.decks[cardById(id).deck].push(id);
    }
    me.jail = 0;
    log(g, line("world.log.leftJailClassic", { name: me.name }));
    return g;
  }
  if (a.type === "buy" || a.type === "auction") {
    must(g.phase === "buy", "world.err.noPendingPurchase");
    const t = me.position;
    if (a.type === "auction") openAuction(g, t);
    else {
      must(me.cash >= SPACES[t].price!, "world.err.buyCashAuction");
      me.cash -= SPACES[t].price!;
      g.deeds[t].owner = p;
      g.phase = "manage";
      event(
        g,
        { type: "buy", player: p, to: t },
        line("world.log.bought", { name: me.name, space: spaceRef(t) }),
      );
    }
    return g;
  }
  if (a.type === "draw") {
    must(g.phase === "card" && g.draw, "world.err.noDraw");
    draw(g, rng);
    return g;
  }
  if (a.type === "end") {
    must(g.phase === "manage" && !g.debts.length, "world.err.handleEvent");
    if (g.extra && !me.jail) {
      g.phase = "roll";
      g.offer = null;
    } else advance(g);
    return g;
  }
  throw worldError("world.err.unknownAction");
}
