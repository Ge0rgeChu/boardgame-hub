import test from "node:test";
import assert from "node:assert/strict";
import { seeded, RESOURCES, shuffled } from "../../src/lib/isle/board";
import {
  createGame,
  createPlayer,
  applyAction,
  projectGame,
  legalSettlements,
  legalRoads,
  handCount,
  type Game,
  type Action,
} from "../../src/lib/isle/game";
import { applyTimedAction, advanceExpiredGame, syncClock } from "../../src/lib/isle/turn-clock";
import { rollDice, uniformIndex, secureRandom } from "../../src/lib/random";
import { validClockSettings } from "../../src/lib/isle/clock-settings";
import { offerRecipients } from "../../src/lib/isle/table-insights";
import {
  turnCueKey,
  discardCueKey,
  attentionCueKey,
  tableAudioCue,
} from "../../src/lib/isle/audio-cues";
function lobby() {
  const g = createGame("TIMETEST", createPlayer("a", "A"), 3, seeded(7));
  for (let i = 1; i < 3; i++) {
    const p = createPlayer(String(i), String(i), i);
    p.ready = true;
    g.players.push(p);
  }
  g.turnSeconds = 120;
  g.stepSeconds = 30;
  return g;
}
function act(g: Game, a: Action, now = 1000, p = g.current) {
  return applyTimedAction(g, g.players[p].id, a, now, seeded(22));
}
function setup() {
  let g = act(lobby(), { type: "start" });
  while (g.phase.startsWith("setup"))
    g = act(
      g,
      g.phase === "setup-settlement"
        ? { type: "settlement", at: legalSettlements(g, g.current, true)[0] }
        : { type: "road", at: legalRoads(g, g.current, g.setupVertex)[0] },
    );
  return g;
}
function invariant(g: Game) {
  for (const r of RESOURCES) {
    assert.equal(g.bank[r] + g.players.reduce((s, p) => s + p.hand[r], 0), 19);
    assert.ok(g.bank[r] >= 0);
    for (const p of g.players) assert.ok(p.hand[r] >= 0);
  }
}
function stock(g: Game, p: number, r: "wood" | "ore", n: number) {
  g.bank[r] -= n;
  g.players[p].hand[r] += n;
}
test("personal alerts override turn sounds and wait for the dice reveal", () => {
  const g = setup(),
    self = projectGame(g, g.players[0].id),
    other = projectGame(g, g.players[1].id);
  assert.equal(tableAudioCue(self)?.cue, "own");
  assert.equal(tableAudioCue(other)?.cue, "turn");
  const discard = { ...other, phase: "discard" as const, pendingDiscards: { 1: 4, 2: 5 } };
  assert.equal(tableAudioCue(discard)?.cue, "attention");
  assert.equal(tableAudioCue(discard, true), null);
  assert.deepEqual(
    tableAudioCue(discard),
    tableAudioCue({ ...discard, revision: 99, pendingDiscards: { 1: 4 } }),
  );
  assert.equal(attentionCueKey({ ...discard, pendingDiscards: { 2: 5 } }), "");
  assert.equal(tableAudioCue({ ...self, phase: "finished" }), null);
  assert.equal(tableAudioCue(null), null);
});
test("robber, theft, free-road and setup prompts only alert the responsible player", () => {
  let g = setup();
  g.players[0].dev.push({ id: "audio-knight", kind: "knight", bought: 0 });
  g = act(g, { type: "play-dev", cardId: "audio-knight" });
  const beforeRoll = projectGame(g, g.players[0].id);
  assert.equal(tableAudioCue(beforeRoll)?.cue, "attention");
  assert.equal(attentionCueKey(projectGame(g, g.players[1].id)), "");
  assert.notEqual(attentionCueKey(beforeRoll), attentionCueKey({ ...beforeRoll, rolled: true }));
  assert.notEqual(attentionCueKey(beforeRoll), attentionCueKey({ ...beforeRoll, phase: "steal" }));
  const roads = { ...beforeRoll, phase: "free-roads" as const, freeRoads: 2 };
  assert.notEqual(attentionCueKey(roads), attentionCueKey({ ...roads, freeRoads: 1 }));
  const opening = act(lobby(), { type: "start" });
  const placed = act(opening, {
    type: "settlement",
    at: legalSettlements(opening, opening.current, true)[0],
  });
  assert.equal(
    tableAudioCue(projectGame(placed, placed.players[placed.current].id))?.cue,
    "attention",
  );
});
test("dice has all 36 ordered outcomes and the exact triangular sum distribution", () => {
  const sums = Array(13).fill(0);
  for (let a = 0; a < 6; a++)
    for (let b = 0; b < 6; b++) {
      let i = 0;
      const d = rollDice(() => [(a + 0.5) / 6, (b + 0.5) / 6][i++]);
      assert.deepEqual(d, [a + 1, b + 1]);
      sums[d[0] + d[1]]++;
    }
  assert.deepEqual(sums.slice(2), [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1]);
  let draws = 0;
  assert.equal(
    uniformIndex(6, () => [4294967295, 4294967292, 17][draws++]),
    5,
  );
  assert.equal(draws, 3);
  assert.throws(() => uniformIndex(0));
  assert.deepEqual(shuffled([1, 2, 3, 4], seeded(1)).sort(), [1, 2, 3, 4]);
});
test("production cryptographic dice empirical audit and exact finite deck composition", () => {
  const n = 180000,
    counts = Array(13).fill(0),
    pairs = Array(36).fill(0);
  for (let i = 0; i < n; i++) {
    const [a, b] = rollDice();
    counts[a + b]++;
    pairs[(a - 1) * 6 + b - 1]++;
  }
  const z = counts.slice(2).map((v, i) => {
    const p = (6 - Math.abs(i - 5)) / 36;
    return (v - n * p) / Math.sqrt(n * p * (1 - p));
  });
  assert.ok(
    z.every((v) => Math.abs(v) < 7),
    JSON.stringify({ counts, z }),
  );
  assert.ok(pairs.every((v) => Math.abs(v - n / 36) < 7 * Math.sqrt(((n / 36) * 35) / 36)));
  const g = createGame("DECKTEST", createPlayer("a", "A"));
  assert.deepEqual(
    Object.fromEntries(
      ["knight", "vp", "roads", "plenty", "monopoly"].map((k) => [
        k,
        g.deck.filter((c) => c === k).length,
      ]),
    ),
    { knight: 14, vp: 5, roads: 2, plenty: 2, monopoly: 2 },
  );
  assert.ok(secureRandom() >= 0 && secureRandom() < 1);
  console.log(
    "CRYPTO_AUDIT",
    JSON.stringify({ n, sums: counts.slice(2), maxAbsZ: Math.max(...z.map(Math.abs)) }),
  );
});
test("host-only valid lobby settings reset readiness; legacy games stay untimed", () => {
  let g = lobby();
  assert.throws(() =>
    act(g, { type: "configure-clock", turnSeconds: 90, stepSeconds: 45 }, 1000, 1),
  );
  for (const n of [-1, 1, 29, 901, NaN, 1.2]) assert.equal(validClockSettings(n, 60), false);
  assert.equal(validClockSettings(0, 60), true);
  assert.equal(validClockSettings(90, 0), false);
  g = act(g, { type: "configure-clock", turnSeconds: 90, stepSeconds: 45 });
  assert.ok(g.players.every((p) => !p.ready));
  assert.equal(g.turnSeconds, 90);
  delete g.turnSeconds;
  g.phase = "roll";
  assert.equal(advanceExpiredGame(g, 999999), g);
});
test("setup shares a deadline for settlement and road; reverse double setup gets fresh clock", () => {
  let g = act(lobby(), { type: "start" });
  const deadline = g.clock!.deadline;
  g = act(g, { type: "settlement", at: legalSettlements(g, 0, true)[0] }, 2000);
  assert.equal(g.clock!.deadline, deadline);
  g = advanceExpiredGame(g, deadline, seeded(2));
  assert.equal(g.setupStep, 1);
  assert.equal(Object.keys(g.roads).length, 1);
  while (g.setupStep < 3) g = advanceExpiredGame(g, g.clock!.deadline, seeded(2));
  assert.equal(g.current, 2);
  assert.equal(g.setupStep, 3);
  assert.equal(g.clock!.key, "setup-3");
  assert.equal(g.clock!.durationMs, 120000);
  invariant(g);
});
test("normal rolls pause for presentation; repeated chat cannot extend deadline; end resets clock", () => {
  let g = setup();
  g = applyTimedAction(g, g.players[0].id, { type: "roll" }, 2000, () => 0);
  assert.equal(g.phase, "main");
  assert.ok(g.clock!.startedAt > 2000);
  const deadline = g.clock!.deadline;
  assert.equal(deadline - g.clock!.startedAt, 119000);
  g = act(g, { type: "chat", text: "hi" }, 9000);
  assert.equal(g.clock!.deadline, deadline);
  assert.equal(advanceExpiredGame(g, deadline - 1), g);
  g = advanceExpiredGame(g, deadline);
  assert.equal(g.current, 1);
  assert.equal(g.phase, "roll");
  assert.equal(g.clock!.deadline, deadline + 120000);
});
test("discard expiry conserves cards, transitions to an independent robber clock and resumes remaining time", () => {
  let g = setup();
  stock(g, 0, "wood", 9);
  stock(g, 1, "ore", 10);
  let i = 0;
  g = applyTimedAction(g, g.players[0].id, { type: "roll" }, 11000, () => [0, 0.99][i++ % 2]);
  assert.equal(g.phase, "discard");
  assert.equal(g.clock!.remainingMs, 110000);
  const target = { ...g.pendingDiscards },
    hands = g.players.map((p) => handCount(p.hand));
  g = advanceExpiredGame(g, g.clock!.deadline, seeded(3));
  assert.equal(g.phase, "robber");
  for (const [p, n] of Object.entries(target))
    assert.equal(handCount(g.players[+p].hand), hands[+p] - n);
  const now = g.clock!.deadline;
  g = advanceExpiredGame(g, now, seeded(4));
  assert.equal(g.phase, "main");
  assert.equal(g.clock!.deadline, now + 110000);
  assert.equal(g.clock!.ending, false);
  invariant(g);
});
test("expired unrolled turn rolls once, waits for animation, then ends without buying", () => {
  let g = setup();
  const t = g.clock!.deadline;
  g = advanceExpiredGame(g, t, () => 0);
  assert.deepEqual(g.dice, [1, 1]);
  assert.equal(g.phase, "main");
  assert.equal(g.clock!.ending, true);
  assert.ok(g.clock!.deadline > t);
  assert.throws(() => act(g, { type: "offer", give: { wood: 1 }, want: { ore: 1 } }, t));
  assert.equal(advanceExpiredGame(g, g.clock!.deadline - 1), g);
  g = advanceExpiredGame(g, g.clock!.deadline);
  assert.equal(g.current, 1);
  assert.equal(g.turn, 2);
  assert.equal(g.clock!.ending, false);
  invariant(g);
});
test("expired roll of seven resolves mandatory steps then ends exactly once", () => {
  let g = setup();
  stock(g, 0, "wood", 10);
  let i = 0;
  g = advanceExpiredGame(g, g.clock!.deadline, () => [0, 0.99][i++ % 2]);
  assert.equal(g.phase, "discard");
  assert.equal(g.clock!.ending, true);
  g = advanceExpiredGame(g, g.clock!.deadline, seeded(3));
  assert.equal(g.phase, "robber");
  g = advanceExpiredGame(g, g.clock!.deadline, seeded(4));
  assert.equal(g.phase, "main");
  assert.equal(g.clock!.remainingMs, 0);
  g = advanceExpiredGame(g, g.clock!.deadline);
  assert.equal(g.current, 1);
  assert.equal(g.turn, 2);
  invariant(g);
});
test("pre-roll knight and free roads pause regular time and return to unrolled phase", () => {
  for (const kind of ["knight", "roads"] as const) {
    let g = setup();
    g.players[0].dev.push({ id: "old", kind, bought: 0 });
    g = act(g, { type: "play-dev", cardId: "old" }, 21000);
    assert.equal(g.clock!.remainingMs, 100000);
    const now = g.clock!.deadline;
    g = advanceExpiredGame(g, now, seeded(5));
    assert.equal(g.phase, "roll");
    assert.equal(g.clock!.deadline, now + 100000);
    assert.equal(g.rolled, false);
    invariant(g);
  }
});
test("robber movement and steal share the same special deadline", () => {
  let g = setup();
  g.players[0].dev.push({ id: "k", kind: "knight", bought: 0 });
  g = act(g, { type: "play-dev", cardId: "k" }, 2000);
  const deadline = g.clock!.deadline,
    t = g.board.tiles.find((t) => t.id !== g.robber)!;
  g.buildings[t.vertices[0]] = { owner: 1, level: 1 };
  g = act(g, { type: "robber", at: t.id }, 3000);
  assert.equal(g.phase, "steal");
  assert.equal(g.clock!.deadline, deadline);
  g = advanceExpiredGame(g, deadline);
  assert.equal(g.phase, "roll");
});
test("trade rejection is eligible, idempotent, visible, resource-neutral and reset on fresh offer", () => {
  let g = setup();
  g.phase = "main";
  stock(g, 0, "wood", 2);
  stock(g, 1, "ore", 2);
  stock(g, 2, "ore", 2);
  g = act(g, { type: "offer", give: { wood: 1 }, want: { ore: 1 } });
  const id = g.offers[0].id,
    before = g.players.map((p) => p.hand);
  assert.deepEqual(offerRecipients(projectGame(g, g.players[0].id), g.offers[0]), [1, 2]);
  assert.throws(() => act(g, { type: "reject", offerId: id }, 2000, 0));
  g = act(g, { type: "reject", offerId: id }, 2000, 1);
  g = act(g, { type: "reject", offerId: id }, 3000, 1);
  assert.deepEqual(g.offers[0].rejected, [1]);
  assert.deepEqual(
    g.players.map((p) => p.hand),
    before,
  );
  assert.deepEqual(projectGame(g, g.players[0].id).offers[0].rejected, [1]);
  assert.throws(() => act(g, { type: "accept", offerId: id }, 4000, 1));
  g = act(g, { type: "offer", give: { wood: 1 }, want: { ore: 1 }, to: 2 });
  assert.equal(g.offers[0].rejected, undefined);
  assert.throws(() => act(g, { type: "reject", offerId: g.offers[0].id }, 5000, 1));
  g = act(g, { type: "accept", offerId: g.offers[0].id }, 5000, 2);
  assert.equal(g.offers.length, 0);
  invariant(g);
});
test("audio cue keys are stable across polls, change each turn, and discard is personal", () => {
  let g = setup();
  const v = projectGame(g, g.players[0].id),
    key = turnCueKey(v);
  assert.equal(key, turnCueKey({ ...v, revision: v.revision + 1 }));
  assert.notEqual(key, turnCueKey({ ...v, turn: v.turn + 1 }));
  assert.equal(discardCueKey(v), "");
  const d = { ...v, phase: "discard" as const, pendingDiscards: { 0: 4 } };
  assert.ok(discardCueKey(d));
  assert.equal(discardCueKey({ ...d, self: 1 }), "");
  g.phase = "finished";
  g.winner = 0;
  g = act(
    g,
    { type: "rematch" },
    1000,
    g.players.findIndex((p) => p.id === g.host),
  );
  assert.equal(g.turnSeconds, 120);
  assert.equal(g.clock, undefined);
});
