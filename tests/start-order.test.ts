import test from "node:test";
import assert from "node:assert/strict";
import { createGame, createPlayer, applyAction, projectGame } from "../src/lib/isle/game";
import { seeded } from "../src/lib/isle/board";
import * as avalon from "../src/lib/avalon/game";
import * as world from "../src/lib/world/game";

function shuffledSeats(before: { id: string }[], after: { id: string }[]) {
  const ids = before.map((p) => p.id),
    order = after.map((p) => p.id);
  assert.deepEqual([...order].sort(), [...ids].sort());
  // A fixed test draw must change neighbours, not just rotate the joining list.
  assert(!ids.some((_, offset) => order.every((id, i) => id === ids[(i + offset) % ids.length])));
}
test("ISLE randomizes the full seating order while preserving identity, colours and paired roles", () => {
  let g = createGame("ORDER", createPlayer("k0", "P0", 0), 6, seeded(9));
  for (let i = 1; i < 6; i++) g.players.push(createPlayer("k" + i, "P" + i, i));
  g.players.forEach((p) => (p.ready = true));
  const before = structuredClone(g),
    started = applyAction(g, g.host, { type: "start" }, () => 0.42);
  shuffledSeats(before.players, started.players);
  assert.equal(started.host, before.host);
  assert.equal(started.current, 0);
  assert.deepEqual(started.paired, { primary: 0, stage: 1 });
  for (const p of before.players) {
    assert.deepEqual(
      started.players.find((x) => x.id === p.id),
      p,
    );
    const v = projectGame(started, p.id);
    assert.equal(v.players[v.self].id, p.id);
    assert.equal(v.players[v.self].color, p.color);
  }
});
test("World randomizes all seats for classic, v1 and v2 without breaking notes or credentials", () => {
  for (const create of [world.create, world.createJail, world.createBalanced]) {
    let g = create("WORDER", world.player("k0", "P0"), 6, seeded(9));
    for (let i = 1; i < 6; i++) g.players.push(world.player("k" + i, "P" + i, i));
    g.players.forEach((p) => (p.ready = true));
    const before = structuredClone(g);
    g = world.apply(g, g.host, { type: "start" }, () => 0.42);
    shuffledSeats(before.players, g.players);
    assert.equal(g.host, before.host);
    for (const p of before.players) {
      const v = world.project(g, p.id);
      assert.equal(v.players[v.self].id, p.id);
      assert.equal(v.players[v.self].cash, 1500);
      assert.equal(v.players[v.self].token, p.token);
      assert.equal(g.players[v.self].key, p.key);
      if (g.j)
        assert.equal(
          g.j.notes[v.self].reduce((a, b) => a + b, 0),
          1500,
        );
    }
  }
});
test("Avalon shuffles seats independently of roles and preserves host and reconnect identities", () => {
  let g = avalon.create("AORDER", avalon.player("k0", "P0"), 6);
  for (let i = 1; i < 6; i++) g.players.push(avalon.player("k" + i, "P" + i));
  g.players.forEach((p) => (p.ready = true));
  const before = structuredClone(g);
  g = avalon.apply(g, g.host, { type: "start" }, () => 0.42);
  shuffledSeats(before.players, g.players);
  assert.equal(g.host, before.host);
  for (const p of before.players) {
    const v = avalon.project(g, p.id);
    assert.equal(v.players[v.self].id, p.id);
    assert.equal(v.role, g.roles[v.self]);
    assert.equal(g.players[v.self].key, p.key);
  }
  g.phase = "finished";
  g = avalon.apply(g, g.host, { type: "rematch" });
  const rematch = structuredClone(g);
  g.players.forEach((p) => (p.ready = true));
  g = avalon.apply(g, g.host, { type: "start" }, () => 0.42);
  shuffledSeats(rematch.players, g.players);
  assert.equal(g.code, before.code);
  assert.equal(g.host, before.host);
});
