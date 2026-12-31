import test from "node:test";
import assert from "node:assert/strict";
import { createGame, createPlayer, applyAction, projectGame } from "../../src/lib/isle/game";
import { seeded, type Resource } from "../../src/lib/isle/board";
function scene() {
  const g = createGame("ANIM2345", createPlayer("a", "A"), 3, seeded(27));
  g.players.push(createPlayer("b", "B", 1), createPlayer("c", "C", 2));
  g.phase = "roll";
  g.turn = 1;
  const tile = g.board.tiles.find((t) => t.resource !== "desert")!;
  g.buildings = {
    [tile.vertices[0]]: { owner: 0, level: 2 },
    [tile.vertices[2]]: { owner: 1, level: 1 },
  };
  return { g, tile, r: tile.resource as Resource };
}
function roll(total: number) {
  const first = Math.min(6, total - 1),
    second = total - first;
  let i = 0;
  return () => ([first, second][i++ % 2] - 0.5) / 6;
}
test("production feedback matches paid resources, doubles cities, and excludes blocked terrain", () => {
  const { g, tile, r } = scene();
  const next = applyAction(g, g.players[0].id, { type: "roll" }, roll(tile.number));
  const event = next.events!.at(-1)!;
  assert.equal(event.type, "roll");
  if (event.type !== "roll") return;
  assert.deepEqual(
    event.harvest.map((h) => [h.player, h.resource, h.amount]),
    [
      [0, r, 2],
      [1, r, 1],
    ],
  );
  assert.equal(
    event.harvest.reduce((n, h) => n + h.amount, 0),
    g.bank[r] - next.bank[r],
  );
  g.robber = tile.id;
  const blocked = applyAction(g, g.players[0].id, { type: "roll" }, roll(tile.number)).events!.at(
    -1,
  )!;
  assert.equal(blocked.type, "roll");
  if (blocked.type === "roll") {
    assert.deepEqual(blocked.harvest, []);
    assert.deepEqual(blocked.missed?.[0], { player: 0, blocked: 2, shortage: 0 });
    assert.deepEqual(blocked.missed?.[1], { player: 1, blocked: 1, shortage: 0 });
  }
});
test("bank shortage never produces phantom flight cards; sole claimant sees the actual remainder", () => {
  const { g, tile, r } = scene();
  g.bank[r] = 1;
  g.players[2].hand[r] = 18;
  const blocked = applyAction(g, g.players[0].id, { type: "roll" }, roll(tile.number)).events!.at(
    -1,
  )!;
  if (blocked.type === "roll") {
    assert.deepEqual(blocked.harvest, []);
    assert.equal(blocked.missed?.[0].shortage, 2);
    assert.equal(blocked.missed?.[1].shortage, 1);
  } else assert.fail("missing roll");
  delete g.buildings[tile.vertices[2]];
  const paid = applyAction(g, g.players[0].id, { type: "roll" }, roll(tile.number)).events!.at(-1)!;
  if (paid.type === "roll") {
    assert.equal(
      paid.harvest.reduce((n, h) => n + h.amount, 0),
      1,
    );
    assert.equal(paid.missed?.[0].shortage, 1);
  } else assert.fail("missing roll");
});
test("purchased and stolen card types remain private in shared animation events; old rooms work", () => {
  let { g } = scene();
  delete g.events;
  g.phase = "main";
  g.players[0].hand = { wood: 0, brick: 0, wool: 1, grain: 1, ore: 1 };
  g.deck = ["monopoly"];
  g = applyAction(g, g.players[0].id, { type: "development" });
  const event = projectGame(g, g.players[1].id).events.at(-1)!;
  assert.equal(event.type, "purchase");
  assert.equal("kind" in event, false);
  assert.equal(JSON.stringify(event).includes("monopoly"), false);
  g.phase = "steal";
  g.victims = [1];
  g.players[1].hand.ore = 1;
  const old = JSON.stringify(g.events);
  g = applyAction(g, g.players[0].id, { type: "steal", victim: 1 }, () => 0);
  assert.equal(JSON.stringify(g.events), old);
  for (let i = 0; i < 30; i++) {
    g.phase = "robber";
    g = applyAction(g, g.players[0].id, { type: "robber", at: (g.robber + 1) % 19 });
  }
  assert.equal(g.events!.length, 16);
});
