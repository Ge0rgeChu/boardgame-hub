import { RESOURCES, type Resource } from "./board";
import type { Game } from "./game";
import type { SeaPosition } from "./seafarers";
import { advanced, ownVertices, shipPath } from "./seafarers-advanced";
import { randomIndex } from "./random";
import type { RefParams } from "./i18n/core";
import { isleError, isleLine, type IsleKey } from "./isle/messages";
const log = (g: Game, k: IsleKey, p?: RefParams) => {
  g.log.push({ id: (g.log.at(-1)?.id ?? 0) + 1, ...isleLine(k, p) });
  g.log = g.log.slice(-80);
};
const mainCoast = (g: SeaPosition, id: number) =>
  g.board.edges[id].tiles.some((t) => g.board.tiles[t].region === 0);
const mainHomes = (g: SeaPosition, p: number) =>
  ownVertices(g, p).filter((v) =>
    g.board.vertices[v].tiles.some((t) => g.board.tiles[t].region === 0),
  );
export function fortressRoute(g: SeaPosition, p: number) {
  const f = advanced(g)?.forts?.[p];
  if (!f || !shipPath(g, p, mainHomes(g, p), f.beach)) return null;
  return shipPath(g, p, mainHomes(g, p), f.vertex);
}
// Distances on water/coast edges let the UI and server offer every equally short
// route, rather than forcing one precomputed lane through the archipelago.
function seaDistances(g: SeaPosition, p: number, target: number) {
  const ds = new Map<number, number>([[target, 0]]),
    q = [target];
  while (q.length) {
    const v = q.shift()!,
      distance = ds.get(v)!;
    for (const id of g.board.vertices[v].edges) {
      const e = g.board.edges[id];
      if (e.tiles.length > 1 && !e.tiles.some((t) => g.board.tiles[t].resource === "sea")) continue;
      const to = e.a === v ? e.b : e.a;
      if (ds.has(to)) continue;
      if (g.buildings[to] && g.buildings[to].owner !== p) continue;
      ds.set(to, distance + 1);
      q.push(to);
    }
  }
  return ds;
}
export function pirateShipAllowed(g: SeaPosition, p: number, id: number) {
  const a = advanced(g),
    f = a?.forts?.[p];
  if (!f) return true;
  if (mainCoast(g, id)) return true;
  const sea = g.sea!,
    e = g.board.edges[id],
    homes = mainHomes(g, p),
    beachReached = shipPath(g, p, homes, f.beach) !== null,
    target = beachReached ? f.vertex : f.beach;
  if (f.health === 0 || fortressRoute(g, p)) return false;
  const away = Object.keys(sea.ships)
    .map(Number)
    .filter((i) => sea.ships[i] === p && !mainCoast(g, i));
  const ds = seaDistances(g, p, target);
  return [e.a, e.b].some((v) => {
    const to = e.a === v ? e.b : e.a;
    if (!ds.has(v) || ds.get(to) !== ds.get(v)! - 1) return false;
    // Off-island ships must extend the same unbranched line. A beachhead building
    // is a junction along that line, not permission to launch a second fleet.
    const touching = g.board.vertices[v].edges.filter((i) => sea.ships[i] === p);
    if (touching.length > 1) return false;
    if (away.length && !touching.some((i) => away.includes(i))) return false;
    return shipPath(g, p, homes, v) !== null;
  });
}
export function nextWarship(g: SeaPosition, p: number) {
  const a = advanced(g);
  if (!a?.forts) return undefined;
  const starts = mainHomes(g, p),
    q = starts.map((v) => ({ v, d: 0 })),
    seen = new Set(starts),
    candidates: { id: number; d: number }[] = [];
  while (q.length) {
    const { v, d } = q.shift()!;
    for (const id of g.board.vertices[v].edges) {
      if (g.sea!.ships[id] !== p) continue;
      if (!a.warships!.includes(id)) candidates.push({ id, d });
      const e = g.board.edges[id],
        to = e.a === v ? e.b : e.a;
      if (!seen.has(to)) {
        seen.add(to);
        q.push({ v: to, d: d + 1 });
      }
    }
  }
  return candidates.sort((x, y) => x.d - y.d || x.id - y.id)[0]?.id;
}
export function convertWarship(g: Game, p: number) {
  const id = nextWarship(g, p);
  if (id === undefined) throw isleError("isle.err.warshipShip");
  advanced(g)!.warships!.push(id);
  log(g, "isle.log.warship", { name: g.players[p].name });
}
export function moveFleet(g: Game, random: () => number) {
  const a = advanced(g);
  if (!a?.forts || a.forts.every((f) => f.health === 0)) return;
  const strength = Math.min(...g.dice),
    path = a.fleetPath!,
    index = path.indexOf(g.sea!.pirate);
  g.sea!.pirate = path[(index + strength) % path.length];
  log(g, "isle.log.fleetMoved", { strength });
  if (g.sea!.pirate === a.fleetSkip) return;
  const targets = [
    ...new Set(
      g.board.tiles[g.sea!.pirate].vertices.flatMap((v) =>
        g.buildings[v] ? [g.buildings[v].owner] : [],
      ),
    ),
  ];
  for (const p of targets) {
    const power = a.warships!.filter((id) => g.sea!.ships[id] === p).length,
      result = power > strength ? "win" : power === strength ? "tie" : "loss";
    a.battle = {
      id: (a.battle?.id ?? 0) + 1,
      kind: "fleet",
      player: p,
      die: strength,
      strength: power,
      result,
      removed: [],
    };
    if (result === "loss") {
      let count = 0;
      const need =
        1 + Object.values(g.buildings).filter((b) => b.owner === p && b.level === 2).length;
      for (let i = 0; i < need; i++) {
        const cards = RESOURCES.flatMap((r) => Array(g.players[p].hand[r]).fill(r)) as Resource[];
        if (!cards.length) break;
        const r = cards[randomIndex(cards.length, random)];
        g.players[p].hand[r]--;
        g.bank[r]++;
        count++;
      }
      log(g, "isle.log.defenseLost", { name: g.players[p].name, count });
    }
    if (result === "win") {
      g.sea!.pendingGold[p] = (g.sea!.pendingGold[p] ?? 0) + 1;
      g.sea!.goldSources ??= {};
      (g.sea!.goldSources[p] ??= []).push({ tile: g.sea!.pirate, count: 1 });
      log(g, "isle.log.defenseWon", { name: g.players[p].name });
    }
    if (result === "tie") log(g, "isle.log.defenseTie", { name: g.players[p].name });
  }
}
export function attackFortress(g: Game, p: number, random: () => number) {
  const a = advanced(g),
    f = a?.forts?.[p],
    route = fortressRoute(g, p);
  if (!f || !f.health || !route) return false;
  const die = randomIndex(6, random) + 1,
    strength = route.filter((id) => a!.warships!.includes(id)).length,
    result = strength > die ? "win" : strength === die ? "tie" : "loss",
    removed: number[] = [];
  if (result === "win") {
    f.health--;
    if (!f.health) {
      g.buildings[f.vertex] = { owner: p, level: 1 };
      log(g, "isle.log.fortressTaken", { name: g.players[p].name });
    } else log(g, "isle.log.fortressHit", { name: g.players[p].name, health: f.health });
  } else {
    for (const id of route.slice(-(result === "tie" ? 1 : 2))) {
      delete g.sea!.ships[id];
      delete g.sea!.built[id];
      a!.warships = a!.warships!.filter((x) => x !== id);
      removed.push(id);
    }
    log(g, "isle.log.shipsLost", {
      name: g.players[p].name,
      strength,
      die,
      count: removed.length,
    });
  }
  a!.battle = {
    id: (a!.battle?.id ?? 0) + 1,
    kind: "fort",
    player: p,
    die,
    strength,
    result,
    removed,
    remaining: f.health,
  };
  if (a!.forts!.every((f) => f.health === 0)) g.sea!.pirate = -1;
  return true;
}
