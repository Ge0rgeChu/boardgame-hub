import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyAction,
  assertConservation,
  project,
  type Game,
  type Action,
} from "../lib/sanguosha/engine";
import { coreGeneral, type GeneralId } from "../lib/sanguosha/skills";
import {
  act,
  equip,
  fixture,
  give,
  nullPass,
  putJudgment,
  rescuePass,
  fixed,
} from "./sanguosha-fixtures";
function general(g: Game, who: string, id: GeneralId) {
  const p = g.players.find((p) => p.id === who)!;
  p.general = id;
  p.sex = "male";
  p.hp = p.maxHp = coreGeneral(id).hp + (p.role === "lord" ? 1 : 0);
  return g;
}
function illegal(g: Game, who: string, a: Action) {
  const before = structuredClone(g);
  assert.throws(() => act(g, who, a));
  assert.deepEqual(g, before);
  assertConservation(g);
}
function dying(g: Game, who = "p0") {
  g.players.find((p) => p.id === who)!.hp = 0;
  g.pending = {
    kind: "rescue",
    actor: g.turn,
    victim: who,
    source: null,
    order: g.players.map((p) => p.id),
    index: 0,
  };
  return g;
}

test("Zhiheng discards hand and equipment, draws equal count, and has no revised all-hand bonus", () => {
  let g = general(fixture(), "p0", "sunquan");
  const cards = [
    give(g, "p0", "peach"),
    give(g, "p0", "slash"),
    equip(g, "p0", "crossbow", "weapon"),
  ];
  g = act(g, "p0", { type: "skill", skill: "zhiheng", cards });
  assert.equal(g.players[0].hand.length, 3);
  assert.deepEqual(g.players[0].equipment, {});
  assert.ok(cards.every((c) => g.discard.includes(c)));
  assert.deepEqual(g.skillUses, ["zhiheng"]);
  illegal(g, "p0", {
    type: "skill",
    skill: "zhiheng",
    cards: [g.players[0].hand[0]],
  });
  assertConservation(g);
});
test("Zhiheng rejects empty, duplicate, foreign and judging costs without spending its use", () => {
  const g = general(fixture(), "p0", "sunquan"),
    c = give(g, "p0", "peach"),
    foreign = give(g, "p1", "slash"),
    judgment = putJudgment(g, "p0", "indulgence");
  for (const cards of [[], [c, c], [foreign], [judgment], ["missing"]])
    illegal(g, "p0", { type: "skill", skill: "zhiheng", cards });
  assert.deepEqual(g.skillUses, []);
});
test("active skills reject wrong actor, missing skill, response windows and discard phase", () => {
  let g = general(fixture(), "p0", "sunquan");
  const c = give(g, "p0", "peach");
  illegal(g, "p1", { type: "skill", skill: "zhiheng", cards: [c] });
  illegal(g, "p0", { type: "skill", skill: "kurou" });
  g.phase = "discard";
  illegal(g, "p0", { type: "skill", skill: "zhiheng", cards: [c] });
  g.phase = "play";
  const d = give(g, "p0", "duel");
  g = act(g, "p0", { type: "play", card: d, targets: ["p1"] });
  illegal(g, "p0", { type: "skill", skill: "zhiheng", cards: [c] });
});
test("once-per-phase skills reset on a real next turn and remain visible through projection", () => {
  let g = general(fixture(), "p0", "sunquan");
  const c = give(g, "p0", "slash");
  g = act(g, "p0", { type: "skill", skill: "zhiheng", cards: [c] });
  assert.deepEqual(project(g, "p0").skillUses, ["zhiheng"]);
  for (let i = 0; i < 5; i++) g = act(g, g.turn, { type: "end" });
  assert.equal(g.turn, "p0");
  assert.deepEqual(g.skillUses, []);
  g = act(g, "p0", {
    type: "skill",
    skill: "zhiheng",
    cards: [g.players[0].hand[0]],
  });
  assert.deepEqual(g.skillUses, ["zhiheng"]);
});
test("Qixi converts black hand or equipment into a nullifiable Dismantlement", () => {
  for (const equipment of [false, true]) {
    let g = general(fixture(), "p0", "ganning");
    const c = equipment
      ? equip(g, "p0", "eight_diagram", "armor")
      : give(g, "p0", "slash", (c) => c.suit === "spade");
    const target = equip(g, "p2", "crossbow", "weapon");
    g = act(g, "p0", {
      type: "convert",
      skill: "qixi",
      card: c,
      targets: ["p2"],
    });
    assert.equal(g.pending?.kind, "nullify");
    const v = Object.values(g.virtual)[0];
    assert.equal(v.name, "dismantlement");
    assert.equal(v.suit, g.cards[c].suit);
    assert.equal(v.rank, g.cards[c].rank);
    g = nullPass(g);
    g = act(g, "p0", { type: "choose", zone: "equipment", card: target });
    assert.ok(g.discard.includes(c) && g.discard.includes(target));
    assert.equal(g.slashUsed, 0);
    assert.deepEqual(g.virtual, {});
    assertConservation(g);
  }
});
test("Qixi cancellation consumes its material without stripping the target", () => {
  let g = general(fixture(), "p0", "ganning");
  const c = give(g, "p0", "slash", (c) => c.suit === "spade"),
    n = give(g, "p0", "nullification"),
    target = give(g, "p1", "peach");
  g = act(g, "p0", {
    type: "convert",
    skill: "qixi",
    card: c,
    targets: ["p1"],
  });
  g = act(g, "p0", { type: "respond", card: n });
  g = nullPass(g);
  assert.ok(g.players[1].hand.includes(target));
  assert.ok(g.discard.includes(c));
  assert.deepEqual(g.virtual, {});
});
test("Qixi has no phase quota but rejects red materials and invalid response use", () => {
  let g = general(fixture(), "p0", "ganning");
  const red = give(g, "p0", "peach");
  illegal(g, "p0", {
    type: "convert",
    skill: "qixi",
    card: red,
    targets: ["p1"],
  });
  give(g, "p1", "peach");
  give(g, "p1", "peach");
  for (let i = 0; i < 2; i++) {
    const c = give(g, "p0", "slash", (c) => c.suit === "spade");
    g = nullPass(
      act(g, "p0", {
        type: "convert",
        skill: "qixi",
        card: c,
        targets: ["p1"],
      }),
    );
    g = act(g, "p0", { type: "choose", zone: "hand" });
  }
  assert.equal(g.players[1].hand.length, 0);
  const c = give(g, "p0", "slash", (c) => c.suit === "spade");
  illegal(g, "p0", {
    type: "convert",
    skill: "qixi",
    card: c,
    targets: ["p1"],
  });
  g = dying(g);
  illegal(g, "p0", { type: "convert", skill: "qixi", card: c });
});
test("Kurou loses HP without a damage event and may be used repeatedly", () => {
  let g = general(fixture(), "p0", "huanggai");
  const before = g.players[0].hp;
  for (let i = 0; i < 2; i++)
    g = act(g, "p0", { type: "skill", skill: "kurou" });
  assert.equal(g.players[0].hp, before - 2);
  assert.equal(g.players[0].hand.length, 4);
  assert.ok(!g.events.some((s) => s.includes("伤害")));
  assert.equal(g.pending, null);
  assertConservation(g);
});
test("Kurou pauses its draw for rescue, then draws only after surviving", () => {
  let g = general(fixture(), "p0", "huanggai");
  g.players[0].hp = 1;
  const peach = give(g, "p1", "peach");
  g = act(g, "p0", { type: "skill", skill: "kurou" });
  assert.equal(g.players[0].hand.length, 0);
  assert.equal(g.pending?.kind, "rescue");
  illegal(g, "p0", { type: "skill", skill: "kurou" });
  g = act(g, "p0", { type: "pass" });
  g = act(g, "p1", { type: "respond", card: peach });
  assert.equal(g.players[0].hp, 1);
  assert.equal(g.players[0].hand.length, 2);
  assert.equal(g.turn, "p0");
  assert.equal(g.phase, "play");
  assert.equal(g.pending, null);
});
test("Kurou death skips its draw, awards no kill cards and advances a dead current turn", () => {
  let g = general(fixture(), "p1", "huanggai");
  g.turn = "p1";
  g.players[1].hp = 1;
  g = rescuePass(act(g, "p1", { type: "skill", skill: "kurou" }));
  assert.equal(g.players[1].alive, false);
  assert.equal(g.players[1].hand.length, 0);
  assert.equal(g.turn, "p2");
  assert.equal(g.players[2].hand.length, 2);
  assert.equal(g.players[0].hand.length, 0);
  assert.equal(g.status, "active");
  assertConservation(g);
});
test("lethal lord Kurou ends the game and clears its queued draw", () => {
  let g = general(fixture(), "p0", "huanggai");
  g.players[0].hp = 1;
  g = rescuePass(act(g, "p0", { type: "skill", skill: "kurou" }));
  assert.equal(g.status, "finished");
  assert.equal(g.winner, "rebel");
  assert.deepEqual(g.tasks, []);
  assert.equal(g.players[0].hand.length, 0);
  assertConservation(g);
});
test("Qingnang heals self or another wounded player for one hand card, once per phase", () => {
  for (const target of ["p0", "p2"]) {
    let g = general(fixture(), "p0", "huatuo");
    g.players.find((p) => p.id === target)!.hp--;
    const c = give(g, "p0", "slash");
    g = act(g, "p0", { type: "skill", skill: "qingnang", cards: [c], target });
    assert.equal(
      g.players.find((p) => p.id === target)!.hp,
      g.players.find((p) => p.id === target)!.maxHp,
    );
    assert.ok(g.discard.includes(c));
    assert.deepEqual(g.skillUses, ["qingnang"]);
    g.players[2].hp--;
    const next = give(g, "p0", "peach");
    illegal(g, "p0", {
      type: "skill",
      skill: "qingnang",
      cards: [next],
      target: "p2",
    });
  }
});
test("Qingnang rejects equipment, extra cards, full-health and dead targets atomically", () => {
  const g = general(fixture(), "p0", "huatuo"),
    c = give(g, "p0", "peach"),
    other = give(g, "p0", "slash"),
    e = equip(g, "p0", "crossbow", "weapon");
  illegal(g, "p0", {
    type: "skill",
    skill: "qingnang",
    cards: [c],
    target: "p1",
  });
  g.players[1].hp--;
  for (const cards of [[e], [c, other], []])
    illegal(g, "p0", { type: "skill", skill: "qingnang", cards, target: "p1" });
  g.players[1].alive = false;
  illegal(g, "p0", {
    type: "skill",
    skill: "qingnang",
    cards: [c],
    target: "p1",
  });
  assert.deepEqual(g.skillUses, []);
});
test("Jijiu rescues others with red hand or equipment outside Huatuo turn", () => {
  for (const equipment of [false, true]) {
    let g = general(fixture(), "p1", "huatuo");
    const c = equipment
      ? equip(g, "p1", "chitu", "offensive")
      : give(g, "p1", "jink");
    g = dying(g);
    g = act(g, "p0", { type: "pass" });
    g = act(g, "p1", { type: "convert", skill: "jijiu", card: c });
    assert.equal(g.players[0].hp, 1);
    assert.equal(g.pending, null);
    assert.ok(g.discard.includes(c));
    assert.deepEqual(g.virtual, {});
    assertConservation(g);
  }
});
test("Jijiu can rescue Huatuo himself outside his turn but never during his own turn", () => {
  let g = general(fixture(), "p1", "huatuo");
  const c = give(g, "p1", "jink");
  g = dying(g, "p1");
  g = act(g, "p0", { type: "pass" });
  g = act(g, "p1", { type: "convert", skill: "jijiu", card: c });
  assert.equal(g.players[1].hp, 1);
  g = general(fixture(), "p0", "huatuo");
  const red = give(g, "p0", "jink"),
    peach = give(g, "p0", "peach");
  g = dying(g);
  illegal(g, "p0", { type: "convert", skill: "jijiu", card: red });
  g = act(g, "p0", { type: "respond", card: peach });
  assert.equal(g.players[0].hp, 1);
});
test("Jijiu rejects black cards, judging cards and use outside a rescue prompt", () => {
  let g = general(fixture(), "p1", "huatuo");
  const red = give(g, "p1", "jink"),
    black = give(g, "p1", "slash", (c) => c.suit === "spade"),
    judgment = putJudgment(g, "p1", "indulgence");
  illegal(g, "p1", { type: "convert", skill: "jijiu", card: red });
  g = dying(g);
  g = act(g, "p0", { type: "pass" });
  for (const card of [black, judgment])
    illegal(g, "p1", { type: "convert", skill: "jijiu", card });
});
test("Jijiu integrates with repeated negative-HP rescue and Kurou continuation", () => {
  let g = general(general(fixture(), "p0", "huanggai"), "p1", "huatuo");
  g.players[0].hp = 1;
  const c = give(g, "p1", "jink");
  g = act(g, "p0", { type: "skill", skill: "kurou" });
  g = act(g, "p0", { type: "pass" });
  g = act(g, "p1", { type: "convert", skill: "jijiu", card: c });
  assert.equal(g.players[0].hand.length, 2);
  assert.equal(g.players[0].hp, 1);
  g = general(fixture(), "p1", "huatuo");
  const cards = [give(g, "p1", "jink"), give(g, "p1", "peach")];
  g = dying(g);
  g.players[0].hp = -1;
  g = act(g, "p0", { type: "pass" });
  for (const card of cards)
    g = act(g, "p1", { type: "convert", skill: "jijiu", card });
  assert.equal(g.players[0].hp, 1);
  assert.equal(g.pending, null);
  assertConservation(g);
});
test("Jiuyuan grants extra recovery only for another Wu rescuer and lord Sunquan", () => {
  for (const ally of ["ganning", "huanggai", "guanyu", "huatuo"] as const) {
    let g = general(general(fixture(), "p0", "sunquan"), "p1", ally);
    const peach = give(g, "p1", "peach");
    g = dying(g);
    g = act(g, "p0", { type: "pass" });
    g = act(g, "p1", { type: "respond", card: peach });
    assert.equal(
      g.players[0].hp,
      ["ganning", "huanggai"].includes(ally) ? 2 : 1,
    );
  }
  let g = general(fixture(), "p0", "sunquan");
  const peach = give(g, "p0", "peach");
  g = dying(g);
  g = act(g, "p0", { type: "respond", card: peach });
  assert.equal(g.players[0].hp, 1);
  g = general(general(fixture(), "p1", "sunquan"), "p0", "ganning");
  const rescue = give(g, "p0", "peach");
  g = dying(g, "p1");
  g = act(g, "p0", { type: "respond", card: rescue });
  assert.equal(g.players[1].hp, 1);
});
test("Jiuyuan does not boost ordinary Peach, mass heal, Qingnang or Qun Jijiu", () => {
  let g = general(fixture(), "p0", "sunquan");
  g.players[0].hp = 2;
  const peach = give(g, "p0", "peach");
  g = act(g, "p0", { type: "play", card: peach });
  assert.equal(g.players[0].hp, 3);
  g = general(fixture(), "p0", "sunquan");
  g.players[0].hp = 2;
  const mass = give(g, "p0", "god_salvation");
  g = nullPass(act(g, "p0", { type: "play", card: mass }));
  assert.equal(g.players[0].hp, 3);
  g = general(general(fixture(), "p0", "huatuo"), "p1", "sunquan");
  g.players[1].role = "lord";
  g.players[1].hp = 1;
  const c = give(g, "p0", "slash");
  g = act(g, "p0", {
    type: "skill",
    skill: "qingnang",
    cards: [c],
    target: "p1",
  });
  assert.equal(g.players[1].hp, 2);
  g = general(general(fixture(), "p0", "sunquan"), "p1", "huatuo");
  const red = give(g, "p1", "jink");
  g = dying(g);
  g = act(g, "p0", { type: "pass" });
  g = act(g, "p1", { type: "convert", skill: "jijiu", card: red });
  assert.equal(g.players[0].hp, 1);
});
test("active costs and pending Kurou survive serialization, retries and projection isolation", () => {
  let g = general(fixture(), "p0", "sunquan");
  const c = give(g, "p0", "peach");
  const envelope = { revision: g.revision, requestId: "active-cost-retry" };
  const a: Action = { type: "skill", skill: "zhiheng", cards: [c] };
  g = applyAction(g, "p0", a, envelope, fixed);
  const saved = JSON.parse(JSON.stringify(g));
  assert.deepEqual(applyAction(saved, "p0", a, envelope, fixed), g);
  const view = project(g, "p1");
  assert.ok(!JSON.stringify(view).includes(g.players[0].hand[0]));
  view.skillUses.length = 0;
  assert.deepEqual(g.skillUses, ["zhiheng"]);
  g = general(fixture(), "p0", "huanggai");
  g.players[0].hp = 1;
  const peach = give(g, "p1", "peach");
  g = act(g, "p0", { type: "skill", skill: "kurou" });
  g = JSON.parse(JSON.stringify(g));
  g = act(g, "p0", { type: "pass" });
  g = act(g, "p1", { type: "respond", card: peach });
  assert.equal(g.players[0].hand.length, 2);
  assertConservation(g);
});
