import {
  initSeafarers,
  legalShips,
  goldPlayer,
  land,
  seaTarget,
} from "../../src/lib/isle/seafarers";
import type { SeaScenario } from "../../src/lib/isle/seafarers-maps";
import assert from "node:assert/strict";
import { seeded, RESOURCES, blankHand, type Resource } from "../../src/lib/isle/board";
import {
  createGame,
  createPlayer,
  applyAction,
  legalCities,
  legalRoads,
  legalSettlements,
  tradeRate,
  canAfford,
  handCount,
  COST,
  totalPoints,
  type Game,
  type Action,
} from "../../src/lib/isle/game";
export function chooseSeaAction(g: Game, random = seeded(1)): { action: Action; player: number } {
  const p = g.current,
    me = g.players[p];
  const scoreVertex = (id: number) =>
    g.board.vertices[id].tiles.reduce(
      (s, i) => s + (g.board.tiles[i].number ? 6 - Math.abs(7 - g.board.tiles[i].number) : 0),
      0,
    ) +
    new Set(g.board.vertices[id].tiles.map((t) => g.board.tiles[t].resource)).size * 2;
  if (g.phase === "gold-choice") {
    const who = goldPlayer(g),
      cards = blankHand();
    let n = Math.min(g.sea!.pendingGold[who], handCount(g.bank));
    while (n-- > 0) {
      const r = RESOURCES.filter((r) => g.bank[r] > cards[r]).sort(
        (a, b) => g.players[who].hand[a] + cards[a] - g.players[who].hand[b] - cards[b],
      )[0];
      cards[r]++;
    }
    return { player: who, action: { type: "gold-choice", cards } };
  }
  if (
    (g.phase === "setup-road" || g.phase === "free-roads") &&
    legalShips(g, p, g.phase === "setup-road" ? g.setupVertex : undefined).length &&
    (!legalRoads(g, p, g.phase === "setup-road" ? g.setupVertex : undefined).length ||
      random() < 0.5)
  )
    return {
      player: p,
      action: {
        type: "ship",
        at: legalShips(g, p, g.phase === "setup-road" ? g.setupVertex : undefined)[0],
      },
    };
  if (g.phase === "setup-settlement")
    return {
      player: p,
      action: {
        type: "settlement",
        at: legalSettlements(g, p, true).sort((a, b) => scoreVertex(b) - scoreVertex(a))[0],
      },
    };
  if (g.phase === "setup-road" || g.phase === "free-roads")
    return {
      player: p,
      action: {
        type: "road",
        at: legalRoads(g, p, g.phase === "setup-road" ? g.setupVertex : undefined).sort((a, b) => {
          const e1 = g.board.edges[a],
            e2 = g.board.edges[b];
          return (
            Math.max(scoreVertex(e2.a), scoreVertex(e2.b)) -
            Math.max(scoreVertex(e1.a), scoreVertex(e1.b))
          );
        })[0],
      },
    };
  if (g.phase === "discard") {
    const who = +Object.keys(g.pendingDiscards)[0],
      cards = blankHand();
    let n = g.pendingDiscards[who];
    while (n-- > 0) {
      const r = [...RESOURCES].sort(
        (a, b) => g.players[who].hand[b] - cards[b] - (g.players[who].hand[a] - cards[a]),
      )[0];
      cards[r]++;
    }
    return { player: who, action: { type: "discard", cards } };
  }
  if (g.phase === "robber") {
    const tiles = g.board.tiles.filter((t) => t.id !== g.robber && land(t.resource));
    const score = (id: number) =>
      g.board.tiles[id].vertices.reduce((n, v) => {
        const b = g.buildings[v];
        return n + (b ? (b.owner === p ? -4 : 2) * b.level : 0);
      }, 0);
    tiles.sort((a, b) => score(b.id) - score(a.id));
    return { player: p, action: { type: "robber", at: tiles[0].id } };
  }
  if (g.phase === "steal")
    return {
      player: p,
      action: {
        type: "steal",
        victim: g.victims
          .slice()
          .sort((a, b) => handCount(g.players[b].hand) - handCount(g.players[a].hand))[0],
      },
    };
  if (!g.devPlayed) {
    const card = me.dev.find((c) => c.kind !== "vp" && c.bought < g.turn);
    if (card) {
      const resources = RESOURCES.flatMap((r) => Array(g.bank[r]).fill(r) as Resource[]);
      return {
        player: p,
        action: {
          type: "play-dev",
          cardId: card.id,
          resource: [...RESOURCES].sort((a, b) =>
            g.players.filter((_, i) => i !== p).reduce((n, h) => n + h.hand[b] - h.hand[a], 0),
          )[0],
          resources: resources.slice(0, 2),
        },
      };
    }
  }
  if (g.phase === "roll") return { player: p, action: { type: "roll" } };
  const locations = {
    ship: legalShips(g, p),
    city: legalCities(g, p),
    settlement: legalSettlements(g, p),
    road: legalRoads(g, p),
  };
  const potential = (at: number) => {
    const e = g.board.edges[at];
    return (
      [e.a, e.b].reduce(
        (best, v) =>
          Math.max(
            best,
            g.buildings[v]
              ? 0
              : g.board.vertices[v].neighbors.some((n) => g.buildings[n])
                ? 0
                : scoreVertex(v) + 4,
          ),
        0,
      ) + random()
    );
  };
  locations.road.sort((a, b) => potential(b) - potential(a));
  for (const kind of ["city", "settlement", "development", "road", "ship"]) {
    const legal =
      kind === "development" ? g.deck.length : locations[kind as keyof typeof locations].length;
    if (!legal) continue;
    if (canAfford(me.hand, COST[kind]))
      return {
        player: p,
        action: {
          type: kind,
          at: kind === "development" ? undefined : locations[kind as keyof typeof locations][0],
        },
      };
  }
  const targets = ["city", "settlement", "development", "road", "ship"].filter((k) =>
    k === "development" ? g.deck.length : locations[k as keyof typeof locations].length,
  );
  for (const target of targets) {
    const cost = COST[target];
    for (const need of RESOURCES) {
      if (me.hand[need] >= (cost[need] || 0) || g.bank[need] < 1) continue;
      const excess = RESOURCES.find(
        (r) => r !== need && me.hand[r] - (cost[r] || 0) >= tradeRate(g, p, r),
      );
      if (excess)
        return {
          player: p,
          action: {
            type: "bank",
            give: { [excess]: tradeRate(g, p, excess) },
            want: { [need]: 1 },
          },
        };
    }
  }
  return { player: p, action: { type: "end" } };
}
export function simulateSea(seed: number, n: number, scenario: SeaScenario) {
  const random = seeded(seed);
  let g = createGame("SIMU2345", createPlayer("0", "A"), n, random);
  for (let i = 1; i < n; i++) {
    const p = createPlayer(String(i), String.fromCharCode(65 + i), i);
    p.ready = true;
    g.players.push(p);
  }
  initSeafarers(g, scenario, n, random);
  g = applyAction(g, g.host, { type: "start" }, random);
  let steps = 0;
  while (g.phase !== "finished" && steps < 15000) {
    const { action, player } = chooseSeaAction(g, random);
    g = applyAction(g, g.players[player].id, action, random);
    for (const r of RESOURCES) {
      assert.equal(g.bank[r] + g.players.reduce((s, p) => s + p.hand[r], 0), n > 4 ? 24 : 19);
      assert.ok(g.bank[r] >= 0);
      assert.ok(g.players.every((p) => Number.isInteger(p.hand[r]) && p.hand[r] >= 0));
    }
    steps++;
  }
  assert.equal(g.phase, "finished", `simulation ${seed} stalled at ${g.phase}, turn ${g.turn}`);
  assert.ok(totalPoints(g, g.winner!) >= seaTarget(g));
  return {
    scenario,
    seed,
    players: n,
    actions: steps,
    turns: g.turn,
    winner: g.winner,
    points: totalPoints(g, g.winner!),
  };
}
