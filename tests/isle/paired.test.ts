import test from "node:test";
import assert from "node:assert/strict";
import { makeBoard, seeded, RESOURCES, blankHand } from "../../src/lib/isle/board";
import {
  createGame,
  createPlayer,
  applyAction,
  projectGame,
  tradeRate,
  totalPoints,
  type Game,
} from "../../src/lib/isle/game";
import { chooseAction, simulate } from "./simulation";
import { buildPairedTutorialGuide } from "../../src/lib/isle/paired-guide";
import { guideMove, applyGuideAction } from "../../src/lib/isle/tutorial-guide";
import { applyTimedAction, advanceExpiredGame, syncClock } from "../../src/lib/isle/turn-clock";
function lobby(n = 6) {
  const random = seeded(165 + n);
  const g = createGame("PAIR1234", createPlayer("0", "A"), n, random);
  for (let i = 1; i < n; i++)
    g.players.push({ ...createPlayer(String(i), String.fromCharCode(65 + i), i), ready: true });
  return g;
}
function ready(n = 6) {
  let g = lobby(n);
  const random = seeded(105);
  g = applyAction(g, g.host, { type: "start" }, random);
  while (g.phase.startsWith("setup")) {
    const { player, action } = chooseAction(g, random);
    g = applyAction(g, g.players[player].id, action, random);
  }
  return g;
}
function act(g: Game, type: string, more = {}) {
  return applyAction(g, g.players[g.current].id, { type, ...more }, () => 0.1);
}
function give(g: Game, p: number, r: (typeof RESOURCES)[number], n: number) {
  g.bank[r] -= n;
  g.players[p].hand[r] += n;
}

test("expanded random boards have exact supply, topology and eleven disjoint ports over 200 seeds", () => {
  for (let seed = 1; seed <= 200; seed++) {
    const b = makeBoard(seeded(seed), true);
    assert.equal(b.tiles.length, 30);
    assert.equal(b.vertices.length, 80);
    assert.equal(b.edges.length, 109);
    assert.equal(b.tiles.filter((t) => t.resource === "desert").length, 2);
    assert.equal(b.ports.length, 11);
    assert.equal(b.ports.filter((p) => p.resource === "wool").length, 2);
    assert.equal(b.ports.filter((p) => p.resource === "any").length, 5);
    const endpoints = b.ports.flatMap((p) => [b.edges[p.edge].a, b.edges[p.edge].b]);
    assert.equal(new Set(endpoints).size, 22);
    for (const [i, r] of RESOURCES.entries())
      assert.equal(b.tiles.filter((t) => t.resource === r).length, [6, 5, 6, 6, 5][i]);
    for (const n of [2, 3, 4, 5, 6, 8, 9, 10, 11, 12])
      assert.equal(b.tiles.filter((t) => t.number === n).length, n === 2 || n === 12 ? 2 : 3);
    assert.ok(
      b.edges.every(
        (e) => e.tiles.length < 2 || !e.tiles.every((i) => [6, 8].includes(b.tiles[i].number)),
      ),
    );
  }
});
test("expanded lobby requires five ready seats, has 34 development cards and 24 resources each", () => {
  const g = lobby();
  assert.equal(g.deck.length, 34);
  for (const [kind, count] of [
    ["knight", 20],
    ["vp", 5],
    ["roads", 3],
    ["plenty", 3],
    ["monopoly", 3],
  ] as const)
    assert.equal(g.deck.filter((c) => c === kind).length, count);
  for (const r of RESOURCES) assert.equal(g.bank[r], 24);
  g.players = g.players.slice(0, 4);
  assert.throws(() => act(g, "start"), /5–6/);
  g.players.push({ ...createPlayer("4", "E", 4), ready: true });
  assert.equal(applyAction(g, g.host, { type: "start" }, seeded(13)).phase, "setup-settlement");
});
test("five and six player setups conserve resources and every player receives exactly two initial buildings and roads", () => {
  for (const n of [5, 6]) {
    const g = ready(n);
    assert.equal(g.phase, "roll");
    assert.deepEqual(g.paired, { primary: 0, stage: 1 });
    for (let p = 0; p < n; p++) {
      assert.equal(Object.values(g.buildings).filter((b) => b.owner === p).length, 2);
      assert.equal(Object.values(g.roads).filter((x) => x === p).length, 2);
    }
    for (const r of RESOURCES)
      assert.equal(g.bank[r] + g.players.reduce((s, p) => s + p.hand[r], 0), 24);
  }
});
test("complete paired cycles produce exactly once per pair and advance both markers for five and six seats", () => {
  for (const n of [5, 6]) {
    let g = ready(n);
    for (let i = 0; i < n * 2; i++) {
      const primary = i % n;
      assert.equal(g.current, primary);
      assert.equal(g.phase, "roll");
      g = act(g, "roll");
      g = act(g, "end");
      assert.equal(g.current, (primary + 3) % n);
      assert.equal(g.paired!.stage, 2);
      assert.equal(g.phase, "main");
      assert.throws(() => act(g, "roll"), /掷过/);
      const rolls = g.events?.filter((e) => e.type === "roll").length;
      g = act(g, "end");
      assert.equal(g.events?.filter((e) => e.type === "roll").length, rolls);
      assert.equal(g.current, (primary + 1) % n);
      assert.equal(g.paired!.stage, 1);
    }
  }
});
test("secondary phase rejects player offers and responses from every seat but allows bank trade", () => {
  let g = act(act(ready(), "roll"), "end");
  const p = g.current;
  give(g, p, "wood", 4);
  const rate = tradeRate(g, p, "wood");
  g = act(g, "bank", { give: { wood: rate }, want: { ore: 1 } });
  for (const other of g.players)
    for (const type of ["offer", "accept", "reject"])
      assert.throws(
        () =>
          applyAction(g, other.id, {
            type,
            give: { wood: 1 },
            want: { brick: 1 },
            offerId: "stale",
          }),
        /额外行动/,
      );
  g = act(g, "end");
  g = act(g, "roll");
  give(g, g.current, "wood", 1);
  assert.equal(act(g, "offer", { give: { wood: 1 }, want: { ore: 1 } }).offers.length, 1);
});
test("development cards work in either later role, at most one per role, and knight returns to its own phase", () => {
  for (const stage of [1, 2] as const) {
    let g = ready();
    g.phase = "main";
    g.rolled = true;
    g.paired = { primary: stage === 1 ? 0 : 3, stage };
    g.current = 0;
    for (const r of ["wool", "grain", "ore"] as const) give(g, 0, r, 1);
    g.deck.push("knight");
    g = act(g, "development");
    const id = g.players[0].dev.at(-1)!.id;
    assert.throws(() => act(g, "play-dev", { cardId: id }), /本回合/);
    g.turn++;
    g.paired = { primary: stage === 1 ? 3 : 0, stage: stage === 1 ? 2 : 1 };
    g.phase = stage === 1 ? "main" : "roll";
    g.rolled = stage === 1;
    g = act(g, "play-dev", { cardId: id });
    const target = g.board.tiles.find(
      (t) =>
        t.id !== g.robber && t.vertices.every((v) => !g.buildings[v] || g.buildings[v].owner === 0),
    )!;
    g = act(g, "robber", { at: target.id });
    assert.equal(g.phase, stage === 1 ? "main" : "roll");
    g.players[0].dev.push({ id: "old2", kind: "plenty", bought: 0 });
    assert.throws(
      () => act(g, "play-dev", { cardId: "old2", resources: ["wood", "brick"] }),
      /只能/,
    );
  }
});
test("full deadlines reset for both roles and secondary expiry never rolls dice", () => {
  let g = ready();
  g.turnSeconds = 30;
  g.stepSeconds = 30;
  g = syncClock(g, structuredClone(g), 1000);
  g = applyTimedAction(g, g.players[0].id, { type: "roll" }, 1100, () => 0.1);
  const end = g.clock!.startedAt + 1000;
  g = applyTimedAction(g, g.players[0].id, { type: "end" }, end);
  assert.equal(g.paired!.stage, 2);
  assert.equal(g.clock!.deadline, end + 30000);
  const events = g.events?.filter((e) => e.type === "roll").length;
  g = advanceExpiredGame(g, end + 30001, () => 0.1);
  assert.equal(g.current, 1);
  assert.equal(g.phase, "roll");
  assert.equal(g.events?.filter((e) => e.type === "roll").length, events);
  assert.equal(g.clock!.durationMs, 30000);
});
test("all six private projections and rematch retain extension settings without leaking cards", () => {
  let g = ready();
  for (const p of g.players) {
    const v = projectGame(g, p.id);
    assert.equal(v.paired?.stage, 1);
    for (const other of v.players) {
      assert.equal(other.hand !== null, other.id === p.id);
      assert.equal(other.dev !== null, other.id === p.id);
      assert.ok(!("key" in other));
    }
  }
  g.phase = "finished";
  g.winner = 0;
  g.turnSeconds = 90;
  g = applyAction(g, g.host, { type: "rematch" }, seeded(42));
  assert.equal(g.phase, "lobby");
  assert.equal(g.board.tiles.length, 30);
  assert.equal(g.deck.length, 34);
  assert.equal(g.players.length, 6);
  assert.equal(g.turnSeconds, 90);
  assert.equal(g.paired, undefined);
});
test("difference tutorial completes through actual guarded table actions and every checkpoint is independently playable", () => {
  const scenes = buildPairedTutorialGuide();
  assert.equal(scenes.length, 11);
  let g = structuredClone(scenes[0].game);
  for (const scene of scenes) {
    if (scene.preparation) g = structuredClone(scene.game);
    for (const m of scene.moves) {
      const a =
        m.action.type === "play-dev"
          ? {
              ...m.action,
              cardId: g.players[0].dev.find((c) => c.kind === "knight" && c.bought < g.turn)!.id,
            }
          : m.action;
      g = m.actor === 0 ? applyGuideAction(g, m, a) : guideMove(g, m);
      for (const r of RESOURCES)
        assert.equal(g.bank[r] + g.players.reduce((n, p) => n + p.hand[r], 0), 24);
    }
    let independent = structuredClone(scene.game);
    for (const m of scene.moves) independent = guideMove(independent, m);
    assert.equal(independent.phase, g.phase);
  }
  assert.equal(g.winner, 0);
  assert.equal(g.paired?.stage, 2);
  assert.equal(totalPoints(g, 0), 10);
  const extra = scenes.find((s) => s.mode === "bank")!;
  assert.throws(() => applyGuideAction(extra.game, extra.moves[0], { type: "end" }), /红圈/);
});
test("four complete expanded games conserve all resources and finish with legitimate winners", () => {
  console.log([simulate(1055, 5), simulate(1056, 6), simulate(2065, 5), simulate(2066, 6)]);
});
