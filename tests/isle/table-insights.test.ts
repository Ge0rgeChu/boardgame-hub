import test from "node:test";
import assert from "node:assert/strict";
import {
  createGame,
  createPlayer,
  applyAction,
  projectGame,
  handCount,
} from "../../src/lib/isle/game";
import { seeded, RESOURCES } from "../../src/lib/isle/board";
import { scoreRows, waitingText, shortageText } from "../../src/lib/isle/table-insights";
function scene() {
  const g = createGame("AGAIN234", createPlayer("secret-a", "A"), 3, seeded(24));
  g.players.push(createPlayer("secret-b", "B", 1), createPlayer("secret-c", "C", 2));
  return g;
}
test("rematch is host-only after victory, preserves seats and receipts, clears all gameplay", () => {
  const g = scene(),
    host = g.players[0].id;
  assert.throws(() => applyAction(g, host, { type: "rematch" }), /结束/);
  g.phase = "finished";
  g.winner = 0;
  g.turn = 42;
  g.revision = 108;
  g.receipts = [{ id: "already-processed", actor: host }];
  g.players[0].hand.wood = 4;
  g.players[1].dev = [{ id: "vp", kind: "vp", bought: 4 }];
  g.players[0].knights = 3;
  g.buildings[0] = { owner: 0, level: 2 };
  g.roads[0] = 0;
  g.army = 0;
  g.longest = 0;
  g.players.forEach((p) => (p.ready = true));
  assert.throws(() => applyAction(g, g.players[1].id, { type: "rematch" }), /房主/);
  const next = applyAction(g, host, { type: "rematch" }, seeded(91));
  assert.equal(next.phase, "lobby");
  assert.equal(next.code, g.code);
  assert.equal(next.host, g.host);
  assert.equal(next.capacity, 3);
  assert.equal(next.revision, 108);
  assert.deepEqual(next.receipts, g.receipts);
  assert.equal(next.createdAt, g.createdAt);
  assert.deepEqual(
    next.players.map((p) => [p.id, p.key, p.name, p.color]),
    g.players.map((p) => [p.id, p.key, p.name, p.color]),
  );
  assert.ok(
    next.players.every((p) => !p.ready && !handCount(p.hand) && !p.dev.length && !p.knights),
  );
  assert.deepEqual(next.buildings, {});
  assert.deepEqual(next.roads, {});
  assert.equal(next.winner, null);
  assert.equal(next.longest, null);
  assert.equal(next.army, null);
  assert.equal(next.deck.length, 25);
  assert.ok(RESOURCES.every((r) => next.bank[r] === 19));
  assert.deepEqual(projectGame(next, host).events, []);
  assert.equal(g.phase, "finished");
  assert.notDeepEqual(next.board, g.board);
  assert.equal(next.previousResult!.turns, 42);
  assert.equal(next.previousResult!.players[1].victoryCards, 1);
  assert.equal(JSON.stringify(projectGame(next, g.players[1].id)).includes("secret-"), false);
  assert.equal(projectGame(next, g.players[1].id).players[0].hand, null);
  assert.throws(() => applyAction(next, host, { type: "start" }), /准备/);
  let ready = applyAction(next, next.players[1].id, { type: "ready", ready: true });
  ready = applyAction(ready, ready.players[2].id, { type: "ready", ready: true });
  assert.equal(applyAction(ready, host, { type: "start" }, seeded(12)).phase, "setup-settlement");
});
test("score recap adds building values, hidden victory cards and both awards exactly", () => {
  const g = scene();
  g.phase = "finished";
  g.winner = 0;
  g.buildings = { 0: { owner: 0, level: 2 }, 1: { owner: 0, level: 1 }, 2: { owner: 1, level: 2 } };
  g.longest = 0;
  g.army = 0;
  g.players[0].dev = [
    { id: "v1", kind: "vp", bought: 0 },
    { id: "v2", kind: "vp", bought: 0 },
    { id: "k", kind: "knight", bought: 0 },
  ];
  const humanView = projectGame(g, g.players[1].id);
  assert.deepEqual(humanView.players[0].dev, g.players[0].dev);
  const rows = scoreRows(humanView);
  g.players[0].bot = "hard";
  const privateView = projectGame(g, g.players[1].id);
  assert.equal(privateView.players[0].dev, null);
  assert.equal(privateView.players[0].hand, null);
  assert.equal(scoreRows(privateView)[0].victoryCards, 2);
  for (const p of rows)
    assert.equal(p.total, p.settlements + 2 * p.cities + p.victoryCards + p.longest + p.army);
  assert.equal(rows[0].total, 9);
  assert.equal(rows[0].victoryCards, 2);
});
test("waiting message lists only outstanding discards and resource shortage uses the current hand", () => {
  const g = scene();
  g.phase = "discard";
  g.pendingDiscards = { 0: 4, 2: 5 };
  let text = waitingText(projectGame(g, g.players[1].id));
  assert.match(text, /A（4 张）/);
  assert.match(text, /C（5 张）/);
  assert.doesNotMatch(text, /B（/);
  delete g.pendingDiscards[0];
  text = waitingText(projectGame(g, g.players[2].id));
  assert.match(text, /你（5 张）/);
  assert.doesNotMatch(text, /A（/);
  assert.equal(
    shortageText({ wood: 1, brick: 0, wool: 0, grain: 0, ore: 0 }, { wood: 1, brick: 2 }),
    "2 砖块",
  );
});
