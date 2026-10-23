import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyAction,
  assertConservation,
  createGame,
  project,
  type Game,
  type Action,
} from "../lib/sanguosha/engine";
import { type GeneralId } from "../lib/sanguosha/skills";
import {
  act,
  equip,
  fixture,
  give,
  nullPass,
  putJudgment,
  top,
  fixed,
  seats,
  rescuePass,
} from "./sanguosha-fixtures";
function general(g: Game, who: string, id: GeneralId) {
  const p = g.players.find((p) => p.id === who)!;
  p.general = id;
  p.sex = "male";
  return g;
}
function illegal(g: Game, who: string, a: Action) {
  const before = structuredClone(g);
  assert.throws(() => act(g, who, a));
  assert.deepEqual(g, before);
  assertConservation(g);
}
function luoyi() {
  let g = general(fixture(), "p1", "xuchu");
  g = act(g, "p0", { type: "end" });
  assert.equal(g.pending?.kind, "drawSkill");
  return act(g, "p1", { type: "invoke" });
}

test("new generals initialize from trusted setup including Xuchu draw choice when lord", () => {
  for (const id of ["lvmeng", "zhangliao", "xuchu"] as const) {
    const g = createGame(
      seats.map((p, i) => ({ ...p, general: i === 0 ? id : undefined })),
      true,
      fixed,
    );
    assert.equal(g.players.find((p) => p.id === "p0")?.general, id);
    assertConservation(g);
  }
});
test("Keji can skip all discard or decline and pay the normal hand limit", () => {
  for (const skip of [true, false]) {
    let g = general(fixture(), "p0", "lvmeng");
    for (let i = 0; i < 7; i++) give(g, "p0", "slash");
    g = act(g, "p0", { type: "end" });
    assert.equal(g.pending?.kind, "keji");
    illegal(g, "p1", { type: "invoke" });
    g = act(g, "p0", { type: skip ? "invoke" : "pass" });
    if (skip) {
      assert.equal(g.turn, "p1");
      assert.equal(g.players[0].hand.length, 7);
    } else {
      assert.equal(g.turn, "p0");
      assert.equal(g.phase, "discard");
      g = act(g, "p0", {
        type: "discard",
        cards: g.players[0].hand.slice(0, 2),
      });
      assert.equal(g.players[0].hand.length, 5);
      assert.equal(g.turn, "p1");
    }
    assertConservation(g);
  }
});
test("Keji is unavailable after a Slash even if Renwang cancels it", () => {
  let g = general(fixture(), "p0", "lvmeng");
  equip(g, "p1", "renwang_shield", "armor");
  const s = give(g, "p0", "slash", (c) => c.suit === "spade");
  for (let i = 0; i < 6; i++) give(g, "p0", "slash");
  g = act(g, "p0", { type: "play", card: s, targets: ["p1"] });
  assert.equal(g.slashPlayed, true);
  g = act(g, "p0", { type: "end" });
  assert.equal(g.pending, null);
  assert.equal(g.phase, "discard");
  illegal(g, "p0", { type: "invoke" });
});
test("Keji counts Slash responses in an own-turn Duel and Spear virtual Slashes", () => {
  let g = general(fixture(), "p0", "lvmeng");
  const d = give(g, "p0", "duel"),
    s0 = give(g, "p0", "slash"),
    s1 = give(g, "p1", "slash");
  g = nullPass(act(g, "p0", { type: "play", card: d, targets: ["p1"] }));
  g = act(g, "p1", { type: "respond", card: s1 });
  g = act(g, "p0", { type: "respond", card: s0 });
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.slashPlayed, true);
  g = act(g, "p0", { type: "end" });
  assert.notEqual(g.pending?.kind, "keji");
  g = general(fixture(), "p0", "lvmeng");
  equip(g, "p0", "spear", "weapon");
  const parts = [give(g, "p0", "peach"), give(g, "p0", "jink")];
  g = act(g, "p0", { type: "spear", cards: parts, targets: ["p1"] });
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.slashPlayed, true);
  g = act(g, "p0", { type: "end" });
  assert.notEqual(g.pending?.kind, "keji");
});
test("out-of-turn Slash responses do not disable Keji in Lvmeng next turn", () => {
  let g = general(fixture(), "p1", "lvmeng");
  const d = give(g, "p0", "duel"),
    s = give(g, "p1", "slash");
  g = nullPass(act(g, "p0", { type: "play", card: d, targets: ["p1"] }));
  g = act(g, "p1", { type: "respond", card: s });
  g = act(g, "p0", { type: "pass" });
  assert.equal(g.slashPlayed, false);
  g = act(g, "p0", { type: "end" });
  g = act(g, "p1", { type: "end" });
  assert.equal(g.pending?.kind, "keji");
  g = act(g, "p1", { type: "invoke" });
  assert.equal(g.turn, "p2");
});
test("Keji is available after Indulgence skips the play phase", () => {
  let g = general(fixture(), "p1", "lvmeng");
  putJudgment(g, "p1", "indulgence");
  top(g, (c) => c.suit === "spade");
  for (let i = 0; i < 5; i++) give(g, "p1", "slash");
  g = nullPass(act(g, "p0", { type: "end" }));
  assert.equal(g.skipPlay, true);
  assert.equal(g.phase, "discard");
  assert.equal(g.pending?.kind, "keji");
  assert.equal(g.players[1].hand.length, 7);
  g = act(g, "p1", { type: "invoke" });
  assert.equal(g.players[1].hand.length, 7);
  assert.equal(g.turn, "p2");
});
test("Tuxi replaces the entire draw with one or two random opponent hand cards", () => {
  for (const count of [1, 2]) {
    let g = general(fixture(), "p1", "zhangliao");
    const a = give(g, "p0", "peach"),
      b = give(g, "p2", "jink"),
      deck = g.deck.length;
    g = act(g, "p0", { type: "end" });
    assert.equal(g.players[1].hand.length, 0);
    assert.equal(project(g, "p1").pending?.skill, "tuxi");
    g = act(g, "p1", {
      type: "skill",
      skill: "tuxi",
      targets: count === 1 ? ["p0"] : ["p2", "p0"],
    });
    assert.equal(g.players[1].hand.length, count);
    assert.equal(g.deck.length, deck);
    assert.ok(g.players[1].hand.includes(a));
    if (count === 2) assert.ok(g.players[1].hand.includes(b));
    assert.equal(g.phase, "play");
    assert.equal(g.pending, null);
    assertConservation(g);
  }
});
test("Tuxi declines to draw two and offers no prompt when nobody has hand cards", () => {
  let g = general(fixture(), "p1", "zhangliao");
  const c = give(g, "p0", "peach");
  g = act(g, "p0", { type: "end" });
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.players[1].hand.length, 2);
  assert.ok(g.players[0].hand.includes(c));
  g = general(fixture(), "p1", "zhangliao");
  equip(g, "p2", "crossbow", "weapon");
  g = act(g, "p0", { type: "end" });
  assert.equal(g.pending, null);
  assert.equal(g.players[1].hand.length, 2);
  assert.equal(g.turn, "p1");
});
test("Tuxi rejects zero, duplicate, self, empty and too many targets atomically", () => {
  let g = general(fixture(), "p1", "zhangliao");
  give(g, "p0", "peach");
  give(g, "p2", "jink");
  g = act(g, "p0", { type: "end" });
  for (const targets of [
    [],
    ["p0", "p0"],
    ["p1"],
    ["p3"],
    ["p0", "p2", "p3"],
    ["missing"],
  ])
    illegal(g, "p1", { type: "skill", skill: "tuxi", targets });
  illegal(g, "p0", { type: "skill", skill: "tuxi", targets: ["p2"] });
  illegal(g, "p1", { type: "invoke" });
  g = act(g, "p1", { type: "skill", skill: "tuxi", targets: ["p0"] });
  illegal(g, "p1", { type: "skill", skill: "tuxi", targets: ["p2"] });
});
test("Tuxi hides stolen identities from other viewers and retries do not steal again", () => {
  let g = general(fixture(), "p1", "zhangliao");
  const c = give(g, "p0", "peach");
  give(g, "p0", "jink");
  g = act(g, "p0", { type: "end" });
  const envelope = { revision: g.revision, requestId: "tuxi-retry" },
    a: Action = { type: "skill", skill: "tuxi", targets: ["p0"] };
  g = applyAction(g, "p1", a, envelope, fixed);
  assert.ok(g.players[1].hand.includes(c));
  assert.ok(!JSON.stringify(project(g, "p3")).includes(c));
  assert.deepEqual(
    applyAction(JSON.parse(JSON.stringify(g)), "p1", a, envelope, fixed),
    g,
  );
  assertConservation(g);
});
test("Luoyi optionally replaces two draws with one and no revised top-three reveal", () => {
  let g = luoyi();
  assert.equal(g.players[1].hand.length, 1);
  assert.equal(g.luoyi, true);
  assert.equal(g.phase, "play");
  assert.deepEqual(g.market, []);
  assert.equal(project(g, "p0").luoyi, true);
  g = general(fixture(), "p1", "xuchu");
  g = act(g, "p0", { type: "end" });
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.players[1].hand.length, 2);
  assert.equal(g.luoyi, false);
  illegal(g, "p1", { type: "invoke" });
});
test("Luoyi adds exactly one damage to Slash and expires at the next turn", () => {
  let g = luoyi();
  const s = give(g, "p1", "slash"),
    hp = g.players[0].hp;
  g = act(g, "p1", { type: "play", card: s, targets: ["p0"] });
  g = act(g, "p0", { type: "pass" });
  assert.equal(g.players[0].hp, hp - 2);
  g = act(g, "p1", { type: "end" });
  assert.equal(g.turn, "p2");
  assert.equal(g.luoyi, false);
});
test("Luoyi Duel increases only damage sourced from Xuchu", () => {
  for (const win of [true, false]) {
    let g = luoyi();
    const d = give(g, "p1", "duel"),
      s = give(g, "p0", "slash");
    g = nullPass(act(g, "p1", { type: "play", card: d, targets: ["p0"] }));
    if (win) {
      g = act(g, "p0", { type: "pass" });
      assert.equal(g.players[0].hp, 3);
    } else {
      g = act(g, "p0", { type: "respond", card: s });
      g = act(g, "p1", { type: "pass" });
      assert.equal(g.players[1].hp, 3);
    }
    assertConservation(g);
  }
});
test("Luoyi does not increase AOE damage", () => {
  for (const name of ["savage_assault", "archery_attack"]) {
    let g = luoyi();
    const c = give(g, "p1", name);
    g = nullPass(act(g, "p1", { type: "play", card: c }));
    const target = g.pending!.actor,
      hp = g.players.find((p) => p.id === target)!.hp;
    g = act(g, target, { type: "pass" });
    assert.equal(g.players.find((p) => p.id === target)!.hp, hp - 1);
  }
});
test("Luoyi damage works with Axe and both Kylin choices without double-counting", () => {
  for (const weapon of ["axe", "kylin_bow"] as const) {
    let g = luoyi();
    equip(g, "p1", weapon, "weapon");
    const horse = equip(g, "p0", "chitu", "offensive"),
      s = give(g, "p1", "slash"),
      j = give(g, "p0", "jink");
    const costs = [give(g, "p1", "peach"), give(g, "p1", "peach")];
    g = act(g, "p1", { type: "play", card: s, targets: ["p0"] });
    g = act(
      g,
      "p0",
      weapon === "axe" ? { type: "respond", card: j } : { type: "pass" },
    );
    assert.equal(g.pending?.kind, "weapon");
    g = act(
      g,
      "p1",
      weapon === "axe"
        ? { type: "discard", cards: costs }
        : { type: "choose", zone: "equipment", card: horse },
    );
    assert.equal(g.players[0].hp, 3);
    assertConservation(g);
  }
  let g = luoyi();
  equip(g, "p1", "kylin_bow", "weapon");
  equip(g, "p0", "chitu", "offensive");
  const s = give(g, "p1", "slash");
  g = act(g, "p1", { type: "play", card: s, targets: ["p0"] });
  g = act(g, "p0", { type: "pass" });
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.players[0].hp, 3);
});
test("Ice Sword still prevents the entire Luoyi damage, while declining takes two", () => {
  for (const prevent of [true, false]) {
    let g = luoyi();
    equip(g, "p1", "ice_sword", "weapon");
    const s = give(g, "p1", "slash");
    give(g, "p0", "peach");
    g = act(g, "p1", { type: "play", card: s, targets: ["p0"] });
    g = act(g, "p0", { type: "pass" });
    g = act(g, "p1", { type: prevent ? "invoke" : "pass" });
    if (prevent) g = act(g, "p1", { type: "choose", zone: "hand" });
    assert.equal(g.players[0].hp, prevent ? 5 : 3);
    assertConservation(g);
  }
});
test("Luoyi amplified damage pauses for rescue and survives serialization", () => {
  let g = luoyi();
  g.players[0].hp = 1;
  const s = give(g, "p1", "slash");
  g = act(g, "p1", { type: "play", card: s, targets: ["p0"] });
  g = act(g, "p0", { type: "pass" });
  assert.equal(g.players[0].hp, -1);
  assert.equal(g.pending?.kind, "rescue");
  g = rescuePass(JSON.parse(JSON.stringify(g)));
  assert.equal(g.status, "finished");
  assertConservation(g);
});
test("draw decisions resolve after judgment, including Luoyi when play is skipped", () => {
  let g = general(fixture(), "p1", "xuchu");
  putJudgment(g, "p1", "indulgence");
  top(g, (c) => c.suit === "spade");
  for (let i = 0; i < 5; i++) give(g, "p1", "slash");
  g = nullPass(act(g, "p0", { type: "end" }));
  assert.equal(g.pending?.kind, "drawSkill");
  assert.equal(g.skipPlay, true);
  g = act(g, "p1", { type: "invoke" });
  assert.equal(g.phase, "discard");
  assert.equal(g.players[1].hand.length, 6);
  g = act(g, "p1", { type: "discard", cards: g.players[1].hand.slice(0, 2) });
  assert.equal(g.turn, "p2");
  assert.equal(g.luoyi, false);
});
