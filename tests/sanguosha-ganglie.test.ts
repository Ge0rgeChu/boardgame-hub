import test from "node:test";
import assert from "node:assert/strict";
import {
  applyAction,
  assertConservation,
  project,
} from "../lib/sanguosha/engine";
import { selection } from "../lib/sanguosha/controls";
import {
  act,
  equip,
  fixture,
  give,
  nullPass,
  putJudgment,
  rescuePass,
  top,
} from "./sanguosha-fixtures";
function setup() {
  const g = fixture();
  g.players[1].general = "xiahoudun";
  return g;
}
function hit(g = setup()) {
  const id = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: id, targets: ["p1"] });
  return act(g, "p1", { type: "pass" });
}
function invoke(g: ReturnType<typeof setup>, heart = false) {
  top(g, (c) => (heart ? c.suit === "heart" : c.suit === "club"));
  return act(g, "p1", { type: "invoke" });
}
test("Ganglie is optional and triggers once per damage event, not per point", () => {
  let g = setup();
  g.luoyi = true;
  g = hit(g);
  assert.equal(g.players[1].hp, 2);
  assert.equal(g.pending?.kind, "ganglie");
  const deck = [...g.deck];
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.pending, null);
  assert.deepEqual(g.deck, deck);
  assertConservation(g);
});
test("Heart Ganglie judgment ends without retaliation", () => {
  let g = invoke(hit(), true);
  assert.equal(g.pending, null);
  assert.equal(g.players[0].hp, 5);
  assertConservation(g);
});
test("Non-heart gives the damage source the discard-or-damage choice", () => {
  let g = invoke(hit());
  assert.equal(g.pending?.kind, "ganglieCost");
  assert.equal(g.pending?.actor, "p0");
  g = act(g, "p0", { type: "pass" });
  assert.equal(g.players[0].hp, 4);
  assert.equal(g.pending, null);
  assertConservation(g);
});
test("Ganglie accepts exactly two different hand cards and public selection agrees", () => {
  let g = setup();
  const a = give(g, "p0", "slash"),
    b = give(g, "p0", "jink");
  g = invoke(hit(g));
  assert.equal(
    selection(project(g, "p0"), "p0", "normal", [a, b], []).valid,
    true,
  );
  g = act(g, "p0", { type: "discard", cards: [a, b] });
  assert.equal(g.players[0].hp, 5);
  assert(g.discard.includes(a) && g.discard.includes(b));
  assert.equal(g.pending, null);
});
test("Ganglie rejects equipment, insufficient costs and unauthorized actors atomically", () => {
  let g = setup();
  const a = give(g, "p0", "jink"),
    e = equip(g, "p0", "crossbow", "weapon");
  g = invoke(hit(g));
  const before = structuredClone(g);
  for (const cards of [[a], [a, a], [a, e]])
    assert.throws(() => act(g, "p0", { type: "discard", cards }));
  assert.throws(() => act(g, "p2", { type: "pass" }));
  assert.deepEqual(g, before);
  assert.equal(
    selection(project(g, "p0"), "p0", "normal", [a, e], []).valid,
    false,
  );
});
test("Dying Xiahou Dun resolves rescue before Ganglie", () => {
  let g = setup();
  g.players[1].hp = 1;
  const peach = give(g, "p0", "peach");
  g = hit(g);
  assert.equal(g.pending?.kind, "rescue");
  g = act(g, "p0", { type: "respond", card: peach });
  assert.equal(g.pending?.kind, "ganglie");
  assert.equal(g.players[1].hp, 1);
  assertConservation(g);
});
test("Dead Xiahou Dun never gets a posthumous Ganglie window", () => {
  let g = setup();
  g.players[1].hp = 1;
  g = rescuePass(hit(g));
  assert.equal(g.players[1].alive, false);
  assert.equal(g.pending, null);
  assert.equal(g.status, "active");
  assertConservation(g);
});
test("Ganglie killing the current player finishes the card and advances the turn", () => {
  let g = setup();
  g.players[0].role = "rebel";
  g.players[2].role = "lord";
  g.players[0].hp = 1;
  g = invoke(hit(g));
  g = rescuePass(act(g, "p0", { type: "pass" }));
  assert.equal(g.players[0].alive, false);
  assert.equal(g.turn, "p1");
  assert.equal(g.phase, "play");
  assert.equal(g.pending, null);
  assert.equal(g.processing.length, 0);
  assertConservation(g);
});
test("Ganglie killing the lord ends immediately and clears pending effects", () => {
  let g = setup();
  g.players[0].hp = 1;
  g = invoke(hit(g));
  g = rescuePass(act(g, "p0", { type: "pass" }));
  assert.equal(g.status, "finished");
  assert.equal(g.winner, "rebel");
  assert.equal(g.pending, null);
  assert.equal(g.tasks.length, 0);
  assertConservation(g);
});
test("Ganglie damage does not inherit Luoyi's Slash bonus", () => {
  let g = setup();
  g.luoyi = true;
  g = invoke(hit(g));
  g = act(g, "p0", { type: "pass" });
  assert.equal(g.players[0].hp, 4);
});
test("Sourceless Lightning may be judged for Ganglie but has no retaliation target", () => {
  let g = setup();
  g.players[1].hp = 4;
  putJudgment(g, "p1", "lightning");
  g = act(g, "p0", { type: "end" });
  top(g, (c) => c.suit === "spade" && c.rank >= 2 && c.rank <= 9);
  g = nullPass(g);
  assert.equal(g.pending?.kind, "ganglie");
  g = invoke(g);
  assert.equal(g.pending, null);
  assert.equal(g.players[1].hp, 1);
  assertConservation(g);
});
test("Ganglie survives serialization and duplicate invoke only judges once", () => {
  let g = hit();
  top(g, (c) => c.suit === "club");
  const env = { revision: g.revision, requestId: "ganglie-retry-123" };
  g = applyAction(
    JSON.parse(JSON.stringify(g)),
    "p1",
    { type: "invoke" },
    env,
    () => 0,
  );
  assert.deepEqual(
    applyAction(g, "p1", { type: "invoke" }, env, () => 0),
    g,
  );
  const v = project(g, "p2");
  assert(!("tasks" in v));
  assert(!("deck" in v));
  assert(v.players.every((p) => p.id === "p2" || p.hand === null));
  assertConservation(g);
});
test("Ice Sword prevented damage never triggers Ganglie", () => {
  let g = setup();
  equip(g, "p0", "ice_sword", "weapon");
  give(g, "p1", "jink");
  g = hit(g);
  assert.equal(g.pending?.kind, "weapon");
  g = act(g, "p0", { type: "invoke" });
  g = act(g, "p0", { type: "choose", zone: "hand" });
  assert.equal(g.pending, null);
  assert.equal(g.players[1].hp, 4);
  assertConservation(g);
});
test("An area attack resumes its next target after Ganglie finishes", () => {
  let g = setup();
  const c = give(g, "p0", "archery_attack");
  g = nullPass(act(g, "p0", { type: "play", card: c }));
  g = act(g, "p1", { type: "pass" });
  g = invoke(g);
  g = act(g, "p0", { type: "pass" });
  g = nullPass(g);
  assert.equal(g.pending?.kind, "respond");
  assert.equal(g.pending?.actor, "p2");
  assertConservation(g);
});

for (const name of ["archery_attack", "savage_assault"]) {
  test(`${name} finishes every target after Ganglie kills its user`, () => {
    let g = setup();
    g.players[0].role = "loyalist";
    g.players[2].role = "lord";
    g.players[0].hp = 1;
    const c = give(g, "p0", name);
    g = nullPass(act(g, "p0", { type: "play", card: c }));
    g = invoke(act(g, "p1", { type: "pass" }));
    g = rescuePass(act(g, "p0", { type: "pass" }));
    assert.equal(g.players[0].alive, false);
    for (const target of ["p2", "p3", "p4"]) {
      g = nullPass(g);
      assert.equal(g.pending?.kind, "respond");
      assert.equal(g.pending?.actor, target);
      assert.equal(g.turn, "p0", "do not start the next turn mid-card");
      g = act(g, target, { type: "pass" });
      assert.equal(g.players.find((p) => p.id === target)!.hp, 3);
      assertConservation(g);
    }
    assert.equal(g.turn, "p1");
    assert.equal(g.phase, "play");
    assert.equal(g.processing.length, 0);
  });
}

test("later area damage has no dead source for rescue or death credit", () => {
  let g = setup();
  g.players[0].role = "loyalist";
  g.players[2].role = "lord";
  g.players[0].hp = 1;
  g.players[2].hp = 1;
  const c = give(g, "p0", "archery_attack");
  g = nullPass(act(g, "p0", { type: "play", card: c }));
  g = invoke(act(g, "p1", { type: "pass" }));
  g = nullPass(rescuePass(act(g, "p0", { type: "pass" })));
  g = act(g, "p2", { type: "pass" });
  assert.equal(g.pending?.kind, "rescue");
  assert.equal(g.pending?.source, null);
  assertConservation(g);
});

test("Halberd targets still respond after Ganglie kills Ma Chao without dead Tieji prompts", () => {
  let g = setup();
  g.players[0].general = "machao";
  g.players[0].role = "loyalist";
  g.players[2].role = "lord";
  g.players[0].hp = 1;
  equip(g, "p0", "halberd", "weapon");
  const c = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: c, targets: ["p1", "p2", "p3"] });
  assert.equal(g.pending?.kind, "tieji");
  g = act(g, "p0", { type: "pass" });
  g = invoke(act(g, "p1", { type: "pass" }));
  g = rescuePass(act(g, "p0", { type: "pass" }));
  assert.equal(g.players[0].alive, false);
  for (const target of ["p2", "p3"]) {
    assert.equal(g.pending?.kind, "respond");
    assert.equal(g.pending?.actor, target);
    g = act(g, target, { type: "pass" });
    assert.equal(g.players.find((p) => p.id === target)!.hp, 3);
    assertConservation(g);
  }
  assert.equal(g.players[4].hp, 4);
  assert.equal(g.turn, "p1");
  assert.equal(g.processing.length, 0);
});
