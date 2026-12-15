import {
  initAdvanced,
  advancedSettlement,
  closedClothShips,
  type AdvancedPublic,
} from "./seafarers-advanced";
import { pirateShipAllowed } from "./seafarers-pirates";
import {
  RESOURCES,
  LABEL,
  isResource,
  shuffled,
  type Terrain,
  type Board,
  type Hand,
} from "./board";
import { makeSeaBoard, SEA_SCENARIOS, type SeaScenario } from "./seafarers-maps";
import type { Game, Building, Phase } from "./game";
import { resolveRef, type Ref } from "./i18n/core";
import { isle, isleError, isleLine, terrainRef } from "./isle/messages";

export type SeaPublic = {
  advanced?: AdvancedPublic;
  scenario: SeaScenario;
  ships: Record<number, number>;
  built: Record<number, number>;
  movedTurn: number;
  pirate: number;
  homes: Record<number, number[]>;
  visited: Record<number, number[]>;
  bonus: Record<number, number>;
  pendingGold: Record<number, number>;
  goldSources?: Record<number, { tile: number; count: number }[]>;
  goldResume: Phase;
  discovered: { tile: number; player: number; turn: number }[];
};
export type SeaState = SeaPublic & {
  tribeCards?: import("./game").DevKind[];
  fogDeck: Terrain[];
  fogNumbers: number[];
};
export type SeaPosition = {
  board: Board;
  buildings: Record<number, Building>;
  roads: Record<number, number>;
  sea?: SeaPublic;
};
export const seaTarget = (g: { sea?: SeaPublic }) =>
  g.sea ? SEA_SCENARIOS[g.sea.scenario].target : 10;
export const seaGoalRef = (g: { sea?: SeaPublic }): Ref =>
  g.sea?.scenario === "wonders"
    ? { k: "isle.goal.wonders" }
    : g.sea?.scenario === "pirates"
      ? { k: "isle.goal.pirates" }
      : { k: "isle.goal.points", p: { target: seaTarget(g) } };
/** The goal in Chinese, as it was always shown. */
export const seaGoal = (g: { sea?: SeaPublic }) => resolveRef([isle], "zh", seaGoalRef(g))!;
export const land = (r: Terrain) => r !== "sea" && r !== "fog";
export function initSeafarers(
  g: Game,
  scenario: SeaScenario,
  players: number,
  random: () => number,
) {
  g.board = makeSeaBoard(scenario, players, random);
  const expanded = players > 4;
  g.sea = {
    scenario,
    ships: {},
    built: {},
    movedTurn: -1,
    pirate: -1,
    homes: {},
    visited: {},
    bonus: {},
    pendingGold: {},
    goldResume: "main",
    discovered: [],
    fogDeck:
      scenario === "fog"
        ? shuffled<Terrain>(
            expanded
              ? [
                  "sea",
                  "sea",
                  "sea",
                  "gold",
                  "gold",
                  "gold",
                  "brick",
                  "brick",
                  "wood",
                  "wood",
                  "wool",
                  "wool",
                  "grain",
                  "grain",
                  "ore",
                  "ore",
                  "ore",
                  "desert",
                ]
              : [
                  "sea",
                  "sea",
                  "gold",
                  "gold",
                  "brick",
                  "brick",
                  "wood",
                  "wool",
                  "grain",
                  "grain",
                  "ore",
                  "ore",
                ],
            random,
          )
        : [],
    fogNumbers:
      scenario === "fog"
        ? shuffled(
            expanded
              ? [2, 2, 3, 3, 4, 5, 5, 6, 8, 9, 10, 11, 11, 12]
              : players === 3
                ? [3, 3, 4, 5, 6, 8, 9, 10, 11, 12]
                : [3, 4, 5, 6, 8, 9, 10, 11, 11, 12],
            random,
          )
        : [],
  };
  if (expanded && scenario === "desert") g.sea.pirate = g.board.tiles.length - 2;
  g.robber =
    (
      g.board.tiles.find((t) => t.resource === "desert") ??
      g.board.tiles.find((t) => t.number === 12)
    )?.id ?? -1;
  // A pirate at the frame is represented by -1. Scenario frame starts are water,
  // not extra productive hexes; choosing the frame never allows theft.
  initAdvanced(g, players, random);
  g.log = [
    {
      id: 0,
      ...isleLine("isle.log.seaStart", {
        scenario: { k: `isle.scenario.${scenario}` },
        goal: seaGoalRef(g),
      }),
    },
  ];
}
export function legalShips(g: SeaPosition, p: number, setupVertex?: number): number[] {
  const sea = g.sea;
  if (!sea || Object.values(sea.ships).filter((x) => x === p).length >= 15) return [];
  return g.board.edges
    .filter(
      (e) =>
        pirateShipAllowed(g, p, e.id) &&
        g.roads[e.id] === undefined &&
        sea.ships[e.id] === undefined &&
        !e.tiles.includes(sea.pirate) &&
        (e.tiles.length === 1 || e.tiles.some((t) => g.board.tiles[t].resource === "sea")) &&
        (setupVertex !== undefined
          ? [e.a, e.b].includes(setupVertex)
          : [e.a, e.b].some((v) =>
              g.buildings[v]
                ? g.buildings[v].owner === p
                : g.board.vertices[v].edges.some((id) => sea.ships[id] === p),
            )),
    )
    .map((e) => e.id);
}
export function legalSeaRoadEdge(g: SeaPosition, id: number) {
  const e = g.board.edges[id];
  return (
    !g.sea ||
    (g.sea.ships[id] === undefined && e.tiles.some((t) => land(g.board.tiles[t].resource)))
  );
}
export function legalSeaSettlement(g: SeaPosition, id: number, p: number, setup: boolean) {
  if (!g.sea) return true;
  if (!advancedSettlement(g, id, p, setup)) return false;
  const tiles = g.board.vertices[id].tiles.map((t) => g.board.tiles[t]);
  return tiles.some(
    (t) =>
      land(t.resource) &&
      (!setup || !["shores", "desert"].includes(g.sea!.scenario) || t.region === 0),
  );
}
export function movableShips(g: SeaPosition, p: number, turn: number): number[] {
  const s = g.sea;
  if (!s || s.movedTurn === turn) return [];
  const own = Object.keys(s.ships)
    .map(Number)
    .filter((id) => s.ships[id] === p);
  // A ship lies on a closed route if a simple ship path containing it connects
  // two distinct own buildings. Opponent buildings do not make that route open.
  const closed = closedClothShips(g, p);
  const homes = Object.keys(g.buildings)
    .map(Number)
    .filter((v) => g.buildings[v].owner === p);
  for (const home of homes) {
    const walk = (v: number, path: number[], seen: Set<number>) => {
      if (v !== home && g.buildings[v]?.owner === p) {
        path.forEach((e) => closed.add(e));
        return;
      }
      for (const id of g.board.vertices[v].edges) {
        if (s.ships[id] !== p || path.includes(id)) continue;
        const e = g.board.edges[id],
          to = e.a === v ? e.b : e.a;
        if (seen.has(to)) continue;
        seen.add(to);
        walk(to, [...path, id], seen);
        seen.delete(to);
      }
    };
    walk(home, [], new Set([home]));
  }
  return own.filter((id) => {
    const e = g.board.edges[id];
    if (s.built[id] === turn || closed.has(id) || e.tiles.includes(s.pirate)) return false;
    if (
      [e.a, e.b].some(
        (v) =>
          g.buildings[v]?.owner !== p &&
          !g.board.vertices[v].edges.some((other) => other !== id && s.ships[other] === p),
      )
    )
      return true;
    // Official FAQ: a circular open route may release an edge. If its only
    // building is on the circle, the movable edge must border that building.
    const walk = (v: number, seen: Set<number>): boolean => {
      if (v === e.b) return true;
      if (v !== e.a && g.buildings[v]?.owner === p) return false;
      for (const other of g.board.vertices[v].edges) {
        if (other === id || s.ships[other] !== p) continue;
        const edge = g.board.edges[other],
          to = edge.a === v ? edge.b : edge.a;
        if (seen.has(to)) continue;
        seen.add(to);
        if (walk(to, seen)) return true;
        seen.delete(to);
      }
      return false;
    };
    return walk(e.a, new Set([e.a]));
  });
}
export function shipDestinations(g: SeaPosition, p: number, from: number, turn: number) {
  if (!movableShips(g, p, turn).includes(from)) return [];
  const copy = { ...g, sea: { ...g.sea!, ships: { ...g.sea!.ships } } };
  delete copy.sea.ships[from];
  return legalShips(copy, p).filter((id) => id !== from);
}
export function seaSettlement(g: Game, p: number, vertex: number, setup: boolean) {
  const s = g.sea;
  if (!s) return;
  const regions = [
    ...new Set(
      g.board.vertices[vertex].tiles
        .map((id) => g.board.tiles[id].region)
        .filter((x): x is number => x !== undefined),
    ),
  ];
  if (setup) {
    s.homes[p] = [...new Set([...(s.homes[p] ?? []), ...regions])];
    return;
  }
  if (["fog", "tribes", "cloth", "pirates"].includes(s.scenario)) return;
  const amount = ["world", "wonders"].includes(s.scenario) ? 1 : 2;
  for (const region of regions) {
    if ((s.homes[p] ?? []).includes(region) || (s.visited[p] ?? []).includes(region)) continue;
    s.visited[p] = [...(s.visited[p] ?? []), region];
    s.bonus[p] = (s.bonus[p] ?? 0) + amount;
    g.log.push({
      id: (g.log.at(-1)?.id ?? 0) + 1,
      ...isleLine("isle.log.regionBonus", { name: g.players[p].name, count: amount }),
    });
  }
}
export function queueGold(g: Game, p: number, count: number, tile?: number) {
  if (g.sea && count > 0) {
    g.sea.pendingGold[p] = (g.sea.pendingGold[p] ?? 0) + count;
    if (tile !== undefined) {
      g.sea.goldSources ??= {};
      (g.sea.goldSources[p] ??= []).push({ tile, count });
    }
  }
}
export function goldPlayer(g: { sea?: SeaPublic; current: number; players: unknown[] }) {
  if (!g.sea) return -1;
  for (let offset = 0; offset < g.players.length; offset++) {
    const p = (g.current + offset) % g.players.length;
    if (g.sea.pendingGold[p] > 0) return p;
  }
  return -1;
}
export function enterGold(g: Game) {
  if (!g.sea || !Object.keys(g.sea.pendingGold).length) return;
  if (RESOURCES.every((r) => g.bank[r] === 0)) {
    g.sea.pendingGold = {};
    g.sea.goldSources = {};
    return;
  }
  if (g.phase !== "gold-choice") g.sea.goldResume = g.phase;
  g.phase = "gold-choice";
}
export function discover(g: Game, p: number, edgeId: number) {
  const s = g.sea;
  if (!s || s.scenario !== "fog") return;
  const e = g.board.edges[edgeId];
  const ids = [...new Set([e.a, e.b].flatMap((v) => g.board.vertices[v].tiles))];
  for (const id of ids) {
    const t = g.board.tiles[id];
    if (t.resource !== "fog") continue;
    const terrain = s.fogDeck.pop();
    if (!terrain) throw isleError("isle.err.exploreEmpty");
    t.resource = terrain;
    t.number = terrain === "sea" || terrain === "desert" ? 0 : s.fogNumbers.pop()!;
    s.discovered.push({ tile: id, player: p, turn: g.turn });
    const paid = isResource(terrain) && g.bank[terrain] > 0;
    if (terrain === "gold") queueGold(g, p, 1, id);
    else if (isResource(terrain) && paid) {
      g.bank[terrain]--;
      g.players[p].hand[terrain]++;
    }
    g.log.push({
      id: (g.log.at(-1)?.id ?? 0) + 1,
      ...isleLine(
        terrain === "gold"
          ? "isle.log.discoveredGold"
          : isResource(terrain)
            ? paid
              ? "isle.log.discoveredPaid"
              : "isle.log.discoveredUnpaid"
            : "isle.log.discovered",
        {
          name: g.players[p].name,
          terrain: terrainRef(terrain),
          number: t.number ? { k: "isle.log.tileNumber", p: { number: t.number } } : "",
        },
      ),
    });
  }
  s.discovered = s.discovered.slice(-24);
}
export function seaRouteLength(g: SeaPosition, p: number) {
  const s = g.sea!;
  let best = 0;
  const walk = (v: number, used: Set<number>, previous?: "road" | "ship") => {
    best = Math.max(best, used.size);
    if (used.size && g.buildings[v] && g.buildings[v].owner !== p) return;
    for (const id of g.board.vertices[v].edges) {
      const kind = g.roads[id] === p ? "road" : s.ships[id] === p ? "ship" : null;
      if (!kind || used.has(id) || (previous && previous !== kind && g.buildings[v]?.owner !== p))
        continue;
      used.add(id);
      const e = g.board.edges[id];
      walk(e.a === v ? e.b : e.a, used, kind);
      used.delete(id);
    }
  };
  for (const v of g.board.vertices)
    if (v.edges.some((id) => g.roads[id] === p || s.ships[id] === p)) walk(v.id, new Set());
  return best;
}
export function publicSea(s: SeaState | undefined): SeaPublic | undefined {
  if (!s) return undefined;
  const { fogDeck: _deck, fogNumbers: _numbers, tribeCards: _tribe, ...view } = s;
  return view;
}
export function goldCost(g: Game, p: number, cards: Partial<Hand>) {
  const n = Object.values(cards).reduce((a, b) => a + (b ?? 0), 0);
  return (
    n ===
    Math.min(
      g.sea?.pendingGold[p] ?? 0,
      RESOURCES.reduce((n, r) => n + g.bank[r], 0),
    )
  );
}
