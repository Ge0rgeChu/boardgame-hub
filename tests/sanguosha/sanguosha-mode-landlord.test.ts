// Frozen 2024 face-to-face tournament scenario, with the classic 25-general pool.
// https://www.sanguosha.com/news/20240531_3096_4916
import test from "node:test";
import assert from "node:assert/strict";
import {
  applyAction,
  assertConservation,
  createGame,
  project,
  type Action,
  type Game,
} from "../../src/lib/sanguosha/engine";
import { equip, give, putJudgment } from "./sanguosha-fixtures";
import { applyTimeout } from "../../src/lib/sanguosha/timeout";
import { selection } from "../../src/lib/sanguosha/controls";
import { availableModes, cardState, nextCards, request } from "../../src/lib/sanguosha/interaction";

const seats = [0, 1, 2].map((i) => ({ id: `p${i}`, name: `玩家${i}` }));
const fixed = (size: number) => size - 1;
const setup = {
  mode: "landlord" as const,
  roles: ["lord", "rebel", "rebel"] as const,
  first: "p0",
  teams: { p0: "warm" as const, p1: "cool" as const, p2: "cool" as const },
};
let sequence = 0;
const player = (g: Game, id: string) => g.players.find((p) => p.id === id)!;
function createLandlord() {
  return createGame(seats, true, fixed, { ...setup, roles: [...setup.roles] });
}
function fixture() {
  const g = createLandlord();
  g.players.forEach((p) => {
    p.hand = [];
    p.equipment = {};
    p.judging = [];
    p.hp = p.maxHp;
  });
  g.deck = Object.keys(g.cards);
  g.discard = [];
  g.processing = [];
  g.market = [];
  g.turn = "p0";
  g.phase = "play";
  g.tasks = [];
  g.pending = null;
  g.events = [];
  assertConservation(g);
  return g;
}
function act(g: Game, actor: string, action: Action) {
  const next = applyAction(
    JSON.parse(JSON.stringify(g)) as Game,
    actor,
    action,
    { revision: g.revision, requestId: `landlord-rule-${++sequence}` },
    fixed,
  );
  assertConservation(next);
  return next;
}
function rescuePass(g: Game) {
  let steps = 0;
  while (g.pending?.kind === "rescue") {
    assert.ok(++steps < 20);
    g = act(g, g.pending.actor, { type: "pass" });
  }
  return g;
}
function killFarmer(g = fixture(), source = "p0") {
  player(g, "p1").hp = 1;
  player(g, "p2").hp = 2;
  g.turn = source;
  const slash = give(g, source, "slash");
  g = act(g, source, { type: "play", card: slash, targets: ["p1"] });
  assert.equal(g.pending?.actor, "p1");
  g = act(g, "p1", { type: "pass" });
  return rescuePass(g);
}
function feiyang() {
  let g = fixture();
  const fee = give(g, "p0", "jink"),
    weapon = equip(g, "p0", "axe", "weapon"),
    remove = putJudgment(g, "p0", "indulgence"),
    keep = putJudgment(g, "p0", "lightning");
  g.turn = "p2";
  g = act(g, "p2", { type: "end" });
  assert.equal(g.pending?.kind, "feiyang");
  assert.equal(g.pending?.actor, "p0");
  return { g, fee, weapon, remove, keep };
}

test("landlord setup has public sides, four initial cards, one extra HP and a preparation draw", () => {
  const g = createGame(
    [
      { ...seats[0], general: "sunquan" },
      { ...seats[1], general: "diaochan" },
      { ...seats[2], general: "liubei" },
    ],
    true,
    fixed,
    { ...setup, roles: [...setup.roles] },
  );
  assert.equal(g.mode, "landlord");
  assert.equal(g.turn, "p0");
  assert.equal(player(g, "p0").hp, 5);
  assert.equal(player(g, "p0").maxHp, 5);
  assert.equal(player(g, "p1").maxHp, 3);
  assert.equal(player(g, "p2").maxHp, 4);
  // The first landlord turn has already prepared (+1) and drawn its normal two.
  assert.deepEqual(
    g.players.map((p) => p.hand.length),
    [7, 4, 4],
  );
  for (const seat of seats) {
    const v = project(g, seat.id);
    assert.deepEqual(
      v.players.map((p) => p.role),
      [...setup.roles],
    );
    assert.ok(v.players.every((p) => p.id === seat.id || p.hand === null));
    assert.ok(!("deck" in v));
  }
  assertConservation(g);
});

test("Bahu adds a preparation card on every landlord turn without changing farmer draws", () => {
  let g = fixture();
  g = act(g, "p0", { type: "end" });
  assert.equal(player(g, "p1").hand.length, 2);
  g = act(g, "p1", { type: "end" });
  assert.equal(player(g, "p2").hand.length, 2);
  g = act(g, "p2", { type: "end" });
  assert.equal(g.turn, "p0");
  assert.equal(player(g, "p0").hand.length, 3);
});

test("the landlord can use two Slashes and the third fails atomically", () => {
  let g = fixture();
  const cards = [give(g, "p0", "slash"), give(g, "p0", "slash"), give(g, "p0", "slash")];
  for (const card of cards.slice(0, 2)) {
    g = act(g, "p0", { type: "play", card, targets: ["p1"] });
    g = act(g, "p1", { type: "pass" });
  }
  assert.equal(g.slashUsed, 2);
  assert.equal(player(g, "p1").hp, 2);
  const before = structuredClone(g);
  assert.throws(() => act(g, "p0", { type: "play", card: cards[2], targets: ["p1"] }));
  assert.deepEqual(g, before);
});

test("farmers retain one Slash per turn and Crossbow still permits unlimited landlord Slashes", () => {
  let g = fixture();
  g.turn = "p1";
  const a = give(g, "p1", "slash"),
    b = give(g, "p1", "slash");
  g = act(g, "p1", { type: "play", card: a, targets: ["p0"] });
  g = act(g, "p0", { type: "pass" });
  assert.throws(() => act(g, "p1", { type: "play", card: b, targets: ["p0"] }));
  g = fixture();
  equip(g, "p0", "crossbow", "weapon");
  const cards = [give(g, "p0", "slash"), give(g, "p0", "slash"), give(g, "p0", "slash")];
  for (const card of cards) {
    g = act(g, "p0", { type: "play", card, targets: ["p1"] });
    g = act(g, "p1", { type: "pass" });
  }
  assert.equal(g.slashUsed, 3);
  assert.equal(player(g, "p1").hp, 1);
});

test("Feiyang can pay hand and equipment to remove one judgment, preserving the other", () => {
  const x = feiyang();
  const g = act(x.g, "p0", { type: "feiyang", cards: [x.fee, x.weapon], card: x.remove });
  assert.ok(g.discard.includes(x.fee));
  assert.ok(g.discard.includes(x.weapon));
  assert.ok(g.discard.includes(x.remove));
  assert.ok(!g.discard.includes(x.keep));
  assert.ok(player(g, "p0").judging.includes(x.keep) || g.processing.includes(x.keep));
  assert.equal(player(g, "p0").equipment.weapon, undefined);
});

test("Feiyang rejects duplicate, foreign and judgment costs or a foreign removal atomically", () => {
  const x = feiyang(),
    foreign = give(x.g, "p1", "jink"),
    foreignJudgment = putJudgment(x.g, "p1", "indulgence"),
    bad = [
      { type: "feiyang" as const, cards: [x.fee, x.fee], card: x.remove },
      { type: "feiyang" as const, cards: [x.fee, foreign], card: x.remove },
      { type: "feiyang" as const, cards: [x.fee, x.keep], card: x.remove },
      { type: "feiyang" as const, cards: [x.fee, x.weapon], card: foreignJudgment },
    ];
  const before = structuredClone(x.g);
  for (const action of bad) {
    assert.throws(() => act(x.g, "p0", action));
    assert.deepEqual(x.g, before);
  }
  assert.throws(() => act(x.g, "p1", bad[0]));
});

test("passing Feiyang preserves fees and proceeds to the real delayed trick", () => {
  const x = feiyang(),
    g = act(x.g, "p0", { type: "pass" });
  assert.notEqual(g.pending?.kind, "feiyang");
  assert.ok(player(g, "p0").hand.includes(x.fee));
  assert.equal(player(g, "p0").equipment.weapon, x.weapon);
  assert.ok(!g.discard.includes(x.remove));
  assert.ok(!g.discard.includes(x.keep));
  assert.equal(g.pending?.kind, "nullify");
});

test("a farmer death opens Gongku and grants no identity-mode three-card kill reward", () => {
  let g = fixture();
  const unused = give(g, "p0", "jink");
  g = killFarmer(g);
  assert.equal(player(g, "p1").alive, false);
  assert.equal(g.status, "active");
  assert.equal(g.pending?.kind, "gongku");
  assert.equal(g.pending?.actor, "p2");
  assert.deepEqual(player(g, "p0").hand, [unused]);
  const view = project(g, "p0");
  assert.ok(view.players.every((p) => p.id === "p0" || p.hand === null));
});

test("Gongku heals the survivor by one and cannot be invoked again", () => {
  let g = killFarmer();
  g = act(g, "p2", { type: "mode-choice", choice: "heal" });
  assert.equal(player(g, "p2").hp, 3);
  assert.equal(player(g, "p2").hand.length, 0);
  const before = structuredClone(g);
  assert.throws(() => act(g, "p2", { type: "mode-choice", choice: "heal" }));
  assert.deepEqual(g, before);
});

test("Gongku draws two without healing, with request retries applying only once", () => {
  const g = killFarmer(),
    action: Action = { type: "mode-choice", choice: "draw" },
    env = { revision: g.revision, requestId: "landlord-gongku-retry" },
    next = applyAction(g, "p2", action, env, fixed);
  assert.equal(player(next, "p2").hand.length, 2);
  assert.equal(player(next, "p2").hp, 2);
  assert.equal(applyAction(next, "p2", action, env, fixed), next);
  assertConservation(next);
});

test("Gongku can be declined and a teammate-caused death still offers the survivor the choice", () => {
  let g = killFarmer(fixture(), "p2");
  assert.equal(g.pending?.kind, "gongku");
  assert.equal(g.pending?.actor, "p2");
  g = act(g, "p2", { type: "pass" });
  assert.equal(player(g, "p2").hp, 2);
  assert.equal(player(g, "p2").hand.length, 0);
  assert.equal(g.pending, null);
});

test("the final farmer death ends the game without a Gongku window", () => {
  let g = fixture();
  player(g, "p1").alive = false;
  player(g, "p2").hp = 1;
  const slash = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p2"] });
  g = act(g, "p2", { type: "pass" });
  g = rescuePass(g);
  assert.equal(g.status, "finished");
  assert.equal(g.winner, "landlord");
  assert.equal(g.pending, null);
});

test("farmers win together when the landlord dies, including an already-dead teammate", () => {
  let g = fixture();
  player(g, "p1").alive = false;
  player(g, "p0").hp = 1;
  g.turn = "p2";
  const slash = give(g, "p2", "slash");
  g = act(g, "p2", { type: "play", card: slash, targets: ["p0"] });
  g = act(g, "p0", { type: "pass" });
  g = rescuePass(g);
  assert.equal(g.status, "finished");
  assert.equal(g.winner, "farmers");
  assert.equal(g.pending, null);
  assert.deepEqual(
    project(g, "p1").players.map((p) => p.role),
    [...setup.roles],
  );
});

test("a landlord Liu Bei has Rende but cannot invoke the identity lord-aid skill", () => {
  const g = fixture();
  player(g, "p0").general = "liubei";
  player(g, "p1").general = "guanyu";
  give(g, "p1", "slash");
  assert.throws(() => act(g, "p0", { type: "lord-aid", targets: ["p2"] }));
  const gift = give(g, "p0", "jink");
  const next = act(g, "p0", { type: "skill", skill: "rende", cards: [gift], target: "p2" });
  assert.ok(player(next, "p2").hand.includes(gift));
});

test("Sun Quan landlord gains only one HP from a Wu farmer Peach without identity Jiuyuan", () => {
  let g = fixture();
  player(g, "p0").general = "sunquan";
  player(g, "p1").general = "ganning";
  player(g, "p2").general = "lvmeng";
  g.turn = "p1";
  const peach = give(g, "p2", "peach"),
    slash = give(g, "p1", "slash");
  // Start from one HP so the normal damage path opens its genuine rescue window.
  player(g, "p0").hp = 1;
  g = act(g, "p1", { type: "play", card: slash, targets: ["p0"] });
  g = act(g, "p0", { type: "pass" });
  while (g.pending?.kind === "rescue" && g.pending.actor !== "p2")
    g = act(g, g.pending.actor, { type: "pass" });
  assert.equal(g.pending?.kind, "rescue");
  assert.equal(g.pending?.actor, "p2");
  g = act(g, "p2", { type: "respond", card: peach });
  assert.equal(player(g, "p0").hp, 1);
});

test("timeouts conservatively decline Feiyang and Gongku instead of spending cards or choosing healing", () => {
  const x = feiyang(),
    afterFeiyang = applyTimeout(x.g, "landlord-feiyang-timeout", fixed);
  assert.notEqual(afterFeiyang.pending?.kind, "feiyang");
  assert.ok(player(afterFeiyang, "p0").hand.includes(x.fee));
  assert.equal(player(afterFeiyang, "p0").equipment.weapon, x.weapon);
  assertConservation(afterFeiyang);
  const g = killFarmer(),
    afterGongku = applyTimeout(g, "landlord-gongku-timeout", fixed);
  assert.equal(player(afterGongku, "p2").hp, 2);
  assert.equal(player(afterGongku, "p2").hand.length, 0);
  assert.notEqual(afterGongku.pending?.kind, "gongku");
  assertConservation(afterGongku);
});

test("Feiyang controls keep two local materials separate from the chosen judgment", () => {
  const x = feiyang(),
    v = project(x.g, "p0"),
    r = request(v, "p0");
  assert.equal(r.kind, "discard");
  assert.equal(r.cardZone, "materials");
  assert.equal(r.selection, "multiple");
  assert.equal(r.requiredCards, 2);
  assert.equal(r.maxCards, 2);
  assert.ok(r.passLabel);
  assert.equal(cardState(v, "p0", "normal", x.fee).selectable, true);
  assert.equal(cardState(v, "p0", "normal", x.weapon, [x.fee]).selectable, true);
  assert.equal(cardState(v, "p0", "normal", x.remove).selectable, false);
  assert.deepEqual(nextCards(v, "p0", "normal", [x.fee], x.weapon), [x.fee, x.weapon]);
  const controls = selection(v, "p0", "normal", [x.fee, x.weapon], []);
  assert.equal(controls.materials, true);
  assert.equal(controls.valid, true);
  assert.equal(controls.maxTargets, 0);
  assert.equal(selection(v, "p0", "normal", [x.fee, x.fee], []).valid, false);
  assert.equal(selection(v, "p0", "normal", [x.fee, x.remove], []).valid, false);
});

test("Gongku offers explicit benefit buttons without asking for a hand card", () => {
  const g = killFarmer(),
    r = request(project(g, "p2"), "p2");
  assert.equal(r.kind, "choose");
  assert.equal(r.cardZone, "none");
  assert.equal(r.selection, "none");
  assert.match(r.instruction, /回复一点体力或摸两张牌/);
  assert.ok(r.passLabel);
});

test("landlord hand hints and validity allow a second Slash and suppress identity Jijiang", () => {
  const g = fixture();
  player(g, "p0").general = "liubei";
  g.slashUsed = 1;
  const slash = give(g, "p0", "slash"),
    v = project(g, "p0");
  assert.equal(cardState(v, "p0", "normal", slash).selectable, true);
  assert.equal(selection(v, "p0", "normal", [slash], ["p1"]).valid, true);
  assert.ok(!availableModes(v, "p0").some(([mode]) => mode === "jijiang"));
  assert.equal(selection(v, "p0", "jijiang", [], ["p1"]).valid, false);
  g.slashUsed = 2;
  const exhausted = project(g, "p0");
  assert.equal(cardState(exhausted, "p0", "normal", slash).selectable, false);
  assert.equal(selection(exhausted, "p0", "normal", [slash], ["p1"]).valid, false);
});
