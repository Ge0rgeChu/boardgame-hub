import test from "node:test";
import assert from "node:assert/strict";
import { project } from "../../src/lib/sanguosha/engine";
import { selection } from "../../src/lib/sanguosha/controls";
import { fixture, give, equip } from "./sanguosha-fixtures";

function couple() {
  const g = fixture();
  g.players[0].general = "sunshangxiang";
  g.players[0].sex = "female";
  g.players[1].sex = "male";
  g.players[1].hp--;
  g.players[2].sex = "female";
  g.players[2].hp--;
  return g;
}

test("Jieyin selects two different hand cards and one other wounded male even at full HP", () => {
  const g = couple();
  const first = give(g, "p0", "slash"),
    second = give(g, "p0", "jink");
  const weapon = equip(g, "p0", "crossbow", "weapon");
  const controls = (ids: string[], targets: string[]) =>
    selection(project(g, "p0"), "p0", "jieyin", ids, targets);
  assert.equal(g.players[0].hp, g.players[0].maxHp);
  assert.equal(controls([first, second], ["p1"]).valid, true);
  assert.equal(controls([first, second], ["p1"]).materials, false);
  assert.equal(controls([first], ["p1"]).valid, false);
  assert.equal(controls([first, first], ["p1"]).valid, false);
  assert.equal(controls([first, weapon], ["p1"]).valid, false);
  assert.equal(controls([first, second], ["p2"]).valid, false);
  assert.equal(controls([first, second], ["p0"]).valid, false);
  assert.equal(controls([first, second], ["p1", "p2"]).valid, false);
  g.players[1].hp = g.players[1].maxHp;
  assert.equal(controls([first, second], ["p1"]).valid, false);
});

test("Jieyin hints enforce once-per-turn ownership, phase and living targets", () => {
  const g = couple();
  const cards = [give(g, "p0", "slash"), give(g, "p0", "jink")];
  const controls = () => selection(project(g, "p0"), "p0", "jieyin", cards, ["p1"]);
  g.skillUses.push("jieyin");
  assert.equal(controls().valid, false);
  assert.equal(controls().targetAllowed("p1"), false);
  g.skillUses = [];
  g.players[1].alive = false;
  assert.equal(controls().valid, false);
  g.players[1].alive = true;
  g.players[0].general = "sunquan";
  assert.equal(controls().valid, false);
  g.players[0].general = "sunshangxiang";
  g.phase = "discard";
  assert.equal(controls().valid, false);
  g.phase = "play";
  g.turn = "p1";
  assert.equal(controls().valid, false);
});

test("Qianxun blocks Snatch and Indulgence hints, including against Qicai", () => {
  const g = fixture();
  g.players[0].general = "huangyueying";
  g.players[1].general = "luxun";
  give(g, "p1", "jink");
  const snatch = give(g, "p0", "snatch"),
    indulgence = give(g, "p0", "indulgence"),
    dismantlement = give(g, "p0", "dismantlement"),
    slash = give(g, "p0", "slash");
  const controls = (id: string) => selection(project(g, "p0"), "p0", "normal", [id], ["p1"]);
  assert.equal(controls(snatch).valid, false);
  assert.equal(controls(snatch).targetAllowed("p1"), false);
  assert.equal(controls(indulgence).valid, false);
  assert.equal(controls(dismantlement).valid, true);
  assert.equal(controls(slash).valid, true);
});

test("Lianying and Xiaoji windows never enable generic card confirmation", () => {
  const g = fixture();
  const id = give(g, "p0", "slash");
  for (const skill of ["lianying", "xiaoji"] as const) {
    g.pending = { kind: "lossSkill", actor: "p0", skill, remaining: 1, resume: null };
    const c = selection(project(g, "p0"), "p0", "normal", [id], []);
    assert.equal(c.valid, false);
    assert.equal(c.targetAllowed("p1"), false);
  }
});
