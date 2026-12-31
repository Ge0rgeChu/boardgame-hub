import test from "node:test";
import assert from "node:assert/strict";
import { RESOURCES } from "../../src/lib/isle/board";
import { projectGame, type Game } from "../../src/lib/isle/game";
import { advanced } from "../../src/lib/isle/seafarers-advanced";
import { SEA_SCENARIOS } from "../../src/lib/isle/seafarers-maps";
import { guideMove, applyGuideAction } from "../../src/lib/isle/tutorial-guide";
import {
  SEA_LESSON_IDS,
  SEA_LESSONS,
  buildSeaLesson,
  legacySeaLesson,
  seaLessonSaveKey,
} from "../../src/lib/isle/seafarers-tutorial";

function invariant(game: Game) {
  for (const resource of RESOURCES) {
    assert(game.bank[resource] >= 0);
    assert.equal(
      game.bank[resource] + game.players.reduce((sum, p) => sum + p.hand[resource], 0),
      19,
    );
    for (const p of game.players) assert(p.hand[resource] >= 0);
  }
  const extra = advanced(game);
  if (extra?.villages)
    assert.equal(
      extra.villages.reduce((sum, v) => sum + v.stock, 0) +
        Object.values(extra.cloth!).reduce((sum, count) => sum + count, 0) +
        extra.clothBank!,
      50,
    );
  if (game.phase !== "finished")
    for (const p of projectGame(game, game.players[0].id).players.slice(1)) {
      assert.equal(p.hand, null);
      assert.equal(p.dev, null);
    }
}

test("one optional sailing lesson and nine independent scenario courses have concise goals and isolated progress keys", () => {
  assert.deepEqual(SEA_LESSON_IDS, ["basics", ...Object.keys(SEA_SCENARIOS)]);
  assert.equal(new Set(SEA_LESSON_IDS.map(seaLessonSaveKey)).size, 10);
  for (const id of SEA_LESSON_IDS) {
    const info = SEA_LESSONS[id];
    assert(info.title && info.summary && info.winGoal);
    assert(info.highlights.length >= 1 && info.highlights.length <= 3);
    assert(!seaLessonSaveKey(id).includes("isle-seafarers-guide-v2"));
  }
  assert.match(buildSeaLesson("cloth")[0].body, /不评最长航线/);
  assert.match(
    buildSeaLesson("pirates")[0].body,
    /没有强盗.*最长航线.*最大骑士军队.*骑士改为升级战船/,
  );
  assert.match(buildSeaLesson("wonders")[0].body, /不使用海盗/);
});

for (const id of SEA_LESSON_IDS)
  test(`${id} plays continuously and from every checkpoint through the real engine without crossing scenarios`, () => {
    const scenes = buildSeaLesson(id);
    assert.equal(scenes[0].mode, "welcome");
    assert.equal(scenes.at(-1)!.mode, "finish");
    if (id === "shores") {
      assert.equal(scenes[1].moves.length, 1);
      assert.equal(scenes[1].moves[0].action.type, "ship");
      assert(scenes[1].preparation);
    }
    if (id === "basics") {
      const pirate = scenes.find((scene) => scene.moves.some((m) => m.action.type === "pirate"))!;
      const tile = pirate.moves[0].action.at!;
      assert(
        !pirate.game.board.ports.some((port) =>
          pirate.game.board.edges[port.edge].tiles.includes(tile),
        ),
        "The pirate lesson must target open water rather than an overlapping harbor control",
      );
      const next = guideMove(pirate.game, pirate.moves[0]);
      assert(next.victims.includes(1));
      assert.equal(Object.values(pirate.game.sea!.ships).filter((owner) => owner === 1).length, 3);
    }
    let continuous = structuredClone(scenes[0].game);
    for (const [index, scene] of scenes.entries()) {
      assert.equal(scene.game.sea!.scenario, id === "basics" ? "shores" : id);
      assert(!scene.title.includes("四个场景") && !scene.title.includes("九个场景"));
      if (scene.preparation) continuous = structuredClone(scene.game);
      let independent = structuredClone(scene.game);
      invariant(continuous);
      invariant(independent);
      for (const move of scene.moves) {
        for (const mode of ["continuous", "independent"] as const) {
          let game = mode === "continuous" ? continuous : independent;
          game =
            move.actor === 0 ? applyGuideAction(game, move, move.action) : guideMove(game, move);
          game = JSON.parse(JSON.stringify(game));
          invariant(game);
          if (mode === "continuous") continuous = game;
          else independent = game;
        }
      }
      if (index === scenes.length - 1) {
        assert.equal(scene.moves.length, 0);
        for (const game of [continuous, independent])
          assert(
            !["gold-choice", "discard", "steal", "place-port", "free-roads"].includes(game.phase),
          );
      }
    }
  });

test("desert practice really crosses desert and grants the new-region settlement bonus", () => {
  const scenes = buildSeaLesson("desert");
  const road = scenes.find((scene) => scene.moves.some((m) => m.action.type === "road"))!;
  const settlement = scenes.find((scene) =>
    scene.moves.some((m) => m.action.type === "settlement"),
  )!;
  let game = structuredClone(road.game);
  const before = game.sea!.bonus[0] ?? 0;
  for (const move of [...road.moves, ...settlement.moves])
    game = applyGuideAction(game, move, move.action);
  assert.equal(game.sea!.bonus[0] - before, 2);
  assert(
    Object.keys(game.roads).some(
      (edge) =>
        game.roads[+edge] === 0 &&
        game.board.edges[+edge].tiles.some((tile) => game.board.tiles[tile].resource === "desert"),
    ),
  );
  assert.equal(game.buildings[settlement.moves[0].action.at!].owner, 0);
});

test("old global progress maps only to a course rather than a new step index", () => {
  assert.equal(legacySeaLesson(0), "shores");
  assert.equal(legacySeaLesson(19), "islands");
  assert.equal(legacySeaLesson(52), "world");
  for (const invalid of [-1, 53, 2.5, NaN, Infinity]) assert.equal(legacySeaLesson(invalid), null);
});
