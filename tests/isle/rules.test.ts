import test from "node:test";
import assert from "node:assert/strict";
import { makeBoard, seeded, blankHand, RESOURCES, type Resource } from "../../src/lib/isle/board";
import {
  createGame,
  createPlayer,
  applyAction,
  projectGame,
  legalSettlements,
  legalRoads,
  legalCities,
  roadLength,
  awardHolder,
  produce,
  tradeRate,
  handCount,
  totalPoints,
  canAfford,
  COST,
  type Game,
  type Action,
} from "../../src/lib/isle/game";
function lobby(n = 3, seed = 3) {
  const rng = seeded(seed),
    g = createGame("TEST2345", createPlayer("a", "A"), n, rng);
  for (let i = 1; i < n; i++) {
    const p = createPlayer(String(i), String.fromCharCode(65 + i), i);
    p.ready = true;
    g.players.push(p);
  }
  return { g, rng };
}
function act(g: Game, a: Action, rng = seeded(125), p = g.current) {
  return applyAction(g, g.players[p].id, a, rng);
}
function setup(n = 3, seed = 3) {
  let { g, rng } = lobby(n, seed);
  g = act(
    g,
    { type: "start" },
    rng,
    g.players.findIndex((p) => p.id === g.host),
  );
  while (g.phase.startsWith("setup")) {
    const p = g.current;
    if (g.phase === "setup-settlement") {
      const at = legalSettlements(g, p, true).sort(
        (a, b) => g.board.vertices[b].tiles.length - g.board.vertices[a].tiles.length,
      )[0];
      g = act(g, { type: "settlement", at }, rng);
    } else g = act(g, { type: "road", at: legalRoads(g, p, g.setupVertex)[0] }, rng);
  }
  return { g, rng };
}
function stock(g: Game, p: number, cards: Partial<Record<Resource, number>>) {
  for (const r of RESOURCES) {
    g.bank[r] += g.players[p].hand[r];
    g.players[p].hand[r] = 0;
    const n = cards[r] || 0;
    assert.ok(g.bank[r] >= n);
    g.bank[r] -= n;
    g.players[p].hand[r] = n;
  }
}
function invariant(g: Game) {
  for (const r of RESOURCES) {
    assert.equal(g.bank[r] + g.players.reduce((n, p) => n + p.hand[r], 0), 19, r);
    assert.ok(g.bank[r] >= 0);
    for (const p of g.players) assert.ok(p.hand[r] >= 0);
  }
  for (let i = 0; i < g.players.length; i++) {
    assert.ok(Object.values(g.roads).filter((p) => p === i).length <= 15);
    assert.ok(Object.values(g.buildings).filter((b) => b.owner === i && b.level === 1).length <= 5);
    assert.ok(Object.values(g.buildings).filter((b) => b.owner === i && b.level === 2).length <= 4);
  }
}
test("19 terrain, 54 intersections, 72 edges, 9 nonoverlapping ports; red numbers never touch", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const b = makeBoard(seeded(seed));
    assert.equal(b.tiles.length, 19);
    assert.equal(b.vertices.length, 54);
    assert.equal(b.edges.length, 72);
    assert.equal(b.ports.length, 9);
    assert.equal(new Set(b.ports.flatMap((p) => [b.edges[p.edge].a, b.edges[p.edge].b])).size, 18);
    assert.equal(b.tiles.filter((t) => t.resource === "desert").length, 1);
    assert.ok(
      b.edges.every(
        (e) => e.tiles.length < 2 || !e.tiles.every((i) => [6, 8].includes(b.tiles[i].number)),
      ),
    );
  }
});
test("setup follows forward then reverse order, second settlements alone collect resources", () => {
  let { g, rng } = lobby(4, 88);
  g = act(g, { type: "start" }, rng);
  const turns: number[] = [];
  while (g.phase.startsWith("setup")) {
    const p = g.current;
    if (g.phase === "setup-settlement") {
      turns.push(p);
      const at = legalSettlements(g, p, true)[0],
        before = handCount(g.players[p].hand);
      g = act(g, { type: "settlement", at }, rng);
      assert.equal(
        handCount(g.players[p].hand) - before,
        g.setupStep < 4
          ? 0
          : g.board.vertices[at].tiles.filter((id) => g.board.tiles[id].resource !== "desert")
              .length,
      );
    } else g = act(g, { type: "road", at: legalRoads(g, p, g.setupVertex)[0] }, rng);
  }
  assert.deepEqual(turns, [0, 1, 2, 3, 3, 2, 1, 0]);
  assert.equal(g.phase, "roll");
  assert.equal(g.current, 0);
  assert.equal(g.turn, 1);
  assert.equal(Object.keys(g.buildings).length, 8);
  invariant(g);
});
test("invalid/out-of-turn action leaves original game unchanged", () => {
  const { g } = setup();
  const before = JSON.stringify(g);
  assert.throws(() => act(g, { type: "roll" }, seeded(2), 1));
  assert.throws(() => act(g, { type: "settlement", at: 0 }));
  assert.equal(JSON.stringify(g), before);
});
test("production pays all adjacent players, city doubles, robber blocks", () => {
  const { g } = lobby();
  const t = g.board.tiles.find((t) => t.resource !== "desert")!;
  g.buildings = {
    [t.vertices[0]]: { owner: 0, level: 1 },
    [t.vertices[2]]: { owner: 1, level: 2 },
  };
  produce(g, t.number);
  assert.equal(g.players[0].hand[t.resource as Resource], 1);
  assert.equal(g.players[1].hand[t.resource as Resource], 2);
  g.robber = t.id;
  produce(g, t.number);
  assert.equal(g.players[0].hand[t.resource as Resource], 1);
  invariant(g);
});
test("resource shortage: multiple claimants get none; sole claimant takes remaining cards", () => {
  const { g } = lobby();
  const t = g.board.tiles.find((t) => t.resource !== "desert")!,
    r = t.resource as Resource;
  stock(g, 2, { [r]: 18 });
  g.buildings = {
    [t.vertices[0]]: { owner: 0, level: 1 },
    [t.vertices[2]]: { owner: 1, level: 1 },
  };
  produce(g, t.number);
  assert.equal(g.bank[r], 1);
  assert.equal(g.players[0].hand[r], 0);
  delete g.buildings[t.vertices[2]];
  g.buildings[t.vertices[0]].level = 2;
  produce(g, t.number);
  assert.equal(g.players[0].hand[r], 1);
  assert.equal(g.bank[r], 0);
  invariant(g);
});
test("7 triggers floor-half discards then robber; development cards excluded", () => {
  let { g } = setup();
  stock(g, 0, { wood: 9 });
  stock(g, 1, { ore: 7 });
  g.players[1].dev.push({ id: "vp", kind: "vp", bought: 0 });
  let i = 0;
  g = act(g, { type: "roll" }, () => [0.1, 0.9][i++ % 2]);
  assert.deepEqual(g.dice, [1, 6]);
  assert.equal(g.phase, "discard");
  assert.equal(g.pendingDiscards[0], 4);
  assert.equal(g.pendingDiscards[1], undefined);
  assert.throws(() => act(g, { type: "robber", at: (g.robber + 1) % 19 }));
  assert.throws(() => act(g, { type: "discard", cards: { wood: 3 } }));
  g = act(g, { type: "discard", cards: { wood: 4 } });
  assert.equal(g.phase, "robber");
  assert.throws(() => act(g, { type: "robber", at: g.robber }));
  invariant(g);
});
test("robbery can select only neighbors and never exposes stolen type", () => {
  let { g } = setup();
  g.phase = "robber";
  g.resumePhase = "main";
  const t = g.board.tiles.find((t) => t.id !== g.robber)!;
  g.buildings[t.vertices[0]] = { owner: 1, level: 1 };
  stock(g, 1, { ore: 3 });
  g = act(g, { type: "robber", at: t.id });
  assert.ok(g.victims.includes(1));
  assert.throws(() => act(g, { type: "steal", victim: 0 }));
  const before = g.players[0].hand.ore;
  g = act(g, { type: "steal", victim: 1 }, () => 0);
  assert.equal(g.players[0].hand.ore, before + 1);
  assert.equal(g.phase, "main");
  assert.ok(!g.log.at(-1)!.text.includes("矿石"));
  invariant(g);
});
test("bank and specific/generic harbor ratios, availability and malformed cards enforced", () => {
  let { g } = setup();
  g.phase = "main";
  g.buildings = {};
  stock(g, 0, { wood: 8 });
  assert.equal(tradeRate(g, 0, "wood"), 4);
  g = act(g, { type: "bank", give: { wood: 4 }, want: { ore: 1 } });
  assert.equal(g.players[0].hand.wood, 4);
  assert.throws(() => act(g, { type: "bank", give: { wood: -4 }, want: { ore: 1 } }));
  assert.throws(() => act(g, { type: "bank", give: { wood: 1 }, want: { ore: 1 } }));
  const wood = g.board.ports.find((p) => p.resource === "wood")!,
    any = g.board.ports.find((p) => p.resource === "any")!;
  g.buildings[g.board.edges[wood.edge].a] = { owner: 0, level: 1 };
  assert.equal(tradeRate(g, 0, "wood"), 2);
  assert.equal(tradeRate(g, 0, "ore"), 4);
  g.buildings[g.board.edges[any.edge].a] = { owner: 0, level: 1 };
  assert.equal(tradeRate(g, 0, "ore"), 3);
  invariant(g);
});
test("noncurrent players can counteroffer to active player; gifts, same-resource and stale trades rejected", () => {
  let { g } = setup();
  g.phase = "main";
  stock(g, 0, { wood: 3 });
  stock(g, 1, { ore: 3 });
  g = act(g, { type: "offer", give: { ore: 1 }, want: { wood: 1 } }, seeded(1), 1);
  assert.equal(g.offers[0].to, 0);
  assert.throws(() => act(g, { type: "accept", offerId: g.offers[0].id }, seeded(1), 2));
  g = act(g, { type: "accept", offerId: g.offers[0].id });
  assert.equal(g.players[0].hand.ore, 1);
  assert.equal(g.players[1].hand.wood, 1);
  assert.throws(() => act(g, { type: "offer", give: { wood: 1 }, want: {} }));
  assert.throws(() => act(g, { type: "offer", give: { wood: 1 }, want: { wood: 2 } }));
  invariant(g);
});
test("development deck composition and hidden projection", () => {
  const { g } = setup();
  assert.equal(g.deck.length, 25);
  assert.equal(g.deck.filter((c) => c === "knight").length, 14);
  assert.equal(g.deck.filter((c) => c === "vp").length, 5);
  g.players[1].dev.push({ id: "secret-dev", kind: "vp", bought: 0 });
  const view = projectGame(g, g.players[0].id);
  assert.equal(view.players[1].hand, null);
  assert.equal(view.players[1].dev, null);
  assert.equal(view.players[1].points, 2);
  assert.equal("deck" in view, false);
  assert.equal("receipts" in view, false);
  assert.equal("key" in view.players[0], false);
  assert.equal(JSON.stringify(view).includes("secret-dev"), false);
});
test("new development cards blocked; old knight before rolling resumes roll and does not discard", () => {
  let { g } = setup();
  stock(g, 0, { wood: 9 });
  g.players[0].dev = [
    { id: "new", kind: "knight", bought: g.turn },
    { id: "old", kind: "knight", bought: 0 },
  ];
  assert.throws(() => act(g, { type: "play-dev", cardId: "new" }));
  g = act(g, { type: "play-dev", cardId: "old" });
  assert.equal(g.phase, "robber");
  assert.deepEqual(g.pendingDiscards, {});
  g = act(g, {
    type: "robber",
    at: g.board.tiles.find(
      (t) =>
        t.id !== g.robber && !t.vertices.some((v) => g.buildings[v] && g.buildings[v].owner !== 0),
    )!.id,
  });
  assert.equal(g.phase, "roll");
  assert.throws(() => act(g, { type: "play-dev", cardId: "new" }));
  invariant(g);
});
test("year of plenty and monopoly transfer exact resources without changing totals", () => {
  let { g } = setup();
  g.phase = "main";
  g.players[0].dev = [{ id: "plenty", kind: "plenty", bought: 0 }];
  const before = g.players[0].hand.ore;
  g = act(g, { type: "play-dev", cardId: "plenty", resources: ["ore", "ore"] });
  assert.equal(g.players[0].hand.ore, before + 2);
  g.devPlayed = false;
  g.players[0].dev = [{ id: "mono", kind: "monopoly", bought: 0 }];
  stock(g, 1, { wood: 4 });
  stock(g, 2, { wood: 2 });
  const w = g.players[0].hand.wood;
  g = act(g, { type: "play-dev", cardId: "mono", resource: "wood" });
  assert.equal(g.players[0].hand.wood, w + 6);
  assert.equal(g.players[1].hand.wood, 0);
  invariant(g);
});
test("road-building completes with remaining piece and returns to before-roll phase", () => {
  let { g } = setup();
  g.players[0].dev = [{ id: "roads", kind: "roads", bought: 0 }];
  g = act(g, { type: "play-dev", cardId: "roads" });
  assert.equal(g.phase, "free-roads");
  const before = Object.keys(g.roads).length;
  for (let i = 0; i < 2; i++) g = act(g, { type: "road", at: legalRoads(g, 0)[0] });
  assert.equal(Object.keys(g.roads).length, before + 2);
  assert.equal(g.phase, "roll");
  invariant(g);
});
test("longest-road cycles count edges once and opposing village interrupts a chain", () => {
  const { g } = lobby();
  g.roads = {};
  const hex = g.board.tiles[9];
  const ring = g.board.edges.filter((e) => e.tiles.includes(hex.id));
  for (const e of ring) g.roads[e.id] = 0;
  assert.equal(roadLength(g, 0), 6);
  const v = hex.vertices[0];
  const outside = g.board.vertices[v].edges.find((e) => !ring.some((r) => r.id === e))!;
  g.roads[outside] = 0;
  assert.equal(roadLength(g, 0), 7);
  g.buildings[v] = { owner: 1, level: 1 };
  assert.equal(roadLength(g, 0), 6);
  assert.ok(
    !legalRoads(g, 0).some((e) => {
      const edge = g.board.edges[e];
      return (
        (edge.a === v || edge.b === v) &&
        ![edge.a, edge.b].some(
          (n) => n !== v && g.board.vertices[n].edges.some((id) => g.roads[id] === 0),
        )
      );
    }),
  );
});
test("award ties retain holder, orphan ties stay unclaimed", () => {
  assert.equal(awardHolder([5, 5, 2], 0, 5), 0);
  assert.equal(awardHolder([4, 6, 6], 0, 5), null);
  assert.equal(awardHolder([4, 7, 6], 0, 5), 1);
  assert.equal(awardHolder([2, 2, 2], 0, 3), null);
});
test("city returns settlement piece, costs exact cards and cannot upgrade rival", () => {
  let { g } = setup();
  g.phase = "main";
  stock(g, 0, { grain: 2, ore: 3 });
  const v = legalCities(g, 0)[0];
  g = act(g, { type: "city", at: v });
  assert.equal(g.buildings[v].level, 2);
  assert.equal(handCount(g.players[0].hand), 0);
  assert.equal(totalPoints(g, 0), 3);
  assert.throws(() => act(g, { type: "city", at: legalCities(g, 1)[0] }));
  invariant(g);
});
test("new victory card wins immediately; off-turn score waits until own turn", () => {
  let { g } = setup();
  g.phase = "main";
  g.players[0].dev = Array.from({ length: 7 }, (_, i) => ({
    id: String(i),
    kind: "vp" as const,
    bought: 0,
  }));
  stock(g, 0, { ore: 1, wool: 1, grain: 1 });
  g.deck.push("vp");
  g = act(g, { type: "development" });
  assert.equal(g.phase, "finished");
  assert.equal(g.winner, 0);
  assert.equal(totalPoints(g, 0), 10);
  let { g: h } = setup();
  h.phase = "main";
  h.players[1].dev = Array.from({ length: 8 }, (_, i) => ({
    id: String(i),
    kind: "vp" as const,
    bought: 0,
  }));
  h = act(h, { type: "end" });
  assert.equal(h.winner, 1);
  assert.equal(h.phase, "finished");
});
