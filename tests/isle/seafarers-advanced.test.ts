import test from "node:test";
import assert from "node:assert/strict";
import {
  createGame,
  createPlayer,
  applyAction,
  projectGame,
  legalSettlements,
  legalRoads,
  handCount,
  totalPoints,
  pieceCount,
  updateAwards,
  type Game,
  type Action,
} from "../../src/lib/isle/game";
import {
  initSeafarers,
  legalShips,
  goldPlayer,
  movableShips,
  seaSettlement,
} from "../../src/lib/isle/seafarers";
import { makeSeaBoard, type SeaScenario } from "../../src/lib/isle/seafarers-maps";
import {
  advanced,
  startAdvanced,
  legalPortEdges,
  legalRobberTiles,
  connectCloth,
  produceCloth,
  claimTribeReward,
  WONDERS,
  wonderEligible,
} from "../../src/lib/isle/seafarers-advanced";
import { fortressRoute, convertWarship, moveFleet } from "../../src/lib/isle/seafarers-pirates";
import { seeded, RESOURCES, blankHand } from "../../src/lib/isle/board";
import { advanceExpiredGame, syncClock } from "../../src/lib/isle/turn-clock";
const scenarios = ["tribes", "cloth", "pirates", "wonders", "world"] as const;
export function advancedGame(s: SeaScenario, n = 3) {
  const random = seeded(8300 + n),
    g = createGame("ADVANCED", createPlayer("p0", "你"), n, random);
  for (let i = 1; i < n; i++) g.players.push(createPlayer("p" + i, "朋友" + i, i));
  initSeafarers(g, s, n, random);
  g.phase = "setup-settlement";
  if (n > 4) g.paired = { primary: 0, stage: 1 };
  startAdvanced(g);
  return g;
}
export const act = (g: Game, a: Action, p = g.current, random = seeded(412)) =>
  applyAction(g, g.players[p].id, a, random);
export function stock(g: Game, p: number, cards: Partial<Game["bank"]>) {
  for (const r of RESOURCES) {
    g.bank[r] += g.players[p].hand[r];
    g.players[p].hand[r] = cards[r] ?? 0;
    g.bank[r] -= g.players[p].hand[r];
  }
}
export function invariant(g: Game) {
  for (const r of RESOURCES) {
    assert(g.bank[r] >= 0);
    assert.equal(
      g.bank[r] + g.players.reduce((n, p) => n + p.hand[r], 0),
      g.capacity > 4 ? 24 : 19,
    );
    g.players.forEach((p) => assert(p.hand[r] >= 0));
  }
  const a = advanced(g);
  if (a?.villages)
    assert.equal(
      a.villages.reduce((n, v) => n + v.stock, 0) +
        Object.values(a.cloth!).reduce((n, c) => n + c, 0) +
        a.clothBank!,
      g.capacity > 4 ? 70 : 50,
    );
}
export function setup(s: SeaScenario, n = 3) {
  let g = advancedGame(s, n);
  let count = 0;
  while (g.phase.startsWith("setup") || g.phase === "gold-choice") {
    assert(++count < 200);
    if (g.phase === "setup-port") g = act(g, { type: "place-port", at: legalPortEdges(g)[0] });
    else if (g.phase === "gold-choice") {
      const p = goldPlayer(g);
      g = act(g, { type: "gold-choice", cards: { wood: g.sea!.pendingGold[p] } }, p);
    } else if (g.phase === "setup-settlement") {
      const vs = legalSettlements(g, g.current, true);
      assert(vs.length, `${s}/${n} exhausted setup`);
      g = act(g, {
        type: "settlement",
        at: vs.sort(
          (a, b) => g.board.vertices[b].tiles.length - g.board.vertices[a].tiles.length,
        )[0],
      });
    } else {
      const roads = legalRoads(g, g.current, g.setupVertex);
      g = act(
        g,
        roads.length
          ? { type: "road", at: roads[0] }
          : { type: "ship", at: legalShips(g, g.current, g.setupVertex)[0] },
      );
    }
    invariant(g);
  }
  return g;
}
test("all five advanced maps match official supplies and every port has an isolated coastal edge", () => {
  const expected = {
    tribes: [
      [19, 2, 5, 5, 5, 5, 5, 3],
      [22, 3, 7, 7, 7, 7, 6, 4],
    ],
    cloth: [
      [18, 2, 3, 4, 4, 5, 4, 2],
      [24, 2, 4, 6, 5, 6, 5, 4],
    ],
    pirates: [
      [19, 2, 5, 5, 5, 5, 5, 3],
      [26, 4, 4, 6, 6, 5, 7, 5],
    ],
    wonders: [
      [19, 2, 5, 5, 5, 5, 5, 3],
      [24, 3, 6, 7, 7, 6, 6, 4],
    ],
    world: [
      [19, 0, 4, 5, 5, 5, 4, 0],
      [21, 4, 7, 7, 7, 7, 7, 3],
    ],
  };
  for (const s of scenarios)
    for (const [i, n] of [4, 6].entries()) {
      const b = makeSeaBoard(s, n, seeded(123));
      assert.deepEqual(
        ["sea", "gold", "brick", "wood", "wool", "grain", "ore", "desert"].map(
          (r) => b.tiles.filter((t) => t.resource === r).length,
        ),
        expected[s][i],
        `${s}/${n}`,
      );
      const ends = new Set<number>();
      for (const port of b.ports) {
        const e = b.edges[port.edge];
        assert(e.tiles.some((t) => b.tiles[t].resource !== "sea"));
        assert(
          e.tiles.length === 1 || e.tiles.some((t) => b.tiles[t].resource === "sea"),
          `${s}/${n} inland port`,
        );
        for (const v of [e.a, e.b]) {
          assert(!ends.has(v), `${s}/${n} ports touch`);
          ends.add(v);
        }
      }
    }
});
test("all advanced scenarios complete genuine setup at 3,4,5,6 seats with correct supplies", () => {
  for (const s of scenarios)
    for (const n of [3, 4, 5, 6]) {
      const g = setup(s, n);
      assert.equal(g.phase, "roll");
      assert.equal(Object.keys(g.buildings).length, n * (s === "cloth" || s === "pirates" ? 3 : 2));
      if (s === "pirates")
        g.players.forEach((_, p) => assert.equal(pieceCount(g, p, "settlement"), 4));
      if (s === "world") assert.equal(g.board.ports.length, n > 4 ? 11 : 10);
      invariant(g);
    }
});
test("new world shuffles terrain and exact numbers with no adjacent reds or red gold across 100 seeds", () => {
  for (const n of [4, 6])
    for (let i = 0; i < 100; i++) {
      const b = makeSeaBoard("world", n, seeded(i + 1));
      assert.equal(b.tiles.filter((t) => t.number > 0).length, n === 6 ? 39 : 23);
      assert(b.tiles.filter((t) => t.resource === "gold").every((t) => ![6, 8].includes(t.number)));
      assert(
        b.edges.every(
          (e) => e.tiles.length < 2 || !e.tiles.every((t) => [6, 8].includes(b.tiles[t].number)),
        ),
      );
    }
});
test("new world port placement is turn-bound, spaced, timed, and precedes settlement setup", () => {
  let g = advancedGame("world");
  const at = legalPortEdges(g)[0];
  assert.throws(() => act(g, { type: "place-port", at }, 1));
  g = act(g, { type: "place-port", at });
  assert.equal(g.current, 1);
  assert(!legalPortEdges(g).includes(at));
  g.turnSeconds = 30;
  g.stepSeconds = 30;
  g = syncClock(g, g, 100);
  const next = advanceExpiredGame(g, g.clock!.deadline, seeded(4));
  assert.equal(next.board.ports.length, 2);
  assert.equal(next.current, 2);
});
test("tribal development rewards remain server-only and claimed cards obey next-turn age", () => {
  const g = advancedGame("tribes");
  assert.equal(g.sea!.tribeCards!.length, 4);
  assert.equal(g.deck.length, 21);
  for (const p of g.players) assert(!JSON.stringify(projectGame(g, p.id)).includes("tribeCards"));
  const reward = advanced(g)!.rewards!.find((r) => r.kind === "dev")!;
  g.phase = "main";
  g.turn = 8;
  claimTribeReward(g, 0, reward.edge);
  assert.equal(g.players[0].dev.length, 1);
  assert.equal(g.players[0].dev[0].bought, 8);
  claimTribeReward(g, 1, reward.edge);
  assert.equal(g.players[1].dev.length, 0);
  invariant(g);
});
test("tribal outer islands reject settlements and robber movement, rewards can relocate ports", () => {
  let g = setup("tribes");
  const out = g.board.vertices.find(
    (v) =>
      v.tiles.some((t) => g.board.tiles[t].resource !== "sea") &&
      v.tiles.every((t) => g.board.tiles[t].number === 0),
  )!;
  g.sea!.ships[out.edges[0]] = 0;
  assert(!legalSettlements(g, 0).includes(out.id));
  assert(legalRobberTiles(g).every((id) => g.board.tiles[id].number > 0));
  g.phase = "main";
  const reward = advanced(g)!.rewards!.find((r) => r.kind === "port")!;
  claimTribeReward(g, 0, reward.edge);
  const coastal = legalPortEdges(g, 0);
  assert(coastal.length);
  g = act(g, { type: "chat", text: "领取港口" });
  assert.equal(g.phase, "place-port");
  const before = g.board.ports.length;
  g = act(g, { type: "place-port", at: coastal[0], from: 0 });
  assert.equal(g.board.ports.length, before + 1);
  assert.equal(g.phase, "main");
  assert.equal(advanced(g)!.heldPorts![0].length, 0);
});
test("cloth starts with a third settlement, awards no second-placement resources and excludes small islands", () => {
  let g = advancedGame("cloth");
  for (let i = 0; i < 6; i++) {
    g = act(g, { type: "settlement", at: legalSettlements(g, g.current, true)[0] });
    assert.equal(
      g.players.reduce((n, p) => n + handCount(p.hand), 0),
      0,
    );
    g = act(g, { type: "road", at: legalRoads(g, g.current, g.setupVertex)[0] });
  }
  assert.equal(g.current, 0);
  assert.equal(g.phase, "setup-settlement");
  assert.equal(g.setupStep, 6);
  assert(advanced(g)!.villages!.every((v) => !legalSettlements(g, 0, true).includes(v.vertex)));
});
test("cloth production empties village first, uses bank only for the last delivery and stops thereafter", () => {
  const g = advancedGame("cloth"),
    a = advanced(g)!,
    v = a.villages![0];
  a.cloth = { 0: 3 };
  v.stock = 2;
  v.partners = [0, 1, 2];
  produceCloth(g, v.number);
  assert.equal(v.stock, 0);
  assert.equal(a.clothBank, 9);
  assert.deepEqual(a.cloth, { 0: 4, 1: 1, 2: 1 });
  const old = structuredClone(a.cloth);
  produceCloth(g, v.number);
  assert.deepEqual(a.cloth, old);
  assert.equal(totalPoints(g, 0), 2);
  invariant(g);
});
test("cloth exhaustion ends at turn end with points then cloth tiebreak; awards omit longest route", () => {
  let g = setup("cloth");
  g.phase = "main";
  const a = advanced(g)!;
  let removed = 0;
  for (const v of a.villages!.slice(0, 5)) {
    removed += v.stock;
    v.stock = 0;
  }
  a.cloth![1] = removed;
  invariant(g);
  g = act(g, { type: "end" });
  assert.equal(g.phase, "finished");
  assert.equal(g.winner, 1);
  assert.equal(g.longest, null);
});
test("wonder setup blocks marked and adjacent bridge intersections; claiming is exclusive and free", () => {
  let g = setup("wonders");
  g.phase = "main";
  const marks = advanced(g)!.markers!;
  assert(
    [...marks.wall, ...marks.bridge, ...marks.blocked].every(
      (v) => !legalSettlements(g, 0, true).includes(v),
    ),
  );
  const own = Object.keys(g.buildings)
    .map(Number)
    .filter((v) => g.buildings[v].owner === 0);
  g.buildings[own[0]].level = 2;
  g.buildings[own[1]].level = 2;
  const before = structuredClone(g.players[0].hand);
  g = act(g, { type: "claim-wonder", wonderId: "theater" });
  assert.deepEqual(g.players[0].hand, before);
  assert.throws(() => act(g, { type: "claim-wonder", wonderId: "castle" }));
  assert.equal(advanced(g)!.wonders!.find((w) => w.id === "theater")!.owner, 0);
});
test("wonder requires completed lead at ten points or four levels regardless of score", () => {
  let g = setup("wonders");
  g.phase = "main";
  const ad = advanced(g)!;
  ad.wonders![0].owner = 0;
  g.sea!.bonus[0] = 10;
  g = act(g, { type: "chat", text: "十点还不够" });
  assert.notEqual(g.phase, "finished");
  stock(g, 0, WONDERS.wall.cost);
  g = act(g, { type: "build-wonder", wonderId: "wall" });
  assert.equal(g.winner, 0);
  g = setup("wonders");
  g.phase = "main";
  advanced(g)!.wonders![0].owner = 0;
  for (let i = 0; i < 4; i++) {
    stock(g, 0, WONDERS.wall.cost);
    g = act(g, { type: "build-wonder", wonderId: "wall" });
    invariant(g);
  }
  assert.equal(g.winner, 0);
  assert(totalPoints(g, 0) < 10);
});
test("pirate setup reserves fortress piece, converts/removes VP cards, and disables both awards and robber", () => {
  for (const n of [3, 4, 5, 6]) {
    const g = setup("pirates", n);
    assert.equal(g.deck.filter((c) => c === "vp").length, 0);
    assert.equal(g.deck.length, n === 3 ? 20 : n > 4 ? 34 : 25);
    assert.equal(g.robber, -1);
    assert.equal(legalRobberTiles(g).length, 0);
    g.longest = 0;
    g.army = 0;
    updateAwards(g);
    assert.equal(g.longest, null);
    assert.equal(g.army, null);
    assert.equal(advanced(g)!.forts!.length, n);
  }
});
test("pirate knight upgrades the nearest ordinary ship without opening robber phase", () => {
  let g = setup("pirates");
  g.phase = "main";
  g.turn = 5;
  g.players[0].dev = [{ id: "k", kind: "knight", bought: 0 }];
  g = act(g, { type: "play-dev", cardId: "k" });
  assert.equal(g.phase, "main");
  assert.equal(advanced(g)!.warships!.length, 1);
  assert.equal(g.players[0].knights, 0);
  assert.equal(g.devPlayed, true);
  assert.throws(() => act(g, { type: "pirate", at: -1 }));
});
test("pirate seven permits theft from any opponent without moving a robber", () => {
  let g = setup("pirates");
  g.players.forEach((_, p) => stock(g, p, {}));
  g.sea!.pirate = advanced(g)!.fleetPath![0];
  g = act(
    g,
    { type: "roll" },
    0,
    (() => {
      let i = 0;
      return () => [2.5 / 6, 3.5 / 6][i++ % 2];
    })(),
  );
  assert.equal(g.phase, "steal");
  assert.deepEqual(g.victims, [1, 2]);
  g = act(g, { type: "steal", victim: 2 });
  assert.equal(g.phase, "main");
});
test("each pirate seat can sail a shortest unbranched line via its beachhead to its own fortress", () => {
  for (const n of [3, 4, 5, 6])
    for (let p = 0; p < n; p++) {
      let g = setup("pirates", n);
      g.phase = "main";
      g.current = p;
      g.turn = 10;
      g.sea!.pirate = -1;
      stock(g, p, { wood: 19, wool: 19 });
      let moves = 0;
      while (!fortressRoute(g, p) && moves++ < 15) {
        const choices = legalShips(g, p).filter((id) =>
          g.board.edges[id].tiles.every((t) => g.board.tiles[t].region !== 0),
        );
        assert(
          choices.length,
          `no expedition continuation n${n} p${p}, ships ${JSON.stringify(g.sea!.ships)}`,
        );
        g = act(g, { type: "ship", at: choices[0] }, p);
      }
      assert(fortressRoute(g, p), `${n}/${p}`);
      invariant(g);
    }
});

import { buildAdvancedSeaGuide } from "../../src/lib/isle/seafarers-advanced-guide";
import { guideMove, applyGuideAction } from "../../src/lib/isle/tutorial-guide";
test("all advanced lessons use legal engine actions and conserve resource and cloth supplies", () => {
  const scenes = buildAdvancedSeaGuide();
  assert(scenes.length >= 25);
  for (const scene of scenes) {
    let g = structuredClone(scene.game);
    invariant(g);
    for (const m of scene.moves) {
      g = m.actor === 0 ? applyGuideAction(g, m, m.action) : guideMove(g, m);
      invariant(g);
    }
    assert(!g.log.some((l) => /undefined|NaN/.test(l.text)), scene.title);
  }
});

test("fortress combat keeps actual die, removes end ships, restores village and requires capture to win", () => {
  const ready = () => {
    let g = setup("pirates");
    g.phase = "main";
    g.turn = 10;
    g.sea!.pirate = -1;
    stock(g, 0, { wood: 19, wool: 19 });
    while (!fortressRoute(g, 0)) {
      const at = legalShips(g, 0).find((id) =>
        g.board.edges[id].tiles.every((t) => g.board.tiles[t].region !== 0),
      )!;
      g = act(g, { type: "ship", at });
    }
    return g;
  };
  for (const [power, die, removed] of [
    [0, 6, 2],
    [2, 2, 1],
    [3, 1, 0],
  ]) {
    let g = ready();
    const route = fortressRoute(g, 0)!;
    advanced(g)!.warships = route.slice(0, power);
    g = act(g, { type: "end" }, 0, () => (die - 0.5) / 6);
    const battle = advanced(g)!.battle!;
    assert.equal(battle.die, die);
    assert.equal(battle.removed.length, removed);
    assert.equal(advanced(g)!.forts![0].health, removed ? 3 : 2);
    invariant(g);
  }
  let g = ready();
  g.sea!.bonus[0] = 10;
  g = act(g, { type: "chat", text: "还没有夺回要塞" });
  assert.notEqual(g.phase, "finished");
  advanced(g)!.forts![0].health = 1;
  advanced(g)!.warships = fortressRoute(g, 0)!.slice(0, 3);
  g = act(g, { type: "end" }, 0, () => 0);
  assert.equal(g.winner, 0);
  assert.equal(g.buildings[advanced(g)!.forts![0].vertex].level, 1);
  invariant(g);
});
