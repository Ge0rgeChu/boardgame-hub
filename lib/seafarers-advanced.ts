import { RESOURCES, shuffled, type Resource, type Hand, type Board, type Port } from "./board";
import type { Game, Phase, DevKind } from "./game";
import type { SeaPosition, SeaPublic } from "./seafarers";
import {
  mapTile,
  mapVertex,
  mapEdge,
  TRIBE_REWARDS,
  CLOTH_VILLAGES,
  PIRATE_MARKERS,
  type MapPoint,
} from "./seafarers-layouts";
import type { RefParams } from "./i18n/core";
import { isleLine, type IsleKey } from "./isle/messages";
export type Reward = {
  edge: number;
  kind: "vp" | "dev" | "port";
  resource?: Resource | "any";
  owner?: number;
};
export type Village = { vertex: number; number: number; stock: number; partners: number[] };
export type WonderId =
  "wall" | "bridge" | "theater" | "castle" | "monument" | "lighthouse" | "library";
export const WONDERS: Record<WonderId, { name: string; cost: Partial<Hand>; requires: string }> = {
  wall: {
    name: "长城",
    cost: { brick: 3, wood: 1, grain: 1 },
    requires: "在任一城墙标记处有自己的建筑",
  },
  bridge: {
    name: "大桥",
    cost: { wood: 3, wool: 1, grain: 1 },
    requires: "在任一桥头标记处有自己的建筑",
  },
  theater: { name: "大剧院", cost: { brick: 1, wood: 1, wool: 3 }, requires: "拥有两座城市" },
  castle: {
    name: "城堡",
    cost: { brick: 1, grain: 1, ore: 3 },
    requires: "拥有一座城市，且至少 6 分",
  },
  monument: {
    name: "纪念碑",
    cost: { grain: 3, ore: 2 },
    requires: "拥有港口城市，且有至少五段的连续路线",
  },
  lighthouse: {
    name: "灯塔",
    cost: { wood: 3, wool: 1, grain: 1 },
    requires: "在任一灯塔标记处有自己的建筑",
  },
  library: { name: "大图书馆", cost: { brick: 1, wood: 1, wool: 3 }, requires: "拥有两座城市" },
};
export type AdvancedPublic = {
  rewards?: Reward[];
  heldPorts?: Record<number, (Resource | "any")[]>;
  portResume?: Phase;
  portPlayer?: number;
  portQueue?: (Resource | "any")[];
  portIndex?: number;
  villages?: Village[];
  cloth?: Record<number, number>;
  clothBank?: number;
  clothTheft?: boolean;
  sharedWinners?: number[];
  wonders?: { id: WonderId; owner: number | null; level: number }[];
  markers?: { wall: number[]; bridge: number[]; lighthouse: number[]; blocked: number[] };
  forts?: { owner: number; vertex: number; beach: number; home: number; health: number }[];
  warships?: number[];
  fleetPath?: number[];
  fleetSkip?: number;
  pendingRoll?: number;
  battle?: {
    id: number;
    kind: "fleet" | "fort";
    player: number;
    die: number;
    strength: number;
    result: "win" | "loss" | "tie";
    removed: number[];
    remaining?: number;
  };
};
const log = (g: Game, k: IsleKey, p?: RefParams) => {
  g.log.push({ id: (g.log.at(-1)?.id ?? 0) + 1, ...isleLine(k, p) });
  g.log = g.log.slice(-80);
};
export const advanced = (g: { sea?: SeaPublic }) => g.sea?.advanced;
export function initAdvanced(g: Game, players: number, random: () => number) {
  const s = g.sea!,
    n = players > 4 ? 6 : 4,
    b = g.board;
  const a: AdvancedPublic = {};
  if (s.scenario === "tribes") {
    const specs = TRIBE_REWARDS[n],
      ports = shuffled<Resource | "any">(
        [...RESOURCES, ...Array(n === 6 ? 3 : 1).fill("any")],
        random,
      );
    a.rewards = [
      ...specs.vp.map((at) => ({ edge: mapEdge(b, at), kind: "vp" as const })),
      ...specs.dev.map((at) => ({ edge: mapEdge(b, at), kind: "dev" as const })),
      ...specs.port.map((at, i) => ({
        edge: mapEdge(b, at),
        kind: "port" as const,
        resource: ports[i],
      })),
    ];
    a.heldPorts = {};
    s.pirate = mapTile(b, n === 6 ? 6 : 0, 2).id;
  }
  if (s.scenario === "cloth") {
    a.villages = CLOTH_VILLAGES[n].map(([r, c, v, number]) => ({
      vertex: mapVertex(b, [r, c, v]),
      number,
      stock: 5,
      partners: [],
    }));
    a.cloth = {};
    a.clothBank = 10;
    s.pirate = mapTile(b, 3, n === 6 ? 7 : 5).id;
  }
  if (s.scenario === "pirates") {
    const spec = PIRATE_MARKERS[n];
    a.forts = spec.forts.map((at, p) => ({
      owner: p,
      vertex: mapVertex(b, at),
      beach: mapVertex(b, spec.beaches[p]),
      home: mapVertex(b, spec.homes[p]),
      health: 3,
    }));
    a.warships = [];
    a.fleetPath = spec.path.map(([r, c]) => mapTile(b, r, c).id);
    if (n === 6) a.fleetSkip = mapTile(b, 3, 2).id;
    s.pirate = a.fleetPath[0];
    g.robber = -1;
  }
  if (s.scenario === "wonders") {
    a.wonders = (Object.keys(WONDERS) as WonderId[])
      .filter((_, i) => n === 6 || i < 5)
      .map((id) => ({ id, owner: null, level: 0 }));
    const bridge = (
        n === 6
          ? [
              [5, 3, 1],
              [6, 4, 4],
            ]
          : [
              [5, 1, 1],
              [6, 2, 4],
            ]
      ) as MapPoint[],
      light = (
        n === 6
          ? [
              [0, 2, 1],
              [1, 4, 4],
            ]
          : []
      ) as MapPoint[];
    const wall = [
      ...new Set(
        b.edges
          .filter(
            (e) =>
              e.tiles.length === 2 &&
              e.tiles.some((t) => b.tiles[t].resource === "desert") &&
              e.tiles.some((t) => b.tiles[t].region === 0),
          )
          .flatMap((e) => [e.a, e.b]),
      ),
    ];
    const blocked = [...bridge, ...light].flatMap(([r, c, v]) => [
      mapVertex(b, [r, c, (v + 5) % 6]),
      mapVertex(b, [r, c, (v + 1) % 6]),
    ]);
    a.markers = {
      wall,
      bridge: bridge.map((at) => mapVertex(b, at)),
      lighthouse: light.map((at) => mapVertex(b, at)),
      blocked,
    };
    s.pirate = -1;
  }
  if (s.scenario === "world") {
    a.portQueue = shuffled<Resource | "any">(
      [...RESOURCES, ...(n === 6 ? (["wool"] as const) : []), ...Array(5).fill("any")],
      random,
    );
    a.portIndex = 0;
    g.robber = -1;
    s.pirate = -1;
  }
  if (Object.keys(a).length) s.advanced = a;
}
export function startAdvanced(g: Game) {
  const a = advanced(g);
  if (!a) return;
  if (a.rewards)
    g.sea!.tribeCards = Array.from(
      { length: a.rewards.filter((r) => r.kind === "dev").length },
      () => g.deck.pop()!,
    );
  if (a.forts) {
    a.forts = a.forts.slice(0, g.players.length);
    const n = g.capacity > 4 ? 6 : 4;
    for (const f of a.forts) {
      g.buildings[f.home] = { owner: f.owner, level: 1 };
      const edge = mapEdge(g.board, PIRATE_MARKERS[n].ships[f.owner]);
      g.sea!.ships[edge] = f.owner;
      g.sea!.built[edge] = 0;
    }
    g.deck =
      g.players.length === 3
        ? g.deck.filter((c) => c !== "vp")
        : g.deck.map((c) => (c === "vp" ? "knight" : c));
  }
  if (a.portQueue) {
    g.phase = "setup-port";
    g.current = 0;
  }
}
export function advancedSettlement(g: SeaPosition, id: number, p: number, setup: boolean) {
  const s = g.sea,
    a = s?.advanced;
  if (!a) return true;
  const v = g.board.vertices[id],
    ts = v.tiles.map((i) => g.board.tiles[i]);
  if (a.rewards || a.villages) return ts.some((t) => t.number > 0);
  if (a.forts) {
    if (ts.some((t) => t.region === 0)) return true;
    return !setup && a.forts.some((f) => f.owner === p && f.beach === id);
  }
  if (setup && a.markers)
    return ts.some((t) => t.region === 0) && !Object.values(a.markers).flat().includes(id);
  return true;
}
export function legalRobberTiles(g: { board: Board; robber: number; sea?: SeaPublic }) {
  if (g.sea?.advanced?.forts) return [];
  return g.board.tiles
    .filter(
      (t) =>
        t.id !== g.robber &&
        !["sea", "fog"].includes(t.resource) &&
        (!(g.sea?.advanced?.rewards || g.sea?.advanced?.villages) || t.number > 0),
    )
    .map((t) => t.id);
}
export function canMovePirate(g: { sea?: SeaPublic }, p: number) {
  const a = advanced(g);
  return (
    !!g.sea &&
    !a?.forts &&
    !a?.wonders &&
    (!a?.villages || a.villages.some((v) => v.partners.includes(p)))
  );
}
export function coastalEdges(b: Board) {
  return b.edges
    .filter(
      (e) =>
        e.tiles.some((t) => !["sea", "fog"].includes(b.tiles[t].resource)) &&
        (e.tiles.length === 1 || e.tiles.some((t) => b.tiles[t].resource === "sea")),
    )
    .map((e) => e.id);
}
export function legalPortEdges(g: SeaPosition, p?: number) {
  const ends = new Set(
    g.board.ports.flatMap((port) => {
      const e = g.board.edges[port.edge];
      return [e.a, e.b];
    }),
  );
  return coastalEdges(g.board).filter((id) => {
    const e = g.board.edges[id];
    return (
      !ends.has(e.a) &&
      !ends.has(e.b) &&
      (p === undefined || [e.a, e.b].some((v) => g.buildings[v]?.owner === p))
    );
  });
}
export function addPort(b: Board, edge: number, resource: Resource | "any") {
  const e = b.edges[edge],
    t = b.tiles[e.tiles.find((t) => !["sea", "fog"].includes(b.tiles[t].resource))!],
    x = (b.vertices[e.a].x + b.vertices[e.b].x) / 2,
    y = (b.vertices[e.a].y + b.vertices[e.b].y) / 2;
  b.ports.push({ edge, resource, x: x + (x - t.x) * 0.82, y: y + (y - t.y) * 0.82 });
}
export function claimTribeReward(g: Game, p: number, edge: number) {
  const a = advanced(g),
    reward = a?.rewards?.find((r) => r.edge === edge && r.owner === undefined);
  if (!reward) return;
  reward.owner = p;
  if (reward.kind === "vp") {
    g.sea!.bonus[p] = (g.sea!.bonus[p] ?? 0) + 1;
    log(g, "isle.log.tribeVp", { name: g.players[p].name });
  }
  if (reward.kind === "dev") {
    const kind = g.sea!.tribeCards!.pop()!;
    g.players[p].dev.push({ id: crypto.randomUUID(), kind, bought: g.turn });
    log(g, "isle.log.tribeDev", { name: g.players[p].name });
  }
  if (reward.kind === "port") {
    (a!.heldPorts![p] ??= []).push(reward.resource!);
    log(g, "isle.log.tribePort", { name: g.players[p].name });
  }
}
export function enterPortChoice(g: Game) {
  const a = advanced(g);
  if (
    !a?.heldPorts ||
    g.phase === "finished" ||
    g.phase === "gold-choice" ||
    g.phase === "place-port"
  )
    return;
  const p = g.current;
  if (a.heldPorts[p]?.length && legalPortEdges(g, p).length) {
    a.portResume = g.phase;
    a.portPlayer = p;
    g.phase = "place-port";
  }
}
// The path returns actual edge IDs and respects an opponent's blocking building.
export function shipPath(
  g: SeaPosition,
  p: number,
  starts: number[],
  target: number,
  ignoreOpponents = false,
): number[] | null {
  const q = starts.map((v) => ({ v, path: [] as number[] })),
    seen = new Set(starts);
  while (q.length) {
    const { v, path } = q.shift()!;
    if (v === target) return path;
    if (path.length && g.buildings[v] && g.buildings[v].owner !== p && !ignoreOpponents) continue;
    for (const id of g.board.vertices[v].edges) {
      if (g.sea?.ships[id] !== p) continue;
      const e = g.board.edges[id],
        to = e.a === v ? e.b : e.a;
      if (!seen.has(to)) {
        seen.add(to);
        q.push({ v: to, path: [...path, id] });
      }
    }
  }
  return null;
}
export function ownVertices(g: SeaPosition, p: number) {
  return Object.keys(g.buildings)
    .map(Number)
    .filter((v) => g.buildings[v].owner === p);
}
export function connectCloth(g: Game) {
  const a = advanced(g);
  if (!a?.villages) return;
  for (const v of a.villages)
    for (let p = 0; p < g.players.length; p++) {
      if (v.partners.includes(p) || !shipPath(g, p, ownVertices(g, p), v.vertex)) continue;
      v.partners.push(p);
      if (v.stock) {
        v.stock--;
        a.cloth![p] = (a.cloth![p] ?? 0) + 1;
        log(g, "isle.log.clothTrade", { name: g.players[p].name });
      } else log(g, "isle.log.clothSoldOut", { name: g.players[p].name });
    }
}
export function produceCloth(g: Game, sum: number) {
  const a = advanced(g);
  if (!a?.villages) return;
  for (const v of a.villages) {
    if (v.number !== sum || !v.stock) continue;
    for (let i = 0; i < g.players.length; i++) {
      const p = (g.current + i) % g.players.length;
      if (!v.partners.includes(p)) continue;
      if (v.stock > 0) v.stock--;
      else if (a.clothBank! > 0) a.clothBank!--;
      else continue;
      a.cloth![p] = (a.cloth![p] ?? 0) + 1;
      log(g, "isle.log.clothPaid", { name: g.players[p].name, village: sum });
    }
  }
}
export function closedClothShips(g: SeaPosition, p: number) {
  const a = advanced(g),
    closed = new Set<number>();
  if (!a?.villages) return closed;
  const homes = ownVertices(g, p);
  for (const village of a.villages) {
    if (!village.partners.includes(p)) continue;
    for (const home of homes) {
      const walk = (v: number, path: number[], seen: Set<number>) => {
        if (v === village.vertex) {
          path.forEach((id) => closed.add(id));
          return;
        }
        for (const id of g.board.vertices[v].edges) {
          if (g.sea?.ships[id] !== p || path.includes(id)) continue;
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
  }
  return closed;
}
export function wonderEligible(
  g: SeaPosition,
  p: number,
  id: WonderId,
  points: number,
  route: number,
) {
  const a = advanced(g),
    own = ownVertices(g, p),
    cities = own.filter((v) => g.buildings[v].level === 2);
  if (
    !a?.wonders?.some((w) => w.id === id && w.owner === null) ||
    a.wonders.some((w) => w.owner === p)
  )
    return false;
  if (id === "wall" || id === "bridge" || id === "lighthouse")
    return a.markers![id].some((v) => own.includes(v));
  if (id === "theater" || id === "library") return cities.length >= 2;
  if (id === "castle") return cities.length >= 1 && points >= 6;
  return (
    route >= 5 &&
    g.board.ports.some((port) => {
      const e = g.board.edges[port.edge];
      return [e.a, e.b].some((v) => cities.includes(v));
    })
  );
}
export function specialVictory(g: Game, points: number) {
  const a = advanced(g);
  if (a?.forts) return points >= 10 && a.forts[g.current].health === 0;
  if (a?.wonders) {
    const own = a.wonders.find((w) => w.owner === g.current);
    return (
      !!own &&
      (own.level === 4 ||
        (points >= 10 &&
          own.level >
            Math.max(0, ...a.wonders.filter((w) => w.owner !== g.current).map((w) => w.level))))
    );
  }
  return null;
}
export function finishCloth(g: Game, points: (p: number) => number) {
  const a = advanced(g);
  if (!a?.villages || a.villages.filter((v) => v.stock === 0).length < 5) return false;
  let winners = g.players.map((_, p) => p);
  const best = Math.max(...winners.map(points));
  winners = winners.filter((p) => points(p) === best);
  const cloth = Math.max(...winners.map((p) => a.cloth![p] ?? 0));
  winners = winners.filter((p) => (a.cloth![p] ?? 0) === cloth);
  a.sharedWinners = winners;
  g.winner = winners[0];
  g.phase = "finished";
  g.offers = [];
  log(g, "isle.log.clothEnd", {
    names: winners.map((p) => g.players[p].name),
    points: best,
    cloth,
  });
  return true;
}
