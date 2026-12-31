import test from "node:test";
import assert from "node:assert/strict";
import {
  applyAction,
  assertConservation,
  project,
  type Game,
} from "../../src/lib/sanguosha/engine";
import { PRESENTATION_LIMIT, projectPresentation } from "../../src/lib/sanguosha/presentation";
import { act, equip, fixture, give, nullPass } from "./sanguosha-fixtures";

const center = (g: Game) => {
  const v = project(g, "p0");
  return (v.processing.length ? v.processing.slice(-3) : v.discard.slice(-1)).map((c) => c.id);
};

test("Slash and Jink have distinct public cues even when the final center card is unchanged", () => {
  let g = fixture();
  const slash = give(g, "p0", "slash"),
    jink = give(g, "p1", "jink");
  const hidden = give(g, "p2", "peach");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  const before = center(g);
  g = act(g, "p1", { type: "respond", card: jink });
  assert.deepEqual(center(g), before);
  const cues = project(g, "p0").presentation;
  assert.deepEqual(
    cues.events.map((e) => [e.sequence, e.revision, e.kind, e.actor, e.targets, e.card.name]),
    [
      [1, 1, "play", "p0", ["p1"], "slash"],
      [2, 2, "respond", "p1", ["p0"], "jink"],
    ],
  );
  for (const seat of g.players) {
    const view = project(g, seat.id);
    assert.deepEqual(view.presentation, cues);
    assert.ok(!JSON.stringify(view.presentation).includes(hidden));
    assert.equal(view.players.find((p) => p.id !== seat.id)!.hand, null);
  }
});

test("Equipment use emits its own cue pointing at the actor's equipment area", () => {
  let g = fixture();
  const card = give(g, "p0", "crossbow");
  g = act(g, "p0", { type: "play", card });
  assert.deepEqual(center(g), []);
  assert.equal(g.players[0].equipment.weapon, card);
  assert.deepEqual(
    project(g, "p0").presentation.events.map((e) => [e.kind, e.targets, e.card.id]),
    [["equip", ["p0"], card]],
  );
});

test("Converted cards retain only the revealed semantic card after virtual state is cleaned", () => {
  let g = fixture();
  g.players[0].general = "guanyu";
  const red = give(g, "p0", "peach"),
    jink = give(g, "p1", "jink");
  const physical = g.cards[red];
  g = act(g, "p0", { type: "convert", skill: "wusheng", card: red, targets: ["p1"] });
  const cue = project(g, "p1").presentation.events[0];
  assert.equal(cue.card.name, "slash");
  assert.equal(cue.card.suit, physical.suit);
  assert.equal(cue.card.rank, physical.rank);
  assert.deepEqual(Object.keys(cue.card).sort(), ["id", "name", "rank", "suit"]);
  assert.equal("subcards" in cue.card, false);
  assert.equal("fromHand" in cue.card, false);
  g = act(g, "p1", { type: "respond", card: jink });
  assert.equal(g.virtual[cue.card.id], undefined);
  assert.deepEqual(project(JSON.parse(JSON.stringify(g)), "p3").presentation.events[0], cue);
  assertConservation(g);
});

test("Spear materials produce one public virtual Slash without revealing material IDs", () => {
  let g = fixture();
  equip(g, "p0", "spear", "weapon");
  const red = give(g, "p0", "peach"),
    black = give(g, "p0", "duel");
  g = act(g, "p0", { type: "spear", cards: [red, black], targets: ["p1"] });
  const view = project(g, "p4").presentation;
  assert.equal(view.events.length, 1);
  assert.deepEqual(
    [view.events[0].card.name, view.events[0].card.suit, view.events[0].card.rank],
    ["slash", "none", 0],
  );
  assert.ok(!JSON.stringify(view).includes(red));
  assert.ok(!JSON.stringify(view).includes(black));
  assertConservation(g);
});

test("Longdan response emits Jink semantics rather than its original Slash material", () => {
  let g = fixture();
  g.players[1].general = "zhaoyun";
  const slash = give(g, "p0", "slash"),
    material = give(g, "p1", "slash");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  g = act(g, "p1", { type: "convert", skill: "longdan", card: material });
  const cue = project(g, "p3").presentation.events.at(-1)!;
  assert.deepEqual(
    [cue.kind, cue.actor, cue.targets, cue.card.name],
    ["respond", "p1", ["p0"], "jink"],
  );
  assert.ok(!JSON.stringify(cue).includes(material));
});

test("Forced Slash records the real card user and fixed target without duplicating the request", () => {
  let g = fixture();
  const collateral = give(g, "p0", "collateral"),
    slash = give(g, "p1", "slash");
  equip(g, "p1", "crossbow", "weapon");
  g = nullPass(act(g, "p0", { type: "play", card: collateral, targets: ["p1", "p2"] }));
  assert.equal(g.pending?.kind, "collateral");
  g = act(g, "p1", { type: "respond", card: slash });
  const events = project(g, "p4").presentation.events;
  assert.deepEqual(
    events.map((e) => [e.kind, e.actor, e.targets, e.card.name]),
    [
      ["play", "p0", ["p1", "p2"], "collateral"],
      ["play", "p1", ["p2"], "slash"],
    ],
  );
});

test("Private draws, gifts and Guanxing candidates do not create presentation cues", () => {
  let g = fixture();
  g.players[0].general = "liubei";
  const secret = give(g, "p0", "jink");
  g = act(g, "p0", { type: "skill", skill: "rende", cards: [secret], target: "p1" });
  assert.deepEqual(project(g, "p3").presentation, { sequence: 0, events: [] });
  g.players[0].general = "zhugeliang";
  g.pending = { kind: "guanxing", actor: "p0" };
  g = act(g, "p0", { type: "invoke" });
  assert.equal(g.pending?.kind, "guanxingArrange");
  assert.deepEqual(project(g, "p3").presentation, { sequence: 0, events: [] });
  if (g.pending?.kind === "guanxingArrange") {
    const candidates = g.pending.cards;
    assert.ok(!candidates.some((id) => JSON.stringify(project(g, "p3").presentation).includes(id)));
    g = act(g, "p0", { type: "arrange", top: candidates, bottom: [] });
    assert.deepEqual(project(g, "p3").presentation, { sequence: 0, events: [] });
  }
});

test("Duplicate and rejected actions cannot persist additional presentation events", () => {
  let g = fixture();
  const slash = give(g, "p0", "slash"),
    wrong = give(g, "p1", "peach");
  const before = JSON.stringify(g);
  assert.throws(() =>
    applyAction(
      g,
      "p0",
      { type: "play", card: slash, targets: ["p3"] },
      { revision: g.revision, requestId: "presentation-illegal" },
    ),
  );
  assert.equal(JSON.stringify(g), before);
  const envelope = { revision: g.revision, requestId: "presentation-duplicate" };
  g = applyAction(g, "p0", { type: "play", card: slash, targets: ["p1"] }, envelope);
  const acknowledged = JSON.stringify(g);
  const duplicate = applyAction(g, "p0", { type: "play", card: slash, targets: ["p1"] }, envelope);
  assert.equal(duplicate, g);
  assert.equal(JSON.stringify(duplicate), acknowledged);
  assert.throws(() => act(g, "p1", { type: "respond", card: wrong }));
  assert.equal(JSON.stringify(g), acknowledged);
});

test("The event ring remains bounded through real consecutive Slash/Jink actions", () => {
  let g = fixture();
  g.players[0].general = "zhangfei";
  for (let i = 0; i < 10; i++) {
    const slash = give(g, "p0", "slash"),
      jink = give(g, "p1", "jink");
    g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
    g = act(g, "p1", { type: "respond", card: jink });
  }
  const cues = project(g, "p0").presentation;
  assert.equal(cues.sequence, 20);
  assert.equal(cues.events.length, PRESENTATION_LIMIT);
  assert.equal(cues.events[0].sequence, 5);
  assert.equal(cues.events.at(-1)!.sequence, 20);
  assertConservation(g);
});

test("Older v5 saves start with an empty projection and gain a sequence on their next public use", () => {
  let g = fixture();
  delete g.presentation;
  g = JSON.parse(JSON.stringify(g));
  const old = JSON.stringify(g);
  assert.deepEqual(project(g, "p2").presentation, { sequence: 0, events: [] });
  assert.equal(JSON.stringify(g), old);
  const card = give(g, "p0", "crossbow");
  g = act(g, "p0", { type: "play", card });
  assert.equal(project(g, "p2").presentation.sequence, 1);
});

test("Projection allowlists nested event fields and does not alias authoritative state", () => {
  let g = fixture();
  const card = give(g, "p0", "crossbow");
  g = act(g, "p0", { type: "play", card });
  const event = g.presentation!.events[0];
  Object.assign(event, { privateOrder: ["secret-seat"], arbitrary: "not public" });
  Object.assign(event.card, { subcards: ["private-material"], fromHand: true });
  const projected = projectPresentation(g.presentation);
  assert.deepEqual(Object.keys(projected.events[0]).sort(), [
    "actor",
    "card",
    "kind",
    "revision",
    "sequence",
    "targets",
  ]);
  assert.deepEqual(Object.keys(projected.events[0].card).sort(), ["id", "name", "rank", "suit"]);
  assert.ok(!JSON.stringify(projected).includes("private"));
  projected.events[0].targets.push("p4");
  projected.events[0].card.name = "changed";
  assert.deepEqual(g.presentation!.events[0].targets, ["p0"]);
  assert.equal(g.presentation!.events[0].card.name, "crossbow");
});
