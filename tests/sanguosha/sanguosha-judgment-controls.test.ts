import test from "node:test";
import assert from "node:assert/strict";
import { project, type Pending } from "../../src/lib/sanguosha/engine";
import { selection } from "../../src/lib/sanguosha/controls";
import { fixture, give, equip } from "./sanguosha-fixtures";

function judgmentPrompt(kind: "guicai" | "tiandu") {
  const g = fixture();
  g.players[0].general = "simayi";
  const id = g.deck.shift()!;
  g.processing.push(id);
  g.pending = {
    kind,
    actor: "p0",
    judgment: {
      who: "p1",
      card: id,
      reason: "luoshen",
      retrials: ["p0"],
      index: 0,
      continuation: { kind: "luoshen", actor: "p1" },
    },
  };
  return g;
}

test("Guicai accepts any one own hand card but not equipment or another player's action", () => {
  const g = judgmentPrompt("guicai");
  const hand = give(g, "p0", "slash");
  const equipment = equip(g, "p0", "crossbow", "weapon");
  const view = project(g, "p0");
  assert.equal(selection(view, "p0", "normal", [hand], []).valid, true);
  assert.equal(selection(view, "p0", "normal", [equipment], []).valid, false);
  assert.equal(selection(view, "p0", "normal", [], []).valid, false);
  assert.equal(selection(view, "p0", "normal", [hand], ["p1"]).valid, false);
  give(g, "p1", "jink");
  const other = project(g, "p1");
  assert.equal(selection(other, "p1", "normal", [g.players[1].hand[0]], []).valid, false);
});

test("Qingguo enables only black hand cards for Jink responses", () => {
  const g = fixture();
  g.players[0].general = "zhenji";
  const black = give(g, "p0", "slash", (c) => ["spade", "club"].includes(c.suit));
  const red = give(g, "p0", "slash", (c) => ["heart", "diamond"].includes(c.suit));
  const weapon = equip(g, "p0", "crossbow", "weapon");
  const attack = give(g, "p1", "slash");
  g.pending = {
    kind: "respond",
    actor: "p0",
    source: "p1",
    card: attack,
    need: "jink",
    duel: false,
    ignoreArmor: false,
    armorAttempted: false,
    remaining: 1,
  };
  const usable = (id: string) => selection(project(g, "p0"), "p0", "qingguo", [id], []).valid;
  assert.equal(usable(black), true);
  assert.equal(usable(red), false);
  assert.equal(usable(weapon), false);
  g.players[0].general = "simayi";
  assert.equal(usable(black), false);
  g.players[0].general = "zhenji";
  g.pending.need = "slash";
  assert.equal(usable(black), false);
  g.pending = null;
  assert.equal(usable(black), false);
});

test("Yiji distribution allows only a staged card to one living recipient including self", () => {
  const g = fixture();
  g.players[0].general = "guojia";
  const first = give(g, "p0", "slash"),
    second = give(g, "p0", "jink");
  const unrelated = give(g, "p0", "peach");
  g.pending = { kind: "yijiGive", actor: "p0", cards: [first, second], remaining: 0 };
  const controls = (ids: string[], targets: string[]) =>
    selection(project(g, "p0"), "p0", "normal", ids, targets);
  assert.equal(controls([first], ["p0"]).valid, true);
  assert.equal(controls([second], ["p4"]).valid, true);
  assert.equal(controls([unrelated], ["p1"]).valid, false);
  assert.equal(controls([first, second], ["p1"]).valid, false);
  assert.equal(controls([first], []).valid, false);
  assert.equal(controls([first], ["p1", "p2"]).valid, false);
  g.players[4].alive = false;
  assert.equal(controls([first], ["p4"]).valid, false);
  const other = project(g, "p1");
  assert.equal(other.pending?.cards, null);
  assert.equal(selection(other, "p1", "normal", [first], ["p1"]).valid, false);
});

test("Optional judgment and damage prompts never enable generic card confirmation", () => {
  const g = judgmentPrompt("tiandu");
  const card = give(g, "p0", "slash");
  const prompts: Pending[] = [
    g.pending!,
    { kind: "fankui", actor: "p0", source: "p1" },
    { kind: "yiji", actor: "p0", remaining: 1 },
    { kind: "luoshen", actor: "p0" },
  ];
  for (const pending of prompts) {
    g.pending = pending;
    assert.equal(selection(project(g, "p0"), "p0", "normal", [card], []).valid, false);
  }
});
