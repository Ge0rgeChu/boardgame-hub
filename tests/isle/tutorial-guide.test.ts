import test from "node:test";
import assert from "node:assert/strict";
import { buildTutorialGuide, guideMove, applyGuideAction } from "../../src/lib/isle/tutorial-guide";
import {
  projectGame,
  totalPoints,
  handCount,
  applyAction,
  legalSettlements,
} from "../../src/lib/isle/game";
import { RESOURCES } from "../../src/lib/isle/board";

test("guided voyage carries real actions through thirty scenes, including dynamic card and offer IDs", () => {
  const scenes = buildTutorialGuide();
  assert.equal(scenes.length, 30);
  assert.equal(new Set(scenes.map((s) => s.chapter)).size, 5);
  let g = structuredClone(scenes[0].game);
  const seenPhases = new Set<string>();
  for (const [i, scene] of scenes.entries()) {
    if (scene.preparation) g = structuredClone(scene.game);
    for (const [j, move] of scene.moves.entries()) {
      // An alternative valid selection must survive into the following robber lesson.
      const chosen =
        scene.mode === "discard" && j === 0
          ? { ...move, action: { type: "discard", cards: { brick: 2, wool: 1, ore: 1 } } }
          : move;
      g = guideMove(g, chosen);
      seenPhases.add(g.phase);
      for (const r of RESOURCES)
        assert.equal(
          g.bank[r] + g.players.reduce((sum, p) => sum + p.hand[r], 0),
          19,
          `scene ${i}, ${r}`,
        );
      const view = projectGame(g, g.players[0].id);
      if (g.phase !== "finished")
        for (const p of view.players.slice(1)) {
          assert.equal(p.hand, null);
          assert.equal(p.dev, null);
        }
    }
    if (scene.mode === "buy" && g.phase !== "finished") {
      const bought = g.players[0].dev.at(-1)!;
      assert.equal(bought.kind, "knight");
      assert.throws(
        () => applyAction(g, g.players[0].id, { type: "play-dev", cardId: bought.id }),
        /本回合|下个回合|新买/,
      );
    }
    if (scene.mode === "discard") {
      assert.equal(g.phase, "robber");
      assert.equal(handCount(g.players[0].hand), 5);
      assert.equal(g.players[0].hand.wood, 4);
    }
  }
  assert.equal(g.phase, "finished");
  assert.equal(g.winner, 0);
  assert.equal(totalPoints(g, 0), 10);
  for (const phase of [
    "setup-road",
    "setup-settlement",
    "roll",
    "main",
    "discard",
    "robber",
    "steal",
    "finished",
  ])
    assert.ok(seenPhases.has(phase), phase);
});

test("teaching production pays three players, doubles city income, and animates neither blocked nor unavailable resources", () => {
  const scenes = buildTutorialGuide();
  const rolls = [6, 10, 23, 24].map((index) => {
    let g = structuredClone(scenes[index].game);
    for (const move of scenes[index].moves) g = guideMove(g, move);
    return g.events!.findLast((e) => e.type === "roll")!;
  });
  assert.equal(rolls[0].type, "roll");
  if (
    rolls[0].type !== "roll" ||
    rolls[1].type !== "roll" ||
    rolls[2].type !== "roll" ||
    rolls[3].type !== "roll"
  )
    throw Error("Missing roll");
  const shared = rolls[0].harvest.find((h) => h.player === 0)!.tile;
  assert.deepEqual(
    rolls[0].harvest
      .filter((h) => h.tile === shared)
      .map((h) => h.player)
      .sort(),
    [0, 1, 2],
  );
  assert.equal(rolls[1].harvest.find((h) => h.tile === shared && h.player === 0)?.amount, 2);
  assert.equal(
    rolls[2].harvest.some((h) => h.tile === shared),
    false,
  );
  assert.equal(
    rolls[3].harvest.some((h) => h.tile === shared),
    false,
  );
});

test("every chapter checkpoint can be entered independently and completes without a prior tutorial run", () => {
  const scenes = buildTutorialGuide();
  for (const scene of scenes) {
    let g = structuredClone(scene.game);
    for (const move of scene.moves) g = guideMove(g, move);
    assert.ok(g.players.length === 3);
    assert.equal(RESOURCES.length, 5);
  }
  assert.deepEqual(
    scenes[20].game.players.map((p) => handCount(p.hand)),
    [9, 8, 7],
  );
  const g = guideMove(scenes[20].game, scenes[20].moves[0]);
  assert.deepEqual(g.pendingDiscards, { 0: 4, 1: 4 });
});

test("the real table offers every legal location while the guide rejects non-target actions without mutation", () => {
  const scene = buildTutorialGuide()[1],
    g = structuredClone(scene.game),
    before = structuredClone(g),
    expected = scene.moves[0];
  const all = legalSettlements(g, 0, true);
  assert.ok(all.length > 40);
  const other = all.find((at) => at !== expected.action.at)!;
  assert.throws(() => applyGuideAction(g, expected, { type: "settlement", at: other }), /红圈/);
  assert.throws(() => applyGuideAction(g, expected, { type: "end" }), /红圈/);
  assert.deepEqual(g, before);
  const next = applyGuideAction(g, expected, expected.action);
  assert.equal(next.buildings[expected.action.at!].owner, 0);
  assert.throws(() => applyGuideAction(next, undefined, { type: "road", at: 19 }), /红圈/);
});

test("real dialog payloads, alternative discards and dynamic card IDs complete the entire guarded tutorial", () => {
  const scenes = buildTutorialGuide();
  let g = structuredClone(scenes[0].game);
  for (const scene of scenes) {
    if (scene.preparation) g = structuredClone(scene.game);
    for (const move of scene.moves) {
      if (move.actor !== 0) {
        g = guideMove(g, move);
        continue;
      }
      let action = { ...move.action };
      if (action.type === "play-dev")
        action = {
          ...action,
          cardId: g.players[0].dev.find((c) => c.kind === "knight" && c.bought < g.turn)!.id,
          resource: "wood",
          resources: ["wood", "grain"],
        };
      if (action.type === "offer")
        action = {
          ...action,
          give: { wood: 1, brick: 0, wool: 0, grain: 0, ore: 0 },
          want: { wood: 0, brick: 1, wool: 0, grain: 0, ore: 0 },
          to: null,
        };
      if (action.type === "discard")
        action = { type: "discard", cards: { brick: 2, wool: 1, ore: 1 } };
      if (action.type === "bank") {
        const before = structuredClone(g);
        assert.throws(() => applyGuideAction(g, move, { ...action, want: { brick: 1 } }), /红圈/);
        assert.deepEqual(g, before);
      }
      g = applyGuideAction(g, move, action);
    }
  }
  assert.equal(g.phase, "finished");
  assert.equal(totalPoints(g, 0), 10);
});
