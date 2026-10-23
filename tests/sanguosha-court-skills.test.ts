import test from "node:test";
import assert from "node:assert/strict";
import {
  applyAction,
  assertConservation,
  createGame,
  project,
  type Game,
} from "../lib/sanguosha/engine";
import { ENABLED_GENERALS } from "../lib/sanguosha/skills";
import {
  act,
  equip,
  fixture,
  give,
  nullPass,
  rescuePass,
  seats,
} from "./sanguosha-fixtures";
const me = (g: Game, id = "p0") => g.players.find((p) => p.id === id)!;
function yueying() {
  const g = fixture();
  me(g).general = "huangyueying";
  me(g).sex = "female";
  return g;
}
function beforeYueyingResponse(g: Game) {
  while (g.pending?.kind === "nullify" && g.pending.actor !== "p0")
    g = act(g, g.pending.actor, { type: "pass" });
  return g;
}
function zhouyu() {
  const g = fixture();
  me(g).general = "zhouyu";
  me(g).sex = "male";
  return g;
}
function nextDraw() {
  let g = zhouyu();
  me(g).general = null;
  me(g, "p1").general = "zhouyu";
  return act(g, "p0", { type: "end" });
}

test("court generals have classic HP and fixed sex, ignoring setup overrides", () => {
  for (const general of ["huangyueying", "zhouyu"] as const) {
    const g = createGame(
      seats.map((p, i) => ({
        ...p,
        ...(i === 0 ? { general, sex: "male" as const } : {}),
      })),
      true,
      () => 0,
    );
    const p = me(g);
    assert.equal(p.maxHp, p.role === "lord" ? 4 : 3);
    assert.equal(p.sex, general === "huangyueying" ? "female" : "male");
  }
  assert(ENABLED_GENERALS.includes("huangyueying"));
  assert(ENABLED_GENERALS.includes("zhouyu"));
});
test("Jizhi is optional and draws before the trick resolves", () => {
  let g = yueying();
  const id = give(g, "p0", "ex_nihilo"),
    first = g.deck[0];
  g = act(g, "p0", { type: "play", card: id });
  assert.equal(g.pending?.kind, "jizhi");
  assert.equal(me(g).hand.length, 0);
  assert.throws(() => act(g, "p1", { type: "invoke" }));
  g = act(g, "p0", { type: "invoke" });
  assert.deepEqual(me(g).hand, [first]);
  assert.equal(g.pending?.kind, "nullify");
  g = nullPass(g);
  assert.equal(me(g).hand.length, 3);
  assert.equal(g.pending, null);
  assertConservation(g);
});
test("passing Jizhi continues the original trick without extra cards", () => {
  let g = yueying();
  const id = give(g, "p0", "ex_nihilo");
  g = act(g, "p0", { type: "play", card: id });
  g = nullPass(act(g, "p0", { type: "pass" }));
  assert.equal(me(g).hand.length, 2);
  assert(g.discard.includes(id));
});
test("Jizhi occurs before Amazing Grace reveals its market", () => {
  let g = yueying();
  const id = give(g, "p0", "amazing_grace"),
    [first, second] = g.deck;
  g = act(g, "p0", { type: "play", card: id });
  assert.deepEqual(g.market, []);
  assert.equal(g.deck[0], first);
  g = act(g, "p0", { type: "invoke" });
  assert.equal(me(g).hand[0], first);
  assert.equal(g.market[0], second);
  assert.equal(g.market.length, 5);
  assertConservation(g);
});
test("Jizhi does not trigger on delayed tricks, basics, equipment or skill actions", () => {
  for (const name of ["indulgence", "lightning", "slash", "crossbow"]) {
    let g = yueying();
    const id = give(g, "p0", name);
    g = act(g, "p0", {
      type: "play",
      card: id,
      ...(["indulgence", "slash"].includes(name) ? { targets: ["p1"] } : {}),
    });
    assert.notEqual(g.pending?.kind, "jizhi", name);
  }
  let g = zhouyu();
  give(g, "p0", "slash");
  g = act(g, "p0", { type: "skill", skill: "fanjian", target: "p1" });
  assert.equal(g.pending?.kind, "fanjian");
});
test("using Nullification offers Jizhi and privately preserves the counter chain", () => {
  let g = yueying();
  g.turn = "p1";
  const n = give(g, "p0", "nullification"),
    trick = give(g, "p1", "ex_nihilo");
  g = beforeYueyingResponse(act(g, "p1", { type: "play", card: trick }));
  g = act(g, "p0", { type: "respond", card: n });
  assert.equal(g.pending?.kind, "jizhi");
  const v = project(g, "p1");
  assert.equal(v.pending?.kind, "jizhi");
  assert(!("resume" in v.pending!));
  assert(!JSON.stringify(v.pending).includes("effect"));
  g = act(JSON.parse(JSON.stringify(g)), "p0", { type: "invoke" });
  assert.equal(g.pending?.kind, "nullify");
  assert.equal(g.pending?.kind === "nullify" && g.pending.canceled, true);
  g = nullPass(g);
  assert.equal(me(g, "p1").hand.length, 0);
  assert.equal(me(g).hand.length, 1);
  assertConservation(g);
});
test("Jizhi on counter-Nullification grants a second optional opportunity", () => {
  let g = yueying();
  g.turn = "p1";
  const n1 = give(g, "p0", "nullification"),
    n2 = give(g, "p0", "nullification"),
    trick = give(g, "p1", "ex_nihilo");
  g = beforeYueyingResponse(act(g, "p1", { type: "play", card: trick }));
  g = act(g, "p0", { type: "respond", card: n1 });
  g = beforeYueyingResponse(act(g, "p0", { type: "pass" }));
  g = act(g, "p0", { type: "respond", card: n2 });
  assert.equal(g.pending?.kind, "jizhi");
  g = act(g, "p0", { type: "pass" });
  g = nullPass(g);
  assert.equal(me(g, "p1").hand.length, 2);
  assert.equal(me(g).hand.length, 0);
});
test("Qicai ignores Snatch distance, including horses, but not Slash range", () => {
  let g = yueying();
  equip(g, "p2", "dilu", "defensive");
  give(g, "p2", "jink");
  const id = give(g, "p0", "snatch");
  g = act(g, "p0", { type: "play", card: id, targets: ["p2"] });
  g = act(g, "p0", { type: "pass" });
  g = nullPass(g);
  assert.equal(g.pending?.kind, "choose");
  const other = yueying(),
    slash = give(other, "p0", "slash");
  assert.throws(() =>
    act(other, "p0", { type: "play", card: slash, targets: ["p2"] }),
  );
});
test("fixed female metadata triggers Double Sword against Huang Yueying", () => {
  let g = yueying();
  g.turn = "p1";
  me(g, "p1").sex = "male";
  equip(g, "p1", "double_sword", "weapon");
  const id = give(g, "p1", "slash");
  g = act(g, "p1", { type: "play", card: id, targets: ["p0"] });
  assert.equal(g.pending?.kind, "weapon");
  assert.equal(
    g.pending?.kind === "weapon" && g.pending.weapon,
    "double_sword",
  );
});
test("Yingzi can draw three or be declined for the normal two", () => {
  for (const invoke of [true, false]) {
    let g = nextDraw();
    assert.equal(g.pending?.kind, "drawSkill");
    assert.equal(g.pending?.kind === "drawSkill" && g.pending.skill, "yingzi");
    g = act(g, "p1", { type: invoke ? "invoke" : "pass" });
    assert.equal(me(g, "p1").hand.length, invoke ? 3 : 2);
    assert.equal(g.turn, "p1");
    assert.equal(g.phase, "play");
    assert.throws(() => act(g, "p1", { type: "invoke" }));
  }
});
test("Fanjian reserves no card before the target chooses and hides the source hand", () => {
  let g = zhouyu();
  const id = give(g, "p0", "slash");
  give(g, "p0", "jink");
  const before = [...me(g).hand];
  g = act(g, "p0", { type: "skill", skill: "fanjian", target: "p1" });
  assert.deepEqual(me(g).hand, before);
  assert.deepEqual(g.pending, { kind: "fanjian", actor: "p1", source: "p0" });
  const v = project(g, "p2");
  assert.equal(v.players.find((p) => p.id === "p0")!.hand, null);
  assert(!JSON.stringify(v.pending).includes(id));
  assert(!g.events.at(-1)!.includes(id));
  assert.throws(() => act(g, "p0", { type: "suit", suit: "spade" }));
  assert.throws(() => act(g, "p1", { type: "pass" }));
  assert.throws(() => act(g, "p1", { type: "suit", suit: "none" as "spade" }));
});
test("matching Fanjian reveals then transfers the random card without damage", () => {
  let g = zhouyu();
  const id = give(g, "p0", "slash"),
    other = give(g, "p0", "jink");
  g = act(g, "p0", { type: "skill", skill: "fanjian", target: "p1" });
  g = act(g, "p1", { type: "suit", suit: g.cards[id].suit });
  assert.deepEqual(me(g).hand, [other]);
  assert.deepEqual(me(g, "p1").hand, [id]);
  assert.equal(me(g, "p1").hp, 4);
  assert.equal(g.pending, null);
  assert(g.events.some((e) => e.includes("展示")));
  assertConservation(g);
});
test("mismatching Fanjian deals damage once and never receives Luoyi bonus", () => {
  let g = zhouyu();
  g.luoyi = true;
  const id = give(g, "p0", "slash");
  g = act(g, "p0", { type: "skill", skill: "fanjian", target: "p1" });
  const suit = g.cards[id].suit === "spade" ? "heart" : "spade";
  g = act(g, "p1", { type: "suit", suit });
  assert.equal(me(g, "p1").hp, 3);
  assert(me(g, "p1").hand.includes(id));
  assert(g.skillUses.includes("fanjian"));
  give(g, "p0", "jink");
  assert.throws(() =>
    act(g, "p0", { type: "skill", skill: "fanjian", target: "p2" }),
  );
});
test("Fanjian revealed Peach cannot save the target before acquisition", () => {
  let g = zhouyu();
  me(g, "p1").hp = 1;
  const peach = give(g, "p0", "peach");
  g = act(g, "p0", { type: "skill", skill: "fanjian", target: "p1" });
  g = act(g, "p1", { type: "suit", suit: "spade" });
  assert.equal(g.pending?.kind, "rescue");
  assert(me(g).hand.includes(peach));
  assert(!me(g, "p1").hand.includes(peach));
  g = act(g, "p0", { type: "pass" });
  assert.throws(() => act(g, "p1", { type: "respond", card: peach }));
  g = rescuePass(g);
  assert.equal(me(g, "p1").alive, false);
  assert(me(g).hand.includes(peach));
  assertConservation(g);
});
test("Fanjian acquisition follows rescue and survives serialized continuation", () => {
  let g = zhouyu();
  me(g, "p1").hp = 1;
  const shown = give(g, "p0", "peach"),
    rescue = give(g, "p2", "peach");
  g = act(g, "p0", { type: "skill", skill: "fanjian", target: "p1" });
  g = act(g, "p1", { type: "suit", suit: "spade" });
  g = act(g, "p0", { type: "pass" });
  g = act(g, "p1", { type: "pass" });
  g = act(JSON.parse(JSON.stringify(g)), "p2", {
    type: "respond",
    card: rescue,
  });
  assert.equal(me(g, "p1").hp, 1);
  assert(me(g, "p1").hand.includes(shown));
  assert(!g.processing.includes(shown));
  assertConservation(g);
});
test("Fanjian shown card is acquired even if Ganglie kills Zhou Yu first", () => {
  let g = zhouyu();
  me(g).hp = 1;
  me(g).role = "loyalist";
  me(g, "p2").role = "lord";
  me(g, "p1").general = "xiahoudun";
  const shown = give(g, "p0", "peach");
  const index = g.deck.findIndex((id) => g.cards[id].suit !== "heart");
  g.deck.unshift(g.deck.splice(index, 1)[0]);
  g = act(g, "p0", { type: "skill", skill: "fanjian", target: "p1" });
  g = act(g, "p1", { type: "suit", suit: "spade" });
  assert.equal(g.pending?.kind, "ganglie");
  assert(!me(g, "p1").hand.includes(shown));
  g = act(g, "p1", { type: "invoke" });
  assert.equal(g.pending?.kind, "ganglieCost");
  g = act(g, "p0", { type: "pass" });
  g = rescuePass(g);
  assert.equal(me(g).alive, false);
  assert(me(g, "p1").hand.includes(shown));
  assertConservation(g);
});
test("Fanjian death receives ordinary rewards and respects victory", () => {
  let g = zhouyu();
  me(g, "p1").hp = 1;
  give(g, "p0", "peach");
  g = act(g, "p0", { type: "skill", skill: "fanjian", target: "p1" });
  g = act(g, "p1", { type: "suit", suit: "spade" });
  g = rescuePass(g);
  assert.equal(me(g, "p1").alive, false);
  assert.equal(me(g).hand.length, 4);
  assert.equal(g.status, "active");
  assertConservation(g);
});
test("Fanjian validates ownership, hand, target and phase without mutation", () => {
  for (const setup of ["empty", "self", "dead", "foreign", "phase"] as const) {
    const g = zhouyu();
    if (setup !== "empty") give(g, "p0", "slash");
    if (setup === "dead") me(g, "p1").alive = false;
    if (setup === "foreign") me(g).general = null;
    if (setup === "phase") g.phase = "discard";
    const before = structuredClone(g);
    assert.throws(() =>
      act(g, "p0", {
        type: "skill",
        skill: "fanjian",
        target: setup === "self" ? "p0" : "p1",
      }),
    );
    assert.deepEqual(g, before);
  }
});
test("Fanjian pending serializes and duplicate suit retries transfer only once", () => {
  let g = zhouyu();
  const id = give(g, "p0", "slash");
  g = act(g, "p0", { type: "skill", skill: "fanjian", target: "p1" });
  g = JSON.parse(JSON.stringify(g));
  const envelope = { revision: g.revision, requestId: "fanjian-duplicate-001" },
    action = { type: "suit" as const, suit: g.cards[id].suit };
  g = applyAction(g, "p1", action, envelope, () => 0);
  const again = applyAction(g, "p1", action, envelope, () => 0);
  assert.equal(again, g);
  assert.deepEqual(me(g, "p1").hand, [id]);
});
test("Fanjian once-per-turn allowance resets at Zhou Yu's next begin", () => {
  let g = zhouyu();
  const id = give(g, "p0", "slash");
  g = act(g, "p0", { type: "skill", skill: "fanjian", target: "p1" });
  g = act(g, "p1", { type: "suit", suit: g.cards[id].suit });
  g.phase = "resolving";
  g.tasks = [{ kind: "begin", player: "p0" }];
  g.pending = { kind: "keji", actor: "p0" };
  g = act(g, "p0", { type: "pass" });
  assert.equal(g.pending?.kind, "drawSkill");
  g = act(g, "p0", { type: "pass" });
  assert.deepEqual(g.skillUses, []);
  assert.doesNotThrow(() =>
    act(g, "p0", { type: "skill", skill: "fanjian", target: "p1" }),
  );
});

test("Jizhi cannot reshuffle and draw its still-resolving Nullification", () => {
  let g = yueying();
  g.turn = "p1";
  const n = give(g, "p0", "nullification"),
    trick = give(g, "p1", "ex_nihilo");
  me(g, "p2").hand.push(...g.deck);
  g.deck = [];
  g = beforeYueyingResponse(act(g, "p1", { type: "play", card: trick }));
  g = act(g, "p0", { type: "respond", card: n });
  assert(g.processing.includes(n));
  assert(!g.discard.includes(n));
  assert(!("finishCard" in project(g, "p2").pending!));
  g = act(g, "p0", { type: "invoke" });
  assert.equal(me(g).hand.length, 0);
  assert(!g.processing.includes(n));
  assert(g.discard.includes(n));
  g = nullPass(g);
  assertConservation(g);
});
test("declining Jizhi finishes its Nullification before countering resumes", () => {
  let g = yueying();
  g.turn = "p1";
  const n = give(g, "p0", "nullification"),
    trick = give(g, "p1", "ex_nihilo");
  g = beforeYueyingResponse(act(g, "p1", { type: "play", card: trick }));
  g = act(g, "p0", { type: "respond", card: n });
  assert(g.processing.includes(n));
  g = act(g, "p0", { type: "pass" });
  assert(g.discard.includes(n));
  assert.equal(g.pending?.kind, "nullify");
  assertConservation(g);
});

test("Zhou Yu can use the shown Fanjian Peach to rescue, then the target obtains it", () => {
  let g = zhouyu();
  me(g, "p1").hp = 1;
  const shown = give(g, "p0", "peach");
  g = act(g, "p0", { type: "skill", skill: "fanjian", target: "p1" });
  g = act(g, "p1", { type: "suit", suit: "spade" });
  assert.equal(g.pending?.kind, "rescue");
  assert(me(g).hand.includes(shown));
  g = act(g, "p0", { type: "respond", card: shown });
  assert.equal(me(g, "p1").hp, 1);
  assert(me(g, "p1").hand.includes(shown));
  assert(!me(g).hand.includes(shown));
  assert(!g.discard.includes(shown));
  assertConservation(g);
});
test("Zhou Yu can pay Ganglie with the shown card, then Fanjian retrieves it", () => {
  let g = zhouyu();
  me(g, "p1").general = "xiahoudun";
  const shown = give(g, "p0", "peach"),
    extra = give(g, "p0", "jink");
  const i = g.deck.findIndex((id) => g.cards[id].suit !== "heart");
  g.deck.unshift(g.deck.splice(i, 1)[0]);
  g = act(g, "p0", { type: "skill", skill: "fanjian", target: "p1" });
  g = act(g, "p1", { type: "suit", suit: "spade" });
  assert.equal(g.pending?.kind, "ganglie");
  g = act(g, "p1", { type: "invoke" });
  assert.equal(g.pending?.kind, "ganglieCost");
  assert(me(g).hand.includes(shown));
  g = act(g, "p0", { type: "discard", cards: [shown, extra] });
  assert.equal(me(g).hp, 5);
  assert(me(g, "p1").hand.includes(shown));
  assert(g.discard.includes(extra));
  assert(!g.discard.includes(shown));
  assertConservation(g);
});
