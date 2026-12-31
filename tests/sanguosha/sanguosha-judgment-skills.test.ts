import test from "node:test";
import assert from "node:assert/strict";
import {
  applyAction,
  assertConservation,
  createGame,
  project,
  type Game,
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

function as(g: Game, i: number, general: "simayi" | "guojia" | "zhenji") {
  g.players[i].general = general;
  g.players[i].sex = general === "zhenji" ? "female" : "male";
  g.players[i].hp = g.players[i].maxHp = 3;
  return g;
}
function hit(g: Game, target = "p1") {
  const c = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: c, targets: [target] });
  return act(g, target, { type: "pass" });
}
function distribute(g: Game, to = "p1") {
  assert.equal(g.pending?.kind, "yijiGive");
  while (g.pending?.kind === "yijiGive")
    g = act(g, g.pending.actor, { type: "give", card: g.pending.cards[0], target: to });
  return g;
}

test("judgment generals use classic HP and fixed gender", () => {
  for (const general of ["simayi", "guojia", "zhenji"] as const) {
    const g = createGame(
      seats.map((p, i) => ({ ...p, ...(i === 0 ? { general } : {}) })),
      true,
      () => 0,
    );
    const p = g.players.find((p) => p.id === "p0")!;
    assert.equal(p.maxHp, p.role === "lord" ? 4 : 3);
    assert.equal(p.sex, general === "zhenji" ? "female" : "male");
  }
});

for (const reason of ["lightning", "indulgence", "armor", "tieji", "ganglie", "luoshen"] as const) {
  test(`Guicai replaces the effective ${reason} judgment once, without consuming equipment`, () => {
    let g = as(fixture(), 2, "simayi");
    const replacement = give(g, "p2", "slash", (c) =>
      reason === "lightning"
        ? c.suit === "spade" && c.rank >= 2 && c.rank <= 9
        : reason === "luoshen"
          ? c.suit === "club"
          : c.suit === "heart",
    );
    const equipment = equip(g, "p2", "crossbow", "weapon");
    if (reason === "lightning" || reason === "indulgence") {
      putJudgment(g, "p1", reason);
      g = nullPass(act(g, "p0", { type: "end" }));
    } else if (reason === "luoshen") {
      as(g, 1, "zhenji");
      g = act(g, "p0", { type: "end" });
      g = act(g, "p1", { type: "invoke" });
    } else if (reason === "tieji") {
      g.players[0].general = "machao";
      const slash = give(g, "p0", "slash");
      g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
      g = act(g, "p0", { type: "invoke" });
    } else if (reason === "ganglie") {
      g.players[1].general = "xiahoudun";
      g = act(hit(g), "p1", { type: "invoke" });
    } else {
      equip(g, "p1", "eight_diagram", "armor");
      const slash = give(g, "p0", "slash");
      g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
      g = act(g, "p1", { type: "armor" });
    }
    assert.equal(g.pending?.kind, "guicai");
    const before = structuredClone(g),
      prompt = project(g, "p0").pending!;
    assert.equal(prompt.reason, reason);
    assert(!("judgment" in prompt));
    assert(!("continuation" in prompt));
    assert.throws(() => act(g, "p2", { type: "respond", card: equipment }));
    assert.throws(() => act(g, "p0", { type: "pass" }));
    assert.deepEqual(g, before);
    const original = g.pending!.kind === "guicai" ? g.pending.judgment.card : "";
    g = act(JSON.parse(JSON.stringify(g)), "p2", { type: "respond", card: replacement });
    assert(g.discard.includes(original));
    assert.equal(g.players[2].equipment.weapon, equipment);
    assert(!g.players[2].hand.includes(replacement));
    assert.notEqual(g.pending?.kind, "guicai");
    if (reason === "lightning") assert.equal(g.players[1].hp, 1);
    if (reason === "indulgence") assert.equal(g.phase, "play");
    if (reason === "armor") assert.equal(g.players[1].hp, 4);
    if (reason === "tieji") assert.equal(g.players[1].hp, 3);
    if (reason === "ganglie") assert.equal(g.players[0].hp, 5);
    if (reason === "luoshen") {
      assert(g.players[1].hand.includes(replacement));
      assert.equal(g.pending?.kind, "luoshen");
    }
    assertConservation(g);
  });
}

test("Guicai pass/retry consumes one revealed card and keeps the saved continuation private", () => {
  let g = as(fixture(), 2, "simayi");
  give(g, "p2", "jink");
  equip(g, "p1", "eight_diagram", "armor");
  const slash = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  top(g, (c) => c.suit === "heart");
  g = act(g, "p1", { type: "armor" });
  const remaining = g.deck.length;
  const envelope = { revision: g.revision, requestId: "judgment-guicai-pass-retry" };
  g = applyAction(g, "p2", { type: "pass" }, envelope, () => 0);
  const again = applyAction(g, "p2", { type: "pass" }, envelope, () => 0);
  assert.deepEqual(again, g);
  assert.equal(g.deck.length, remaining);
  assert.equal(g.pending, null);
});

test("Tiandu obtains only the final retrial card before resolving Eight Diagram", () => {
  let g = as(as(fixture(), 1, "guojia"), 2, "simayi");
  equip(g, "p1", "eight_diagram", "armor");
  const replacement = give(g, "p2", "peach"),
    slash = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  top(g, (c) => c.suit === "club");
  g = act(g, "p1", { type: "armor" });
  const original = project(g, "p2").pending!.card!.id;
  g = act(g, "p2", { type: "respond", card: replacement });
  assert.equal(g.pending?.kind, "tiandu");
  assert(g.processing.includes(replacement));
  assert.equal(g.players[1].hand.length, 0);
  const env = { revision: g.revision, requestId: "tiandu-once-retry" };
  g = applyAction(JSON.parse(JSON.stringify(g)), "p1", { type: "invoke" }, env, () => 0);
  assert.deepEqual(
    applyAction(g, "p1", { type: "invoke" }, env, () => 0),
    g,
  );
  assert(g.players[1].hand.includes(replacement));
  assert(!g.players[1].hand.includes(original));
  assert(g.discard.includes(original));
  assert.equal(g.pending, null);
  assertConservation(g);
});

test("Tiandu Jink can supply the second Wushuang response", () => {
  let g = as(fixture(), 1, "guojia");
  g.players[0].general = "lvbu";
  equip(g, "p1", "eight_diagram", "armor");
  const slash = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  const jink = top(g, (c) => c.name === "jink");
  g = act(g, "p1", { type: "armor" });
  g = act(g, "p1", { type: "invoke" });
  assert.equal(g.pending?.kind, "respond");
  assert.equal(g.pending?.kind === "respond" && g.pending.remaining, 1);
  g = act(g, "p1", { type: "respond", card: jink });
  assert.equal(g.players[1].hp, 3);
  assert.equal(g.pending, null);
});

test("Tiandu Peach is available for self-rescue after Axe damage", () => {
  let g = as(fixture(), 1, "guojia");
  g.players[1].hp = 1;
  equip(g, "p1", "eight_diagram", "armor");
  equip(g, "p0", "axe", "weapon");
  const costs = [give(g, "p0", "jink"), give(g, "p0", "jink")];
  const slash = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  const peach = top(g, (c) => c.name === "peach");
  g = act(g, "p1", { type: "armor" });
  g = act(g, "p1", { type: "invoke" });
  assert.equal(g.pending?.kind, "weapon");
  g = act(g, "p0", { type: "discard", cards: costs });
  g = act(g, "p0", { type: "pass" });
  g = act(g, "p1", { type: "respond", card: peach });
  assert.equal(g.players[1].hp, 1);
  assert.equal(g.pending?.kind, "yiji");
  assertConservation(g);
});

test("Tiandu may decline a delayed judgment card without changing its result", () => {
  let g = as(fixture(), 1, "guojia");
  putJudgment(g, "p1", "indulgence");
  g = act(g, "p0", { type: "end" });
  top(g, (c) => c.suit === "club");
  g = nullPass(g);
  const judged = project(g, "p1").pending!.card!.id;
  assert.equal(g.pending?.kind, "tiandu");
  g = act(g, "p1", { type: "pass" });
  assert(g.discard.includes(judged));
  assert.equal(g.turn, "p2");
});

test("Fankui is once per damage event, not point, and equipment is obtained into hand", () => {
  let g = as(fixture(), 1, "simayi");
  const equipment = equip(g, "p0", "crossbow", "weapon");
  g.luoyi = true;
  g = hit(g);
  assert.equal(g.players[1].hp, 1);
  assert.equal(g.pending?.kind, "fankui");
  g = act(g, "p1", { type: "invoke" });
  assert.throws(() => act(g, "p1", { type: "choose", zone: "judging", card: equipment }));
  g = act(g, "p1", { type: "choose", zone: "equipment", card: equipment });
  assert(g.players[1].hand.includes(equipment));
  assert.equal(g.players[0].equipment.weapon, undefined);
  assert.equal(g.pending, null);
});

test("Fankui can take a random hidden hand card without disclosing it to others", () => {
  let g = as(fixture(), 1, "simayi");
  const secret = give(g, "p0", "jink");
  g = hit(g);
  g = act(g, "p1", { type: "invoke" });
  assert.throws(() => act(g, "p1", { type: "choose", zone: "hand", card: secret }));
  g = act(g, "p1", { type: "choose", zone: "hand" });
  assert(g.players[1].hand.includes(secret));
  assert(!JSON.stringify(project(g, "p3")).includes(secret));
  assertConservation(g);
});

test("Fankui waits for rescue, skips death and cannot target a sourceless Lightning", () => {
  let g = as(fixture(), 1, "simayi");
  g.players[1].hp = 1;
  give(g, "p0", "jink");
  const peach = give(g, "p0", "peach");
  g = hit(g);
  assert.equal(g.pending?.kind, "rescue");
  g = act(g, "p0", { type: "respond", card: peach });
  assert.equal(g.pending?.kind, "fankui");
  g = act(g, "p1", { type: "pass" });
  g.players[1].hp = 1;
  g.slashUsed = 0;
  g = rescuePass(hit(g));
  assert.equal(g.players[1].alive, false);
  assert.notEqual(g.pending?.kind, "fankui");
  let lightning = as(fixture(), 1, "simayi");
  putJudgment(lightning, "p1", "lightning");
  lightning = act(lightning, "p0", { type: "end" });
  top(lightning, (c) => c.suit === "spade" && c.rank >= 2 && c.rank <= 9);
  lightning = rescuePass(nullPass(lightning));
  assert.notEqual(lightning.pending?.kind, "fankui");
});

test("Yiji handles each damage point independently and only distributes the two new cards", () => {
  let g = as(fixture(), 1, "guojia");
  const old = give(g, "p1", "jink");
  g.luoyi = true;
  g = hit(g);
  assert.equal(g.pending?.kind, "yiji");
  assert.equal(g.pending?.kind === "yiji" && g.pending.remaining, 2);
  g = act(g, "p1", { type: "invoke" });
  assert.equal(g.pending?.kind, "yijiGive");
  assert.throws(() => act(g, "p1", { type: "give", card: old, target: "p2" }));
  assert.throws(() => act(g, "p1", { type: "pass" }));
  const own = project(g, "p1").pending!,
    other = project(g, "p3").pending!;
  assert.equal(own.cards!.length, 2);
  assert.equal(other.cards, null);
  for (const c of own.cards!) {
    assert(!project(g, "p3").processing.some((p) => p.id === c.id));
    assert(!JSON.stringify(project(g, "p3")).includes(c.id));
  }
  g = distribute(JSON.parse(JSON.stringify(g)), "p2");
  assert.equal(g.players[2].hand.length, 2);
  assert.equal(g.pending?.kind === "yiji" && g.pending.remaining, 1);
  g = act(g, "p1", { type: "invoke" });
  g = distribute(g, "p1");
  assert.equal(g.players[1].hand.length, 3);
  assert.equal(g.pending, null);
  assertConservation(g);
});

test("Yiji decline skips only one opportunity, and dead victims do not trigger it", () => {
  let g = as(fixture(), 1, "guojia");
  g.luoyi = true;
  g = hit(g);
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.pending?.kind === "yiji" && g.pending.remaining, 1);
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.pending, null);
  g.players[1].hp = 1;
  g.slashUsed = 0;
  g = rescuePass(hit(g));
  assert.equal(g.players[1].alive, false);
  assert.notEqual(g.pending?.kind, "yiji");
});

test("Yiji immediately supplies a later AOE target's Jink", () => {
  let g = as(fixture(), 1, "guojia");
  const aoe = give(g, "p0", "archery_attack");
  g = nullPass(act(g, "p0", { type: "play", card: aoe }));
  g = act(g, "p1", { type: "pass" });
  const jink = top(g, (c) => c.name === "jink");
  g = act(g, "p1", { type: "invoke" });
  g = act(g, "p1", { type: "give", card: jink, target: "p2" });
  g = distribute(g, "p1");
  g = nullPass(g);
  assert.equal(g.pending?.actor, "p2");
  g = act(g, "p2", { type: "respond", card: jink });
  assert.equal(g.players[2].hp, 4);
});

test("Yiji gives are idempotent and reject dead recipients or another actor", () => {
  let g = as(fixture(), 1, "guojia");
  g = act(hit(g), "p1", { type: "invoke" });
  const id = g.pending!.kind === "yijiGive" ? g.pending.cards[0] : "";
  assert.throws(() => act(g, "p2", { type: "give", card: id, target: "p2" }));
  const deadTarget = structuredClone(g);
  deadTarget.players[4].alive = false;
  deadTarget.players[4].hp = 0;
  assert.throws(() => act(deadTarget, "p1", { type: "give", card: id, target: "p4" }));
  const env = { revision: g.revision, requestId: "yiji-give-repeat-safe" };
  g = applyAction(g, "p1", { type: "give", card: id, target: "p2" }, env, () => 0);
  assert.deepEqual(
    applyAction(g, "p1", { type: "give", card: id, target: "p2" }, env, () => 0),
    g,
  );
  assert.equal(g.players[2].hand.filter((c) => c === id).length, 1);
});

test("Luoshen collects each black immediately, stops on red, then judges delayed tricks and draws", () => {
  let g = as(fixture(), 1, "zhenji");
  putJudgment(g, "p1", "indulgence");
  g = act(g, "p0", { type: "end" });
  assert.equal(g.pending?.kind, "luoshen");
  assert.equal(g.players[1].judging.length, 1);
  const black = top(g, (c) => c.suit === "club");
  g = act(g, "p1", { type: "invoke" });
  assert(g.players[1].hand.includes(black));
  assert.equal(g.pending?.kind, "luoshen");
  const red = top(g, (c) => c.suit === "heart");
  g = act(g, "p1", { type: "invoke" });
  assert(g.discard.includes(red));
  assert.equal(g.pending?.kind, "nullify");
  top(g, (c) => c.suit === "heart");
  g = nullPass(g);
  assert.equal(g.phase, "play");
  assert.equal(g.players[1].hand.length, 3);
  assertConservation(g);
});

test("empty deck judgment and Yiji resolve without a false card or stuck prompt", () => {
  let g = as(fixture(), 1, "guojia");
  equip(g, "p1", "eight_diagram", "armor");
  const slash = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  g.players[4].hand.push(...g.deck.splice(0));
  g = act(g, "p1", { type: "armor" });
  assert.equal(g.pending?.kind, "respond");
  assert.equal(g.pending?.kind === "respond" && g.pending.armorAttempted, true);
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.pending?.kind, "yiji");
  g = act(g, "p1", { type: "invoke" });
  assert.equal(g.pending, null);
  assert.equal(g.players[1].hand.length, 0);
  assertConservation(g);
});

test("Luoshen may stop after any black and its save resumes without redrawing", () => {
  let g = as(fixture(), 1, "zhenji");
  g = act(g, "p0", { type: "end" });
  top(g, (c) => c.suit === "spade");
  g = act(g, "p1", { type: "invoke" });
  const count = g.players[1].hand.length;
  g = act(JSON.parse(JSON.stringify(g)), "p1", { type: "pass" });
  assert.equal(g.players[1].hand.length, count + 2);
  assert.equal(g.phase, "play");
});

test("Qingguo uses only a black hand card as Jink and preserves response rules", () => {
  let g = as(fixture(), 1, "zhenji");
  const black = give(g, "p1", "slash", (c) => c.suit === "spade"),
    red = give(g, "p1", "peach");
  const equipment = equip(g, "p1", "crossbow", "weapon"),
    slash = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  for (const card of [equipment, red])
    assert.throws(() => act(g, "p1", { type: "convert", skill: "qingguo", card }));
  g = act(g, "p1", { type: "convert", skill: "qingguo", card: black });
  assert.equal(g.players[1].hp, 3);
  assert(g.discard.includes(black));
  assert.equal(g.pending, null);
  assertConservation(g);
});
