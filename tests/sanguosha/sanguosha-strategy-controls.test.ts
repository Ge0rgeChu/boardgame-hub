import test from "node:test";
import assert from "node:assert/strict";
import { project, type Game, type Pending } from "../../src/lib/sanguosha/engine";
import { selection } from "../../src/lib/sanguosha/controls";
import { fixture, give, equip, putJudgment } from "./sanguosha-fixtures";

function daqiao() {
  const g = fixture();
  g.players[0].general = "daqiao";
  g.players[0].sex = "female";
  return g;
}
function redirect(g: Game) {
  const slash = give(g, "p1", "slash");
  g.pending = {
    kind: "liuli",
    actor: "p0",
    effect: {
      kind: "effect",
      source: "p1",
      target: "p0",
      card: slash,
      mode: "normal",
      liuliDone: true,
    },
  };
}

test("Guose accepts one diamond hand or equipment and rejects protected or duplicate targets", () => {
  const g = daqiao();
  const diamond = give(g, "p0", "slash", (c) => c.suit === "diamond");
  const black = give(g, "p0", "slash", (c) => c.suit === "spade");
  const axe = equip(g, "p0", "axe", "weapon");
  const controls = (id: string, target = "p1") =>
    selection(project(g, "p0"), "p0", "guose", [id], [target]);
  assert.equal(controls(diamond).valid, true);
  assert.equal(controls(axe).valid, true);
  assert.equal(controls(black).valid, false);
  g.players[1].general = "luxun";
  assert.equal(controls(diamond).valid, false);
  g.players[1].general = "sunquan";
  putJudgment(g, "p1", "indulgence");
  assert.equal(controls(diamond).valid, false);
  assert.equal(controls(diamond, "p0").valid, false);
});

test("Liuli recalculates distance after paying an offensive horse or weapon", () => {
  const g = daqiao();
  const cost = give(g, "p0", "jink");
  const horse = equip(g, "p0", "chitu", "offensive");
  redirect(g);
  const controls = (id: string) => selection(project(g, "p0"), "p0", "liuli", [id], ["p2"]);
  assert.equal(controls(cost).valid, true);
  assert.equal(controls(horse).valid, false);
  const weapon = equip(g, "p0", "kylin_bow", "weapon");
  assert.equal(controls(horse).valid, true);
  delete g.players[0].equipment.offensive;
  assert.equal(controls(weapon).valid, false);
});

test("Liuli excludes self, attacker, dead roles and empty Kongcheng", () => {
  const g = daqiao(),
    cost = give(g, "p0", "jink");
  redirect(g);
  const controls = (target: string) => selection(project(g, "p0"), "p0", "liuli", [cost], [target]);
  assert.equal(controls("p4").valid, true);
  assert.equal(controls("p1").valid, false);
  assert.equal(controls("p0").valid, false);
  g.players[4].general = "zhugeliang";
  assert.equal(controls("p4").valid, false);
  give(g, "p4", "jink");
  assert.equal(controls("p4").valid, true);
  g.players[4].alive = false;
  assert.equal(controls("p4").valid, false);
});

test("Lijian requires one card and two other distinct men; Kongcheng can only be first", () => {
  const g = fixture();
  g.players[0].general = "diaochan";
  g.players[0].sex = "female";
  g.players[1].general = "zhugeliang";
  g.players[1].sex = g.players[2].sex = "male";
  g.players[3].sex = "female";
  const cost = equip(g, "p0", "crossbow", "weapon");
  give(g, "p2", "jink");
  const controls = (targets: string[]) =>
    selection(project(g, "p0"), "p0", "lijian", [cost], targets);
  assert.equal(controls(["p1", "p2"]).valid, true);
  assert.equal(controls(["p2", "p1"]).valid, false);
  assert.equal(controls(["p1", "p1"]).valid, false);
  assert.equal(controls(["p1", "p0"]).valid, false);
  assert.equal(controls(["p1", "p3"]).valid, false);
  g.skillUses.push("lijian");
  assert.equal(controls(["p1", "p2"]).valid, false);
});

test("Kongcheng blocks new Slash and Duel targets but not an existing response", () => {
  const g = fixture();
  g.players[1].general = "zhugeliang";
  const slash = give(g, "p0", "slash"),
    duel = give(g, "p0", "duel");
  for (const card of [slash, duel])
    assert.equal(selection(project(g, "p0"), "p0", "normal", [card], ["p1"]).valid, false);
  give(g, "p1", "jink");
  assert.equal(selection(project(g, "p0"), "p0", "normal", [slash], ["p1"]).valid, true);
  const answer = g.players[1].hand[0];
  g.pending = {
    kind: "respond",
    actor: "p1",
    source: "p0",
    card: slash,
    need: "jink",
    remaining: 1,
    duel: false,
    ignoreArmor: false,
    armorAttempted: false,
  };
  assert.equal(selection(project(g, "p1"), "p1", "normal", [answer], []).valid, true);
});

test("Kongcheng blocks a Collateral victim and a new Blade follow-up", () => {
  const g = fixture();
  const collateral = give(g, "p0", "collateral"),
    slash = give(g, "p0", "slash");
  equip(g, "p1", "kylin_bow", "weapon");
  g.players[2].general = "zhugeliang";
  assert.equal(
    selection(project(g, "p0"), "p0", "normal", [collateral], ["p1", "p2"]).valid,
    false,
  );
  g.pending = { kind: "weapon", weapon: "blade", actor: "p0", target: "p2", card: slash };
  assert.equal(selection(project(g, "p0"), "p0", "normal", [slash], []).valid, false);
});

test("Guanxing and Biyue choice windows do not enable generic card confirmation", () => {
  const g = fixture();
  const card = give(g, "p0", "slash");
  const prompts: Pending[] = [
    { kind: "guanxing", actor: "p0" },
    { kind: "guanxingArrange", actor: "p0", cards: [g.deck[0]] },
    { kind: "biyue", actor: "p0" },
  ];
  for (const pending of prompts) {
    g.pending = pending;
    assert.equal(selection(project(g, "p0"), "p0", "normal", [card], []).valid, false);
  }
});
