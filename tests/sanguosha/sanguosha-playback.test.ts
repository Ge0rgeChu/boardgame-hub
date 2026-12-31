import test from "node:test";
import assert from "node:assert/strict";
import type { PublicCardCue } from "../../src/lib/sanguosha/presentation";
import {
  describePublicCue,
  latestPublicCue,
  planPresentation,
  presentationTiming,
  MAX_PRESENTATION_BATCH,
  type PlaybackInput,
} from "../../src/lib/sanguosha/presentation-playback";

const cue = (sequence: number, kind: PublicCardCue["kind"] = "play"): PublicCardCue => ({
  sequence,
  revision: sequence,
  kind,
  actor: "p0",
  targets: ["p1"],
  card: {
    id: `card-${sequence}`,
    name: kind === "respond" ? "jink" : kind === "equip" ? "crossbow" : "slash",
    suit: "spade",
    rank: 7,
  },
});
const input = (sequence = 1, events = [cue(sequence)]): PlaybackInput => ({
  code: "STESTCODE",
  roomRevision: sequence,
  revision: sequence,
  presentation: { sequence, events },
  connected: true,
  visible: true,
  enabled: true,
});

test("First entry and explicit restore set a baseline without replaying public history", () => {
  const first = planPresentation(null, input(9, [cue(8), cue(9)]));
  assert.equal(first.reason, "baseline");
  assert.deepEqual(first.events, []);
  assert.equal(latestPublicCue(input(9).presentation)?.sequence, 9);
  assert.deepEqual(planPresentation(null, input(9)).events, []);
});

test("A new contiguous public cue plays once, while the same sequence and timer polls do not replay", () => {
  const baseline = planPresentation(null, input());
  const next = planPresentation(baseline.cursor, input(2));
  assert.equal(next.reason, "advance");
  assert.deepEqual(
    next.events.map((c) => c.sequence),
    [2],
  );
  const duplicate = planPresentation(next.cursor, { ...input(2), roomRevision: 3 });
  assert.equal(duplicate.reason, "same");
  assert.deepEqual(duplicate.events, []);
});

test("Out-of-order sequence or revision cannot regress the cursor or replay a card", () => {
  const baseline = planPresentation(null, input(5));
  for (const old of [input(4), { ...input(6), roomRevision: 5, revision: 4 }]) {
    const next = planPresentation(baseline.cursor, old);
    assert.equal(next.reason, "stale");
    assert.deepEqual(next.cursor, baseline.cursor);
    assert.deepEqual(next.events, []);
  }
});

test("A same-room rematch skipped between polls resets game counters without suppressing the new game", () => {
  const old = planPresentation(null, { ...input(20), revision: 60, roomRevision: 100 });
  const rematch = planPresentation(old.cursor, { ...input(0, []), revision: 2, roomRevision: 103 });
  assert.equal(rematch.reason, "baseline");
  assert.deepEqual(rematch.events, []);
  const next = planPresentation(rematch.cursor, {
    ...input(1, [{ ...cue(1), revision: 3 }]),
    revision: 3,
    roomRevision: 104,
  });
  assert.equal(next.reason, "advance");
  assert.equal(next.events.length, 1);
});

test("An older room payload cannot masquerade as a rematch even with higher game counters", () => {
  const current = planPresentation(null, { ...input(3), roomRevision: 100 });
  const stale = planPresentation(current.cursor, { ...input(9), roomRevision: 99 });
  assert.equal(stale.reason, "stale");
  assert.deepEqual(stale.cursor, current.cursor);
  assert.deepEqual(stale.events, []);
});

test("Conflicting game data under the same room revision is ignored conservatively", () => {
  const current = planPresentation(null, { ...input(3), roomRevision: 100 });
  const inconsistent = planPresentation(current.cursor, { ...input(4), roomRevision: 100 });
  assert.equal(inconsistent.reason, "stale");
  assert.deepEqual(inconsistent.cursor, current.cursor);
});

test("A different room establishes an independent baseline", () => {
  const old = planPresentation(null, input(5));
  const next = planPresentation(old.cursor, { ...input(6), code: "SOTHERROM" });
  assert.equal(next.reason, "baseline");
  assert.deepEqual(next.events, []);
});

test("Hidden, disconnected and disabled intervals cannot become a reconnect replay", () => {
  for (const flag of ["visible", "connected", "enabled"] as const) {
    const first = planPresentation(null, input(1));
    const hidden = planPresentation(first.cursor, { ...input(2), [flag]: false });
    assert.equal(hidden.reason, "disabled");
    const returned = planPresentation(hidden.cursor, input(3));
    assert.equal(returned.reason, "baseline");
    assert.deepEqual(returned.events, []);
    assert.equal(planPresentation(returned.cursor, input(4)).reason, "advance");
  }
});

test("Missing ring entries, duplicates or future-revision cues are skipped rather than guessed", () => {
  const baseline = planPresentation(null, input(1));
  for (const broken of [
    input(3, [cue(3)]),
    input(3, [cue(2), cue(2)]),
    input(2, [{ ...cue(2), revision: 99 }]),
  ]) {
    const next = planPresentation(baseline.cursor, broken);
    assert.equal(next.reason, "gap");
    assert.deepEqual(next.events, []);
    assert.equal(next.cursor.sequence, broken.presentation!.sequence);
  }
});

test("Rapid updates are bounded and a large backlog is dropped to the current state", () => {
  const baseline = planPresentation(null, input(1));
  const batch = Array.from({ length: MAX_PRESENTATION_BATCH }, (_, i) => cue(i + 2));
  assert.equal(planPresentation(baseline.cursor, input(4, batch)).events.length, 3);
  const backlog = planPresentation(baseline.cursor, input(7, [cue(7)]));
  assert.equal(backlog.reason, "backlog");
  assert.deepEqual(backlog.events, []);
  assert.equal(planPresentation(backlog.cursor, input(8)).reason, "advance");
});

test("A large game revision gap does not replay an old public cue as if it just happened", () => {
  const baseline = planPresentation(null, input(1));
  const next = planPresentation(baseline.cursor, { ...input(2), revision: 20, roomRevision: 30 });
  assert.equal(next.reason, "gap");
  assert.deepEqual(next.events, []);
});

test("Legacy saves with no presentation start from zero and cannot invent a previous event", () => {
  const legacy = planPresentation(null, { ...input(0, []), presentation: undefined });
  assert.equal(legacy.cursor.sequence, 0);
  assert.equal(latestPublicCue(undefined), null);
  assert.equal(planPresentation(legacy.cursor, input(1)).events.length, 1);
  assert.equal(latestPublicCue({ sequence: 3, events: [cue(2)] }), null);
});

test("Returning from an older server payload cannot replay cues from before the known game revision", () => {
  const legacy = planPresentation(null, {
    ...input(0, []),
    revision: 30,
    roomRevision: 40,
    presentation: undefined,
  });
  const returned = planPresentation(legacy.cursor, {
    ...input(2, [
      { ...cue(1), revision: 19 },
      { ...cue(2), revision: 20 },
    ]),
    revision: 31,
    roomRevision: 41,
  });
  assert.equal(returned.reason, "gap");
  assert.deepEqual(returned.events, []);
  const fresh = planPresentation(returned.cursor, {
    ...input(3, [{ ...cue(3), revision: 32 }]),
    revision: 32,
    roomRevision: 42,
  });
  assert.equal(fresh.reason, "advance");
  assert.equal(fresh.events.length, 1);
});

test("Captions distinguish responses and equipment without claiming damage or card outcomes", () => {
  const names = (id: string) => (id === "p0" ? "甲" : "乙");
  const cards = (name: string) =>
    ({ jink: "闪", slash: "杀", peach: "桃", crossbow: "诸葛连弩", nullification: "无懈可击" })[
      name
    ] ?? name;
  assert.equal(describePublicCue(cue(1), names, cards), "甲使用杀 → 乙");
  assert.equal(describePublicCue(cue(2, "respond"), names, cards), "甲打出闪，回应乙");
  assert.equal(describePublicCue(cue(3, "equip"), names, cards), "甲装备诸葛连弩");
  const response = cue(4, "respond");
  assert.equal(
    describePublicCue({ ...response, card: { ...response.card, name: "peach" } }, names, cards),
    "甲用桃救援乙",
  );
  assert.equal(
    describePublicCue(
      { ...response, card: { ...response.card, name: "nullification" } },
      names,
      cards,
    ),
    "甲使用无懈可击，针对乙的锦囊",
  );
  assert.equal(
    describePublicCue({ ...response, card: { ...response.card, name: "slash" } }, names, cards),
    "甲打出杀，回应乙",
  );
});

test("Fast mode reduces decorative time while the maximum experimental cue stays bounded", () => {
  for (const equip of [false, true]) {
    assert.ok(
      presentationTiming("fast", equip).duration < presentationTiming("normal", equip).duration,
    );
    assert.ok(presentationTiming("normal", equip).duration <= 900);
  }
});
