import { RESOURCES, isResource, type Hand, type Resource } from "../../board";
import {
  COST,
  duoNeutralSpots,
  legalCities,
  legalRoads,
  legalSettlements,
  pieceCount,
  roadLength,
  tradeRate,
  type Action,
  type Offer,
} from "../../game";
import { legalRobberTiles } from "../../seafarers-advanced";
import type { AiView } from "./types";

/** Resource counts in RESOURCES order (wood, brick, wool, grain, ore). */
export type Vec = number[];
/** Ways out of 36 to roll each number token. */
export const PIPS = [0, 0, 1, 2, 3, 4, 5, 0, 5, 4, 3, 2, 1];
export const vec = (h?: Partial<Hand> | null): Vec => RESOURCES.map((r) => h?.[r] ?? 0);
export const toHand = (v: Vec): Hand => ({
  wood: v[0],
  brick: v[1],
  wool: v[2],
  grain: v[3],
  ore: v[4],
});
export const sum = (v: Vec) => v[0] + v[1] + v[2] + v[3] + v[4];
export const COSTS = {
  road: vec(COST.road),
  settlement: vec(COST.settlement),
  city: vec(COST.city),
  development: vec(COST.development),
};
export type Piece = keyof typeof COSTS;
export const ZERO: Vec = [0, 0, 0, 0, 0];

export const pick = <T>(items: T[], random: () => number): T =>
  items[Math.min(items.length - 1, Math.floor(random() * items.length))];
/** The highest-scoring item; the earliest one wins ties, so results are reproducible. */
export function best<T>(items: T[], score: (item: T) => number): T | undefined {
  let top: T | undefined,
    value = -Infinity;
  for (const item of items) {
    const s = score(item);
    if (s > value) {
      value = s;
      top = item;
    }
  }
  return top;
}

export const myHand = (view: AiView): Vec => vec(view.players[view.self].hand);
export const bankVec = (view: AiView): Vec => vec(view.bank);
export const ratesOf = (view: AiView, seat: number): Vec =>
  RESOURCES.map((r) => tradeRate(view, seat, r));

export function vertexPort(view: AiView, vertex: number): Resource | "any" | null {
  for (const port of view.board.ports) {
    const e = view.board.edges[port.edge];
    if (e.a === vertex || e.b === vertex) return port.resource;
  }
  return null;
}
/** Bank rates after also owning a building on `vertex`. */
export function ratesWith(view: AiView, seat: number, vertex: number): Vec {
  const rates = ratesOf(view, seat),
    port = vertexPort(view, vertex);
  if (port === "any") return rates.map((r) => Math.min(r, 3));
  if (port) rates[RESOURCES.indexOf(port)] = 2;
  return rates;
}

/** Pips per resource around one corner, ignoring the robber. */
export function vertexPips(view: AiView, vertex: number): Vec {
  const out = [0, 0, 0, 0, 0];
  for (const id of view.board.vertices[vertex].tiles) {
    const tile = view.board.tiles[id];
    if (isResource(tile.resource)) out[RESOURCES.indexOf(tile.resource)] += PIPS[tile.number] ?? 0;
  }
  return out;
}
/** Pips per resource a seat currently produces; the robber's hex yields nothing. */
export function seatPips(view: AiView, seat: number): Vec {
  const out = [0, 0, 0, 0, 0];
  for (const tile of view.board.tiles) {
    if (tile.id === view.robber || !isResource(tile.resource)) continue;
    const i = RESOURCES.indexOf(tile.resource);
    for (const v of tile.vertices) {
      const b = view.buildings[v];
      if (b?.owner === seat) out[i] += b.level * (PIPS[tile.number] ?? 0);
    }
  }
  return out;
}
/** Cards gained on each dice total, optionally with extra building levels on some corners. */
export function rollTable(view: AiView, seat: number, extra?: Record<number, number>): Vec[] {
  const table = Array.from({ length: 13 }, () => [0, 0, 0, 0, 0]);
  for (const tile of view.board.tiles) {
    if (tile.id === view.robber || !isResource(tile.resource) || !tile.number) continue;
    const i = RESOURCES.indexOf(tile.resource);
    for (const v of tile.vertices) {
      const b = view.buildings[v],
        level = (b?.owner === seat ? b.level : 0) + (extra?.[v] ?? 0);
      if (level) table[tile.number][i] += level;
    }
  }
  return table;
}

/** Whether `cost` can be paid from `hand`, trading surplus with the bank at `rates`. */
export function affordable(hand: Vec, cost: Vec, rates: Vec): boolean {
  let need = 0,
    credit = 0;
  for (let i = 0; i < 5; i++) {
    const d = cost[i] - hand[i];
    if (d > 0) need += d;
    else credit += Math.floor(-d / rates[i]);
  }
  return need <= credit;
}
export const missing = (hand: Vec, cost: Vec) =>
  cost.reduce((n, c, i) => n + Math.max(0, c - hand[i]), 0);
/**
 * The single bank trade that completes `cost`, or null when surplus or bank stock
 * falls short. `keep` marks cards worth holding; the least valuable surplus goes first.
 */
export function bankPlan(
  hand: Vec,
  cost: Vec,
  rates: Vec,
  bank: Vec,
  keep: Vec = ZERO,
): { give: Vec; want: Vec } | null {
  const want = cost.map((c, i) => Math.max(0, c - hand[i])),
    give = [0, 0, 0, 0, 0];
  let need = sum(want);
  if (want.some((n, i) => n > bank[i])) return null;
  const spare = hand.map((h, i) => (want[i] ? 0 : h - cost[i]));
  while (need > 0) {
    let choice = -1,
      value = Infinity;
    for (let i = 0; i < 5; i++) {
      if (spare[i] - give[i] < rates[i]) continue;
      // Cheap rates first, then cards we were not asked to keep, then the biggest pile.
      const v =
        rates[i] * 100 + Math.max(0, keep[i] - (spare[i] - give[i] - rates[i])) * 10 - spare[i];
      if (v < value) {
        value = v;
        choice = i;
      }
    }
    if (choice < 0) return null;
    give[choice] += rates[choice];
    need--;
  }
  return { give, want };
}
export const bankAction = (plan: { give: Vec; want: Vec }): Action => ({
  type: "bank",
  give: toHand(plan.give),
  want: toHand(plan.want),
});

export type Spot = { vertex: number; path: number[] };
const openCorner = (view: AiView, v: number) =>
  !view.buildings[v] && view.board.vertices[v].neighbors.every((n) => !view.buildings[n]);
/**
 * Corners this seat could settle after building at most `maxRoads` roads, each with
 * the shortest chain of free edges that reaches it (empty when it is legal now).
 */
export function reachableSpots(view: AiView, seat: number, maxRoads: number): Spot[] {
  const paths = new Map<number, number[]>(),
    queue: number[] = [];
  for (const v of view.board.vertices) {
    const b = view.buildings[v.id];
    if (b ? b.owner === seat : v.edges.some((e) => view.roads[e] === seat)) {
      paths.set(v.id, []);
      queue.push(v.id);
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const v = queue[head],
      path = paths.get(v)!;
    if (path.length >= maxRoads) continue;
    // A road may end at another player's building but never continues through it.
    if (view.buildings[v] && view.buildings[v].owner !== seat) continue;
    for (const e of view.board.vertices[v].edges) {
      if (view.roads[e] !== undefined) continue;
      const edge = view.board.edges[e],
        u = edge.a === v ? edge.b : edge.a;
      if (paths.has(u)) continue;
      paths.set(u, [...path, e]);
      queue.push(u);
    }
  }
  const spots: Spot[] = [];
  for (const [vertex, path] of paths) if (openCorner(view, vertex)) spots.push({ vertex, path });
  return spots;
}

export const withRoad = (view: AiView, edge: number, seat: number) => ({
  board: view.board,
  buildings: view.buildings,
  roads: { ...view.roads, [edge]: seat },
});
/** The legal road that makes this seat's longest route as long as possible. */
export function longestExtension(view: AiView, seat: number) {
  const now = roadLength(view, seat);
  let edge = -1,
    length = now;
  for (const e of legalRoads(view, seat)) {
    const n = roadLength(withRoad(view, e, seat), seat);
    if (n > length) {
      length = n;
      edge = e;
    }
  }
  return { now, edge, length };
}

export const piecesLeft = (view: AiView, seat: number) => ({
  road: 15 - pieceCount(view, seat, "road"),
  settlement: 5 - pieceCount(view, seat, "settlement"),
  city: 4 - pieceCount(view, seat, "city"),
});
export const others = (view: AiView) =>
  view.players.map((_, i) => i).filter((i) => i !== view.self);
/** Points as this seat sees them: its own total, everyone else's public score. */
export const seenPoints = (view: AiView) => view.players.map((p) => p.points);
/** The opponent with the most public points; more cards in hand breaks ties. */
export const leaderOf = (view: AiView) =>
  best(others(view), (i) => view.players[i].points * 100 + view.players[i].handCount)!;

export function playableCards(view: AiView) {
  if (view.devPlayed || !["roll", "main"].includes(view.phase)) return [];
  return (view.players[view.self].dev ?? []).filter((c) => c.kind !== "vp" && c.bought < view.turn);
}
/** Offers on the table that this seat is allowed to answer and has not rejected. */
export function offersToAnswer(view: AiView): Offer[] {
  const me = view.self;
  if (view.phase !== "main" || view.paired?.stage === 2) return [];
  return view.offers.filter(
    (o) =>
      o.from !== me &&
      (o.to === null || o.to === me) &&
      (me === view.current || o.from === view.current) &&
      !o.rejected?.includes(me),
  );
}
export const robberOnMe = (view: AiView) =>
  view.board.tiles[view.robber].number > 0 &&
  view.board.tiles[view.robber].vertices.some((v) => view.buildings[v]?.owner === view.self);
/** Robber hexes that do not hurt this seat; every legal hex when there is no such choice. */
export function robberChoices(view: AiView) {
  const legal = legalRobberTiles(view),
    clean = legal.filter((t) =>
      view.board.tiles[t].vertices.every((v) => view.buildings[v]?.owner !== view.self),
    );
  return clean.length ? clean : legal;
}
export const victimsOn = (view: AiView, tile: number) => [
  ...new Set(
    view.board.tiles[tile].vertices
      .map((v) => view.buildings[v]?.owner)
      // Seats only: a neutral settlement of the two-player variant holds no cards.
      .filter((o): o is number => o !== undefined && o !== view.self && !!view.players[o]),
  ),
];
/** The longest road of anyone else, neutral players of the two-player variant included. */
export const rivalRoad = (view: AiView) =>
  Math.max(
    0,
    ...others(view).map((i) => view.players[i].roadLength),
    ...(view.duo?.neutrals.map((n) => n.roadLength) ?? []),
  );

/** Remove `count` random cards from a hand, as a discard action. */
export function randomDiscard(hand: Vec, count: number, random: () => number): Action {
  const left = [...hand],
    cards = [0, 0, 0, 0, 0];
  for (let n = 0; n < count; n++) {
    let k = Math.floor(random() * sum(left));
    for (let i = 0; i < 5; i++) {
      if (k < left[i]) {
        left[i]--;
        cards[i]++;
        break;
      }
      k -= left[i];
    }
  }
  return { type: "discard", cards: toHand(cards) };
}
/** Discard `count` cards, giving up the ones furthest beyond `keep` first. */
export function discardKeeping(hand: Vec, count: number, keep: Vec): Action {
  const left = [...hand],
    cards = [0, 0, 0, 0, 0];
  for (let n = 0; n < count; n++) {
    const i = best([0, 1, 2, 3, 4], (r) => (left[r] > 0 ? left[r] - keep[r] : -Infinity))!;
    left[i]--;
    cards[i]++;
  }
  return { type: "discard", cards: toHand(cards) };
}

/**
 * A move that is legal whatever the level decided: the same conservative choice the
 * turn clock makes for an absent human. The runner uses it if a level's own answer
 * is ever rejected by the rules engine.
 */
export function safeAction(view: AiView, random: () => number): Action | null {
  const me = view.self,
    owed = view.pendingDiscards[me];
  if (view.phase === "discard" && owed > 0) return randomDiscard(myHand(view), owed, random);
  const offer = offersToAnswer(view)[0];
  if (offer) return { type: "reject", offerId: offer.id };
  if (view.current !== me) return null;
  if (view.phase === "setup-settlement")
    return { type: "settlement", at: pick(legalSettlements(view, me, true), random) };
  if (view.phase === "setup-road")
    return { type: "road", at: pick(legalRoads(view, me, view.setupVertex), random) };
  if (view.phase === "free-roads") return { type: "road", at: pick(legalRoads(view, me), random) };
  if (view.phase === "roll") return { type: "roll" };
  if (view.phase === "neutral-build" && view.duo?.pending) {
    const spot = pick(duoNeutralSpots(view, view.duo.pending.kind), random);
    return { type: "neutral-build", at: spot.at, neutral: spot.owner };
  }
  if (view.phase === "forced-return") {
    const cards = randomDiscard(myHand(view), 2, random).cards;
    return { type: "duo-return", cards };
  }
  if (view.phase === "robber") return { type: "robber", at: pick(legalRobberTiles(view), random) };
  if (view.phase === "steal") return { type: "steal", victim: pick(view.victims, random) };
  if (view.phase === "main") {
    const own = view.offers.find((o) => o.from === me);
    return own ? { type: "cancel-offer", offerId: own.id } : { type: "end" };
  }
  return null;
}

export { legalCities, legalRoads, legalSettlements, legalRobberTiles, roadLength };
