import test from "node:test";
import assert from "node:assert/strict";
import {
  applyAction,
  assertConservation,
  createGame,
  distance,
  project,
} from "../lib/sanguosha/engine";
import { selection } from "../lib/sanguosha/controls";
import {
  act,
  equip,
  fixture,
  give,
  nullPass,
  seats,
  top,
} from "./sanguosha-fixtures";
const setup = () => {
  const g = fixture();
  g.players[0].general = "machao";
  g.players[0].sex = "male";
  return g;
};
const slash = (g: ReturnType<typeof setup>, targets = ["p1"]) =>
  act(g, "p0", { type: "play", card: give(g, "p0", "slash"), targets });

test("Ma Chao setup uses classic HP and enables both skills", () => {
  const g = createGame(
    seats.map((p, i) => ({
      ...p,
      ...(i === 0 ? { general: "machao" as const } : {}),
    })),
    true,
    () => 0,
  );
  const p = g.players.find((p) => p.id === "p0")!;
  assert.equal(p.maxHp, p.role === "lord" ? 5 : 4);
  assert.equal(p.sex, "male");
});
test("Mashu is directional, stacks with horses and floors distance at one", () => {
  const g = setup();
  assert.equal(distance(g, "p0", "p2"), 1);
  assert.equal(distance(g, "p2", "p0"), 2);
  equip(g, "p2", "dilu", "defensive");
  assert.equal(distance(g, "p0", "p2"), 2);
  equip(g, "p0", "chitu", "offensive");
  assert.equal(distance(g, "p0", "p2"), 1);
  assert.equal(distance(g, "p0", "p1"), 1);
});
test("Mashu applies to Snatch and matches projected target hints", () => {
  let g = setup();
  give(g, "p2", "jink");
  const id = give(g, "p0", "snatch");
  assert.equal(
    selection(project(g, "p0"), "p0", "normal", [id], ["p2"]).valid,
    true,
  );
  g = nullPass(act(g, "p0", { type: "play", card: id, targets: ["p2"] }));
  assert.equal(g.pending?.kind, "choose");
});
test("Tieji is optional; passing consumes no judgment and permits Jink", () => {
  let g = setup();
  const jink = give(g, "p1", "jink");
  g = slash(g);
  const deck = [...g.deck];
  assert.equal(g.pending?.kind, "tieji");
  g = act(g, "p0", { type: "pass" });
  assert.deepEqual(g.deck, deck);
  g = act(g, "p1", { type: "respond", card: jink });
  assert.equal(g.players[1].hp, 4);
  assertConservation(g);
});
test("Red Tieji bypasses Jink and Eight Diagram without consuming the hand", () => {
  let g = setup();
  equip(g, "p1", "eight_diagram", "armor");
  const jink = give(g, "p1", "jink");
  g = slash(g);
  const judged = top(g, (c) => c.suit === "heart");
  g = act(g, "p0", { type: "invoke" });
  assert.equal(g.players[1].hp, 3);
  assert(g.players[1].hand.includes(jink));
  assert(g.discard.includes(judged));
  assert.equal(g.pending, null);
  assertConservation(g);
});
test("Black Tieji keeps the normal Eight Diagram response", () => {
  let g = setup();
  equip(g, "p1", "eight_diagram", "armor");
  g = slash(g);
  top(g, (c) => c.suit === "club");
  g = act(g, "p0", { type: "invoke" });
  assert.equal(project(g, "p1").pending?.armorAllowed, true);
  top(g, (c) => c.suit === "heart");
  g = act(g, "p1", { type: "armor" });
  assert.equal(g.players[1].hp, 4);
});
test("Tieji does not negate Renwang Shield, while Qinggang still does", () => {
  for (const qinggang of [false, true]) {
    let g = setup();
    equip(g, "p1", "renwang_shield", "armor");
    if (qinggang) equip(g, "p0", "qinggang_sword", "weapon");
    const id = give(g, "p0", "slash", (c) => c.suit === "spade");
    g = act(g, "p0", { type: "play", card: id, targets: ["p1"] });
    top(g, (c) => c.suit === "heart");
    g = act(g, "p0", { type: "invoke" });
    assert.equal(g.players[1].hp, qinggang ? 3 : 4);
    assert.equal(g.pending, null);
    assertConservation(g);
  }
});
test("Red Tieji still permits Ice Sword prevention and Kylin mount removal", () => {
  for (const weapon of ["ice_sword", "kylin_bow"]) {
    let g = setup();
    equip(g, "p0", weapon, "weapon");
    equip(g, "p1", "dilu", "defensive");
    give(g, "p1", "jink");
    g = slash(g);
    top(g, (c) => c.suit === "heart");
    g = act(g, "p0", { type: "invoke" });
    assert.equal(g.pending?.kind, "weapon");
    if (weapon === "ice_sword") {
      g = act(g, "p0", { type: "invoke" });
      g = act(g, "p0", { type: "choose", zone: "hand" });
      g = act(g, "p0", {
        type: "choose",
        zone: "equipment",
        card: g.players[1].equipment.defensive,
      });
      assert.equal(g.players[1].hp, 4);
    } else {
      g = act(g, "p0", {
        type: "choose",
        zone: "equipment",
        card: g.players[1].equipment.defensive,
      });
      assert.equal(g.players[1].hp, 3);
    }
    assertConservation(g);
  }
});
test("Halberd gives each target an independent Tieji decision and judgment", () => {
  let g = setup();
  equip(g, "p0", "halberd", "weapon");
  g = slash(g, ["p1", "p2", "p3"]);
  top(g, (c) => c.suit === "heart");
  g = act(g, "p0", { type: "invoke" });
  assert.equal(g.players[1].hp, 3);
  assert.equal(project(g, "p0").pending?.target, "p2");
  g = act(g, "p0", { type: "pass" });
  assert.equal(g.pending?.actor, "p2");
  g = act(g, "p2", { type: "pass" });
  assert.equal(project(g, "p0").pending?.target, "p3");
  top(g, (c) => c.suit === "club");
  g = act(g, "p0", { type: "invoke" });
  assert.equal(g.pending?.actor, "p3");
  assert.equal(g.players[3].hp, 4);
  assertConservation(g);
});
test("Tieji survives serialization and retries, rejects the target acting for its source", () => {
  let g = slash(setup());
  top(g, (c) => c.suit === "heart");
  const saved = structuredClone(g);
  assert.throws(() => act(g, "p1", { type: "invoke" }));
  assert.deepEqual(g, saved);
  const view = project(g, "p1");
  assert.equal(view.pending?.kind, "tieji");
  assert(!("effect" in view.pending!));
  assert(!("deck" in view));
  const env = { revision: g.revision, requestId: "machao-retry-123" };
  g = applyAction(
    JSON.parse(JSON.stringify(g)),
    "p0",
    { type: "invoke" },
    env,
    () => 0,
  );
  assert.deepEqual(
    applyAction(g, "p0", { type: "invoke" }, env, () => 0),
    g,
  );
  assert.equal(g.players[1].hp, 3);
  assertConservation(g);
});
test("Existing v5 games without Ma Chao continue without extra prompts", () => {
  let g = fixture();
  g = JSON.parse(JSON.stringify(g));
  g = slash(g);
  assert.equal(g.pending?.kind, "respond");
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.players[1].hp, 3);
});
test("Blade follow-up Slash offers a fresh Tieji without spending another quota", () => {
  let g = setup();
  equip(g, "p0", "blade", "weapon");
  const follow = give(g, "p0", "slash"),
    j = give(g, "p1", "jink");
  g = slash(g);
  g = act(g, "p0", { type: "pass" });
  g = act(g, "p1", { type: "respond", card: j });
  g = act(g, "p0", { type: "respond", card: follow });
  assert.equal(g.pending?.kind, "tieji");
  top(g, (c) => c.suit === "heart");
  g = act(g, "p0", { type: "invoke" });
  assert.equal(g.players[1].hp, 3);
  assert.equal(g.slashUsed, 1);
  assertConservation(g);
});
test("Collateral Spear Slash supports Tieji outside Ma Chao's turn and resumes rescue", () => {
  let g = fixture();
  g.players[1].general = "machao";
  equip(g, "p1", "spear", "weapon");
  const a = give(g, "p1", "peach"),
    b = give(g, "p1", "jink"),
    c = give(g, "p0", "collateral");
  g.players[2].hp = 1;
  g = nullPass(act(g, "p0", { type: "play", card: c, targets: ["p1", "p2"] }));
  g = act(g, "p1", { type: "spear", cards: [a, b] });
  assert.equal(g.pending?.kind, "tieji");
  assert.equal(g.pending?.actor, "p1");
  top(g, (c) => c.suit === "heart");
  g = act(g, "p1", { type: "invoke" });
  assert.equal(g.pending?.kind, "rescue");
  assert.equal(g.players[2].hp, 0);
  assertConservation(g);
});
test("Tieji does not trigger on Duel or an area attack", () => {
  for (const name of ["duel", "archery_attack"]) {
    let g = setup();
    const c = give(g, "p0", name);
    g = nullPass(
      act(g, "p0", {
        type: "play",
        card: c,
        ...(name === "duel" ? { targets: ["p1"] } : {}),
      }),
    );
    assert.equal(g.pending?.kind, "respond");
    assert.equal(g.pending?.actor, "p1");
  }
});
