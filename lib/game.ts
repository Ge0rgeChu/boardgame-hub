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
  seaGoalRef,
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
import type { RefParams } from "./i18n/core";
import { isleError, isleLine, type IsleKey } from "./isle/messages";
import { isBotLevel, type BotLevel } from "./isle/ai/types";
import {
  DUO_DEV_BETWEEN_ROLLS,
  DUO_KNIGHT_TOKENS,
  DUO_NEUTRALS,
  DUO_TOKEN_START,
  duoNeutralStarts,
  duoSupply,
  duoTokenGain,
  type DuoState,
} from "./isle/duo";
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
  /** Set on AI seats only. Rooms saved before AI players simply have no such field. */
  bot?: BotLevel;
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
  | "roll-resolution"
  | "neutral-build"
  | "forced-return";
/** A table log line. k and p (added later) rebuild the text in another language. */
export type LogLine = { id: number; text: string; k?: string; p?: RefParams };
/** Pacing and own-turn memory for AI seats; server-only, never projected. */
export type BotSchedule = {
  /** Earliest time the next AI action may be applied. */
  at: number;
  seat?: number;
  turn?: number;
  /** Player trades the AI in `seat` proposed during `turn`. */
  offers?: number;
  offerUntil?: number;
};
export type Game = {
  ai?: BotSchedule;
  /** Two-player variant only; see lib/isle/duo.ts. */
  duo?: DuoState;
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
  log: LogLine[];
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
  level?: string;
  /** Which neutral player a `neutral-build` piece is for, when a spot suits both. */
  neutral?: number;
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
    log: [{ id: 0, ...isleLine("isle.log.newIsland") }],
    chat: [],
    revision: 0,
    receipts: [],
    createdAt: Date.now(),
  };
}
function requireRule(value: unknown, key: IsleKey): asserts value {
  if (!value) throw isleError(key);
}
export const handCount = (h: Partial<Hand>) => RESOURCES.reduce((n, r) => n + (h[r] || 0), 0);
export const canAfford = (h: Hand, cost: Partial<Hand>) =>
  RESOURCES.every((r) => h[r] >= (cost[r] || 0));
/** Adds a table log line: its Chinese text plus the key and params it was made from. */
export function addLog(g: Game, k: IsleKey, p?: RefParams) {
  g.log.push({ id: (g.log.at(-1)?.id || 0) + 1, ...isleLine(k, p) });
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
  requireRule(
    value && typeof value === "object" && !Array.isArray(value),
    "isle.err.chooseResources",
  );
  const src = value as Record<string, unknown>;
  requireRule(
    Object.keys(src).every((k) => RESOURCES.includes(k as Resource)),
    "isle.err.badResource",
  );
  const h = blankHand();
  for (const r of RESOURCES) {
    const n = src[r] ?? 0;
    requireRule(
      typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 24,
      "isle.err.badAmount",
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
          // A neutral player can hold the Longest Road, so its roads are counted too.
          [...g.players.map((_, p) => p), ...(g.duo ? DUO_NEUTRALS : [])].map((p) =>
            roadLength(g, p),
          ),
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
    addLog(g, "isle.log.won", {
      name: g.players[g.current].name,
      points: totalPoints(g, g.current),
    });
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
      // Neutral settlements (two-player variant) never receive resources.
      if (b && owed[b.owner]) owed[b.owner][t.resource] += b.level;
    }
  }
  for (const r of RESOURCES) {
    const total = owed.reduce((n, h) => n + h[r], 0),
      receivers = owed.filter((h) => h[r] > 0).length;
    if (total > g.bank[r] && receivers > 1) {
      addLog(g, "isle.log.bankShort", { resource: { k: `isle.res.${r}` } });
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
      if (!b || !remaining[b.owner]) continue;
      const amount = Math.min(b.level, remaining[b.owner][t.resource]);
      if (amount) {
        g.production.push({ tile: t.id, player: b.owner, resource: t.resource, amount });
        remaining[b.owner][t.resource] -= amount;
      }
    }
  }
}
function resolveDice(g: Game, sum: number) {
  // Two-player variant: after the first of the two rolls, play returns to the second roll.
  const again = g.duo?.rolls === 1;
  if (sum === 7) {
    g.resumePhase = again ? "roll" : "main";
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
    g.phase = again ? "roll" : "main";
  }
}
/** Seat `p`'s price for a trade-token action: 1 when not ahead on visible points, else 2. */
export function duoActionCost(g: Pick<Game, "buildings" | "longest" | "army">, p: number) {
  return publicPoints(g, p) <= publicPoints(g, 1 - p) ? 1 : 2;
}
/** Every place the current neutral piece could go, for either neutral player. */
export function duoNeutralSpots(
  g: import("./seafarers").SeaPosition,
  kind: "road" | "settlement",
): { owner: number; at: number }[] {
  return DUO_NEUTRALS.flatMap((owner) =>
    (kind === "road" ? legalRoads(g, owner) : legalSettlements(g, owner)).map((at) => ({
      owner,
      at,
    })),
  );
}
/**
 * Two-player variant: the current player just built a road or settlement, so a neutral
 * player gets one too. A settlement with no legal spot becomes a road; when nothing
 * fits (or the pieces ran out), the build is skipped so the turn can never stall.
 */
function oweNeutral(g: Game, built: "road" | "settlement") {
  if (!g.duo || g.phase === "finished") return;
  const kind = built === "settlement" && !duoNeutralSpots(g, "settlement").length ? "road" : built;
  if (!duoNeutralSpots(g, kind).length) {
    addLog(g, "isle.log.neutralSkipped");
    return;
  }
  g.duo.pending = { kind, resume: g.phase as "roll" | "main" | "free-roads" };
  g.phase = "neutral-build";
}
function gainTokens(g: Game, p: number, vertex: number) {
  if (!g.duo) return;
  const count = Math.min(duoTokenGain(g.board, vertex), duoSupply(g.duo));
  if (!count) return;
  g.duo.tokens[p] += count;
  addLog(g, "isle.log.duoTokens", { name: g.players[p].name, count });
}
function finishRobber(g: Game) {
  g.victims = [];
  g.phase = g.resumePhase;
}
function applyGameAction(original: Game, actor: string, a: Action, random = secureRandom): Game {
  const g = structuredClone(original);
  const p = g.players.findIndex((x) => x.id === actor);
  requireRule(p >= 0, "isle.err.noSeat");
  const me = g.players[p];
  requireRule(a && typeof a.type === "string", "isle.err.invalid");
  if (a.type === "chat") {
    requireRule(
      typeof a.text === "string" && a.text.trim().length > 0 && a.text.length <= 200,
      "isle.err.chatLength",
    );
    g.chat.push({ name: me.name, color: me.color, text: a.text.trim(), time: Date.now() });
    g.chat = g.chat.slice(-60);
    return g;
  }
  if (a.type === "rematch") {
    requireRule(g.phase === "finished", "isle.err.rematchAfterEnd");
    requireRule(actor === g.host, "isle.err.rematchHost");
    const players = g.players.map((x) => ({
      ...x,
      ready: !!x.bot,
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
      requireRule(actor === g.host, "isle.err.clockHost");
      requireRule(validClockSettings(a.turnSeconds, a.stepSeconds), "isle.err.clockRange");
      if ((g.turnSeconds ?? 0) === a.turnSeconds && (g.stepSeconds ?? 60) === a.stepSeconds)
        return g;
      g.turnSeconds = a.turnSeconds;
      g.stepSeconds = a.stepSeconds;
      g.players.forEach((x) => (x.ready = !!x.bot));
      if (g.turnSeconds)
        addLog(g, "isle.log.clockTimed", {
          name: me.name,
          turn: g.turnSeconds,
          step: String(g.stepSeconds),
        });
      else addLog(g, "isle.log.clockOff", { name: me.name });
      return g;
    }
    if (a.type === "ready") {
      me.ready = !!a.ready;
      return g;
    }
    if (a.type === "leave" || a.type === "kick") {
      const id = a.type === "leave" ? actor : a.playerId;
      requireRule(a.type === "leave" || g.host === actor, "isle.err.kickHost");
      requireRule(id !== g.host || a.type === "leave", "isle.err.kickSelf");
      g.players = g.players.filter((x) => x.id !== id);
      if (g.host === actor) {
        // AI seats cannot host: pass the room to a person, or empty it with the last one.
        g.host = g.players.find((x) => !x.bot)?.id || "";
        if (!g.host) g.players = [];
      }
      return g;
    }
    if (a.type === "add-bot") {
      requireRule(actor === g.host, "isle.err.botHost");
      requireRule(g.capacity >= 3 && g.capacity <= 4 && !g.sea, "isle.err.botBaseOnly");
      requireRule(isBotLevel(a.level), "isle.err.botLevel");
      requireRule(g.players.length < g.capacity, "isle.err.botFull");
      let n = 1;
      while (g.players.some((x) => x.name === `AI ${n}`)) n++;
      const bot = createPlayer(
        `bot:${crypto.randomUUID()}`,
        `AI ${n}`,
        [0, 1, 2, 3, 4, 5].find((c) => !g.players.some((x) => x.color === c))!,
      );
      bot.bot = a.level;
      bot.ready = true;
      g.players.push(bot);
      addLog(g, "isle.log.botJoined", { name: bot.name, level: { k: `isle.bot.${a.level}` } });
      return g;
    }
    requireRule(a.type === "start" && g.host === actor, "isle.err.waitHost");
    const duo = g.capacity === 2;
    requireRule(
      g.players.length >= (g.capacity > 4 ? 5 : duo ? 2 : 3) && g.players.length <= g.capacity,
      g.capacity > 4
        ? "isle.err.playersExtension"
        : duo
          ? "isle.err.playersDuo"
          : "isle.err.playersBase",
    );
    requireRule(
      g.players.every((x) => x.id === g.host || x.ready),
      "isle.err.notReady",
    );
    requireRule(
      !g.players.some((x) => x.bot) || (g.capacity >= 3 && g.capacity <= 4 && !g.sea),
      "isle.err.botBaseOnly",
    );
    if (g.sea && g.capacity === 4 && g.players.length === 3)
      initSeafarers(g, g.sea.scenario, 3, random);
    g.players = shuffled(g.players, random);
    g.phase = "setup-settlement";
    g.current = 0;
    if (g.capacity > 4) g.paired = { primary: 0, stage: 1 };
    startAdvanced(g);
    addLog(g, "isle.log.seatsShuffled", { name: g.players[0].name });
    if (duo && !g.sea) {
      // The two neutral players start with one settlement each and no road.
      duoNeutralStarts(g.board).forEach((vertex, i) => {
        g.buildings[vertex] = { owner: DUO_NEUTRALS[i], level: 1 };
      });
      g.duo = { tokens: g.players.map(() => DUO_TOKEN_START), rolls: 0, dice: [] };
      addLog(g, "isle.log.duoStart", { count: DUO_TOKEN_START });
    }
    return g;
  }
  requireRule(g.phase !== "finished", "isle.err.finished");
  if (a.type === "gold-choice") {
    requireRule(g.phase === "gold-choice" && goldPlayer(g) === p, "isle.err.goldTurn");
    const cards = validateHand(a.cards);
    requireRule(goldCost(g, p, cards) && canAfford(g.bank, cards), "isle.err.goldPick");
    transfer(g.bank, me.hand, cards);
    delete g.sea!.pendingGold[p];
    if (g.sea!.goldSources) delete g.sea!.goldSources[p];
    addLog(g, "isle.log.goldTaken", { name: me.name, count: handCount(cards) });
    if (!Object.keys(g.sea!.pendingGold).length || handCount(g.bank) === 0) {
      g.sea!.pendingGold = {};
      g.sea!.goldSources = {};
      g.phase = g.sea!.goldResume;
    }
    return g;
  }
  if (a.type === "discard") {
    requireRule(g.phase === "discard" && g.pendingDiscards[p] > 0, "isle.err.noDiscard");
    const cards = validateHand(a.cards);
    requireRule(handCount(cards) === g.pendingDiscards[p], "isle.err.discardCount");
    requireRule(canAfford(me.hand, cards), "isle.err.handShort");
    transfer(me.hand, g.bank, cards);
    delete g.pendingDiscards[p];
    addLog(g, "isle.log.discarded", { name: me.name, count: handCount(cards) });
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
    requireRule(g.paired?.stage !== 2, "isle.err.pairedTrade");
  if (a.type === "offer") {
    requireRule(g.phase === "main", "isle.err.tradeAfterRoll");
    const give = validateHand(a.give),
      want = validateHand(a.want);
    requireRule(handCount(give) > 0 && handCount(want) > 0, "isle.err.tradeBothSides");
    requireRule(
      RESOURCES.every((r) => !give[r] || !want[r]),
      "isle.err.tradeSameResource",
    );
    requireRule(canAfford(me.hand, give), "isle.err.offerShort");
    const to = p === g.current ? (a.to ?? null) : g.current;
    requireRule(
      to === null || (Number.isInteger(to) && to >= 0 && to < g.players.length && to !== p),
      "isle.err.tradePartner",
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
    requireRule(g.phase === "main", "isle.err.cannotAnswer");
    const o = g.offers.find((o) => o.id === a.offerId);
    requireRule(
      o &&
        o.from !== p &&
        (o.to === null || o.to === p) &&
        (p === g.current || o.from === g.current),
      "isle.err.notRecipient",
    );
    o.rejected = [...new Set([...(o.rejected ?? []), p])];
    return g;
  }
  if (a.type === "accept") {
    requireRule(g.phase === "main", "isle.err.cannotTrade");
    const o = g.offers.find((o) => o.id === a.offerId);
    requireRule(
      o &&
        o.from !== p &&
        (o.to === null || o.to === p) &&
        (p === g.current || o.from === g.current),
      "isle.err.offerGone",
    );
    requireRule(!o.rejected?.includes(p), "isle.err.offerRejected");
    const sender = g.players[o.from];
    requireRule(
      canAfford(sender.hand, o.give) && canAfford(me.hand, o.want),
      "isle.err.offerChanged",
    );
    transfer(sender.hand, me.hand, o.give);
    transfer(me.hand, sender.hand, o.want);
    g.offers = [];
    addLog(g, "isle.log.traded", { from: sender.name, to: me.name });
    return g;
  }
  requireRule(p === g.current, "isle.err.notYourTurn");
  if (a.type === "neutral-build") {
    const duo = g.duo,
      pending = duo?.pending;
    requireRule(duo && pending && g.phase === "neutral-build", "isle.err.duoNoNeutral");
    const fits = duoNeutralSpots(g, pending.kind).filter(
      (s) => s.at === a.at && (a.neutral === undefined || s.owner === a.neutral),
    );
    requireRule(
      fits.length,
      pending.kind === "road" ? "isle.err.roadHere" : "isle.err.settlementHere",
    );
    requireRule(fits.length === 1, "isle.err.duoWhichNeutral");
    const { owner, at } = fits[0];
    if (pending.kind === "road") g.roads[at] = owner;
    else g.buildings[at] = { owner, level: 1 };
    addLog(g, pending.kind === "road" ? "isle.log.neutralRoad" : "isle.log.neutralSettlement", {
      name: me.name,
      neutral: { k: `isle.neutral.${owner}` },
    });
    delete duo.pending;
    g.phase = pending.resume;
    // The neutral road may have taken the last spot for the second free road.
    if (g.phase === "free-roads" && (!g.freeRoads || !legalRoads(g, p).length)) {
      g.freeRoads = 0;
      g.phase = g.resumePhase;
    }
    updateAwards(g);
    checkWin(g);
    return g;
  }
  if (a.type === "duo-return") {
    const duo = g.duo;
    requireRule(duo?.forced && g.phase === "forced-return", "isle.err.duoNoReturn");
    const cards = validateHand(a.cards);
    requireRule(handCount(cards) === 2, "isle.err.duoReturnCount");
    requireRule(canAfford(me.hand, cards), "isle.err.handShort");
    transfer(me.hand, g.players[1 - p].hand, cards);
    delete duo.forced;
    g.phase = g.resumePhase;
    addLog(g, "isle.log.duoReturned", { name: me.name, victim: g.players[1 - p].name });
    return g;
  }
  if (["duo-forced-trade", "duo-robber-home", "duo-sell-knight"].includes(a.type)) {
    const duo = g.duo;
    requireRule(duo, "isle.err.impossible");
    // Before the first roll or in the action phase; never between the two rolls.
    requireRule(
      g.phase === "main" || (g.phase === "roll" && duo.rolls === 0),
      "isle.err.duoTokenTime",
    );
    if (a.type === "duo-sell-knight") {
      requireRule(!duo.knightSold, "isle.err.duoKnightOnce");
      requireRule(me.knights > 0, "isle.err.duoNoKnight");
      const count = Math.min(DUO_KNIGHT_TOKENS, duoSupply(duo));
      requireRule(count > 0, "isle.err.duoNoSupply");
      me.knights--;
      duo.tokens[p] += count;
      duo.knightSold = true;
      // The holder sets Largest Army aside; it then goes only to a sole leader with 3 or
      // more, so a tie after the discard leaves it with nobody.
      if (g.army === p) g.army = null;
      updateAwards(g);
      addLog(g, "isle.log.duoKnightSold", { name: me.name, count });
      return g;
    }
    requireRule(!duo.spent, "isle.err.duoTokenOnce");
    const cost = duoActionCost(g, p);
    if (duo.tokens[p] < cost) throw isleError("isle.err.duoTokenShort", { cost });
    if (a.type === "duo-robber-home") {
      const desert = g.board.tiles.find((t) => t.resource === "desert")!.id;
      requireRule(g.robber !== desert, "isle.err.duoRobberHome");
      g.robber = desert;
      addLog(g, "isle.log.duoRobberHome", { name: me.name, cost });
    } else {
      const victim = g.players[1 - p],
        count = Math.min(2, handCount(victim.hand));
      requireRule(count > 0, "isle.err.duoForcedEmpty");
      // Two cards must go back, and they may include the ones just drawn.
      requireRule(handCount(me.hand) + count >= 2, "isle.err.duoForcedShort");
      const taken: Resource[] = [];
      for (let i = 0; i < count; i++) {
        const cards = RESOURCES.flatMap((r) => Array(victim.hand[r]).fill(r) as Resource[]),
          r = cards[randomIndex(cards.length, random)];
        transfer(victim.hand, me.hand, { [r]: 1 });
        taken.push(r);
      }
      duo.forced = { taken };
      g.resumePhase = g.phase;
      g.phase = "forced-return";
      g.offers = [];
      // The log names the count only; which cards moved stays between the two players.
      addLog(g, "isle.log.duoForced", { name: me.name, victim: victim.name, cost, count });
    }
    duo.tokens[p] -= cost;
    duo.spent = true;
    return g;
  }
  if (g.phase === "setup-port" || g.phase === "place-port") {
    const ad = advanced(g)!,
      setup = g.phase === "setup-port",
      ports = setup ? ad.portQueue! : ad.heldPorts![p];
    requireRule(
      a.type === "place-port" &&
        a.at !== undefined &&
        legalPortEdges(g, setup ? undefined : p).includes(a.at),
      "isle.err.portEdge",
    );
    const index = setup ? ad.portIndex! : (a.from ?? 0);
    requireRule(Number.isInteger(index) && index >= 0 && index < ports.length, "isle.err.portHeld");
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
    addLog(g, "isle.log.portPlaced", { name: me.name });
    return g;
  }
  if (g.phase === "setup-settlement") {
    requireRule(
      a.type === "settlement" && a.at !== undefined && legalSettlements(g, p, true).includes(a.at),
      "isle.err.setupSettlement",
    );
    g.buildings[a.at] = { owner: p, level: 1 };
    seaSettlement(g, p, a.at, true);
    g.setupVertex = a.at;
    gainTokens(g, p, a.at);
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
      g.setupStep < g.players.length
        ? "isle.log.setupSettlement1"
        : g.setupStep < g.players.length * 2
          ? "isle.log.setupSettlement2"
          : "isle.log.setupSettlement3",
      { name: me.name },
    );
    return g;
  }
  if (g.phase === "setup-road") {
    requireRule(
      a.at !== undefined &&
        ((a.type === "road" && legalRoads(g, p, g.setupVertex).includes(a.at)) ||
          (a.type === "ship" && legalShips(g, p, g.setupVertex).includes(a.at))),
      "isle.err.setupRoad",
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
      addLog(g, "isle.log.setupDone", { goal: seaGoalRef(g) });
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
    requireRule(g.phase === "roll" && !g.rolled, "isle.err.rolled");
    g.production = [];
    const duo = g.duo,
      first = duo?.rolls === 1 ? duo.dice[0][0] + duo.dice[0][1] : 0;
    // Two-player variant: the second roll is thrown again until its total differs.
    do g.dice = rollDice(random);
    while (g.dice[0] + g.dice[1] === first);
    const sum = g.dice[0] + g.dice[1];
    if (duo) {
      duo.rolls = first ? 2 : 1;
      duo.dice = [...duo.dice, [...g.dice]];
      g.rolled = duo.rolls === 2;
      addLog(g, "isle.log.duoRolled", {
        name: me.name,
        nth: duo.rolls,
        sum,
        dice: g.dice.join(" + "),
      });
    } else {
      g.rolled = true;
      addLog(g, "isle.log.rolled", { name: me.name, sum, dice: g.dice.join(" + ") });
    }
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
      "isle.err.pirateHex",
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
    addLog(g, "isle.log.pirateMoved", { name: me.name });
    if (g.victims.length) g.phase = "steal";
    else finishRobber(g);
    return g;
  }
  if (a.type === "robber") {
    requireRule(
      g.phase === "robber" && Number.isInteger(a.at) && legalRobberTiles(g).includes(a.at!),
      "isle.err.robberHex",
    );
    g.robber = a.at!;
    if (advanced(g)?.villages) advanced(g)!.clothTheft = false;
    g.victims = [
      ...new Set(
        g.board.tiles[g.robber].vertices
          .map((v) => g.buildings[v]?.owner)
          // Only seated players can be robbed; neutral settlements hold no cards.
          .filter((n): n is number => n !== undefined && n !== p && !!g.players[n]),
      ),
    ];
    addLog(g, "isle.log.robberMoved", { name: me.name });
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
      "isle.err.noCloth",
    );
    ad.cloth![a.victim]--;
    ad.cloth![p] = (ad.cloth![p] ?? 0) + 1;
    addLog(g, "isle.log.clothStolen", { name: me.name, victim: g.players[a.victim].name });
    finishRobber(g);
    return g;
  }
  if (a.type === "steal") {
    requireRule(
      g.phase === "steal" && a.victim !== undefined && g.victims.includes(a.victim),
      "isle.err.stealTarget",
    );
    const victim = g.players[a.victim],
      cards = RESOURCES.flatMap((r) => Array(victim.hand[r]).fill(r) as Resource[]);
    if (cards.length) {
      const r = cards[randomIndex(cards.length, random)];
      transfer(victim.hand, me.hand, { [r]: 1 });
      addLog(g, "isle.log.stole", { name: me.name, victim: victim.name });
    } else addLog(g, "isle.log.nothingToSteal", { victim: victim.name });
    finishRobber(g);
    return g;
  }
  if (a.type === "play-dev") {
    requireRule(["roll", "main"].includes(g.phase) && !g.devPlayed, "isle.err.oneDev");
    requireRule(
      DUO_DEV_BETWEEN_ROLLS || !(g.duo?.rolls === 1 && g.phase === "roll"),
      "isle.err.duoDevBetween",
    );
    const index = me.dev.findIndex((c) => c.id === a.cardId),
      card = me.dev[index];
    requireRule(card && card.kind !== "vp" && card.bought < g.turn, "isle.err.devNotNow");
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
        "isle.err.plentyPick",
      );
      const h = blankHand();
      for (const r of a.resources) {
        requireRule(RESOURCES.includes(r), "isle.err.badResource");
        h[r]++;
      }
      requireRule(canAfford(g.bank, h), "isle.err.bankShort");
      transfer(g.bank, me.hand, h);
    }
    if (card.kind === "monopoly") {
      requireRule(a.resource && RESOURCES.includes(a.resource), "isle.err.chooseResource");
      for (let i = 0; i < g.players.length; i++)
        if (i !== p)
          transfer(g.players[i].hand, me.hand, { [a.resource]: g.players[i].hand[a.resource] });
    }
    me.dev.splice(index, 1);
    g.devPlayed = true;
    g.offers = [];
    addLog(g, "isle.log.devPlayed", { name: me.name, card: { k: `isle.dev.${card.kind}` } });
    updateAwards(g);
    checkWin(g);
    return g;
  }
  if (g.phase === "free-roads") {
    requireRule(
      a.at !== undefined &&
        ((a.type === "road" && legalRoads(g, p).includes(a.at)) ||
          (a.type === "ship" && legalShips(g, p).includes(a.at))),
      "isle.err.freeRoad",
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
    if (a.type === "road") oweNeutral(g, "road");
    return g;
  }
  requireRule(g.phase === "main", "isle.err.finishStep");
  if (a.type === "claim-wonder" || a.type === "build-wonder") {
    const ad = advanced(g),
      w = ad?.wonders?.find((w) => w.id === a.wonderId);
    requireRule(w, "isle.err.noWonder");
    if (a.type === "claim-wonder") {
      requireRule(
        wonderEligible(g, p, w.id, totalPoints(g, p), roadLength(g, p)),
        "isle.err.wonderClaim",
      );
      w.owner = p;
      addLog(g, "isle.log.wonderClaimed", { name: me.name, wonder: { k: `isle.wonder.${w.id}` } });
    } else {
      requireRule(w.owner === p && w.level < 4, "isle.err.wonderOwn");
      requireRule(canAfford(me.hand, WONDERS[w.id].cost), "isle.err.wonderCost");
      transfer(me.hand, g.bank, WONDERS[w.id].cost);
      w.level++;
      g.offers = g.offers.filter((o) => o.from !== p);
      addLog(g, "isle.log.wonderBuilt", {
        name: me.name,
        wonder: { k: `isle.wonder.${w.id}` },
        level: w.level,
      });
    }
    return g;
  }
  if (a.type === "move-ship") {
    requireRule(
      g.sea &&
        a.from !== undefined &&
        a.at !== undefined &&
        shipDestinations(g, p, a.from, g.turn).includes(a.at),
      "isle.err.moveShip",
    );
    delete g.sea.ships[a.from];
    delete g.sea.built[a.from];
    g.sea.ships[a.at] = p;
    g.sea.built[a.at] = g.turn;
    g.sea.movedTurn = g.turn;
    addLog(g, "isle.log.shipMoved", { name: me.name });
    updateAwards(g);
    checkWin(g);
    return g;
  }
  if (["road", "ship", "settlement", "city", "development"].includes(a.type)) {
    requireRule(canAfford(me.hand, COST[a.type]), "isle.err.buildCost");
    if (a.type === "ship") {
      requireRule(
        g.sea && a.at !== undefined && legalShips(g, p).includes(a.at),
        "isle.err.shipHere",
      );
      g.sea.ships[a.at] = p;
      g.sea.built[a.at] = g.turn;
    }
    if (a.type === "road") {
      requireRule(a.at !== undefined && legalRoads(g, p).includes(a.at), "isle.err.roadHere");
      g.roads[a.at] = p;
    }
    if (a.type === "settlement") {
      requireRule(
        a.at !== undefined && legalSettlements(g, p).includes(a.at),
        "isle.err.settlementHere",
      );
      g.buildings[a.at] = { owner: p, level: 1 };
      seaSettlement(g, p, a.at, false);
    }
    if (a.type === "city") {
      requireRule(a.at !== undefined && legalCities(g, p).includes(a.at), "isle.err.cityHere");
      g.buildings[a.at] = { owner: p, level: 2 };
    }
    if (a.type === "development") {
      requireRule(g.deck.length, "isle.err.devSoldOut");
      me.dev.push({ id: crypto.randomUUID(), kind: g.deck.pop()!, bought: g.turn });
    }
    transfer(me.hand, g.bank, COST[a.type]);
    g.offers = g.offers.filter((o) => o.from !== p);
    addLog(
      g,
      a.type === "ship"
        ? "isle.log.built.ship"
        : a.type === "development"
          ? "isle.log.built.development"
          : a.type === "city"
            ? "isle.log.built.city"
            : a.type === "settlement"
              ? "isle.log.built.settlement"
              : "isle.log.built.road",
      { name: me.name },
    );
    if (a.type === "settlement") gainTokens(g, p, a.at!);
    updateAwards(g);
    checkWin(g);
    if (a.type === "road" || a.type === "settlement") oweNeutral(g, a.type);
    return g;
  }
  if (a.type === "bank") {
    const give = validateHand(a.give),
      want = validateHand(a.want);
    requireRule(
      handCount(give) > 0 && handCount(want) > 0 && RESOURCES.every((r) => !give[r] || !want[r]),
      "isle.err.bankSame",
    );
    let credits = 0;
    for (const r of RESOURCES) {
      const rate = tradeRate(g, p, r);
      requireRule(give[r] % rate === 0, "isle.err.bankRate");
      credits += give[r] / rate;
    }
    requireRule(credits === handCount(want), "isle.err.bankCount");
    requireRule(canAfford(me.hand, give) && canAfford(g.bank, want), "isle.err.bankHand");
    transfer(me.hand, g.bank, give);
    transfer(g.bank, me.hand, want);
    g.offers = g.offers.filter((o) => o.from !== p);
    addLog(g, "isle.log.bankTrade", { name: me.name });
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
      addLog(g, g.paired.stage === 2 ? "isle.log.pairedExtra" : "isle.log.pairedMain", {
        name: g.players[g.current].name,
      });
    g.devPlayed = false;
    g.dice = [];
    g.offers = [];
    g.pendingDiscards = {};
    if (g.duo) g.duo = { tokens: g.duo.tokens, rolls: 0, dice: [] };
    checkWin(g);
    return g;
  }
  throw isleError("isle.err.impossible");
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
  requireRule(self >= 0, "isle.err.noSeat");
  const revealHands = g.phase === "finished" && !g.players.some((p) => p.bot);
  return {
    sea: publicSea(g.sea),
    paired: g.paired,
    duo: g.duo
      ? {
          tokens: g.duo.tokens,
          supply: duoSupply(g.duo),
          rolls: g.duo.rolls,
          dice: g.duo.dice,
          spent: !!g.duo.spent,
          knightSold: !!g.duo.knightSold,
          pending: g.duo.pending,
          /** What a trade-token action costs the viewer right now. */
          cost: duoActionCost(g, self),
          // Only the two traders may see which cards a forced trade drew.
          forced: g.duo.forced ? { taken: self < 2 ? g.duo.forced.taken : null } : undefined,
          neutrals: DUO_NEUTRALS.map((owner) => ({
            owner,
            roadLength: roadLength(g, owner),
            roads: pieceCount(g, owner, "road"),
            settlements: pieceCount(g, owner, "settlement"),
          })),
        }
      : undefined,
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
      bot: p.bot,
      knights: p.knights,
      handCount: handCount(p.hand),
      devCount: p.dev.length,
      hand: i === self || revealHands ? p.hand : null,
      dev: i === self || revealHands ? p.dev : null,
      points: i === self || g.phase === "finished" ? totalPoints(g, i) : publicPoints(g, i),
      roadLength: roadLength(g, i),
    })),
  };
}
export type GameView = ReturnType<typeof projectGame>;
