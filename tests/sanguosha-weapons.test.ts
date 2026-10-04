import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyAction,
  assertConservation,
  createGame,
  project,
} from "../lib/sanguosha/engine";
import {
  fixture,
  give,
  equip,
  putJudgment,
  top,
  act,
  nullPass,
  rescuePass,
  seats,
  fixed,
} from "./sanguosha-fixtures";

test("all seven weapons can be equipped with their original card and replacing a slot discards its predecessor", () => {
  for (const name of [
    "double_sword",
    "blade",
    "spear",
    "axe",
    "halberd",
    "kylin_bow",
    "ice_sword",
  ]) {
    let g = fixture();
    const old = equip(g, "p0", "crossbow", "weapon"),
      id = give(g, "p0", name);
    g = act(g, "p0", { type: "play", card: id });
    assert.equal(g.players[0].equipment.weapon, id);
    assert.ok(g.discard.includes(old));
    assertConservation(g);
  }
});
test("Double Sword offers only for opposite known genders and resumes Slash after optional invocation", () => {
  for (const sex of ["male", "female", "none"] as const) {
    let g = fixture();
    g.players[0].sex = "male";
    g.players[1].sex = sex;
    equip(g, "p0", "double_sword", "weapon");
    const s = give(g, "p0", "slash");
    g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
    assert.equal(g.pending?.kind, sex === "female" ? "weapon" : "respond");
    if (sex === "female") {
      g = act(g, "p0", { type: "pass" });
      assert.equal(g.pending?.actor, "p1");
      assert.equal(g.pending?.kind, "respond");
    }
  }
});
test("Double Sword target may discard one hand card or let attacker draw; equipment cannot pay", () => {
  for (const discard of [false, true]) {
    let g = fixture();
    g.players[0].sex = "male";
    g.players[1].sex = "female";
    equip(g, "p0", "double_sword", "weapon");
    const armor = equip(g, "p1", "eight_diagram", "armor"),
      s = give(g, "p0", "slash"),
      h = give(g, "p1", "peach");
    g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
    g = act(g, "p0", { type: "invoke" });
    assert.equal(g.pending?.kind, "doubleSword");
    assert.throws(() => act(g, "p0", { type: "pass" }), /响应者/);
    assert.throws(
      () => act(g, "p1", { type: "discard", cards: [armor] }),
      /费用/,
    );
    g = act(
      g,
      "p1",
      discard ? { type: "discard", cards: [h] } : { type: "pass" },
    );
    assert.equal(g.players[0].hand.length, discard ? 0 : 1);
    assert.equal(g.pending?.kind, "respond");
    assert.equal(g.pending?.actor, "p1");
    assertConservation(g);
  }
  let empty = fixture();
  empty.players[0].sex = "male";
  empty.players[1].sex = "female";
  equip(empty, "p0", "double_sword", "weapon");
  const s = give(empty, "p0", "slash");
  empty = act(empty, "p0", { type: "play", card: s, targets: ["p1"] });
  empty = act(empty, "p0", { type: "invoke" });
  assert.equal(empty.players[0].hand.length, 1);
  assert.equal(empty.pending?.kind, "respond");
});
test("Double Sword still triggers before Renwang Shield cancels a black Slash", () => {
  let g = fixture();
  g.players[0].sex = "male";
  g.players[1].sex = "female";
  equip(g, "p0", "double_sword", "weapon");
  equip(g, "p1", "renwang_shield", "armor");
  const s = give(g, "p0", "slash", (c) => c.suit === "spade");
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  assert.equal(g.pending?.kind, "weapon");
  g = act(g, "p0", { type: "invoke" });
  assert.equal(g.players[0].hand.length, 1);
  assert.equal(g.players[1].hp, 4);
  assert.equal(g.pending, null);
});
test("Blade follows a dodged Slash against the same target without spending the turn quota again", () => {
  let g = fixture();
  equip(g, "p0", "blade", "weapon");
  const s = give(g, "p0", "slash"),
    follow = give(g, "p0", "slash"),
    j = give(g, "p1", "jink");
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  g = act(g, "p1", { type: "respond", card: j });
  assert.equal(g.pending?.kind, "weapon");
  assert.equal(g.pending?.actor, "p0");
  assert.throws(
    () => act(g, "p0", { type: "respond", card: follow, targets: ["p2"] }),
    /增加/,
  );
  g = act(g, "p0", { type: "respond", card: follow });
  assert.equal(g.slashUsed, 1);
  assert.equal(g.pending?.actor, "p1");
  assert.ok(g.processing.includes(s) && g.processing.includes(follow));
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.players[1].hp, 3);
  assert.ok(g.discard.includes(s) && g.discard.includes(follow));
  assertConservation(g);
});
test("Blade can chain another dodge and lets the attacker decline", () => {
  let g = fixture();
  equip(g, "p0", "blade", "weapon");
  const s = give(g, "p0", "slash"),
    follow = give(g, "p0", "slash");
  give(g, "p0", "peach");
  const j1 = give(g, "p1", "jink"),
    j2 = give(g, "p1", "jink");
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  g = act(g, "p1", { type: "respond", card: j1 });
  g = act(g, "p0", { type: "respond", card: follow });
  g = act(g, "p1", { type: "respond", card: j2 });
  assert.equal(g.pending?.kind, "weapon");
  g = act(g, "p0", { type: "pass" });
  assert.equal(g.pending, null);
  assert.equal(g.players[1].hp, 4);
  assertConservation(g);
});
test("successful Eight Diagram opens Blade or Axe, while an area Jink does not trigger a weapon", () => {
  for (const weapon of ["blade", "axe"]) {
    let g = fixture();
    equip(g, "p0", weapon, "weapon");
    equip(g, "p1", "eight_diagram", "armor");
    const s = give(g, "p0", "slash");
    give(g, "p0", "peach");
    give(g, "p0", "peach");
    top(g, (c) => c.suit === "heart");
    g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
    g = act(g, "p1", { type: "armor" });
    assert.equal(g.pending?.kind, "weapon");
    assert.equal(g.pending?.actor, "p0");
    g = act(g, "p0", { type: "pass" });
    assert.equal(g.players[1].hp, 4);
  }
  let g = fixture();
  equip(g, "p0", "blade", "weapon");
  const a = give(g, "p0", "archery_attack"),
    j = give(g, "p1", "jink");
  give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: a });
  g = nullPass(g);
  g = act(g, "p1", { type: "respond", card: j });
  assert.equal(g.pending?.kind, "nullify");
});
test("Axe pays exactly two other hand/equipment cards then damages once, including rescue", () => {
  let g = fixture();
  const axe = equip(g, "p0", "axe", "weapon"),
    armor = equip(g, "p0", "eight_diagram", "armor"),
    cost = give(g, "p0", "peach"),
    s = give(g, "p0", "slash"),
    j = give(g, "p1", "jink");
  g.players[1].hp = 1;
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  g = act(g, "p1", { type: "respond", card: j });
  const old = structuredClone(g);
  assert.throws(
    () => act(g, "p0", { type: "discard", cards: [axe, cost] }),
    /费用/,
  );
  assert.deepEqual(g, old);
  assert.throws(
    () => act(g, "p0", { type: "discard", cards: [cost, cost] }),
    /费用/,
  );
  g = act(g, "p0", { type: "discard", cards: [armor, cost] });
  assert.equal(g.players[1].hp, 0);
  assert.equal(g.pending?.kind, "rescue");
  assert.equal(g.players[0].equipment.weapon, axe);
  assert.equal(g.players[0].equipment.armor, undefined);
  assertConservation(g);
});
test("Axe may be declined; no prompt when fewer than two spare cards are available", () => {
  for (const spare of [1, 2]) {
    let g = fixture();
    equip(g, "p0", "axe", "weapon");
    const s = give(g, "p0", "slash"),
      j = give(g, "p1", "jink");
    for (let i = 0; i < spare; i++) give(g, "p0", "peach");
    g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
    g = act(g, "p1", { type: "respond", card: j });
    if (spare === 2) {
      assert.equal(g.pending?.kind, "weapon");
      g = act(g, "p0", { type: "pass" });
    } else assert.equal(g.pending, null);
    assert.equal(g.players[1].hp, 4);
  }
});
test("Spear two-card Slash preserves red/black/colorless properties and consumes exactly two physical cards", () => {
  for (const [suits, color, blocked] of [
    [["spade", "club"], "black", true],
    [["heart", "diamond"], "red", false],
    [["heart", "heart"], "red", false],
    [["spade", "heart"], "none", false],
  ] as const) {
    let g = fixture();
    equip(g, "p0", "spear", "weapon");
    equip(g, "p1", "renwang_shield", "armor");
    const parts = suits.map((suit) =>
      give(
        g,
        "p0",
        suit === "diamond" ? "jink" : "slash",
        (c) => c.suit === suit,
      ),
    );
    g = act(g, "p0", { type: "spear", cards: parts, targets: ["p1"] });
    if (!blocked) {
      const v = Object.values(g.virtual)[0];
      assert.equal(v.color, color);
      assert.equal(v.suit, "none");
      assert.equal(project(g, "p2").processing[0].name, "slash");
      assert.equal(g.pending?.actor, "p1");
      g = act(g, "p1", { type: "pass" });
      assert.equal(g.players[1].hp, 3);
    } else assert.equal(g.pending, null);
    assert.ok(parts.every((id) => g.discard.includes(id)));
    assert.deepEqual(g.virtual, {});
    assertConservation(g);
  }
});
test("Spear rejects duplicate, foreign, equipment or unavailable response costs without mutating state", () => {
  let g = fixture();
  const spear = equip(g, "p0", "spear", "weapon"),
    a = give(g, "p0", "peach"),
    b = give(g, "p1", "peach");
  const old = structuredClone(g);
  for (const cards of [
    [a, a],
    [a, b],
    [a, spear],
  ])
    assert.throws(
      () => act(g, "p0", { type: "spear", cards, targets: ["p1"] }),
      /两张/,
    );
  assert.deepEqual(g, old);
  const second = give(g, "p0", "jink"),
    attack = give(g, "p1", "slash");
  g.turn = "p1";
  g = act(g, "p1", { type: "play", card: attack, targets: ["p0"] });
  const waiting = structuredClone(g);
  assert.throws(
    () => act(g, "p0", { type: "spear", cards: [a, second] }),
    /当前不能/,
  );
  assert.deepEqual(g, waiting);
});
test("Spear can answer a Duel or Savage Assault without using the out-of-turn Slash quota", () => {
  for (const name of ["duel", "savage_assault"]) {
    let g = fixture();
    const c = give(g, "p0", name);
    equip(g, "p1", "spear", "weapon");
    const a = give(g, "p1", "peach"),
      b = give(g, "p1", "jink");
    g = act(g, "p0", {
      type: "play",
      card: c,
      targets: name === "duel" ? ["p1"] : [],
    });
    g = nullPass(g);
    g = act(g, "p1", { type: "spear", cards: [a, b] });
    assert.equal(g.slashUsed, 0);
    assert.ok(g.discard.includes(a) && g.discard.includes(b));
    assert.deepEqual(g.virtual, {});
    assertConservation(g);
  }
});
test("Spear virtual Slash remains in processing during borrowed-Slash rescue and is cleaned at game end", () => {
  let g = fixture();
  const c = give(g, "p0", "collateral");
  equip(g, "p1", "spear", "weapon");
  const a = give(g, "p1", "peach"),
    b = give(g, "p1", "jink");
  g.players[0].hp = 1;
  g = act(g, "p0", { type: "play", card: c, targets: ["p1", "p0"] });
  g = nullPass(g);
  g = act(g, "p1", { type: "spear", cards: [a, b] });
  assert.equal(g.pending?.actor, "p0");
  assert.equal(Object.keys(g.virtual).length, 1);
  g = act(g, "p0", { type: "pass" });
  g = rescuePass(g);
  assert.equal(g.status, "finished");
  assert.deepEqual(g.virtual, {});
  assert.ok(g.discard.includes(a) && g.discard.includes(b));
  assertConservation(g);
});
test("Halberd last-hand Slash supports at most three legal targets, in action order and with one quota use", () => {
  let g = fixture();
  equip(g, "p0", "halberd", "weapon");
  const s = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: s, targets: ["p3", "p1", "p2"] });
  assert.equal(g.pending?.actor, "p1");
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.pending?.actor, "p2");
  g = act(g, "p2", { type: "pass" });
  assert.equal(g.pending?.actor, "p3");
  g = act(g, "p3", { type: "pass" });
  assert.deepEqual(
    g.players.map((p) => p.hp),
    [5, 3, 3, 3, 4],
  );
  assert.equal(g.slashUsed, 1);
  assertConservation(g);
  let extra = fixture();
  equip(extra, "p0", "halberd", "weapon");
  const c = give(extra, "p0", "slash");
  give(extra, "p0", "peach");
  assert.throws(
    () => act(extra, "p0", { type: "play", card: c, targets: ["p1", "p2"] }),
    /数量/,
  );
});
test("Halberd extra targets also work for Collateral, with forced target retained", () => {
  let g = fixture();
  equip(g, "p1", "halberd", "weapon");
  const c = give(g, "p0", "collateral"),
    s = give(g, "p1", "slash");
  g = act(g, "p0", { type: "play", card: c, targets: ["p1", "p2"] });
  g = nullPass(g);
  assert.throws(
    () => act(g, "p1", { type: "respond", card: s, targets: ["p2"] }),
    /附加目标/,
  );
  g = act(g, "p1", { type: "respond", card: s, targets: ["p3", "p4"] });
  for (const target of ["p2", "p3", "p4"]) {
    assert.equal(g.pending?.actor, target);
    g = act(g, target, { type: "pass" });
  }
  assert.equal(g.slashUsed, 0);
  assertConservation(g);
});
test("Kylin Bow removes exactly one chosen horse before damage, and rejects armor or hidden-hand picks", () => {
  let g = fixture();
  equip(g, "p0", "kylin_bow", "weapon");
  const armor = equip(g, "p1", "eight_diagram", "armor"),
    horse = equip(g, "p1", "dilu", "defensive"),
    other = equip(g, "p1", "chitu", "offensive"),
    s = give(g, "p0", "slash");
  g.players[1].hp = 1;
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.players[1].hp, 1);
  assert.equal(g.pending?.kind, "weapon");
  assert.throws(
    () => act(g, "p0", { type: "choose", zone: "equipment", card: armor }),
    /坐骑/,
  );
  g = act(g, "p0", { type: "choose", zone: "equipment", card: horse });
  assert.equal(g.players[1].equipment.defensive, undefined);
  assert.equal(g.players[1].equipment.offensive, other);
  assert.equal(g.players[1].hp, 0);
  assert.equal(g.pending?.kind, "rescue");
  assertConservation(g);
});
test("Kylin Bow and Ice Sword optional pass preserve original damage and do not trigger from Duel", () => {
  for (const weapon of ["kylin_bow", "ice_sword"]) {
    let g = fixture();
    equip(g, "p0", weapon, "weapon");
    equip(g, "p1", "chitu", "offensive");
    const s = give(g, "p0", "slash");
    g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
    g = act(g, "p1", { type: "pass" });
    assert.equal(g.pending?.kind, "weapon");
    g = act(g, "p0", { type: "pass" });
    assert.equal(g.players[1].hp, 3);
    assert.ok(g.players[1].equipment.offensive);
    const d = give(g, "p0", "duel");
    g = act(g, "p0", { type: "play", card: d, targets: ["p1"] });
    g = nullPass(g);
    g = act(g, "p1", { type: "pass" });
    assert.equal(g.pending, null);
    assert.equal(g.players[1].hp, 2);
  }
});
test("Ice Sword prevents damage and strips two hand/equipment cards sequentially, not judging cards", () => {
  let g = fixture();
  equip(g, "p0", "ice_sword", "weapon");
  const s = give(g, "p0", "slash"),
    hidden = give(g, "p1", "peach"),
    armor = equip(g, "p1", "eight_diagram", "armor"),
    judge = putJudgment(g, "p1", "indulgence");
  g.players[1].hp = 1;
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  g = act(g, "p1", { type: "pass" });
  g = act(g, "p0", { type: "invoke" });
  assert.equal(g.pending?.kind, "iceDiscard");
  assert.throws(
    () => act(g, "p0", { type: "choose", zone: "judging", card: judge }),
    /判定区/,
  );
  assert.throws(
    () => act(g, "p0", { type: "choose", zone: "hand", card: hidden }),
    /随机/,
  );
  g = act(g, "p0", { type: "choose", zone: "hand" });
  assert.equal(g.pending?.kind, "iceDiscard");
  assert.throws(() => act(g, "p0", { type: "pass" }), /不能跳过/);
  g = act(g, "p0", { type: "choose", zone: "equipment", card: armor });
  assert.equal(g.pending, null);
  assert.equal(g.players[1].hp, 1);
  assert.deepEqual(g.players[1].judging, [judge]);
  assertConservation(g);
});
test("Ice Sword with one eligible card removes just that card; nude target goes directly to damage", () => {
  for (const available of [false, true]) {
    let g = fixture();
    equip(g, "p0", "ice_sword", "weapon");
    const s = give(g, "p0", "slash");
    if (available) give(g, "p1", "peach");
    putJudgment(g, "p1", "indulgence");
    g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
    g = act(g, "p1", { type: "pass" });
    if (available) {
      g = act(g, "p0", { type: "invoke" });
      g = act(g, "p0", { type: "choose", zone: "hand" });
      assert.equal(g.players[1].hp, 4);
    } else assert.equal(g.players[1].hp, 3);
    assert.equal(g.pending, null);
    assertConservation(g);
  }
});
test("weapon costs respect request idempotency and unsupported saved core versions are rejected", () => {
  let g = fixture();
  equip(g, "p0", "axe", "weapon");
  const s = give(g, "p0", "slash"),
    a = give(g, "p0", "peach"),
    b = give(g, "p0", "peach"),
    j = give(g, "p1", "jink");
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  g = act(g, "p1", { type: "respond", card: j });
  const env = { revision: g.revision, requestId: "weapon-cost-repeat" };
  const next = applyAction(
    g,
    "p0",
    { type: "discard", cards: [a, b] },
    env,
    fixed,
  );
  assert.equal(
    applyAction(next, "p0", { type: "discard", cards: [a, b] }, env, fixed),
    next,
  );
  assert.equal(next.players[1].hp, 3);
  const old = { ...g, ruleset: "classic-standard-core-v1" };
  assert.throws(
    () =>
      applyAction(
        old as typeof g,
        "p0",
        { type: "pass" },
        { revision: g.revision, requestId: "old-ruleset-request" },
      ),
    /规则版本/,
  );
  assert.throws(
    () =>
      createGame([
        ...seats.slice(1),
        { id: "p0", name: "bad", sex: "wrong" },
      ] as Parameters<typeof createGame>[0]),
    /无效/,
  );
});
