import test from "node:test";
import assert from "node:assert/strict";
import { project } from "../../src/lib/sanguosha/engine";
import { selection } from "../../src/lib/sanguosha/controls";
import { fixture, give, equip } from "./sanguosha-fixtures";

test("Hand guidance distinguishes missing cards, unusable cards and ready confirmation", () => {
  const g = fixture();
  const jink = give(g, "p0", "jink"),
    draw = give(g, "p0", "ex_nihilo");
  const view = project(g, "p0");
  const empty = selection(view, "p0", "normal", [], []);
  assert.equal(empty.valid, false);
  assert.match(empty.hint, /先选择/);
  const unusable = selection(view, "p0", "normal", [jink], []);
  assert.equal(unusable.valid, false);
  assert.match(unusable.hint, /不符合/);
  const ready = selection(view, "p0", "normal", [draw], []);
  assert.equal(ready.valid, true);
  assert.match(ready.hint, /可以确认/);
});

test("Fanjian projected controls select one other living role without card materials", () => {
  const g = fixture();
  g.players[0].general = "zhouyu";
  const card = give(g, "p0", "slash");
  const view = project(g, "p0");
  const ready = selection(view, "p0", "fanjian", [], ["p2"]);
  assert.equal(ready.valid, true);
  assert.equal(ready.materials, false);
  assert.equal(ready.maxTargets, 1);
  assert.equal(ready.targetAllowed("p0"), false);
  assert.equal(ready.targetAllowed("p2"), true);
  assert.equal(selection(view, "p0", "fanjian", [card], ["p2"]).valid, false);
  assert.equal(selection(view, "p0", "fanjian", [], []).valid, false);
  assert.equal(selection(view, "p0", "fanjian", [], ["p1", "p2"]).valid, false);
  g.players[2].alive = false;
  assert.equal(selection(project(g, "p0"), "p0", "fanjian", [], ["p2"]).valid, false);
});

test("Fanjian hints enforce ownership, once-per-play use, hand and phase eligibility", () => {
  const g = fixture();
  g.players[0].general = "zhouyu";
  const eligible = () => selection(project(g, "p0"), "p0", "fanjian", [], ["p1"]);
  assert.equal(eligible().valid, false);
  give(g, "p0", "slash");
  assert.equal(eligible().valid, true);
  g.skillUses.push("fanjian");
  assert.equal(eligible().valid, false);
  assert.equal(eligible().targetAllowed("p1"), false);
  g.skillUses = [];
  g.phase = "discard";
  assert.equal(eligible().valid, false);
  g.phase = "play";
  g.players[0].general = "sunquan";
  assert.equal(eligible().valid, false);
  g.players[0].general = "zhouyu";
  g.turn = "p1";
  assert.equal(eligible().valid, false);
});

test("Qicai permits a distant Snatch but preserves Slash distance and nonempty zones", () => {
  const g = fixture();
  g.players[0].general = "huangyueying";
  const snatch = give(g, "p0", "snatch"),
    slash = give(g, "p0", "slash");
  give(g, "p2", "jink");
  const controls = (card: string) => selection(project(g, "p0"), "p0", "normal", [card], ["p2"]);
  assert.equal(controls(snatch).valid, true);
  assert.equal(controls(slash).valid, false);
  equip(g, "p2", "dilu", "defensive");
  assert.equal(controls(snatch).valid, true);
  g.players[0].general = "sunquan";
  assert.equal(controls(snatch).valid, false);
  g.players[0].general = "huangyueying";
  g.players[2].hand = [];
  g.players[2].equipment = {};
  assert.equal(controls(snatch).valid, false);
});

test("Jizhi, Yingzi and Fanjian suit prompts do not enable generic card confirmation", () => {
  const g = fixture();
  g.players[0].general = "zhouyu";
  const own = give(g, "p0", "slash");
  for (const pending of [
    { kind: "jizhi", actor: "p0", resume: null } as const,
    { kind: "drawSkill", actor: "p0", skill: "yingzi" } as const,
    { kind: "fanjian", actor: "p0", source: "p1" } as const,
  ]) {
    g.pending = pending;
    const view = project(g, "p0");
    assert.equal(selection(view, "p0", "normal", [own], []).valid, false);
    assert.equal(selection(view, "p0", "fanjian", [], ["p1"]).valid, false);
    assert.equal(selection(view, "p0", "normal", [], []).valid, false);
  }
});
