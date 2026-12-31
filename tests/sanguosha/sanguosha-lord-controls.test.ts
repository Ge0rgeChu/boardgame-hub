import test from "node:test";
import assert from "node:assert/strict";
import { project, type Game } from "../../src/lib/sanguosha/engine";
import { selection } from "../../src/lib/sanguosha/controls";
import { fixture, give, equip } from "./sanguosha-fixtures";

function helperWindow(g: Game, actor: string, need: "slash" | "jink") {
  g.pending = {
    kind: "lordAid",
    actor,
    lord: "p0",
    need,
    use: "play",
    targets: ["p2"],
    order: [actor],
    index: 0,
    armorAttempted: false,
    resume: null,
  };
}

test("Rende permits multiple hand cards to one other living role without using equipment", () => {
  const g = fixture();
  g.players[0].general = "liubei";
  const a = give(g, "p0", "slash"),
    b = give(g, "p0", "jink"),
    w = equip(g, "p0", "crossbow", "weapon");
  const controls = (cards: string[], targets: string[]) =>
    selection(project(g, "p0"), "p0", "rende", cards, targets);
  assert.equal(controls([a, b], ["p1"]).valid, true);
  assert.equal(controls([a], ["p1"]).valid, true);
  assert.equal(controls([a, a], ["p1"]).valid, false);
  assert.equal(controls([w], ["p1"]).valid, false);
  assert.equal(controls([], ["p1"]).valid, false);
  assert.equal(controls([a], ["p0"]).valid, false);
  assert.equal(controls([a], ["p1", "p2"]).valid, false);
  g.players[1].alive = false;
  assert.equal(controls([a], ["p1"]).valid, false);
});

test("Active Jijiang uses no materials and the lord's own range, Slash limit and legal target", () => {
  const g = fixture();
  g.players[0].general = "liubei";
  const hand = give(g, "p0", "slash");
  const controls = (target: string, cards: string[] = []) =>
    selection(project(g, "p0"), "p0", "jijiang", cards, [target]);
  assert.equal(controls("p1").valid, true);
  assert.equal(controls("p1", [hand]).valid, false);
  assert.equal(controls("p2").valid, false);
  equip(g, "p0", "kylin_bow", "weapon");
  assert.equal(controls("p2").valid, true);
  g.players[2].general = "zhugeliang";
  assert.equal(controls("p2").valid, false);
  g.slashUsed = 1;
  assert.equal(controls("p1").valid, false);
  g.slashUsed = 0;
  g.players[0].role = "loyalist";
  assert.equal(controls("p1").valid, false);
});

test("Lord-aid helpers use their own Wusheng or Spear without selecting new targets", () => {
  const g = fixture();
  g.players[0].general = "liubei";
  g.players[1].general = "guanyu";
  const red = give(g, "p1", "slash", (c) => c.suit === "heart" || c.suit === "diamond");
  const other = give(g, "p1", "jink");
  equip(g, "p1", "spear", "weapon");
  helperWindow(g, "p1", "slash");
  const view = project(g, "p1");
  assert.equal(selection(view, "p1", "wusheng", [red], []).valid, true);
  assert.equal(selection(view, "p1", "wusheng", [red], ["p3"]).valid, false);
  assert.equal(selection(view, "p1", "spear", [red, other], []).valid, true);
  assert.equal(selection(view, "p1", "normal", [red], []).targetAllowed("p2"), false);
  assert.equal(selection(project(g, "p0"), "p0", "normal", [], []).valid, false);
});

test("Hujia helpers can use Qingguo black hand cards and have no free generic confirmation", () => {
  const g = fixture();
  g.players[0].general = "caocao";
  g.players[1].general = "zhenji";
  const black = give(g, "p1", "slash", (c) => c.suit === "spade" || c.suit === "club");
  const red = give(g, "p1", "slash", (c) => c.suit === "heart" || c.suit === "diamond");
  helperWindow(g, "p1", "jink");
  const view = project(g, "p1");
  assert.equal(selection(view, "p1", "qingguo", [black], []).valid, true);
  assert.equal(selection(view, "p1", "qingguo", [red], []).valid, false);
  assert.equal(selection(view, "p1", "normal", [], []).valid, false);
});

test("Jianxiong is an explicit optional skill window, not a generic card action", () => {
  const g = fixture();
  g.players[0].general = "caocao";
  const attack = give(g, "p1", "slash"),
    own = give(g, "p0", "jink");
  g.pending = { kind: "jianxiong", actor: "p0", damageCard: attack };
  assert.equal(selection(project(g, "p0"), "p0", "normal", [own], []).valid, false);
  assert.equal(selection(project(g, "p0"), "p0", "normal", [], []).valid, false);
});
