import test from "node:test";
import assert from "node:assert/strict";
import {
  applyAction,
  assertConservation,
  project,
  type Game,
} from "../lib/sanguosha/engine";
import {
  act,
  equip,
  fixture,
  give,
  nullPass,
  rescuePass,
} from "./sanguosha-fixtures";
const me = (g: Game, id = "p0") => g.players.find((p) => p.id === id)!;
function luxun(who = "p0") {
  const g = fixture();
  me(g, who).general = "luxun";
  me(g, who).sex = "male";
  return g;
}
function xiang() {
  const g = fixture();
  me(g).general = "sunshangxiang";
  me(g).sex = "female";
  return g;
}
function loss(g: Game, skill: "lianying" | "xiaoji", actor = "p0") {
  assert.equal(g.pending?.kind, "lossSkill");
  if (g.pending?.kind !== "lossSkill") throw Error("missing loss window");
  assert.equal(g.pending.skill, skill);
  assert.equal(g.pending.actor, actor);
}
function settle(g: Game, invoke = true) {
  let n = 0;
  while (g.pending?.kind === "lossSkill") {
    assert(++n < 20);
    g = act(g, g.pending.actor, { type: invoke ? "invoke" : "pass" });
  }
  return g;
}
function emptyDeck(g: Game) {
  me(g, "p4").hand.push(...g.deck);
  g.deck = [];
}

test("Lianying offers once when using the last Slash before its target responds", () => {
  let g = luxun();
  const id = give(g, "p0", "slash"),
    top = g.deck[0];
  g = act(g, "p0", { type: "play", card: id, targets: ["p1"] });
  loss(g, "lianying");
  assert.equal(me(g, "p1").hp, 4);
  assert(g.processing.includes(id));
  g = act(g, "p0", { type: "invoke" });
  assert(me(g).hand.includes(top));
  assert.equal(g.pending?.kind, "respond");
  assertConservation(g);
});
test("Lianying is optional and never triggers for using a non-last hand card", () => {
  let g = luxun();
  const id = give(g, "p0", "slash");
  give(g, "p0", "peach");
  g = act(g, "p0", { type: "play", card: id, targets: ["p1"] });
  assert.notEqual(g.pending?.kind, "lossSkill");
  g = luxun();
  const last = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: last, targets: ["p1"] });
  loss(g, "lianying");
  g = act(g, "p0", { type: "pass" });
  assert.equal(me(g).hand.length, 0);
  assert.equal(g.pending?.kind, "respond");
});
test("last Jink remains processing until Lianying ends, preventing an empty-deck redraw", () => {
  let g = luxun("p1");
  const slash = give(g, "p0", "slash"),
    jink = give(g, "p1", "jink");
  emptyDeck(g);
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  g = act(g, "p1", { type: "respond", card: jink });
  loss(g, "lianying", "p1");
  assert(g.processing.includes(jink));
  assert(!g.discard.includes(jink));
  g = act(g, "p1", { type: "invoke" });
  assert.equal(me(g, "p1").hand.length, 0);
  assert(g.discard.includes(jink));
  assert.equal(me(g, "p1").hp, 4);
  assertConservation(g);
});
test("last Nullification resumes the precise counter chain after optional Lianying", () => {
  let g = luxun("p1");
  const trick = give(g, "p0", "ex_nihilo"),
    n = give(g, "p1", "nullification");
  g = act(g, "p0", { type: "play", card: trick });
  g = act(g, "p0", { type: "pass" });
  g = act(g, "p1", { type: "respond", card: n });
  loss(g, "lianying", "p1");
  g = act(g, "p1", { type: "pass" });
  assert(g.discard.includes(n));
  assert.equal(g.pending?.kind, "nullify");
  g = nullPass(g);
  assert.equal(me(g).hand.length, 0);
  assertConservation(g);
});
test("Double Sword forcing Lu Xun to discard his last hand triggers before Slash response", () => {
  let g = luxun("p1");
  me(g).sex = "female";
  equip(g, "p0", "double_sword", "weapon");
  const id = give(g, "p0", "slash"),
    cost = give(g, "p1", "jink");
  g = act(g, "p0", { type: "play", card: id, targets: ["p1"] });
  g = act(g, "p0", { type: "invoke" });
  assert.equal(g.pending?.kind, "doubleSword");
  g = act(g, "p1", { type: "discard", cards: [cost] });
  loss(g, "lianying", "p1");
  g = settle(g);
  assert.equal(g.pending?.kind, "respond");
  assert.equal(g.pending?.actor, "p1");
  assertConservation(g);
});
test("Tuxi stealing Lu Xun's last hand triggers his Lianying without revealing the stolen card", () => {
  let g = luxun("p1");
  me(g).general = "zhangliao";
  const id = give(g, "p1", "jink");
  g.phase = "resolving";
  g.pending = { kind: "drawSkill", actor: "p0", skill: "tuxi" };
  g = act(g, "p0", { type: "skill", skill: "tuxi", targets: ["p1"] });
  loss(g, "lianying", "p1");
  assert(me(g).hand.includes(id));
  const v = project(g, "p2");
  assert(!JSON.stringify(v.pending).includes(id));
  g = settle(g);
  assert.equal(me(g, "p1").hand.length, 1);
  assertConservation(g);
});
test("Qianxun rejects Snatch and Indulgence targeting even when Lu Xun has available cards", () => {
  for (const name of ["snatch", "indulgence"]) {
    const g = luxun("p1");
    give(g, "p1", "jink");
    const id = give(g, "p0", name),
      before = structuredClone(g);
    assert.throws(() =>
      act(g, "p0", { type: "play", card: id, targets: ["p1"] }),
    );
    assert.deepEqual(g, before);
  }
});
test("Qianxun does not reject Dismantlement and its last-hand discard triggers Lianying", () => {
  let g = luxun("p1");
  give(g, "p1", "jink");
  const id = give(g, "p0", "dismantlement");
  g = nullPass(act(g, "p0", { type: "play", card: id, targets: ["p1"] }));
  g = act(g, "p0", { type: "choose", zone: "hand" });
  loss(g, "lianying", "p1");
  g = settle(g);
  assert.equal(me(g, "p1").hand.length, 1);
  assertConservation(g);
});
test("last equipment use offers Lianying before replacing an old equipment card", () => {
  let g = luxun();
  const old = equip(g, "p0", "crossbow", "weapon"),
    next = give(g, "p0", "axe");
  emptyDeck(g);
  g = act(g, "p0", { type: "play", card: next });
  loss(g, "lianying");
  assert(!g.discard.includes(old));
  g = act(g, "p0", { type: "invoke" });
  assert.equal(me(g).hand.length, 0);
  assert.equal(me(g).equipment.weapon, next);
  assert(g.discard.includes(old));
  assertConservation(g);
});
test("replacing one equipment with another offers Xiaoji despite unchanged equipment count", () => {
  let g = xiang();
  const old = equip(g, "p0", "crossbow", "weapon"),
    next = give(g, "p0", "axe");
  g = act(g, "p0", { type: "play", card: next });
  loss(g, "xiaoji");
  assert.equal(me(g).equipment.weapon, next);
  assert(g.discard.includes(old));
  g = settle(g);
  assert.equal(me(g).hand.length, 2);
  assertConservation(g);
});
test("Xiaoji decline grants no cards, and own equipped cards cannot be discarded just to trigger it", () => {
  let g = xiang();
  const old = equip(g, "p0", "crossbow", "weapon");
  assert.throws(() => act(g, "p0", { type: "discard", cards: [old] }));
  const next = give(g, "p0", "axe");
  g = act(g, "p0", { type: "play", card: next });
  loss(g, "xiaoji");
  g = settle(g, false);
  assert.equal(me(g).hand.length, 0);
});
test("Axe equipment cost offers one Xiaoji per lost ID before damage is applied", () => {
  let g = xiang();
  equip(g, "p0", "axe", "weapon");
  const a = equip(g, "p0", "eight_diagram", "armor"),
    b = equip(g, "p0", "chitu", "offensive"),
    slash = give(g, "p0", "slash"),
    jink = give(g, "p1", "jink");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  g = act(g, "p1", { type: "respond", card: jink });
  assert.equal(g.pending?.kind, "weapon");
  g = act(g, "p0", { type: "discard", cards: [a, b] });
  loss(g, "xiaoji");
  assert.equal(me(g, "p1").hp, 4);
  g = settle(g);
  assert.equal(me(g).hand.length, 4);
  assert.equal(me(g, "p1").hp, 3);
  assertConservation(g);
});
test("Kylin discarding Sun Shangxiang's horse offers Xiaoji before its damage/rescue", () => {
  let g = xiang();
  g.turn = "p1";
  const horse = equip(g, "p0", "dilu", "defensive");
  equip(g, "p1", "kylin_bow", "weapon");
  const slash = give(g, "p1", "slash");
  me(g).hp = 1;
  g = act(g, "p1", { type: "play", card: slash, targets: ["p0"] });
  g = act(g, "p0", { type: "pass" });
  g = act(g, "p1", { type: "choose", zone: "equipment", card: horse });
  loss(g, "xiaoji");
  assert.equal(me(g).hp, 1);
  g = settle(g);
  assert.equal(me(g).hand.length, 2);
  assert.equal(g.pending?.kind, "rescue");
  assertConservation(g);
});
test("Ice Sword consecutive equipment losses each offer Xiaoji and preserve the remaining discard", () => {
  let g = xiang();
  g.turn = "p1";
  const a = equip(g, "p0", "crossbow", "weapon"),
    b = equip(g, "p0", "dilu", "defensive");
  equip(g, "p1", "ice_sword", "weapon");
  const slash = give(g, "p1", "slash");
  equip(g, "p1", "chitu", "offensive");
  g = act(g, "p1", { type: "play", card: slash, targets: ["p0"] });
  g = act(g, "p0", { type: "pass" });
  g = act(g, "p1", { type: "invoke" });
  g = act(g, "p1", { type: "choose", zone: "equipment", card: a });
  loss(g, "xiaoji");
  g = settle(g);
  assert.equal(g.pending?.kind, "iceDiscard");
  g = act(g, "p1", { type: "choose", zone: "equipment", card: b });
  loss(g, "xiaoji");
  g = settle(g);
  assert.equal(me(g).hand.length, 4);
  assert.equal(me(g).hp, 5);
  assertConservation(g);
});
test("lord Sun Shangxiang loses all four equipment for a loyalist kill then may draw eight", () => {
  let g = xiang();
  me(g, "p2").hp = 1;
  equip(g, "p0", "axe", "weapon");
  equip(g, "p0", "eight_diagram", "armor");
  equip(g, "p0", "chitu", "offensive");
  equip(g, "p0", "dilu", "defensive");
  const slash = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p2"] });
  g = act(g, "p2", { type: "pass" });
  g = rescuePass(g);
  loss(g, "xiaoji");
  assert.deepEqual(me(g).equipment, {});
  g = settle(g);
  assert.equal(me(g).hand.length, 8);
  assertConservation(g);
});
test("equipment discarded by Sun Shangxiang's own death never offers Xiaoji", () => {
  let g = xiang();
  me(g).hp = 1;
  equip(g, "p0", "crossbow", "weapon");
  g.turn = "p1";
  const slash = give(g, "p1", "slash");
  g = act(g, "p1", { type: "play", card: slash, targets: ["p0"] });
  g = act(g, "p0", { type: "pass" });
  g = rescuePass(g);
  assert.equal(me(g).alive, false);
  assert.notEqual(g.pending?.kind, "lossSkill");
  assertConservation(g);
});
test("Jieyin costs two hand cards and heals both Sun Shangxiang and one wounded male", () => {
  let g = xiang();
  me(g).hp = 2;
  me(g, "p1").sex = "male";
  me(g, "p1").hp = 2;
  const a = give(g, "p0", "slash"),
    b = give(g, "p0", "jink");
  g = act(g, "p0", {
    type: "skill",
    skill: "jieyin",
    cards: [a, b],
    target: "p1",
  });
  assert.equal(me(g).hp, 3);
  assert.equal(me(g, "p1").hp, 3);
  assert(g.discard.includes(a));
  assert(g.discard.includes(b));
  assert(g.skillUses.includes("jieyin"));
  assertConservation(g);
});
test("Jieyin may heal a wounded male while Sun Shangxiang herself is full", () => {
  let g = xiang();
  me(g, "p1").sex = "male";
  me(g, "p1").hp = 2;
  const a = give(g, "p0", "slash"),
    b = give(g, "p0", "jink");
  g = act(g, "p0", {
    type: "skill",
    skill: "jieyin",
    cards: [a, b],
    target: "p1",
  });
  assert.equal(me(g).hp, 5);
  assert.equal(me(g, "p1").hp, 3);
});
test("Jieyin rejects female/full/dead/self targets and equipment or repeated card costs atomically", () => {
  for (const kind of ["female", "full", "dead", "self", "equip", "duplicate"]) {
    const g = xiang();
    me(g, "p1").sex = kind === "female" ? "female" : "male";
    me(g, "p1").hp = kind === "full" ? 4 : 2;
    if (kind === "dead") me(g, "p1").alive = false;
    const a = give(g, "p0", "slash"),
      b =
        kind === "equip"
          ? equip(g, "p0", "axe", "weapon")
          : give(g, "p0", "jink"),
      before = structuredClone(g);
    assert.throws(() =>
      act(g, "p0", {
        type: "skill",
        skill: "jieyin",
        cards: [a, kind === "duplicate" ? a : b],
        target: kind === "self" ? "p0" : "p1",
      }),
    );
    assert.deepEqual(g, before);
  }
});
test("loss windows serialize, keep resume/effect internals private, and deduplicate invocation", () => {
  let g = luxun();
  const slash = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  loss(g, "lianying");
  const v = project(g, "p2");
  assert(!("resume" in v.pending!));
  assert(!("finishCard" in v.pending!));
  assert.throws(() => act(g, "p1", { type: "invoke" }));
  g = JSON.parse(JSON.stringify(g));
  const env = { revision: g.revision, requestId: "loss-invoke-once-001" };
  g = applyAction(g, "p0", { type: "invoke" }, env, () => 0);
  const retry = applyAction(g, "p0", { type: "invoke" }, env, () => 0);
  assert.equal(retry, g);
  assert.equal(me(g).hand.length, 1);
  assertConservation(g);
});
test("Jieyin once-per-turn usage cannot be repeated, and resets at the next begin", () => {
  let g = xiang();
  me(g, "p1").sex = "male";
  me(g, "p1").hp = 1;
  const a = give(g, "p0", "slash"),
    b = give(g, "p0", "jink");
  g = act(g, "p0", {
    type: "skill",
    skill: "jieyin",
    cards: [a, b],
    target: "p1",
  });
  const c = give(g, "p0", "slash"),
    d = give(g, "p0", "jink"),
    before = structuredClone(g);
  assert.throws(() =>
    act(g, "p0", {
      type: "skill",
      skill: "jieyin",
      cards: [c, d],
      target: "p1",
    }),
  );
  assert.deepEqual(g, before);
  g.phase = "resolving";
  g.tasks = [{ kind: "begin", player: "p0" }];
  g.pending = { kind: "keji", actor: "p0" };
  g = act(g, "p0", { type: "pass" });
  assert(!g.skillUses.includes("jieyin"));
  assert.doesNotThrow(() =>
    act(g, "p0", {
      type: "skill",
      skill: "jieyin",
      cards: [c, d],
      target: "p1",
    }),
  );
});

test("Spear's last two physical response cards remain reserved through Lianying", () => {
  let g = luxun("p1");
  equip(g, "p1", "spear", "weapon");
  const a = give(g, "p1", "jink"),
    b = give(g, "p1", "jink"),
    duel = give(g, "p0", "duel");
  g = nullPass(act(g, "p0", { type: "play", card: duel, targets: ["p1"] }));
  g = act(g, "p1", { type: "spear", cards: [a, b] });
  loss(g, "lianying", "p1");
  assert(!g.discard.includes(a));
  assert(!g.discard.includes(b));
  assert(Object.keys(g.virtual).length > 0);
  g = settle(g);
  assert(g.discard.includes(a));
  assert(g.discard.includes(b));
  assert.equal(g.pending?.actor, "p0");
  assert.equal(me(g, "p1").hand.length, 1);
  assertConservation(g);
});
