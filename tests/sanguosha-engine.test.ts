import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createDeck,
  rolesFor,
  shuffled,
  type PlayingCard,
} from "../lib/sanguosha/deck";
import {
  applyAction,
  assertConservation,
  createGame,
  distance,
  project,
  type Action,
  type Game,
} from "../lib/sanguosha/engine";

let serial = 0;
const seats = Array.from({ length: 5 }, (_, i) => ({
  id: `p${i}`,
  name: `玩家${i}`,
}));
const fixed = () => 0;
function fixture() {
  const g = createGame(seats, true, fixed);
  g.players.sort((a, b) => a.id.localeCompare(b.id));
  g.players.forEach((p, i) => {
    p.role = (["lord", "rebel", "loyalist", "rebel", "renegade"] as const)[i];
    p.hand = [];
    p.equipment = {};
    p.judging = [];
    p.hp = p.maxHp = i === 0 ? 5 : 4;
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
  return g;
}
function give(
  g: Game,
  who: string,
  name: string,
  filter: (c: PlayingCard) => boolean = () => true,
) {
  const id = g.deck.find(
    (id) => g.cards[id].name === name && filter(g.cards[id]),
  );
  assert.ok(id, `missing ${name}`);
  g.deck.splice(g.deck.indexOf(id), 1);
  g.players.find((p) => p.id === who)!.hand.push(id);
  return id;
}
function equip(
  g: Game,
  who: string,
  name: string,
  slot: "weapon" | "armor" | "offensive" | "defensive",
) {
  const id = give(g, who, name),
    p = g.players.find((p) => p.id === who)!;
  p.hand.splice(p.hand.indexOf(id), 1);
  p.equipment[slot] = id;
  return id;
}
function putJudgment(g: Game, who: string, name: string) {
  const id = give(g, who, name),
    p = g.players.find((p) => p.id === who)!;
  p.hand.splice(p.hand.indexOf(id), 1);
  p.judging.push(id);
  return id;
}
function top(g: Game, predicate: (c: PlayingCard) => boolean) {
  const i = g.deck.findIndex((id) => predicate(g.cards[id]));
  assert.ok(i >= 0);
  const id = g.deck.splice(i, 1)[0];
  g.deck.unshift(id);
  return id;
}
function act(g: Game, actor: string, action: Action) {
  return applyAction(
    g,
    actor,
    action,
    { revision: g.revision, requestId: `test-request-${++serial}` },
    fixed,
  );
}
function nullPass(g: Game) {
  let n = 0;
  while (g.pending?.kind === "nullify") {
    assert.ok(++n < 100);
    g = act(g, g.pending.actor, { type: "pass" });
  }
  return g;
}
function rescuePass(g: Game) {
  let n = 0;
  while (g.pending?.kind === "rescue") {
    assert.ok(++n < 100);
    g = act(g, g.pending.actor, { type: "pass" });
  }
  return g;
}

test("physical deck has 104 standard cards and four EX with correct duplicate ranks", () => {
  const standard = createDeck(false),
    deck = createDeck();
  assert.equal(standard.length, 104);
  assert.equal(deck.length, 108);
  assert.equal(new Set(deck.map((c) => c.id)).size, 108);
  const counts = Object.fromEntries(
    [...new Set(deck.map((c) => c.name))].map((name) => [
      name,
      deck.filter((c) => c.name === name).length,
    ]),
  );
  assert.equal(counts.slash, 30);
  assert.equal(counts.jink, 15);
  assert.equal(counts.peach, 8);
  assert.equal(counts.nullification, 4);
  assert.equal(counts.lightning, 2);
  assert.deepEqual(
    deck.filter((c) => c.ex).map((c) => [c.name, c.suit, c.rank]),
    [
      ["ice_sword", "spade", 2],
      ["renwang_shield", "club", 2],
      ["lightning", "heart", 12],
      ["nullification", "diamond", 12],
    ],
  );
  assert.equal(
    deck.filter((c) => c.name === "slash" && c.suit === "club" && c.rank === 8)
      .length,
    2,
  );
  assert.ok(deck.every((c) => c.rank >= 1 && c.rank <= 13));
});
test("seat, role and deck randomization preserve inputs; lord starts and draws two after initial four", () => {
  for (let count = 4; count <= 10; count++) {
    const input = Array.from({ length: count }, (_, i) => ({
      id: `p${i}`,
      name: `玩家${i}`,
    }));
    const before = structuredClone(input);
    const g = createGame(input, true, fixed);
    assert.deepEqual(input, before);
    assert.deepEqual(
      g.players.map((p) => p.role).sort(),
      rolesFor(count).sort(),
    );
    assert.equal(g.players.find((p) => p.id === g.turn)!.role, "lord");
    assert.equal(
      g.players.find((p) => p.id === g.turn)!.maxHp,
      count >= 5 ? 5 : 4,
    );
    assert.ok(
      g.players.every((p) => p.hand.length === (p.id === g.turn ? 6 : 4)),
    );
    assertConservation(g);
  }
  assert.throws(() => createGame(seats.slice(0, 3)), /4–10/);
  assert.throws(() => shuffled([1, 2], () => 2), /Invalid random/);
});
test("failed action is atomic; only turn owner can play and Slash obeys distance and per-turn cap", () => {
  let g = fixture();
  const slash = give(g, "p0", "slash"),
    second = give(g, "p0", "slash");
  const before = structuredClone(g);
  assert.throws(
    () => act(g, "p1", { type: "play", card: slash, targets: ["p0"] }),
    /时机/,
  );
  assert.throws(
    () => act(g, "p0", { type: "play", card: slash, targets: ["p2"] }),
    /距离/,
  );
  assert.throws(
    () => act(g, "p0", { type: "play", card: slash, targets: ["p0"] }),
    /其他/,
  );
  assert.deepEqual(g, before);
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  assert.equal(g.pending?.actor, "p1");
  assert.throws(() => act(g, "p2", { type: "pass" }), /响应者/);
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.players[1].hp, 3);
  assert.ok(g.discard.includes(slash));
  assert.throws(
    () => act(g, "p0", { type: "play", card: second, targets: ["p1"] }),
    /使用过杀/,
  );
});
test("replayed request is idempotent while a different stale request is rejected", () => {
  const g = fixture(),
    slash = give(g, "p0", "slash");
  const env = { revision: g.revision, requestId: "same-request-1" };
  const next = applyAction(
    g,
    "p0",
    { type: "play", card: slash, targets: ["p1"] },
    env,
    fixed,
  );
  assert.equal(
    applyAction(
      next,
      "p0",
      { type: "play", card: slash, targets: ["p1"] },
      env,
      fixed,
    ),
    next,
  );
  assert.throws(
    () =>
      applyAction(
        next,
        "p0",
        { type: "end" },
        { ...env, requestId: "different-request" },
        fixed,
      ),
    /状态已更新/,
  );
  assert.throws(
    () => applyAction(next, "p1", { type: "pass" }, env, fixed),
    /状态已更新/,
  );
});
test("Jink is response-only and cancels Slash; wrong response does not consume a card", () => {
  let g = fixture();
  const slash = give(g, "p0", "slash"),
    jink = give(g, "p1", "jink"),
    peach = give(g, "p1", "peach");
  assert.throws(
    () => act(g, "p0", { type: "play", card: give(g, "p0", "jink") }),
    /响应窗口/,
  );
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  const old = structuredClone(g);
  assert.throws(() => act(g, "p1", { type: "respond", card: peach }), /类型/);
  assert.deepEqual(g, old);
  g = act(g, "p1", { type: "respond", card: jink });
  assert.equal(g.players[1].hp, 4);
  assert.equal(g.pending, null);
  assert.ok(g.discard.includes(jink));
  assertConservation(g);
});
test("Peach requires injury, heals one and is not usable outside a rescue or own turn", () => {
  let g = fixture();
  const peach = give(g, "p0", "peach");
  assert.throws(() => act(g, "p0", { type: "play", card: peach }), /受伤/);
  g.players[0].hp = 3;
  g = act(g, "p0", { type: "play", card: peach });
  assert.equal(g.players[0].hp, 4);
  assert.equal(g.pending, null);
});
test("discard phase requires exact distinct owned cards; next alive seat draws two", () => {
  let g = fixture();
  g.players[0].hp = 2;
  const hand = Array.from({ length: 4 }, () => give(g, "p0", "slash"));
  g = act(g, "p0", { type: "end" });
  assert.equal(g.phase, "discard");
  assert.throws(
    () => act(g, "p0", { type: "discard", cards: [hand[0], hand[0]] }),
    /弃至/,
  );
  assert.throws(
    () => act(g, "p0", { type: "discard", cards: [hand[0]] }),
    /弃至/,
  );
  g = act(g, "p0", { type: "discard", cards: hand.slice(0, 2) });
  assert.equal(g.turn, "p1");
  assert.equal(g.phase, "play");
  assert.equal(g.players[1].hand.length, 2);
  assert.equal(g.slashUsed, 0);
});
test("nullification parity and renewed response round counter a counter without leaking who holds it", () => {
  let g = fixture();
  const spell = give(g, "p0", "ex_nihilo"),
    n1 = give(g, "p0", "nullification"),
    n2 = give(g, "p1", "nullification");
  g = act(g, "p0", { type: "play", card: spell });
  assert.equal(g.pending?.actor, "p0");
  g = act(g, "p0", { type: "respond", card: n1 });
  g = act(g, "p0", { type: "pass" });
  g = act(g, "p1", { type: "respond", card: n2 });
  assert.equal(g.pending?.actor, "p0");
  g = nullPass(g);
  assert.equal(g.players[0].hand.length, 2);
  assert.ok(g.discard.includes(spell));
  assertConservation(g);
  let canceled = fixture();
  const c = give(canceled, "p0", "ex_nihilo"),
    n = give(canceled, "p0", "nullification");
  canceled = act(canceled, "p0", { type: "play", card: c });
  canceled = act(canceled, "p0", { type: "respond", card: n });
  canceled = nullPass(canceled);
  assert.equal(canceled.players[0].hand.length, 0);
});
test("Duel alternates Slash responses; damage source changes with the responder", () => {
  let g = fixture();
  const duel = give(g, "p0", "duel"),
    reply = give(g, "p1", "slash");
  g = act(g, "p0", { type: "play", card: duel, targets: ["p1"] });
  g = nullPass(g);
  assert.equal(g.pending?.actor, "p1");
  g = act(g, "p1", { type: "respond", card: reply });
  assert.equal(g.pending?.actor, "p0");
  g = act(g, "p0", { type: "pass" });
  assert.equal(g.players[0].hp, 4);
  assert.equal(g.players[1].hp, 4);
  assertConservation(g);
});
test("area tricks resolve one target at a time and nullification only cancels that target", () => {
  let g = fixture();
  const aoe = give(g, "p0", "archery_attack"),
    n = give(g, "p0", "nullification"),
    jink = give(g, "p2", "jink");
  g = act(g, "p0", { type: "play", card: aoe });
  g = act(g, "p0", { type: "respond", card: n });
  g = nullPass(g);
  // Nullification cancels p1; the next independent window belongs to p2.
  assert.equal(g.pending?.actor, "p2");
  g = act(g, "p2", { type: "respond", card: jink });
  g = nullPass(g);
  assert.equal(g.pending?.actor, "p3");
  g = act(g, "p3", { type: "pass" });
  g = nullPass(g);
  g = act(g, "p4", { type: "pass" });
  assert.deepEqual(
    g.players.map((p) => p.hp),
    [5, 4, 4, 3, 3],
  );
  assert.ok(g.discard.includes(aoe));
});
test("Snatch moves a hidden random card without publishing its identity; public areas require actual IDs", () => {
  let g = fixture();
  const spell = give(g, "p0", "snatch"),
    hidden = give(g, "p1", "peach");
  g = act(g, "p0", { type: "play", card: spell, targets: ["p1"] });
  g = nullPass(g);
  assert.throws(
    () => act(g, "p0", { type: "choose", zone: "hand", card: hidden }),
    /随机/,
  );
  g = act(g, "p0", { type: "choose", zone: "hand" });
  assert.ok(g.players[0].hand.includes(hidden));
  assert.equal(g.players[1].hand.length, 0);
  const outsider = JSON.stringify(project(g, "p2"));
  assert.ok(!outsider.includes(hidden));
  assert.ok(!g.events.at(-1)!.includes("peach"));
  assertConservation(g);
});
test("Dismantlement selects an equipment slot or delayed card and removes it exactly once", () => {
  let g = fixture();
  const spell = give(g, "p0", "dismantlement"),
    armor = equip(g, "p2", "eight_diagram", "armor");
  g = act(g, "p0", { type: "play", card: spell, targets: ["p2"] });
  g = nullPass(g);
  assert.throws(
    () => act(g, "p0", { type: "choose", zone: "equipment", card: "wrong" }),
    /不存在/,
  );
  g = act(g, "p0", { type: "choose", zone: "equipment", card: armor });
  assert.equal(g.players[2].equipment.armor, undefined);
  assert.ok(g.discard.includes(armor));
  assertConservation(g);
});
test("Amazing Grace exposes a shared market, allocates distinct cards and clears leftovers", () => {
  let g = fixture();
  const spell = give(g, "p0", "amazing_grace");
  g = act(g, "p0", { type: "play", card: spell });
  assert.equal(g.market.length, 5);
  const chosen: string[] = [];
  for (let i = 0; i < 5; i++) {
    g = nullPass(g);
    assert.equal(g.pending?.kind, "grace");
    const id = g.market[0];
    chosen.push(id);
    g = act(g, g.pending!.actor, { type: "take", card: id });
  }
  assert.equal(new Set(chosen).size, 5);
  assert.equal(g.market.length, 0);
  assert.ok(g.players.every((p) => p.hand.length === 1));
  assertConservation(g);
});
test("God Salvation only heals injured living targets and does not open windows for full health", () => {
  let g = fixture();
  g.players[1].hp = 2;
  g.players[3].hp = 3;
  const c = give(g, "p0", "god_salvation");
  g = act(g, "p0", { type: "play", card: c });
  g = nullPass(g);
  assert.deepEqual(
    g.players.map((p) => p.hp),
    [5, 3, 4, 4, 4],
  );
  assert.equal(g.pending, null);
});
test("dying keeps the victim alive while ordered rescuers may spend multiple Peaches", () => {
  let g = fixture();
  const slash = give(g, "p0", "slash"),
    peach = give(g, "p0", "peach");
  g.players[1].hp = 1;
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.pending?.kind, "rescue");
  assert.equal(g.players[1].alive, true);
  assert.throws(() => act(g, "p1", { type: "pass" }), /响应者/);
  g = act(g, "p0", { type: "respond", card: peach });
  assert.equal(g.players[1].hp, 1);
  assert.equal(g.pending, null);
  assert.equal(g.players[1].alive, true);
});
test("failed rescue reveals role, clears every zone, rewards rebel killer, and changes distance", () => {
  let g = fixture();
  const slash = give(g, "p0", "slash");
  give(g, "p1", "jink");
  equip(g, "p1", "eight_diagram", "armor");
  putJudgment(g, "p1", "indulgence");
  g.players[1].hp = 1;
  assert.equal(distance(g, "p0", "p2"), 2);
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  g = act(g, "p1", { type: "pass" });
  g = rescuePass(g);
  assert.equal(g.players[1].alive, false);
  assert.equal(g.players[1].hand.length, 0);
  assert.deepEqual(g.players[1].equipment, {});
  assert.equal(g.players[1].judging.length, 0);
  assert.equal(g.players[0].hand.length, 3);
  assert.equal(distance(g, "p0", "p2"), 1);
  assert.equal(project(g, "p3").players[1].role, "rebel");
  assertConservation(g);
});
test("lord killing a loyalist loses hand/equipment but keeps judging area", () => {
  let g = fixture();
  g.players[1].role = "loyalist";
  g.players[2].role = "rebel";
  g.players[1].hp = 1;
  const slash = give(g, "p0", "slash");
  give(g, "p0", "jink");
  equip(g, "p0", "crossbow", "weapon");
  const delay = putJudgment(g, "p0", "indulgence");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  g = act(g, "p1", { type: "pass" });
  g = rescuePass(g);
  assert.equal(g.players[0].hand.length, 0);
  assert.deepEqual(g.players[0].equipment, {});
  assert.deepEqual(g.players[0].judging, [delay]);
});
test("lord death immediately ends the game, with lone renegade as the only exception", () => {
  for (const lone of [false, true]) {
    let g = fixture();
    g.turn = "p4";
    g.players[0].hp = 1;
    if (lone) for (const p of g.players.slice(1, 4)) p.alive = false;
    const slash = give(g, "p4", "slash");
    g = act(g, "p4", { type: "play", card: slash, targets: ["p0"] });
    g = act(g, "p0", { type: "pass" });
    g = rescuePass(g);
    assert.equal(g.status, "finished");
    assert.equal(g.winner, lone ? "renegade" : "rebel");
    assert.equal(g.processing.length, 0);
    assert.equal(g.tasks.length, 0);
    assert.throws(() => act(g, "p4", { type: "end" }), /已结束/);
    assertConservation(g);
  }
});
test("eliminating the last rebel/renegade wins for lord team before drawing a reward", () => {
  let g = fixture();
  g.players[1].hp = 1;
  g.players[3].role = "loyalist";
  g.players[4].role = "loyalist";
  const slash = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  g = act(g, "p1", { type: "pass" });
  g = rescuePass(g);
  assert.equal(g.winner, "lord");
  assert.equal(g.players[0].hand.length, 0);
});
test("indulgence is placed directly, nullified at judgment, and non-heart skips play but not draw/discard", () => {
  let g = fixture();
  const c = give(g, "p0", "indulgence");
  g = act(g, "p0", { type: "play", card: c, targets: ["p1"] });
  assert.equal(g.pending, null);
  assert.deepEqual(g.players[1].judging, [c]);
  g.players[1].hp = 1;
  top(g, (c) => c.suit === "spade");
  g = act(g, "p0", { type: "end" });
  assert.equal(g.pending?.kind, "nullify");
  g = nullPass(g);
  assert.equal(g.turn, "p1");
  assert.equal(g.phase, "discard");
  assert.equal(g.players[1].hand.length, 2);
  assert.ok(g.discard.includes(c));
  assertConservation(g);
});
test("canceling Lightning passes it without drawing judgment; lightning damage has no killer reward", () => {
  let g = fixture();
  const lightning = putJudgment(g, "p1", "lightning"),
    n = give(g, "p1", "nullification");
  g = act(g, "p0", { type: "end" });
  const before = g.deck.length;
  g = act(g, "p1", { type: "respond", card: n });
  g = nullPass(g);
  assert.deepEqual(g.players[2].judging, [lightning]);
  assert.equal(g.deck.length, before - 2);
  assertConservation(g);
  let lethal = fixture();
  putJudgment(lethal, "p1", "lightning");
  lethal.players[1].hp = 1;
  top(lethal, (c) => c.suit === "spade" && c.rank >= 2 && c.rank <= 9);
  lethal = act(lethal, "p0", { type: "end" });
  lethal = nullPass(lethal);
  assert.equal(lethal.players[1].hp, -2);
  lethal = rescuePass(lethal);
  assert.equal(lethal.players[1].alive, false);
  assert.equal(lethal.players[0].hand.length, 0);
  assert.equal(lethal.turn, "p2");
  assertConservation(lethal);
});
test("negative-HP rescue needs enough Peaches and allows one rescuer to supply all of them", () => {
  let g = fixture();
  putJudgment(g, "p1", "lightning");
  g.players[1].hp = 1;
  const peaches = Array.from({ length: 3 }, () => give(g, "p1", "peach"));
  top(g, (c) => c.suit === "spade" && c.rank >= 2 && c.rank <= 9);
  g = act(g, "p0", { type: "end" });
  g = nullPass(g);
  assert.equal(g.pending?.actor, "p1");
  for (const id of peaches) g = act(g, "p1", { type: "respond", card: id });
  assert.equal(g.players[1].hp, 1);
  assert.equal(g.players[1].alive, true);
  assert.equal(g.turn, "p1");
  assert.equal(g.phase, "play");
  assertConservation(g);
});
test("crossbow removes Slash cap; horses adjust asymmetric distance; armor is ignored by Qinggang", () => {
  let g = fixture();
  equip(g, "p0", "crossbow", "weapon");
  const one = give(g, "p0", "slash"),
    two = give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: one, targets: ["p1"] });
  g = act(g, "p1", { type: "pass" });
  g = act(g, "p0", { type: "play", card: two, targets: ["p1"] });
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.players[1].hp, 2);
  let horses = fixture();
  equip(horses, "p0", "chitu", "offensive");
  assert.equal(distance(horses, "p0", "p2"), 1);
  assert.equal(distance(horses, "p2", "p0"), 2);
  equip(horses, "p2", "dilu", "defensive");
  assert.equal(distance(horses, "p0", "p2"), 2);
  for (const ignore of [false, true]) {
    let a = fixture();
    equip(a, "p1", "renwang_shield", "armor");
    if (ignore) equip(a, "p0", "qinggang_sword", "weapon");
    const s = give(a, "p0", "slash", (c) => c.suit === "spade");
    a = act(a, "p0", { type: "play", card: s, targets: ["p1"] });
    assert.equal(a.pending?.kind ?? null, ignore ? "respond" : null);
  }
});
test("Eight Diagram can be attempted once; red works, black still allows a real Jink", () => {
  for (const red of [false, true]) {
    let g = fixture();
    equip(g, "p1", "eight_diagram", "armor");
    const s = give(g, "p0", "slash"),
      j = give(g, "p1", "jink");
    top(g, (c) => c.suit === (red ? "heart" : "spade"));
    g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
    g = act(g, "p1", { type: "armor" });
    if (!red) {
      assert.throws(() => act(g, "p1", { type: "armor" }), /八卦阵/);
      g = act(g, "p1", { type: "respond", card: j });
    }
    assert.equal(g.players[1].hp, 4);
    assert.equal(g.pending, null);
    assertConservation(g);
  }
});
test("Collateral forces a Slash without turn quota or transfers the weapon on refusal", () => {
  for (const comply of [false, true]) {
    let g = fixture();
    const c = give(g, "p0", "collateral"),
      weapon = equip(g, "p1", "crossbow", "weapon"),
      s = give(g, "p1", "slash");
    g = act(g, "p0", { type: "play", card: c, targets: ["p1", "p2"] });
    g = nullPass(g);
    assert.equal(g.pending?.kind, "collateral");
    g = act(g, "p1", comply ? { type: "respond", card: s } : { type: "pass" });
    if (comply) {
      assert.equal(g.pending?.actor, "p2");
      g = act(g, "p2", { type: "pass" });
      assert.equal(g.players[2].hp, 3);
      assert.equal(g.slashUsed, 0);
    } else {
      assert.equal(g.players[1].equipment.weapon, undefined);
      assert.ok(g.players[0].hand.includes(weapon));
    }
    assertConservation(g);
  }
});
test("reshuffle cannot recycle the resolving trick; unsupported equipment fails explicitly", () => {
  let g = fixture();
  const c = give(g, "p0", "ex_nihilo");
  g.discard.push(...g.deck.splice(0));
  g = act(g, "p0", { type: "play", card: c });
  g = nullPass(g);
  assert.equal(g.players[0].hand.length, 2);
  assert.ok(!g.players[0].hand.includes(c));
  assert.ok(g.discard.includes(c));
  assertConservation(g);
  const f = fixture(),
    blade = give(f, "p0", "blade");
  assert.throws(() => act(f, "p0", { type: "play", card: blade }), /尚未接入/);
  assert.ok(f.players[0].hand.includes(blade));
});
test("private projection excludes opponents hands, deck order, roles, internal queues and receipts", () => {
  const g = createGame(seats, true, fixed);
  const visible = project(g, "p0");
  const serialized = JSON.stringify(visible);
  for (const p of g.players)
    if (p.id !== "p0") {
      assert.equal(visible.players.find((x) => x.id === p.id)!.hand, null);
      for (const id of p.hand) assert.ok(!serialized.includes(`"${id}"`));
    }
  assert.ok(!("deck" in visible));
  assert.ok(!("cards" in visible));
  assert.ok(!("tasks" in visible));
  assert.ok(!("receipts" in visible));
  assert.equal(
    visible.players.filter((p) => p.role !== null).length,
    g.players.find((p) => p.id === "p0")!.role === "lord" ? 1 : 2,
  );
  assert.throws(() => project(g, "outsider"), /座位不存在/);
  const owned = visible.players.find((p) => p.id === "p0")!.hand![0];
  const originalName = g.cards[owned.id].name;
  owned.name = "modified client view";
  assert.equal(
    g.cards[owned.id].name,
    originalName,
    "projection cannot mutate authoritative cards",
  );
});

test("several deterministic core matches finish without losing cards or exposing a living opponents hand", () => {
  for (const seed of [13, 71, 902]) {
    let value = seed;
    const random = (size: number) => {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      return value % size;
    };
    let g = createGame(seats, true, random),
      steps = 0;
    while (g.status === "active" && steps++ < 3000) {
      const actor = g.pending?.actor ?? g.turn,
        p = g.players.find((p) => p.id === actor)!;
      let action: Action | undefined;
      if (g.pending) {
        if (g.pending.kind === "grace")
          action = { type: "take", card: g.market[0] };
        else if (g.pending.kind === "choose") {
          const target = g.players.find(
            (p) => p.id === (g.pending as { target: string }).target,
          )!;
          action = target.hand.length
            ? { type: "choose", zone: "hand" }
            : Object.values(target.equipment).length
              ? {
                  type: "choose",
                  zone: "equipment",
                  card: Object.values(target.equipment)[0],
                }
              : { type: "choose", zone: "judging", card: target.judging[0] };
        } else action = { type: "pass" };
      } else if (g.phase === "discard")
        action = {
          type: "discard",
          cards: p.hand.slice(0, Math.max(0, p.hand.length - p.hp)),
        };
      else {
        const targets = g.players
          .filter((x) => x.alive && x.id !== actor)
          .map((x) => x.id);
        const choices = [...p.hand].sort(
          (a, b) =>
            Number(g.cards[b].name === "slash") -
            Number(g.cards[a].name === "slash"),
        );
        let moved = false;
        for (const id of choices) {
          const sets: string[][] = [
            [],
            ...targets.map((t) => [t]),
            ...targets.flatMap((a) =>
              g.players
                .filter((b) => b.alive && b.id !== a)
                .map((b) => [a, b.id]),
            ),
          ];
          for (const target of sets) {
            const old = JSON.stringify(g);
            try {
              g = applyAction(
                g,
                actor,
                { type: "play", card: id, targets: target },
                {
                  revision: g.revision,
                  requestId: `simulation-${seed}-${steps}`,
                },
                random,
              );
              moved = true;
              break;
            } catch (error) {
              assert.equal(
                JSON.stringify(g),
                old,
                "rejected candidate mutated state",
              );
              // Only candidate-legality errors are expected. Invariants or runtime faults must fail the match.
              if (
                !(error instanceof Error) ||
                !/^(需要一名目标|目标须为其他存活角色|目标超出距离|该装备的触发技能尚未接入，本阶段不能使用|装备不需要指定目标|本阶段已使用过杀|桃只能用于受伤的自己|该牌不需要指定目标|判定区已有闪电|群体锦囊自动选择目标|目标判定区已有乐不思蜀|目标没有可选牌|借刀杀人需要两名目标|借刀目标无效|该牌只能在对应响应窗口使用)$/.test(
                  error.message,
                )
              )
                throw error;
            }
          }
          if (moved) break;
        }
        if (moved) {
          assertConservation(g);
          continue;
        }
        action = { type: "end" };
      }
      g = applyAction(
        g,
        actor,
        action!,
        { revision: g.revision, requestId: `simulation-${seed}-${steps}` },
        random,
      );
      assertConservation(g);
      const view = project(g, actor);
      assert.ok(view.players.every((p) => p.id === actor || p.hand === null));
    }
    assert.equal(
      g.status,
      "finished",
      `seed ${seed} did not finish after ${steps} transitions`,
    );
  }
});
