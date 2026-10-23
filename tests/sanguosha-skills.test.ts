import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createGame,
  applyAction,
  assertConservation,
  project,
  type Action,
  type Game,
} from "../lib/sanguosha/engine";
import {
  ENABLED_GENERALS,
  coreGeneral,
  type GeneralId,
} from "../lib/sanguosha/skills";
import {
  act,
  equip,
  fixed,
  fixture,
  give,
  nullPass,
  seats,
  top,
  putJudgment,
  rescuePass,
} from "./sanguosha-fixtures";

function withGeneral(g: Game, who: string, general: GeneralId) {
  const p = g.players.find((p) => p.id === who)!;
  p.general = general;
  p.sex = "male";
  return g;
}
function illegal(g: Game, who: string, action: Action) {
  const before = structuredClone(g);
  assert.throws(() => act(g, who, action));
  assert.deepEqual(g, before);
  assertConservation(g);
}
test("core setup enables complete generals, rejects duplicates and unknown generals", () => {
  const g = createGame(
    ENABLED_GENERALS.slice(0, 10).map((general, i) => ({
      id: `p${i}`,
      name: `玩家${i}`,
      general,
    })),
    true,
    fixed,
  );
  for (const p of g.players) {
    assert.equal(
      p.maxHp,
      coreGeneral(p.general!).hp + (p.role === "lord" ? 1 : 0),
    );
    assert.equal(p.sex, p.general ? "male" : "none");
  }
  assert.deepEqual(
    g.players
      .map((p) => p.general)
      .filter(Boolean)
      .sort(),
    [...ENABLED_GENERALS.slice(0, 10)].sort(),
  );
  assert.throws(
    () =>
      createGame(
        seats.map((p) => ({ ...p, general: "guanyu" })),
        true,
        fixed,
      ),
    /重复/,
  );
  assert.throws(
    () =>
      createGame(
        seats.map((p, i) => ({
          ...p,
          general: i === 0 ? ("unknown-general" as GeneralId) : undefined,
        })),
        true,
        fixed,
      ),
    /尚未/,
  );
  assert.throws(() =>
    createGame(
      seats.map((p, i) => ({
        ...p,
        general: i === 0 ? ("toString" as GeneralId) : undefined,
      })),
      true,
      fixed,
    ),
  );
  assertConservation(g);
});
test("Paoxiao allows repeated Slash without changing distance or armor rules", () => {
  let g = withGeneral(fixture(), "p0", "zhangfei");
  const first = give(g, "p0", "slash"),
    second = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: first, targets: ["p1"] });
  g = act(g, "p1", { type: "pass" });
  illegal(g, "p0", { type: "play", card: second, targets: ["p2"] });
  g = act(g, "p0", { type: "play", card: second, targets: ["p1"] });
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.slashUsed, 2);
  assert.equal(g.players[1].hp, 2);
  let armor = withGeneral(fixture(), "p0", "zhangfei");
  equip(armor, "p1", "renwang_shield", "armor");
  const black = give(armor, "p0", "slash", (c) => c.suit === "spade");
  armor = act(armor, "p0", { type: "play", card: black, targets: ["p1"] });
  assert.equal(armor.players[1].hp, 4);
});
test("Wusheng retains suit/rank, bypasses black-only armor and consumes one red hand card", () => {
  let g = withGeneral(fixture(), "p0", "guanyu");
  equip(g, "p1", "renwang_shield", "armor");
  const c = give(g, "p0", "peach");
  g = act(g, "p0", {
    type: "convert",
    skill: "wusheng",
    card: c,
    targets: ["p1"],
  });
  const virtual = Object.values(g.virtual)[0];
  assert.equal(virtual.name, "slash");
  assert.equal(virtual.suit, g.cards[c].suit);
  assert.equal(virtual.rank, g.cards[c].rank);
  assert.equal(virtual.color, "red");
  assertConservation(g);
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.players[1].hp, 3);
  assert.ok(g.discard.includes(c));
  assert.deepEqual(g.virtual, {});
  const again = give(g, "p0", "peach");
  illegal(g, "p0", {
    type: "convert",
    skill: "wusheng",
    card: again,
    targets: ["p1"],
  });
});
test("Wusheng rejects wrong skills, black cards, judging cards and opponent cards atomically", () => {
  const g = withGeneral(fixture(), "p0", "guanyu"),
    black = give(g, "p0", "slash", (c) => c.suit === "spade"),
    enemy = give(g, "p1", "peach"),
    judgment = putJudgment(g, "p0", "indulgence");
  for (const card of [black, enemy, judgment, "missing"])
    illegal(g, "p0", {
      type: "convert",
      skill: "wusheng",
      card,
      targets: ["p1"],
    });
  const red = give(g, "p0", "peach");
  illegal(g, "p0", {
    type: "convert",
    skill: "longdan",
    card: red,
    targets: ["p1"],
  });
  illegal(g, "p1", {
    type: "convert",
    skill: "wusheng",
    card: enemy,
    targets: ["p0"],
  });
});
test("Wusheng removes weapon range and horse distance before validating a converted Slash", () => {
  for (const gear of ["kylin_bow", "chitu"] as const) {
    let g = withGeneral(fixture(), "p0", "guanyu");
    const c = equip(g, "p0", gear, gear === "chitu" ? "offensive" : "weapon");
    illegal(g, "p0", {
      type: "convert",
      skill: "wusheng",
      card: c,
      targets: ["p2"],
    });
    g = act(g, "p0", {
      type: "convert",
      skill: "wusheng",
      card: c,
      targets: ["p1"],
    });
    g = act(g, "p1", { type: "pass" });
    assert.equal(g.players[1].hp, 3);
    assert.equal(g.pending, null);
    assert.ok(g.discard.includes(c));
    assert.equal(Object.keys(g.players[0].equipment).length, 0);
  }
});
test("Wusheng equipment conversion is not a last-hand Halberd Slash", () => {
  let g = withGeneral(fixture(), "p0", "guanyu");
  equip(g, "p0", "halberd", "weapon");
  const horse = equip(g, "p0", "chitu", "offensive");
  illegal(g, "p0", {
    type: "convert",
    skill: "wusheng",
    card: horse,
    targets: ["p1", "p2"],
  });
  g = act(g, "p0", {
    type: "convert",
    skill: "wusheng",
    card: horse,
    targets: ["p1"],
  });
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.players[1].hp, 3);
  g = withGeneral(fixture(), "p0", "guanyu");
  equip(g, "p0", "halberd", "weapon");
  const red = give(g, "p0", "peach");
  g = act(g, "p0", {
    type: "convert",
    skill: "wusheng",
    card: red,
    targets: ["p1", "p2", "p3"],
  });
  for (const who of ["p1", "p2", "p3"]) {
    assert.equal(g.pending?.actor, who);
    g = act(g, who, { type: "pass" });
  }
  assertConservation(g);
});
test("Wusheng works for Collateral and rechecks range after spending the weapon", () => {
  let g = withGeneral(fixture(), "p1", "guanyu");
  const bow = equip(g, "p1", "kylin_bow", "weapon"),
    borrow = give(g, "p0", "collateral");
  g = nullPass(
    act(g, "p0", { type: "play", card: borrow, targets: ["p1", "p3"] }),
  );
  illegal(g, "p1", { type: "convert", skill: "wusheng", card: bow });
  const red = give(g, "p1", "peach");
  g = act(g, "p1", { type: "convert", skill: "wusheng", card: red });
  assert.equal(g.pending?.actor, "p3");
  g = act(g, "p3", { type: "pass" });
  assert.equal(g.players[3].hp, 3);
  assertConservation(g);
});
test("Longdan converts hand Jink to Slash and hand Slash to Jink, without free cards", () => {
  let g = withGeneral(fixture(), "p0", "zhaoyun");
  const j = give(g, "p0", "jink");
  g = act(g, "p0", {
    type: "convert",
    skill: "longdan",
    card: j,
    targets: ["p1"],
  });
  g = act(g, "p1", { type: "pass" });
  assert.ok(g.discard.includes(j));
  assert.equal(g.players[1].hp, 3);
  g = withGeneral(fixture(), "p1", "zhaoyun");
  const s = give(g, "p0", "slash"),
    defend = give(g, "p1", "slash");
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  g = act(g, "p1", { type: "convert", skill: "longdan", card: defend });
  assert.equal(g.players[1].hp, 4);
  assert.ok(g.discard.includes(defend));
  assert.equal(g.players[1].hand.length, 0);
  assert.deepEqual(g.virtual, {});
});
test("Longdan and Wusheng use the existing Duel and AOE response queues", () => {
  for (const skill of ["longdan", "wusheng"] as const) {
    let g = withGeneral(
      fixture(),
      "p1",
      skill === "longdan" ? "zhaoyun" : "guanyu",
    );
    const d = give(g, "p0", "duel"),
      c = give(g, "p1", skill === "longdan" ? "jink" : "peach");
    g = nullPass(act(g, "p0", { type: "play", card: d, targets: ["p1"] }));
    g = act(g, "p1", { type: "convert", skill, card: c });
    assert.equal(g.pending?.actor, "p0");
    g = act(g, "p0", { type: "pass" });
    assert.equal(g.players[0].hp, 4);
    assertConservation(g);
  }
  let g = withGeneral(fixture(), "p1", "zhaoyun");
  const aoe = give(g, "p0", "archery_attack"),
    s = give(g, "p1", "slash");
  g = nullPass(act(g, "p0", { type: "play", card: aoe }));
  g = act(g, "p1", { type: "convert", skill: "longdan", card: s });
  assert.equal(g.players[1].hp, 4);
  assert.equal(g.pending?.kind, "nullify");
  assertConservation(g);
});
test("converted Jink triggers Blade and converted Slash can be used for its follow-up", () => {
  let g = withGeneral(withGeneral(fixture(), "p0", "guanyu"), "p1", "zhaoyun");
  equip(g, "p0", "blade", "weapon");
  const s = give(g, "p0", "slash"),
    red = give(g, "p0", "peach"),
    j = give(g, "p1", "slash");
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  g = act(g, "p1", { type: "convert", skill: "longdan", card: j });
  assert.equal(g.pending?.kind, "weapon");
  g = act(g, "p0", { type: "convert", skill: "wusheng", card: red });
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.players[1].hp, 3);
  assert.equal(g.slashUsed, 1);
  assert.deepEqual(g.virtual, {});
  assertConservation(g);
});
test("conversion cannot produce a free-standing Jink or answer an unrelated prompt", () => {
  let g = withGeneral(fixture(), "p0", "zhaoyun");
  const s = give(g, "p0", "slash");
  illegal(g, "p0", { type: "convert", skill: "longdan", card: s });
  const peach = give(g, "p0", "peach");
  illegal(g, "p0", { type: "convert", skill: "longdan", card: peach });
  const d = give(g, "p0", "duel");
  g = act(g, "p0", { type: "play", card: d, targets: ["p1"] });
  illegal(g, g.pending!.actor, { type: "convert", skill: "longdan", card: s });
});
test("Wushuang requires two sequential Jinks; a partial response does not dodge or trigger Axe", () => {
  let g = withGeneral(fixture(), "p0", "lvbu");
  equip(g, "p0", "axe", "weapon");
  give(g, "p0", "peach");
  give(g, "p0", "peach");
  const s = give(g, "p0", "slash"),
    j = give(g, "p1", "jink");
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  assert.equal(project(g, "p1").pending?.remaining, 2);
  g = act(g, "p1", { type: "respond", card: j });
  assert.equal(g.pending?.kind, "respond");
  assert.equal(project(g, "p1").pending?.remaining, 1);
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.pending, null);
  assert.equal(g.players[1].hp, 3);
  assertConservation(g);
});
test("Wushuang triggers Blade only after both Jinks and repeats for the follow-up", () => {
  let g = withGeneral(fixture(), "p0", "lvbu");
  equip(g, "p0", "blade", "weapon");
  const s = give(g, "p0", "slash"),
    s2 = give(g, "p0", "slash"),
    j1 = give(g, "p1", "jink"),
    j2 = give(g, "p1", "jink");
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  g = act(g, "p1", { type: "respond", card: j1 });
  g = act(g, "p1", { type: "respond", card: j2 });
  assert.equal(g.pending?.kind, "weapon");
  g = act(g, "p0", { type: "respond", card: s2 });
  assert.equal(project(g, "p1").pending?.remaining, 2);
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.players[1].hp, 3);
  assertConservation(g);
});
test("Wushuang permits two Eight Diagram judgments and prevents retrying a failed one", () => {
  let g = withGeneral(fixture(), "p0", "lvbu");
  equip(g, "p1", "eight_diagram", "armor");
  const s = give(g, "p0", "slash");
  top(g, (c) => c.suit === "heart");
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  g = act(g, "p1", { type: "armor" });
  assert.equal(project(g, "p1").pending?.remaining, 1);
  top(g, (c) => c.suit === "diamond");
  g = act(g, "p1", { type: "armor" });
  assert.equal(g.pending, null);
  assert.equal(g.players[1].hp, 4);
  g = withGeneral(fixture(), "p0", "lvbu");
  equip(g, "p1", "eight_diagram", "armor");
  const s2 = give(g, "p0", "slash"),
    j = give(g, "p1", "jink");
  top(g, (c) => c.suit === "spade");
  g = act(g, "p0", { type: "play", card: s2, targets: ["p1"] });
  g = act(g, "p1", { type: "armor" });
  illegal(g, "p1", { type: "armor" });
  g = act(g, "p1", { type: "respond", card: j });
  top(g, (c) => c.suit === "heart");
  g = act(g, "p1", { type: "armor" });
  assert.equal(g.pending, null);
  assert.equal(g.players[1].hp, 4);
});
test("Qinggang still disables Eight Diagram during both Wushuang responses", () => {
  let g = withGeneral(fixture(), "p0", "lvbu");
  equip(g, "p0", "qinggang_sword", "weapon");
  equip(g, "p1", "eight_diagram", "armor");
  const s = give(g, "p0", "slash"),
    j = give(g, "p1", "jink");
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  illegal(g, "p1", { type: "armor" });
  g = act(g, "p1", { type: "respond", card: j });
  illegal(g, "p1", { type: "armor" });
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.players[1].hp, 3);
});
test("Wushuang in Duel applies when Lvbu starts or is targeted, resetting every exchange", () => {
  for (const lvbu of ["p0", "p1"]) {
    let g = withGeneral(fixture(), lvbu, "lvbu");
    const d = give(g, "p0", "duel");
    const p0 = [give(g, "p0", "slash"), give(g, "p0", "slash")],
      p1 = [give(g, "p1", "slash"), give(g, "p1", "slash")];
    g = nullPass(act(g, "p0", { type: "play", card: d, targets: ["p1"] }));
    const firstCount = lvbu === "p0" ? 2 : 1;
    assert.equal(project(g, "p0").pending?.remaining, firstCount);
    for (let i = 0; i < firstCount; i++)
      g = act(g, "p1", { type: "respond", card: p1[i] });
    assert.equal(g.pending?.actor, "p0");
    const secondCount = lvbu === "p1" ? 2 : 1;
    assert.equal(project(g, "p0").pending?.remaining, secondCount);
    for (let i = 0; i < secondCount; i++)
      g = act(g, "p0", { type: "respond", card: p0[i] });
    assert.equal(g.pending?.actor, "p1");
    assert.equal(project(g, "p0").pending?.remaining, firstCount);
    g = act(g, "p1", { type: "pass" });
    assert.equal(g.players[1].hp, 3);
    assertConservation(g);
  }
});
test("Longdan can supply both Wushuang responses and Wushuang does not affect AOE", () => {
  let g = withGeneral(withGeneral(fixture(), "p0", "lvbu"), "p1", "zhaoyun");
  const s = give(g, "p0", "slash"),
    parts = [give(g, "p1", "slash"), give(g, "p1", "slash")];
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  for (const c of parts)
    g = act(g, "p1", { type: "convert", skill: "longdan", card: c });
  assert.equal(g.pending, null);
  assert.equal(g.players[1].hp, 4);
  assert.deepEqual(g.virtual, {});
  for (const name of ["archery_attack", "savage_assault"]) {
    g = withGeneral(fixture(), "p0", "lvbu");
    const c = give(g, "p0", name);
    g = nullPass(act(g, "p0", { type: "play", card: c }));
    assert.equal(project(g, "p1").pending?.remaining, 1);
  }
});
test("converted cards and partial responses survive serialization, idempotency and projection isolation", () => {
  let g = withGeneral(withGeneral(fixture(), "p0", "lvbu"), "p1", "zhaoyun");
  const s = give(g, "p0", "slash"),
    j = give(g, "p1", "slash"),
    hidden = give(g, "p1", "peach");
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  const envelope = { revision: g.revision, requestId: "skill-retry-request" };
  const action: Action = { type: "convert", skill: "longdan", card: j };
  g = applyAction(g, "p1", action, envelope, fixed);
  const saved = JSON.parse(JSON.stringify(g));
  assert.deepEqual(applyAction(saved, "p1", action, envelope, fixed), g);
  assert.equal(g.discard.filter((id) => id === j).length, 1);
  const view = project(g, "p0");
  assert.ok(!JSON.stringify(view).includes(hidden));
  view.players[1].general = "guanyu";
  assert.equal(g.players[1].general, "zhaoyun");
  g = act(saved, "p1", { type: "pass" });
  assertConservation(g);
});
test("Wushuang requires two Jinks independently for each Halberd target", () => {
  let g = withGeneral(fixture(), "p0", "lvbu");
  equip(g, "p0", "halberd", "weapon");
  const s = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: s, targets: ["p3", "p1", "p2"] });
  for (const who of ["p1", "p2", "p3"]) {
    assert.equal(g.pending?.actor, who);
    assert.equal(project(g, who).pending?.remaining, 2);
    g = act(g, who, { type: "pass" });
  }
  assert.equal(g.pending, null);
  assert.equal(g.slashUsed, 1);
  assertConservation(g);
});
test("two Spear responses satisfy Wushuang Duel without losing physical cards", () => {
  let g = withGeneral(fixture(), "p0", "lvbu");
  equip(g, "p1", "spear", "weapon");
  const d = give(g, "p0", "duel");
  const costs = [
    give(g, "p1", "peach"),
    give(g, "p1", "jink"),
    give(g, "p1", "peach"),
    give(g, "p1", "jink"),
  ];
  g = nullPass(act(g, "p0", { type: "play", card: d, targets: ["p1"] }));
  g = act(g, "p1", { type: "spear", cards: costs.slice(0, 2) });
  assert.equal(g.pending?.actor, "p1");
  g = act(g, "p1", { type: "spear", cards: costs.slice(2) });
  assert.equal(g.pending?.actor, "p0");
  assert.ok(costs.every((c) => g.discard.includes(c)));
  assert.deepEqual(g.virtual, {});
  assertConservation(g);
});
test("Wusheng virtual Slash finishes exactly once when its target dies and the game ends", () => {
  let g = withGeneral(fixture(), "p1", "guanyu");
  g.players[0].hp = 1;
  const red = give(g, "p1", "peach");
  g.turn = "p1";
  g = act(g, "p1", {
    type: "convert",
    skill: "wusheng",
    card: red,
    targets: ["p0"],
  });
  g = act(g, "p0", { type: "pass" });
  assert.equal(g.pending?.kind, "rescue");
  assert.equal(Object.keys(g.virtual).length, 1);
  g = rescuePass(g);
  assert.equal(g.status, "finished");
  assert.equal(g.winner, "rebel");
  assert.equal(g.discard.filter((c) => c === red).length, 1);
  assert.deepEqual(g.virtual, {});
  assertConservation(g);
});
