import {
  advanced,
  startAdvanced,
  legalPortEdges,
  addPort,
  claimTribeReward,
  enterPortChoice,
  connectCloth,
  produceCloth,
  legalRobberTiles,
  canMovePirate,
  wonderEligible,
  WONDERS,
  specialVictory,
  finishCloth,
  type WonderId,
} from "./seafarers-advanced";
import { moveFleet, convertWarship, attackFortress } from "./seafarers-pirates";
import {
  initSeafarers,
  legalShips,
  legalSeaRoadEdge,
  legalSeaSettlement,
  seaSettlement,
  seaRouteLength,
  seaTarget,
  seaGoal,
  queueGold,
  enterGold,
  goldPlayer,
  goldCost,
  discover,
  shipDestinations,
  publicSea,
  land,
  type SeaState,
} from "./seafarers";
import { isSeaScenario, type SeaScenario } from "./seafarers-maps";
import { secureRandom, randomIndex, rollDice } from "./random";
export { secureRandom } from "./random";
import { validClockSettings, type GameClock } from "./clock-settings";
import { scoreRows, type ScoreRow } from "./table-insights";
import { appendTableEvent, type TableEvent, type Harvest } from "./table-events";
import {
  blankHand,
  makeBoard,
  isResource,
  RESOURCES,
  shuffled,
  type Board,
  type Hand,
  type Resource,
} from "./board";
export type DevKind = "knight" | "roads" | "plenty" | "monopoly" | "vp";
export const DEV_LABEL: Record<DevKind, string> = {
  knight: "骑士",
  roads: "修路",
  plenty: "丰收",
  monopoly: "垄断",
  vp: "胜利点",
};
export const COST: Record<string, Partial<Hand>> = {
  ship: { wood: 1, wool: 1 },
  road: { wood: 1, brick: 1 },
  settlement: { wood: 1, brick: 1, wool: 1, grain: 1 },
  city: { grain: 2, ore: 3 },
  development: { wool: 1, grain: 1, ore: 1 },
};
export type Player = {
  id: string;
  key: string;
  name: string;
  color: number;
  ready: boolean;
  hand: Hand;
  dev: { id: string; kind: DevKind; bought: number }[];
  knights: number;
};
export type Building = { owner: number; level: 1 | 2 };
export type Offer = {
  rejected?: number[];
  id: string;
  from: number;
  to: number | null;
  give: Hand;
  want: Hand;
};
export type Phase =
  | "lobby"
  | "setup-settlement"
  | "setup-road"
  | "roll"
  | "main"
  | "discard"
  | "robber"
  | "steal"
  | "free-roads"
  | "finished"
  | "gold-choice"
  | "setup-port"
  | "place-port"
  | "roll-resolution";
export type Game = {
  production?: Harvest[];
  sea?: SeaState;
  paired?: { primary: number; stage: 1 | 2 };
  turnSeconds?: number;
  stepSeconds?: number;
  clock?: GameClock;
  previousResult?: { turns: number; players: ScoreRow[] };
  events?: TableEvent[];
  code: string;
  capacity: number;
  host: string;
  players: Player[];
  board: Board;
  phase: Phase;
  current: number;
  turn: number;
  setupStep: number;
  setupVertex: number;
  buildings: Record<number, Building>;
  roads: Record<number, number>;
  bank: Hand;
  deck: DevKind[];
  robber: number;
  dice: number[];
  rolled: boolean;
  devPlayed: boolean;
  pendingDiscards: Record<number, number>;
  victims: number[];
  resumePhase: "roll" | "main";
  freeRoads: number;
  longest: number | null;
  army: number | null;
  winner: number | null;
  offers: Offer[];
  log: { id: number; text: string }[];
  chat: { name: string; color: number; text: string; time: number }[];
  revision: number;
  receipts: { id: string; actor: string }[];
  createdAt: number;
};
export type Action = {
  wonderId?: WonderId;
  from?: number;
  scenario?: SeaScenario;
  turnSeconds?: number;
  stepSeconds?: number;
  type: string;
  at?: number;
  victim?: number;
  cards?: Partial<Hand>;
  give?: Partial<Hand>;
  want?: Partial<Hand>;
  to?: number | null;
  offerId?: string;
  cardId?: string;
  resource?: Resource;
  resources?: Resource[];
  name?: string;
  ready?: boolean;
  playerId?: string;
  text?: string;
};
export function createPlayer(key: string, name: string, color = 0): Player {
  return {
    id: crypto.randomUUID(),
    key,
    name,
    color,
    ready: false,
    hand: blankHand(),
    dev: [],
    knights: 0,
  };
}
export function createGame(code: string, host: Player, capacity = 4, random = secureRandom): Game {
  const expanded = capacity > 4,
    supply = expanded ? 24 : 19,
    board = makeBoard(random, expanded);
  return {
    code,
    capacity,
    host: host.id,
    players: [host],
    board,
    phase: "lobby",
    current: 0,
    turn: 0,
    setupStep: 0,
    setupVertex: -1,
    buildings: {},
    roads: {},
    bank: { wood: supply, brick: supply, wool: supply, grain: supply, ore: supply },
    deck: shuffled<DevKind>(
      [
        ...Array(expanded ? 20 : 14).fill("knight"),
        ...Array(5).fill("vp"),
        "roads",
        "roads",
        "plenty",
        "plenty",
        "monopoly",
        "monopoly",
        ...(expanded ? (["roads", "plenty", "monopoly"] as DevKind[]) : []),
      ],
      random,
    ),
    robber: board.tiles.find((t) => t.resource === "desert")!.id,
    dice: [],
    rolled: false,
    devPlayed: false,
    pendingDiscards: {},
    victims: [],
    resumePhase: "main",
    freeRoads: 0,
    longest: null,
    army: null,
    winner: null,
    offers: [],
    log: [{ id: 0, text: "新的岛屿，等待朋友入座。" }],
    chat: [],
    revision: 0,
    receipts: [],
    createdAt: Date.now(),
  };
}
function requireRule(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}
export const handCount = (h: Partial<Hand>) => RESOURCES.reduce((n, r) => n + (h[r] || 0), 0);
export const canAfford = (h: Hand, cost: Partial<Hand>) =>
  RESOURCES.every((r) => h[r] >= (cost[r] || 0));
export function addLog(g: Game, text: string) {
  g.log.push({ id: (g.log.at(-1)?.id || 0) + 1, text });
  g.log = g.log.slice(-80);
}
function transfer(from: Hand, to: Hand, cards: Partial<Hand>) {
  for (const r of RESOURCES) {
    const n = cards[r] || 0;
    from[r] -= n;
    to[r] += n;
  }
}
function validateHand(value: unknown): Hand {
  requireRule(value && typeof value === "object" && !Array.isArray(value), "请选择资源。");
  const src = value as Record<string, unknown>;
  requireRule(
    Object.keys(src).every((k) => RESOURCES.includes(k as Resource)),
    "资源类型无效。",
  );
  const h = blankHand();
  for (const r of RESOURCES) {
    const n = src[r] ?? 0;
    requireRule(
      typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 24,
      "资源数量无效。",
    );
    h[r] = n;
  }
  return h;
}
export function pieceCount(
  g: Pick<Game, "buildings" | "roads"> & { sea?: import("./seafarers").SeaPublic },
  p: number,
  kind: "road" | "ship" | "settlement" | "city",
) {
  return kind === "ship"
    ? Object.values(g.sea?.ships ?? {}).filter((o) => o === p).length
    : kind === "road"
      ? Object.values(g.roads).filter((o) => o === p).length
      : Object.values(g.buildings).filter(
          (b) => b.owner === p && b.level === (kind === "city" ? 2 : 1),
        ).length +
        (kind === "settlement" && g.sea?.advanced?.forts?.some((f) => f.owner === p && f.health > 0)
          ? 1
          : 0);
}
export function legalSettlements(
  g: import("./seafarers").SeaPosition,
  p: number,
  setup = false,
): number[] {
  if (pieceCount(g, p, "settlement") >= 5) return [];
  return g.board.vertices
    .filter(
      (v) =>
        legalSeaSettlement(g, v.id, p, setup) &&
        !g.buildings[v.id] &&
        v.neighbors.every((n) => !g.buildings[n]) &&
        (setup || v.edges.some((e) => g.roads[e] === p || g.sea?.ships[e] === p)),
    )
    .map((v) => v.id);
}
export function legalRoads(
  g: import("./seafarers").SeaPosition,
  p: number,
  setupVertex?: number,
): number[] {
  if (pieceCount(g, p, "road") >= 15) return [];
  return g.board.edges
    .filter(
      (e) =>
        legalSeaRoadEdge(g, e.id) &&
        g.roads[e.id] === undefined &&
        (setupVertex !== undefined
          ? e.a === setupVertex || e.b === setupVertex
          : [e.a, e.b].some((v) =>
              g.buildings[v]
                ? g.buildings[v].owner === p
                : g.board.vertices[v].edges.some((id) => g.roads[id] === p),
            )),
    )
    .map((e) => e.id);
}
export function legalCities(g: Pick<Game, "buildings" | "roads">, p: number): number[] {
  if (pieceCount(g, p, "city") >= 4) return [];
  return Object.entries(g.buildings)
    .filter(([, b]) => b.owner === p && b.level === 1)
    .map(([id]) => +id);
}
export function roadLength(g: import("./seafarers").SeaPosition, p: number): number {
  if (g.sea) return seaRouteLength(g, p);
  const walk = (v: number, used: Set<number>): number => {
    if (used.size && g.buildings[v] && g.buildings[v].owner !== p) return used.size;
    let max = used.size;
    for (const e of g.board.vertices[v].edges) {
      if (g.roads[e] !== p || used.has(e)) continue;
      used.add(e);
      const edge = g.board.edges[e];
      max = Math.max(max, walk(edge.a === v ? edge.b : edge.a, used));
      used.delete(e);
    }
    return max;
  };
  let best = 0;
  for (const v of g.board.vertices)
    if (v.edges.some((e) => g.roads[e] === p)) best = Math.max(best, walk(v.id, new Set()));
  return best;
}
export function awardHolder(values: number[], old: number | null, minimum: number) {
  const max = Math.max(...values);
  if (max < minimum) return null;
  if (old !== null && values[old] === max) return old;
  const candidates = values.map((v, i) => (v === max ? i : -1)).filter((i) => i >= 0);
  return candidates.length === 1 ? candidates[0] : null;
}
export function publicPoints(
  g: Pick<Game, "buildings" | "longest" | "army"> & { sea?: import("./seafarers").SeaPublic },
  p: number,
) {
  return (
    Object.values(g.buildings)
      .filter((b) => b.owner === p)
      .reduce((n, b) => n + b.level, 0) +
    (g.longest === p ? 2 : 0) +
    (g.army === p ? 2 : 0) +
    (g.sea?.bonus[p] ?? 0) +
    Math.floor((g.sea?.advanced?.cloth?.[p] ?? 0) / 2)
  );
}
export function totalPoints(g: Game, p: number) {
  return publicPoints(g, p) + g.players[p].dev.filter((c) => c.kind === "vp").length;
}
export function updateAwards(g: Game) {
  g.longest =
    advanced(g)?.villages || advanced(g)?.forts
      ? null
      : awardHolder(
          g.players.map((_, p) => roadLength(g, p)),
          g.longest,
          5,
        );
  g.army = advanced(g)?.forts
    ? null
    : awardHolder(
        g.players.map((p) => p.knights),
        g.army,
        3,
      );
}
function checkWin(g: Game) {
  if (g.phase === "lobby" || g.phase.startsWith("setup") || g.phase === "finished") return;
  if (specialVictory(g, totalPoints(g, g.current)) ?? totalPoints(g, g.current) >= seaTarget(g)) {
    g.winner = g.current;
    g.phase = "finished";
    g.offers = [];
    addLog(g, `${g.players[g.current].name} 达到 ${totalPoints(g, g.current)} 分，赢得本局！`);
  }
}
export function tradeRate(g: Pick<Game, "board" | "buildings">, p: number, r: Resource) {
  let rate = 4;
  for (const port of g.board.ports) {
    const e = g.board.edges[port.edge];
    if ([e.a, e.b].some((v) => g.buildings[v]?.owner === p))
      rate = Math.min(rate, port.resource === r ? 2 : port.resource === "any" ? 3 : 4);
  }
  return rate;
}
export function produce(g: Game, sum: number) {
  const before = g.players.map((p) => ({ ...p.hand }));
  const owed = g.players.map(() => blankHand());
  for (const t of g.board.tiles) {
    if (t.id === g.robber || t.number !== sum) continue;
    if (t.resource === "gold") {
      for (const v of t.vertices) {
        const b = g.buildings[v];
        if (b) queueGold(g, b.owner, b.level, t.id);
      }
      continue;
    }
    if (!isResource(t.resource)) continue;
    for (const v of t.vertices) {
      const b = g.buildings[v];
      if (b) owed[b.owner][t.resource] += b.level;
    }
  }
  for (const r of RESOURCES) {
    const total = owed.reduce((n, h) => n + h[r], 0),
      receivers = owed.filter((h) => h[r] > 0).length;
    if (total > g.bank[r] && receivers > 1) {
      addLog(
        g,
        `银行的${{ wood: "木材", brick: "砖块", wool: "羊毛", grain: "麦子", ore: "矿石" }[r]}不足，本次该资源不发放。`,
      );
      continue;
    }
    for (let p = 0; p < owed.length; p++) {
      const n = Math.min(owed[p][r], g.bank[r]);
      g.bank[r] -= n;
      g.players[p].hand[r] += n;
    }
  }
  const remaining = g.players.map(
    (p, i) =>
      Object.fromEntries(RESOURCES.map((r) => [r, Math.max(0, p.hand[r] - before[i][r])])) as Hand,
  );
  g.production = [];
  for (const t of g.board.tiles) {
    if (t.number !== sum || t.id === g.robber || !isResource(t.resource)) continue;
    for (const v of t.vertices) {
      const b = g.buildings[v];
      if (!b) continue;
      const amount = Math.min(b.level, remaining[b.owner][t.resource]);
      if (amount) {
        g.production.push({ tile: t.id, player: b.owner, resource: t.resource, amount });
        remaining[b.owner][t.resource] -= amount;
      }
    }
  }
}
function resolveDice(g: Game, sum: number) {
  if (sum === 7) {
    g.resumePhase = "main";
    for (let i = 0; i < g.players.length; i++) {
      const n = handCount(g.players[i].hand);
      if (n > 7) g.pendingDiscards[i] = Math.floor(n / 2);
    }
    g.phase = Object.keys(g.pendingDiscards).length ? "discard" : "robber";
    if (advanced(g)?.forts && !Object.keys(g.pendingDiscards).length) {
      g.victims = g.players.map((_, i) => i).filter((i) => i !== g.current);
      g.phase = "steal";
    }
  } else {
    produce(g, sum);
    produceCloth(g, sum);
    g.phase = "main";
  }
}
function finishRobber(g: Game) {
  g.victims = [];
  g.phase = g.resumePhase;
}
function applyGameAction(original: Game, actor: string, a: Action, random = secureRandom): Game {
  const g = structuredClone(original);
  const p = g.players.findIndex((x) => x.id === actor);
  requireRule(p >= 0, "你没有这个房间的座位。");
  const me = g.players[p];
  requireRule(a && typeof a.type === "string", "操作无效。");
  if (a.type === "chat") {
    requireRule(
      typeof a.text === "string" && a.text.trim().length > 0 && a.text.length <= 200,
      "消息应为 1–200 字。",
    );
    g.chat.push({ name: me.name, color: me.color, text: a.text.trim(), time: Date.now() });
    g.chat = g.chat.slice(-60);
    return g;
  }
  if (a.type === "rematch") {
    requireRule(g.phase === "finished", "本局结束后才能再来一局。");
    requireRule(actor === g.host, "只有房主可以准备下一局。");
    const players = g.players.map((x) => ({
      ...x,
      ready: false,
      hand: blankHand(),
      dev: [],
      knights: 0,
    }));
    const next = createGame(
      g.code,
      players.find((x) => x.id === g.host)!,
      g.capacity,
      random,
    );
    next.players = players;
    if (g.sea) initSeafarers(next, g.sea.scenario, g.capacity, random);
    next.turnSeconds = g.turnSeconds;
    next.stepSeconds = g.stepSeconds;
    next.revision = g.revision;
    next.receipts = g.receipts;
    next.createdAt = g.createdAt;
    next.previousResult = {
      turns: g.paired ? Math.ceil(g.turn / 2) : g.turn,
      players: scoreRows(projectGame(g, actor)),
    };
    return next;
  }
  if (g.phase === "lobby") {
    if (a.type === "configure-clock") {
      requireRule(actor === g.host, "只有房主可以修改计时。");
      requireRule(
        validClockSettings(a.turnSeconds, a.stepSeconds),
        "回合时长须为 30–900 秒（或不限时），特殊操作须为 30–180 秒。",
      );
      if ((g.turnSeconds ?? 0) === a.turnSeconds && (g.stepSeconds ?? 60) === a.stepSeconds)
        return g;
      g.turnSeconds = a.turnSeconds;
      g.stepSeconds = a.stepSeconds;
      g.players.forEach((x) => (x.ready = false));
      addLog(
        g,
        `${me.name} 将房间计时改为${g.turnSeconds ? `每回合 ${g.turnSeconds} 秒，特殊操作 ${g.stepSeconds} 秒` : "不限时"}，请重新准备。`,
      );
      return g;
    }
    if (a.type === "ready") {
      me.ready = !!a.ready;
      return g;
    }
    if (a.type === "leave" || a.type === "kick") {
      const id = a.type === "leave" ? actor : a.playerId;
      requireRule(a.type === "leave" || g.host === actor, "只有房主可以移除玩家。");
      requireRule(id !== g.host || a.type === "leave", "不能移除自己。");
      g.players = g.players.filter((x) => x.id !== id);
      if (g.host === actor) g.host = g.players[0]?.id || "";
      return g;
    }
    requireRule(a.type === "start" && g.host === actor, "等待房主开始游戏。");
    requireRule(
      g.players.length >= (g.capacity > 4 ? 5 : 3) && g.players.length <= g.capacity,
      g.capacity > 4 ? "扩展版需要 5–6 位玩家。" : "基础版需要 3–4 位玩家。",
    );
    requireRule(
      g.players.every((x) => x.id === g.host || x.ready),
      "还有朋友没有准备好。",
    );
    if (g.sea && g.capacity === 4 && g.players.length === 3)
      initSeafarers(g, g.sea.scenario, 3, random);
    g.players = shuffled(g.players, random);
    g.phase = "setup-settlement";
    g.current = 0;
    if (g.capacity > 4) g.paired = { primary: 0, stage: 1 };
    startAdvanced(g);
    addLog(g, `座位顺序已随机，${g.players[0].name} 先放置。开局顺序先正序、再倒序。`);
    return g;
  }
  requireRule(g.phase !== "finished", "本局已经结束。");
  if (a.type === "gold-choice") {
    requireRule(g.phase === "gold-choice" && goldPlayer(g) === p, "请等待轮到你选择金矿资源。");
    const cards = validateHand(a.cards);
    requireRule(
      goldCost(g, p, cards) && canAfford(g.bank, cards),
      "请选择规定数量的银行现有资源。",
    );
    transfer(g.bank, me.hand, cards);
    delete g.sea!.pendingGold[p];
    if (g.sea!.goldSources) delete g.sea!.goldSources[p];
    addLog(g, `${me.name} 从金矿获得 ${handCount(cards)} 张自选资源。`);
    if (!Object.keys(g.sea!.pendingGold).length || handCount(g.bank) === 0) {
      g.sea!.pendingGold = {};
      g.sea!.goldSources = {};
      g.phase = g.sea!.goldResume;
    }
    return g;
  }
  if (a.type === "discard") {
    requireRule(g.phase === "discard" && g.pendingDiscards[p] > 0, "你当前不需要弃牌。");
    const cards = validateHand(a.cards);
    requireRule(handCount(cards) === g.pendingDiscards[p], "弃牌数量不正确。");
    requireRule(canAfford(me.hand, cards), "手牌不足。");
    transfer(me.hand, g.bank, cards);
    delete g.pendingDiscards[p];
    addLog(g, `${me.name} 弃掉 ${handCount(cards)} 张资源。`);
    if (!Object.keys(g.pendingDiscards).length) {
      g.phase = "robber";
      if (advanced(g)?.forts) {
        g.victims = g.players.map((_, i) => i).filter((i) => i !== g.current);
        g.phase = "steal";
      }
    }
    return g;
  }
  if (["offer", "accept", "reject"].includes(a.type))
    requireRule(g.paired?.stage !== 2, "额外行动阶段不能与其他玩家交易；可以与银行或港口兑换。");
  if (a.type === "offer") {
    requireRule(g.phase === "main", "掷骰并处理完强盗后才能交易。");
    const give = validateHand(a.give),
      want = validateHand(a.want);
    requireRule(handCount(give) > 0 && handCount(want) > 0, "交易双方都需要提供资源。");
    requireRule(
      RESOURCES.every((r) => !give[r] || !want[r]),
      "同一种资源不能同时出现在交易两边。",
    );
    requireRule(canAfford(me.hand, give), "你没有足够的资源提出该交易。");
    const to = p === g.current ? (a.to ?? null) : g.current;
    requireRule(
      to === null || (Number.isInteger(to) && to >= 0 && to < g.players.length && to !== p),
      "交易对象无效。",
    );
    g.offers = g.offers.filter((o) => o.from !== p);
    g.offers.push({ id: crypto.randomUUID(), from: p, to, give, want });
    return g;
  }
  if (a.type === "cancel-offer") {
    g.offers = g.offers.filter((o) => o.id !== a.offerId || o.from !== p);
    return g;
  }
  if (a.type === "reject") {
    requireRule(g.phase === "main", "当前不能回应交易。");
    const o = g.offers.find((o) => o.id === a.offerId);
    requireRule(
      o &&
        o.from !== p &&
        (o.to === null || o.to === p) &&
        (p === g.current || o.from === g.current),
      "你不是这笔报价的接收人。",
    );
    o.rejected = [...new Set([...(o.rejected ?? []), p])];
    return g;
  }
  if (a.type === "accept") {
    requireRule(g.phase === "main", "当前不能交易。");
    const o = g.offers.find((o) => o.id === a.offerId);
    requireRule(
      o &&
        o.from !== p &&
        (o.to === null || o.to === p) &&
        (p === g.current || o.from === g.current),
      "这笔交易已失效。",
    );
    requireRule(!o.rejected?.includes(p), "你已拒绝这笔报价，请等待对方重新报价。");
    const sender = g.players[o.from];
    requireRule(
      canAfford(sender.hand, o.give) && canAfford(me.hand, o.want),
      "交易一方的资源已发生变化，请重新报价。",
    );
    transfer(sender.hand, me.hand, o.give);
    transfer(me.hand, sender.hand, o.want);
    g.offers = [];
    addLog(g, `${sender.name} 与 ${me.name} 完成了资源交易。`);
    return g;
  }
  requireRule(p === g.current, "还没有轮到你。");
  if (g.phase === "setup-port" || g.phase === "place-port") {
    const ad = advanced(g)!,
      setup = g.phase === "setup-port",
      ports = setup ? ad.portQueue! : ad.heldPorts![p];
    requireRule(
      a.type === "place-port" &&
        a.at !== undefined &&
        legalPortEdges(g, setup ? undefined : p).includes(a.at),
      "请选择高亮的海岸边；港口之间需留出至少一条边。",
    );
    const index = setup ? ad.portIndex! : (a.from ?? 0);
    requireRule(
      Number.isInteger(index) && index >= 0 && index < ports.length,
      "请选择持有的港口。",
    );
    addPort(g.board, a.at, ports[index]);
    if (setup) {
      ad.portIndex!++;
      if (ad.portIndex === ports.length) {
        g.current = 0;
        g.phase = "setup-settlement";
      } else g.current = (g.current + 1) % g.players.length;
    } else {
      ports.splice(index, 1);
      g.phase = ad.portResume!;
      delete ad.portPlayer;
      delete ad.portResume;
    }
    addLog(g, `${me.name} 放置了一个港口。`);
    return g;
  }
  if (g.phase === "setup-settlement") {
    requireRule(
      a.type === "settlement" && a.at !== undefined && legalSettlements(g, p, true).includes(a.at),
      "请在高亮的合法交点放置村庄。",
    );
    g.buildings[a.at] = { owner: p, level: 1 };
    seaSettlement(g, p, a.at, true);
    g.setupVertex = a.at;
    if (g.setupStep >= g.players.length * (advanced(g)?.villages ? 2 : 1)) {
      for (const tid of g.board.vertices[a.at].tiles) {
        const r = g.board.tiles[tid].resource;
        if (isResource(r) && g.bank[r] > 0) transfer(g.bank, me.hand, { [r]: 1 });
        else if (r === "gold") queueGold(g, p, 1, tid);
      }
    }
    g.phase = "setup-road";
    addLog(
      g,
      `${me.name} 放置了${g.setupStep < g.players.length ? "第一" : g.setupStep < g.players.length * 2 ? "第二" : "第三"}座村庄。`,
    );
    return g;
  }
  if (g.phase === "setup-road") {
    requireRule(
      a.at !== undefined &&
        ((a.type === "road" && legalRoads(g, p, g.setupVertex).includes(a.at)) ||
          (a.type === "ship" && legalShips(g, p, g.setupVertex).includes(a.at))),
      "道路或船必须连接刚刚放下的村庄。",
    );
    if (a.type === "ship") {
      g.sea!.ships[a.at] = p;
      g.sea!.built[a.at] = g.turn;
    } else g.roads[a.at] = p;
    g.setupStep++;
    if (g.setupStep === g.players.length * (advanced(g)?.villages ? 3 : 2)) {
      g.current = 0;
      g.turn = 1;
      g.phase = "roll";
      addLog(g, `开局完成。掷骰、交易、建造，目标：${seaGoal(g)}。`);
    } else {
      g.current =
        g.setupStep < g.players.length
          ? g.setupStep
          : g.setupStep < g.players.length * 2
            ? g.players.length * 2 - 1 - g.setupStep
            : g.setupStep - g.players.length * 2;
      g.phase = "setup-settlement";
    }
    return g;
  }
  if (a.type === "roll") {
    requireRule(g.phase === "roll" && !g.rolled, "本回合已掷过骰子。");
    g.production = [];
    g.dice = rollDice(random);
    g.rolled = true;
    const sum = g.dice[0] + g.dice[1];
    addLog(g, `${me.name} 掷出了 ${sum}（${g.dice.join(" + ")}）。`);
    moveFleet(g, random);
    if (advanced(g)?.forts && Object.keys(g.sea!.pendingGold).length) {
      advanced(g)!.pendingRoll = sum;
      g.phase = "roll-resolution";
    } else resolveDice(g, sum);
    return g;
  }
  if (a.type === "pirate") {
    requireRule(
      canMovePirate(g, p) &&
        g.sea &&
        g.phase === "robber" &&
        Number.isInteger(a.at) &&
        a.at !== g.sea.pirate &&
        (a.at === -1 || g.board.tiles[a.at!]?.resource === "sea"),
      "请选择另一块海域或棋盘外海。",
    );
    g.sea.pirate = a.at!;
    if (advanced(g)?.villages) advanced(g)!.clothTheft = true;
    g.victims =
      a.at === -1
        ? []
        : [
            ...new Set(
              g.board.edges
                .filter((e) => e.tiles.includes(a.at!))
                .map((e) => g.sea!.ships[e.id])
                .filter((n): n is number => n !== undefined && n !== p),
            ),
          ];
    addLog(g, `${me.name} 移动了海盗。`);
    if (g.victims.length) g.phase = "steal";
    else finishRobber(g);
    return g;
  }
  if (a.type === "robber") {
    requireRule(
      g.phase === "robber" && Number.isInteger(a.at) && legalRobberTiles(g).includes(a.at!),
      "请把强盗移动到另一块地形。",
    );
    g.robber = a.at!;
    if (advanced(g)?.villages) advanced(g)!.clothTheft = false;
    g.victims = [
      ...new Set(
        g.board.tiles[g.robber].vertices
          .map((v) => g.buildings[v]?.owner)
          .filter((n): n is number => n !== undefined && n !== p),
      ),
    ];
    addLog(g, `${me.name} 移动了强盗。`);
    if (g.victims.length) g.phase = "steal";
    else finishRobber(g);
    return g;
  }
  if (a.type === "steal-cloth") {
    const ad = advanced(g);
    requireRule(
      g.phase === "steal" &&
        ad?.clothTheft &&
        a.victim !== undefined &&
        g.victims.includes(a.victim) &&
        (ad.cloth?.[a.victim] ?? 0) > 0,
      "这位玩家没有可偷取的布匹。",
    );
    ad.cloth![a.victim]--;
    ad.cloth![p] = (ad.cloth![p] ?? 0) + 1;
    addLog(g, `${me.name} 从 ${g.players[a.victim].name} 拿走 1 匹布。`);
    finishRobber(g);
    return g;
  }
  if (a.type === "steal") {
    requireRule(
      g.phase === "steal" && a.victim !== undefined && g.victims.includes(a.victim),
      "请选择相邻的玩家。",
    );
    const victim = g.players[a.victim],
      cards = RESOURCES.flatMap((r) => Array(victim.hand[r]).fill(r) as Resource[]);
    if (cards.length) {
      const r = cards[randomIndex(cards.length, random)];
      transfer(victim.hand, me.hand, { [r]: 1 });
      addLog(g, `${me.name} 从 ${victim.name} 随机拿走 1 张资源。`);
    } else addLog(g, `${victim.name} 没有资源可以被拿走。`);
    finishRobber(g);
    return g;
  }
  if (a.type === "play-dev") {
    requireRule(
      ["roll", "main"].includes(g.phase) && !g.devPlayed,
      "每回合只能使用一张行动发展卡。",
    );
    const index = me.dev.findIndex((c) => c.id === a.cardId),
      card = me.dev[index];
    requireRule(card && card.kind !== "vp" && card.bought < g.turn, "这张卡本回合不能使用。");
    g.resumePhase = g.phase as "roll" | "main";
    if (card.kind === "knight") {
      if (advanced(g)?.forts) convertWarship(g, p);
      else {
        me.knights++;
        g.phase = "robber";
      }
    }
    if (card.kind === "roads") {
      g.freeRoads = Math.min(
        2,
        15 - pieceCount(g, p, "road") + (g.sea ? 15 - pieceCount(g, p, "ship") : 0),
      );
      g.phase =
        g.freeRoads && (legalRoads(g, p).length || legalShips(g, p).length)
          ? "free-roads"
          : g.resumePhase;
    }
    if (card.kind === "plenty") {
      requireRule(
        Array.isArray(a.resources) && a.resources.length === Math.min(2, handCount(g.bank)),
        "请选择两张银行现有的资源。",
      );
      const h = blankHand();
      for (const r of a.resources) {
        requireRule(RESOURCES.includes(r), "资源类型无效。");
        h[r]++;
      }
      requireRule(canAfford(g.bank, h), "银行没有足够的该类资源。");
      transfer(g.bank, me.hand, h);
    }
    if (card.kind === "monopoly") {
      requireRule(a.resource && RESOURCES.includes(a.resource), "请选择一种资源。");
      for (let i = 0; i < g.players.length; i++)
        if (i !== p)
          transfer(g.players[i].hand, me.hand, { [a.resource]: g.players[i].hand[a.resource] });
    }
    me.dev.splice(index, 1);
    g.devPlayed = true;
    g.offers = [];
    addLog(g, `${me.name} 使用了「${DEV_LABEL[card.kind]}」。`);
    updateAwards(g);
    checkWin(g);
    return g;
  }
  if (g.phase === "free-roads") {
    requireRule(
      a.at !== undefined &&
        ((a.type === "road" && legalRoads(g, p).includes(a.at)) ||
          (a.type === "ship" && legalShips(g, p).includes(a.at))),
      "请在高亮位置放置免费道路或船。",
    );
    if (a.type === "ship") {
      g.sea!.ships[a.at] = p;
      g.sea!.built[a.at] = g.turn;
    } else g.roads[a.at] = p;
    g.freeRoads--;
    if (!g.freeRoads || (!legalRoads(g, p).length && !legalShips(g, p).length))
      g.phase = g.resumePhase;
    updateAwards(g);
    checkWin(g);
    return g;
  }
  requireRule(g.phase === "main", "请先完成当前操作。");
  if (a.type === "claim-wonder" || a.type === "build-wonder") {
    const ad = advanced(g),
      w = ad?.wonders?.find((w) => w.id === a.wonderId);
    requireRule(w, "本场景没有这座奇迹。");
    if (a.type === "claim-wonder") {
      requireRule(
        wonderEligible(g, p, w.id, totalPoints(g, p), roadLength(g, p)),
        "尚未满足领取条件，或你已经领取了另一座奇迹。",
      );
      w.owner = p;
      addLog(g, `${me.name} 领取了「${WONDERS[w.id].name}」。`);
    } else {
      requireRule(w.owner === p && w.level < 4, "只能建设自己的未完成奇迹。");
      requireRule(canAfford(me.hand, WONDERS[w.id].cost), "奇迹建设资源不足。");
      transfer(me.hand, g.bank, WONDERS[w.id].cost);
      w.level++;
      g.offers = g.offers.filter((o) => o.from !== p);
      addLog(g, `${me.name} 将「${WONDERS[w.id].name}」建至第 ${w.level} 级。`);
    }
    return g;
  }
  if (a.type === "move-ship") {
    requireRule(
      g.sea &&
        a.from !== undefined &&
        a.at !== undefined &&
        shipDestinations(g, p, a.from, g.turn).includes(a.at),
      "只能移动本回合未新造、未移动过的开放航线末端船，且不能经过海盗封锁。",
    );
    delete g.sea.ships[a.from];
    delete g.sea.built[a.from];
    g.sea.ships[a.at] = p;
    g.sea.built[a.at] = g.turn;
    g.sea.movedTurn = g.turn;
    addLog(g, `${me.name} 调整了一艘船的位置。`);
    updateAwards(g);
    checkWin(g);
    return g;
  }
  if (["road", "ship", "settlement", "city", "development"].includes(a.type)) {
    requireRule(canAfford(me.hand, COST[a.type]), "建造所需的资源不足。");
    if (a.type === "ship") {
      requireRule(g.sea && a.at !== undefined && legalShips(g, p).includes(a.at), "这里不能造船。");
      g.sea.ships[a.at] = p;
      g.sea.built[a.at] = g.turn;
    }
    if (a.type === "road") {
      requireRule(a.at !== undefined && legalRoads(g, p).includes(a.at), "这里不能建造道路。");
      g.roads[a.at] = p;
    }
    if (a.type === "settlement") {
      requireRule(
        a.at !== undefined && legalSettlements(g, p).includes(a.at),
        "村庄须连接自己的道路，并与所有村庄、城市间隔至少两条边。",
      );
      g.buildings[a.at] = { owner: p, level: 1 };
      seaSettlement(g, p, a.at, false);
    }
    if (a.type === "city") {
      requireRule(
        a.at !== undefined && legalCities(g, p).includes(a.at),
        "只能升级自己的村庄，且城市总数不超过 4。",
      );
      g.buildings[a.at] = { owner: p, level: 2 };
    }
    if (a.type === "development") {
      requireRule(g.deck.length, "发展卡已售罄。");
      me.dev.push({ id: crypto.randomUUID(), kind: g.deck.pop()!, bought: g.turn });
    }
    transfer(me.hand, g.bank, COST[a.type]);
    g.offers = g.offers.filter((o) => o.from !== p);
    addLog(
      g,
      `${me.name} ${a.type === "ship" ? "建造了一艘船" : a.type === "development" ? "购买了一张发展卡" : a.type === "city" ? "升级了一座城市" : a.type === "settlement" ? "建造了一座村庄" : "修建了一条道路"}。`,
    );
    updateAwards(g);
    checkWin(g);
    return g;
  }
  if (a.type === "bank") {
    const give = validateHand(a.give),
      want = validateHand(a.want);
    requireRule(
      handCount(give) > 0 && handCount(want) > 0 && RESOURCES.every((r) => !give[r] || !want[r]),
      "请选择不同的付出和获得资源。",
    );
    let credits = 0;
    for (const r of RESOURCES) {
      const rate = tradeRate(g, p, r);
      requireRule(give[r] % rate === 0, "付出的资源数量不符合港口兑换比例。");
      credits += give[r] / rate;
    }
    requireRule(credits === handCount(want), "兑换数量不正确。");
    requireRule(canAfford(me.hand, give) && canAfford(g.bank, want), "你或银行的资源不足。");
    transfer(me.hand, g.bank, give);
    transfer(g.bank, me.hand, want);
    g.offers = g.offers.filter((o) => o.from !== p);
    addLog(g, `${me.name} 完成了银行 / 港口兑换。`);
    return g;
  }
  if (a.type === "end") {
    attackFortress(g, p, random);
    updateAwards(g);
    checkWin(g);
    if ((g as Game).phase === "finished" || finishCloth(g, (i) => totalPoints(g, i))) return g;
    if (g.paired) {
      if (g.paired.stage === 1) {
        g.paired.stage = 2;
        g.current = (g.paired.primary + 3) % g.players.length;
      } else {
        g.paired.primary = (g.paired.primary + 1) % g.players.length;
        g.paired.stage = 1;
        g.current = g.paired.primary;
      }
    } else g.current = (g.current + 1) % g.players.length;
    g.turn++;
    g.phase = g.paired?.stage === 2 ? "main" : "roll";
    g.rolled = g.paired?.stage === 2;
    if (g.paired)
      addLog(
        g,
        `${g.players[g.current].name} 开始${g.paired.stage === 2 ? "额外行动：无需掷骰，可建造、海运兑换与使用旧发展卡。" : "主回合：掷骰、交易与建造。"}`,
      );
    g.devPlayed = false;
    g.dice = [];
    g.offers = [];
    g.pendingDiscards = {};
    checkWin(g);
    return g;
  }
  throw new Error("无法执行这个操作。");
}
export function applyAction(original: Game, actor: string, a: Action, random = secureRandom): Game {
  const next = applyGameAction(original, actor, a, random);
  if (next.sea) {
    const p = next.players.findIndex((x) => x.id === actor);
    if (["road", "ship", "move-ship"].includes(a.type) && a.at !== undefined) {
      discover(next, p, a.at);
      if (a.type !== "road") claimTribeReward(next, p, a.at);
      if (a.type === "move-ship" && advanced(next)?.warships?.includes(a.from!))
        advanced(next)!.warships = advanced(next)!.warships!.map((id) =>
          id === a.from ? a.at! : id,
        );
    }
    connectCloth(next);
    if (next.phase !== "finished") {
      enterGold(next);
      if (next.phase === "roll-resolution" && advanced(next)?.pendingRoll !== undefined) {
        const sum = advanced(next)!.pendingRoll!;
        delete advanced(next)!.pendingRoll;
        resolveDice(next, sum);
        enterGold(next);
      }
      enterPortChoice(next);
    }
    updateAwards(next);
    checkWin(next);
  }
  appendTableEvent(
    original,
    next,
    a,
    original.players.findIndex((p) => p.id === actor),
  );
  return next;
}
export function projectGame(g: Game, actor: string) {
  const self = g.players.findIndex((p) => p.id === actor);
  requireRule(self >= 0, "你没有这个房间的座位。");
  return {
    sea: publicSea(g.sea),
    paired: g.paired,
    serverNow: Date.now(),
    turnSeconds: g.turnSeconds ?? 0,
    stepSeconds: g.stepSeconds ?? 60,
    clock: g.clock,
    previousResult: g.previousResult,
    events: g.events ?? [],
    code: g.code,
    capacity: g.capacity,
    host: g.host,
    board: g.board,
    phase: g.phase,
    current: g.current,
    turn: g.turn,
    setupStep: g.setupStep,
    setupVertex: g.setupVertex,
    buildings: g.buildings,
    roads: g.roads,
    bank: g.bank,
    robber: g.robber,
    dice: g.dice,
    rolled: g.rolled,
    devPlayed: g.devPlayed,
    pendingDiscards: g.pendingDiscards,
    victims: g.victims,
    freeRoads: g.freeRoads,
    longest: g.longest,
    army: g.army,
    winner: g.winner,
    offers: g.offers,
    log: g.log,
    chat: g.chat,
    revision: g.revision,
    self,
    deckCount: g.deck.length,
    players: g.players.map((p, i) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      ready: p.ready,
      knights: p.knights,
      handCount: handCount(p.hand),
      devCount: p.dev.length,
      hand: i === self || g.phase === "finished" ? p.hand : null,
      dev: i === self || g.phase === "finished" ? p.dev : null,
      points: i === self || g.phase === "finished" ? totalPoints(g, i) : publicPoints(g, i),
      roadLength: roadLength(g, i),
    })),
  };
}
export type GameView = ReturnType<typeof projectGame>;
