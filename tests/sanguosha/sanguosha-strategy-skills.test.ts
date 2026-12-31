import test from "node:test";
import assert from "node:assert/strict";
import {
  applyAction,
  assertConservation,
  createGame,
  project,
  type Game,
  type Action,
} from "../../src/lib/sanguosha/engine";
import {
  act,
  equip,
  fixture,
  give,
  nullPass,
  putJudgment,
  rescuePass,
  seats,
  top,
} from "./sanguosha-fixtures";

function general(g: Game, i: number, id: "daqiao" | "diaochan" | "zhugeliang") {
  g.players[i].general = id;
  g.players[i].sex = id === "zhugeliang" ? "male" : "female";
  g.players[i].maxHp = 3 + +(g.players[i].role === "lord");
  g.players[i].hp = g.players[i].maxHp;
  return g;
}
function illegal(g: Game, who: string, action: Action) {
  const before = structuredClone(g);
  assert.throws(() => act(g, who, action));
  assert.deepEqual(g, before);
}
function guose() {
  let g = general(fixture(), 0, "daqiao");
  const id = give(g, "p0", "crossbow", (c) => c.suit === "diamond");
  g = act(g, "p0", { type: "convert", skill: "guose", card: id, targets: ["p1"] });
  return { g, id };
}
function slashAtQiao(g: Game) {
  const id = give(g, "p0", "slash");
  return act(g, "p0", { type: "play", card: id, targets: ["p1"] });
}

test("three strategy generals have classic three HP and fixed genders", () => {
  for (const general of ["daqiao", "diaochan", "zhugeliang"] as const) {
    const g = createGame(
      seats.map((p, i) => ({ ...p, ...(i === 0 ? { general } : {}) })),
      true,
      () => 0,
    );
    const p = g.players.find((p) => p.id === "p0")!;
    assert.equal(p.maxHp, p.role === "lord" ? 4 : 3);
    assert.equal(p.sex, general === "zhugeliang" ? "male" : "female");
  }
});

test("Guose installs an original physical diamond as a saved effective Indulgence", () => {
  const { g, id } = guose();
  assert.deepEqual(g.players[1].judging, [id]);
  assert.equal(g.cards[id].name, "crossbow");
  assert.equal(g.convertedJudgments?.[id], "indulgence");
  assert.equal(
    project(JSON.parse(JSON.stringify(g)), "p1").players[1].judging[0].name,
    "indulgence",
  );
  assert.deepEqual(g.virtual, {});
  assertConservation(g);
});

test("Guose accepts equipped diamonds but rejects wrong suit, repeated delay and Qianxun", () => {
  let g = general(fixture(), 0, "daqiao");
  const e = equip(g, "p0", "crossbow", "weapon");
  // The second physical Crossbow is diamond; explicitly equip that one.
  if (g.cards[e].suit !== "diamond") {
    g.players[0].equipment = {};
    g.discard.push(e);
    const diamond = give(g, "p0", "crossbow", (c) => c.suit === "diamond");
    g.players[0].hand.splice(g.players[0].hand.indexOf(diamond), 1);
    g.players[0].equipment.weapon = diamond;
  }
  const id = g.players[0].equipment.weapon!;
  g = act(g, "p0", { type: "convert", skill: "guose", card: id, targets: ["p1"] });
  assert.equal(g.players[0].equipment.weapon, undefined);
  const next = give(g, "p0", "jink", (c) => c.suit === "diamond");
  illegal(g, "p0", { type: "convert", skill: "guose", card: next, targets: ["p1"] });
  g.players[2].general = "luxun";
  illegal(g, "p0", { type: "convert", skill: "guose", card: next, targets: ["p2"] });
  const black = give(g, "p0", "slash", (c) => c.suit === "spade");
  illegal(g, "p0", { type: "convert", skill: "guose", card: black, targets: ["p3"] });
  assertConservation(g);
});

test("stealing Guose returns the original physical card and removes the effective alias", () => {
  let { g, id } = guose();
  const snatch = give(g, "p0", "snatch");
  g = nullPass(act(g, "p0", { type: "play", card: snatch, targets: ["p1"] }));
  g = act(g, "p0", { type: "choose", zone: "judging", card: id });
  assert.equal(g.convertedJudgments?.[id], undefined);
  assert.equal(project(g, "p0").players[0].hand!.find((c) => c.id === id)!.name, "crossbow");
  g = act(g, "p0", { type: "play", card: id });
  assert.equal(g.players[0].equipment.weapon, id);
  assertConservation(g);
});

test("Guose aliases clear on dismantlement, judgment completion, and victim death", () => {
  for (const path of ["dismantlement", "judgment", "death"]) {
    let { g, id } = guose();
    if (path === "dismantlement") {
      const c = give(g, "p0", "dismantlement");
      g = nullPass(act(g, "p0", { type: "play", card: c, targets: ["p1"] }));
      g = act(g, "p0", { type: "choose", zone: "judging", card: id });
    } else if (path === "judgment") {
      g = act(g, "p0", { type: "end" });
      top(g, (c) => c.suit === "heart");
      g = nullPass(g);
      assert.equal(g.phase, "play");
    } else {
      g.players[1].hp = 1;
      g = slashAtQiao(g);
      g = rescuePass(act(g, "p1", { type: "pass" }));
      assert.equal(g.players[1].alive, false);
    }
    assert.equal(g.convertedJudgments?.[id], undefined, path);
    assertConservation(g);
  }
});

test("game-end cleanup preserves a living player's converted judging meaning", () => {
  let { g, id } = guose();
  g.players[0].hp = 1;
  g.turn = "p2";
  equip(g, "p2", "blade", "weapon");
  const slash = give(g, "p2", "slash");
  g = act(g, "p2", { type: "play", card: slash, targets: ["p0"] });
  g = rescuePass(act(g, "p0", { type: "pass" }));
  assert.equal(g.status, "finished");
  assert.equal(g.convertedJudgments?.[id], "indulgence");
  assert.equal(project(g, "p1").players[1].judging[0].name, "indulgence");
  assertConservation(g);
});

test("Liuli is offered before Tieji and Double Sword and can be declined", () => {
  for (const kind of ["tieji", "doubleSword"]) {
    let g = general(fixture(), 1, "daqiao");
    give(g, "p1", "jink");
    if (kind === "tieji") g.players[0].general = "machao";
    else {
      g.players[0].sex = "male";
      equip(g, "p0", "double_sword", "weapon");
    }
    g = slashAtQiao(g);
    assert.equal(g.pending?.kind, "liuli");
    assert(!("effect" in project(g, "p0").pending!));
    g = act(g, "p1", { type: "pass" });
    assert.equal(g.pending?.kind, kind === "tieji" ? "tieji" : "weapon");
  }
});

test("Liuli reroutes the original source's Slash and armor applies to the recipient", () => {
  let g = general(fixture(), 1, "daqiao");
  const cost = give(g, "p1", "jink");
  equip(g, "p2", "renwang_shield", "armor");
  const slash = give(g, "p0", "slash", (c) => c.suit === "spade");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  g = act(JSON.parse(JSON.stringify(g)), "p1", {
    type: "skill",
    skill: "liuli",
    cards: [cost],
    target: "p2",
  });
  assert.equal(g.pending, null);
  assert.equal(g.players[1].hp, 3);
  assert.equal(g.players[2].hp, 4);
  assert(g.discard.includes(cost));
  assertConservation(g);
});

test("Double Sword evaluates the redirected recipient's gender", () => {
  for (const sex of ["male", "female"] as const) {
    let g = general(fixture(), 1, "daqiao");
    g.players[0].sex = "male";
    g.players[2].sex = sex;
    const cost = give(g, "p1", "jink");
    equip(g, "p0", "double_sword", "weapon");
    g = slashAtQiao(g);
    assert.equal(g.pending?.kind, "liuli");
    g = act(g, "p1", { type: "skill", skill: "liuli", cards: [cost], target: "p2" });
    assert.equal(g.pending?.kind, sex === "female" ? "weapon" : "respond");
    if (g.pending?.kind === "weapon") assert.equal(g.pending.target, "p2");
    assertConservation(g);
  }
});

test("Liuli range is computed after removing the paid weapon or offensive horse", () => {
  for (const kind of ["weapon", "offensive"] as const) {
    let g = general(fixture(), 1, "daqiao");
    const cost =
      kind === "weapon" ? equip(g, "p1", "blade", "weapon") : equip(g, "p1", "chitu", "offensive");
    g = slashAtQiao(g);
    illegal(g, "p1", { type: "skill", skill: "liuli", cards: [cost], target: "p3" });
    illegal(g, "p1", { type: "skill", skill: "liuli", cards: [cost], target: "p0" });
    illegal(g, "p1", { type: "skill", skill: "liuli", cards: [cost], target: "p1" });
    g = act(g, "p1", { type: "skill", skill: "liuli", cards: [cost], target: "p2" });
    assert.equal(g.pending?.actor, "p2");
    g = act(g, "p2", { type: "pass" });
    assert.equal(g.players[2].hp, 3);
    assert.equal(g.players[1].hp, 3);
  }
});

test("Liuli can redirect onto another original Halberd target and resolve it twice", () => {
  let g = general(fixture(), 1, "daqiao");
  const cost = give(g, "p1", "jink");
  equip(g, "p0", "halberd", "weapon");
  const slash = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1", "p2"] });
  g = act(g, "p1", { type: "skill", skill: "liuli", cards: [cost], target: "p2" });
  g = act(g, "p2", { type: "pass" });
  assert.equal(g.pending?.actor, "p2");
  g = act(g, "p2", { type: "pass" });
  assert.equal(g.players[2].hp, 2);
  assertConservation(g);
});

test("Liuli rejects judging costs and empty Kongcheng recipients atomically", () => {
  let g = general(general(fixture(), 1, "daqiao"), 2, "zhugeliang");
  const cost = give(g, "p1", "jink"),
    delayed = putJudgment(g, "p1", "lightning");
  g = slashAtQiao(g);
  illegal(g, "p1", { type: "skill", skill: "liuli", cards: [delayed], target: "p4" });
  illegal(g, "p1", { type: "skill", skill: "liuli", cards: [cost], target: "p2" });
});

test("Blade may follow the redirected target, not the original Da Qiao", () => {
  let g = general(fixture(), 1, "daqiao");
  const cost = give(g, "p1", "jink"),
    dodge = give(g, "p2", "jink");
  equip(g, "p0", "blade", "weapon");
  give(g, "p0", "slash");
  g = slashAtQiao(g);
  g = act(g, "p1", { type: "skill", skill: "liuli", cards: [cost], target: "p2" });
  g = act(g, "p2", { type: "respond", card: dodge });
  assert.equal(g.pending?.kind, "weapon");
  assert.equal(g.pending?.kind === "weapon" && g.pending.target, "p2");
});

test("Guanxing keeps seen faces private, preserves exact top/bottom order and retries safely", () => {
  let g = general(fixture(), 1, "zhugeliang");
  g = act(g, "p0", { type: "end" });
  assert.equal(g.pending?.kind, "guanxing");
  g = act(g, "p1", { type: "invoke" });
  const cards = project(g, "p1").pending!.cards!.map((c) => c.id);
  assert.equal(cards.length, 5);
  const other = project(g, "p2");
  assert.equal(other.pending!.cards, null);
  assert.equal(other.pending!.cardCount, 5);
  for (const id of cards) assert(!JSON.stringify(other).includes(id));
  illegal(g, "p1", { type: "arrange", top: [cards[0], cards[0]], bottom: cards.slice(2) });
  illegal(g, "p1", { type: "arrange", top: cards.slice(1), bottom: [] });
  illegal(g, "p2", { type: "arrange", top: cards, bottom: [] });
  const first = [cards[3], cards[0]],
    bottom = [cards[4], cards[2], cards[1]];
  const env = { revision: g.revision, requestId: "guanxing-arrange-retry" };
  g = applyAction(
    JSON.parse(JSON.stringify(g)),
    "p1",
    { type: "arrange", top: first, bottom },
    env,
    () => 0,
  );
  assert.deepEqual(g.players[1].hand, first);
  assert.deepEqual(g.deck.slice(-3), bottom);
  assert.deepEqual(
    applyAction(g, "p1", { type: "arrange", top: first, bottom }, env, () => 0),
    g,
  );
  assertConservation(g);
});

test("Guanxing count includes self, caps at five and handles a short deck", () => {
  let g = general(fixture(), 1, "zhugeliang");
  for (const p of g.players.slice(2)) {
    p.alive = false;
    p.hp = 0;
  }
  g = act(g, "p0", { type: "end" });
  g = act(g, "p1", { type: "invoke" });
  assert.equal(project(g, "p1").pending!.cardCount, 2);
  let short = general(fixture(), 1, "zhugeliang");
  short.players[4].hand.push(...short.deck.splice(3));
  short = act(short, "p0", { type: "end" });
  short = act(short, "p1", { type: "invoke" });
  const cards = project(short, "p1").pending!.cards!.map((c) => c.id);
  assert.equal(cards.length, 3);
  short = act(short, "p1", { type: "arrange", top: [], bottom: cards });
  assertConservation(short);
});

test("Guanxing precedes delayed judgment and can be declined without rearranging", () => {
  let g = general(fixture(), 1, "zhugeliang");
  putJudgment(g, "p1", "indulgence");
  g = act(g, "p0", { type: "end" });
  assert.equal(g.players[1].judging.length, 1);
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.pending?.kind, "nullify");
  top(g, (c) => c.suit === "heart");
  g = nullPass(g);
  assert.equal(g.phase, "play");
});

test("Kongcheng rejects new Slash/Duel/Collateral targets but not an existing targeted Slash", () => {
  let g = general(fixture(), 1, "zhugeliang");
  const slash = give(g, "p0", "slash"),
    duel = give(g, "p0", "duel"),
    collateral = give(g, "p0", "collateral");
  equip(g, "p2", "blade", "weapon");
  illegal(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  illegal(g, "p0", { type: "play", card: duel, targets: ["p1"] });
  illegal(g, "p0", { type: "play", card: collateral, targets: ["p2", "p1"] });
  g.players[0].sex = "female";
  equip(g, "p0", "double_sword", "weapon");
  const last = give(g, "p1", "jink");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  g = act(g, "p0", { type: "invoke" });
  g = act(g, "p1", { type: "discard", cards: [last] });
  assert.equal(g.pending?.kind, "respond");
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.players[1].hp, 2);
});

test("Kongcheng prevents a new Blade Slash while Axe can still force the original hit", () => {
  for (const weapon of ["blade", "axe"]) {
    let g = general(fixture(), 1, "zhugeliang");
    const jink = give(g, "p1", "jink");
    equip(g, "p0", weapon, "weapon");
    const costs = [give(g, "p0", "slash"), give(g, "p0", "peach")];
    g = slashAtQiao(g);
    g = act(g, "p1", { type: "respond", card: jink });
    if (weapon === "blade") assert.equal(g.pending, null);
    else {
      assert.equal(g.pending?.kind, "weapon");
      g = act(g, "p0", { type: "discard", cards: costs });
      assert.equal(g.players[1].hp, 2);
    }
    assertConservation(g);
  }
});

test("Collateral transfers the weapon if its victim enters Kongcheng during Nullification", () => {
  let g = general(fixture(), 2, "zhugeliang");
  const weapon = equip(g, "p1", "blade", "weapon"),
    cancel = give(g, "p2", "nullification"),
    counter = give(g, "p3", "nullification");
  const collateral = give(g, "p0", "collateral");
  g = act(g, "p0", { type: "play", card: collateral, targets: ["p1", "p2"] });
  while (g.pending?.actor !== "p2") g = act(g, g.pending!.actor, { type: "pass" });
  g = act(g, "p2", { type: "respond", card: cancel });
  while (g.pending?.actor !== "p3") g = act(g, g.pending!.actor, { type: "pass" });
  g = act(g, "p3", { type: "respond", card: counter });
  g = nullPass(g);
  assert.equal(g.players[1].equipment.weapon, undefined);
  assert(g.players[0].hand.includes(weapon));
  assert.equal(g.pending, null);
});

test("Lijian uses an uncounterable virtual Duel with two other men and no physical damage card", () => {
  let g = general(fixture(), 0, "diaochan");
  g.players.forEach((p, i) => {
    if (i > 0) p.sex = "male";
  });
  const cost = give(g, "p0", "jink");
  give(g, "p3", "nullification");
  g = act(g, "p0", { type: "skill", skill: "lijian", cards: [cost], targets: ["p1", "p2"] });
  assert.equal(g.pending?.kind, "respond");
  assert.equal(g.pending?.actor, "p2");
  const virtual = g.pending?.kind === "respond" ? g.pending.card : "";
  assert.deepEqual(g.virtual[virtual].subcards, []);
  assert.equal(g.virtual[virtual].originSkill, "lijian");
  g = act(g, "p2", { type: "pass" });
  assert.equal(g.players[2].hp, 3);
  assert(g.discard.includes(cost));
  assert.deepEqual(g.virtual, {});
  assertConservation(g);
});

test("Lijian validates male order, Kongcheng direction, costs and once per phase", () => {
  let g = general(general(fixture(), 0, "diaochan"), 1, "zhugeliang");
  g.players[2].sex = "male";
  g.players[3].sex = "female";
  const cost = equip(g, "p0", "crossbow", "weapon");
  illegal(g, "p0", { type: "skill", skill: "lijian", cards: [cost], targets: ["p2", "p1"] });
  illegal(g, "p0", { type: "skill", skill: "lijian", cards: [cost], targets: ["p1", "p3"] });
  illegal(g, "p0", { type: "skill", skill: "lijian", cards: [cost], targets: ["p1", "p1"] });
  g = act(g, "p0", { type: "skill", skill: "lijian", cards: [cost], targets: ["p1", "p2"] });
  assert.equal(g.pending?.actor, "p2");
  g = act(g, "p2", { type: "pass" });
  const another = give(g, "p0", "jink");
  illegal(g, "p0", { type: "skill", skill: "lijian", cards: [another], targets: ["p1", "p2"] });
});

test("Lijian respects Wushuang and credits a lord for killing his loyalist", () => {
  let g = general(fixture(), 0, "diaochan");
  g.players[0].role = "loyalist";
  g.players[1].role = "lord";
  g.players[1].general = "lvbu";
  g.players[1].sex = g.players[2].sex = "male";
  g.players[2].hp = 1;
  const cost = give(g, "p0", "jink"),
    spare = give(g, "p1", "jink"),
    response = give(g, "p2", "slash");
  equip(g, "p1", "crossbow", "weapon");
  g = act(g, "p0", { type: "skill", skill: "lijian", cards: [cost], targets: ["p1", "p2"] });
  assert.equal(g.pending?.kind === "respond" && g.pending.remaining, 2);
  g = act(g, "p2", { type: "respond", card: response });
  g = rescuePass(act(g, "p2", { type: "pass" }));
  assert.equal(g.players[2].alive, false);
  assert.equal(g.players[1].hand.length, 0);
  assert.equal(g.players[1].equipment.weapon, undefined);
  assert(g.discard.includes(spare));
});

test("Biyue occurs only after mandatory discard and may exceed the end hand limit", () => {
  let g = general(fixture(), 0, "diaochan");
  g.players[0].hp = 2;
  for (let i = 0; i < 3; i++) give(g, "p0", "slash");
  g = act(g, "p0", { type: "end" });
  assert.equal(g.pending, null);
  assert.equal(g.phase, "discard");
  illegal(g, "p0", { type: "invoke" });
  g = act(g, "p0", { type: "discard", cards: [g.players[0].hand[0]] });
  assert.equal(g.pending?.kind, "biyue");
  assert.equal(g.players[0].hand.length, 2);
  g = act(g, "p0", { type: "invoke" });
  assert.equal(g.players[0].hand.length, 3);
  assert.equal(g.turn, "p1");
  assertConservation(g);
});

test("Biyue still occurs after skipped play and can be declined", () => {
  let g = general(fixture(), 1, "diaochan");
  putJudgment(g, "p1", "indulgence");
  g = act(g, "p0", { type: "end" });
  top(g, (c) => c.suit === "club");
  g = nullPass(g);
  assert.equal(g.pending?.kind, "biyue");
  const count = g.players[1].hand.length;
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.players[1].hand.length, count);
  assert.equal(g.turn, "p2");
});
