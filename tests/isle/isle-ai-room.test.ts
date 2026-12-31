import test from "node:test";
import assert from "node:assert/strict";
import { RESOURCES, seeded } from "../../src/lib/isle/board";
import {
  applyAction,
  createGame,
  createPlayer,
  handCount,
  legalRoads,
  legalSettlements,
  projectGame,
  type Action,
  type Game,
} from "../../src/lib/isle/game";
import { initSeafarers } from "../../src/lib/isle/seafarers";
import { advanceExpiredGame, applyTimedAction } from "../../src/lib/isle/turn-clock";
import {
  BOT_DELAY,
  advanceRoom,
  applyRoomAction,
  expireRoom,
  hasBots,
  pendingBot,
} from "../../src/lib/isle/bots";

const T0 = 1_000_000;
/** A lobby owned by a person, with seats for bots to be added. */
function lobby(capacity = 4, turnSeconds = 0): Game {
  const g = createGame("AIROOM23", createPlayer("a".repeat(64), "Host"), capacity, seeded(5));
  g.turnSeconds = turnSeconds;
  g.stepSeconds = 30;
  return g;
}
const host = (g: Game) => g.host;
const hostSeat = (g: Game) => g.players.findIndex((p) => p.id === g.host);
const add = (g: Game, level: string) => applyAction(g, host(g), { type: "add-bot", level });
function started(levels = ["easy", "medium", "hard"], turnSeconds = 0, seed = 8): Game {
  let g = lobby(4, turnSeconds);
  for (const level of levels) g = add(g, level);
  return applyRoomAction(g, host(g), { type: "start" }, T0, seeded(seed));
}
/** Poll like a browser until `stop` holds; a person in turn plays the first legal move. */
function run(g: Game, stop: (g: Game) => boolean, seed = 9, start = T0) {
  const random = seeded(seed);
  let now = start,
    botMoves = 0;
  for (let i = 0; i < 4000 && !stop(g); i++) {
    now += 1200;
    const next = advanceRoom(g, now, { random });
    if (next !== g) {
      botMoves++;
      g = next;
      continue;
    }
    if (pendingBot(g)) continue;
    const seat = hostSeat(g),
      id = g.players[seat].id;
    let action: Action | undefined;
    if (g.phase === "discard" && g.pendingDiscards[seat]) {
      const cards = { wood: 0, brick: 0, wool: 0, grain: 0, ore: 0 };
      let owed = g.pendingDiscards[seat];
      for (const r of RESOURCES)
        while (owed && cards[r] < g.players[seat].hand[r]) {
          cards[r]++;
          owed--;
        }
      action = { type: "discard", cards };
    } else if (g.current !== seat) continue;
    else if (g.phase === "setup-settlement")
      action = { type: "settlement", at: legalSettlements(g, seat, true)[0] };
    else if (g.phase === "setup-road")
      action = { type: "road", at: legalRoads(g, seat, g.setupVertex)[0] };
    else if (g.phase === "roll") action = { type: "roll" };
    else if (g.phase === "robber")
      action = { type: "robber", at: g.board.tiles.find((t) => t.id !== g.robber)!.id };
    else if (g.phase === "steal") action = { type: "steal", victim: g.victims[0] };
    else if (g.phase === "main") action = { type: "end" };
    if (action) g = applyRoomAction(g, id, action, now, random);
  }
  return { g, now, botMoves };
}

test("the host adds AI seats with a level, and only in the base game for up to four", () => {
  let g = lobby();
  const guest = createPlayer("b".repeat(64), "Guest", 1);
  g.players.push(guest);
  assert.throws(() => applyAction(g, guest.id, { type: "add-bot", level: "easy" }), /房主/);
  assert.throws(() => add(g, "expert"), /难度/);
  g = add(add(g, "easy"), "hard");
  assert.deepEqual(
    g.players.map((p) => [p.name, p.bot, p.ready]),
    [
      ["Host", undefined, false],
      ["Guest", undefined, false],
      ["AI 1", "easy", true],
      ["AI 2", "hard", true],
    ],
  );
  assert.equal(new Set(g.players.map((p) => p.color)).size, 4);
  assert.ok(g.players.slice(2).every((p) => p.key.startsWith("bot:")));
  assert.match(g.log.at(-1)!.text, /AI 2（AI · 困难）/);
  assert.throws(() => add(g, "medium"), /座位已满/);
  assert.throws(() => add(lobby(6), "easy"), /基础版/);
  const sea = lobby();
  initSeafarers(sea, "shores", 4, seeded(1));
  assert.throws(() => add(sea, "easy"), /基础版/);
});

test("AI seats can be removed before the start and take the lowest free number again", () => {
  let g = add(add(lobby(), "easy"), "medium");
  g = applyAction(g, host(g), { type: "kick", playerId: g.players[1].id });
  assert.deepEqual(
    g.players.map((p) => p.name),
    ["Host", "AI 2"],
  );
  g = add(g, "hard");
  assert.deepEqual(
    g.players.map((p) => [p.name, p.bot]),
    [
      ["Host", undefined],
      ["AI 2", "medium"],
      ["AI 1", "hard"],
    ],
  );
  const s = started();
  assert.throws(() => applyAction(s, host(s), { type: "add-bot", level: "easy" }));
  assert.throws(() =>
    applyAction(s, host(s), { type: "kick", playerId: s.players.find((p) => p.bot)!.id }),
  );
});

test("AI seats stay ready through clock changes and never inherit the room", () => {
  let g = add(add(lobby(), "easy"), "medium");
  g = applyAction(g, host(g), { type: "configure-clock", turnSeconds: 60, stepSeconds: 30 });
  assert.ok(g.players.filter((p) => p.bot).every((p) => p.ready));
  const left = applyAction(g, host(g), { type: "leave" });
  assert.deepEqual([left.players.length, left.host], [0, ""]);
  const guest = createPlayer("b".repeat(64), "Guest", 3);
  g.players.push(guest);
  const passed = applyAction(g, host(g), { type: "leave" });
  assert.equal(passed.host, guest.id);
  assert.equal(passed.players.filter((p) => p.bot).length, 2);
});

test("labels are public but an AI seat exposes no credential or schedule", () => {
  const g = started(),
    view = projectGame(g, host(g));
  assert.deepEqual(view.players.map((p) => p.bot).sort(), ["easy", "hard", "medium", undefined]);
  assert.ok(view.players.every((p) => !("key" in p)));
  assert.ok(!("ai" in view));
  assert.ok(g.ai, "the server keeps the schedule");
});

test("one person and three AIs play a whole game through room reads", () => {
  const { g, botMoves } = run(started(), (g) => g.phase === "finished");
  assert.equal(g.phase, "finished");
  assert.ok(botMoves > 100);
  const result = projectGame(g, host(g));
  for (const [i, player] of result.players.entries()) {
    assert.deepEqual(player.hand, i === result.self ? g.players[i].hand : null);
    assert.deepEqual(player.dev, i === result.self ? g.players[i].dev : null);
  }
  const recap = applyAction(g, host(g), { type: "rematch" }).previousResult!;
  assert.deepEqual(
    recap.players.map((p) => p.victoryCards),
    g.players.map((p) => p.dev.filter((card) => card.kind === "vp").length),
  );
  for (const r of RESOURCES)
    assert.equal(g.bank[r] + g.players.reduce((n, p) => n + p.hand[r], 0), 19);
});

test("an AI waits for its delay, then makes exactly one move per read", () => {
  let g = started();
  while (!g.players[g.current].bot) g = run(g, (x) => !!x.players[x.current].bot).g;
  const due = g.ai!.at;
  assert.ok(due > 0);
  assert.equal(advanceRoom(g, due - 1), g, "nothing happens before the delay has passed");
  const moved = advanceRoom(g, due, { random: seeded(1) });
  assert.notEqual(moved, g);
  assert.equal(Object.keys(moved.buildings).length, Object.keys(g.buildings).length + 1);
  assert.equal(advanceRoom(moved, due), moved, "the next move has its own delay");
  assert.ok(moved.ai!.at >= due + BOT_DELAY.step);
});

test("simultaneous readers apply an AI move once: the revision check rejects the second", () => {
  let g = started();
  while (!g.players[g.current].bot) g = run(g, (x) => !!x.players[x.current].bot).g;
  // The route's loop, with a compare-and-swap store in place of D1.
  const store = { state: JSON.stringify(g), revision: 7 };
  const read = () => ({ g: JSON.parse(store.state) as Game, revision: store.revision });
  const commit = (next: Game, revision: number) => {
    if (store.revision !== revision) return false;
    store.state = JSON.stringify({ ...next, revision: revision + 1 });
    store.revision = revision + 1;
    return true;
  };
  const now = g.ai!.at + 5,
    a = read(),
    b = read(),
    nextA = advanceRoom(a.g, now, { random: seeded(1) }),
    nextB = advanceRoom(b.g, now, { random: seeded(2) });
  assert.notEqual(nextA, a.g);
  assert.notEqual(nextB, b.g);
  assert.equal(commit(nextA, a.revision), true);
  assert.equal(commit(nextB, b.revision), false, "the slower reader lost the race");
  const retry = read();
  assert.equal(advanceRoom(retry.g, now), retry.g, "on retry the move is already made");
  assert.equal(store.revision, 8);
  assert.equal(
    Object.keys(retry.g.buildings).length,
    Object.keys(g.buildings).length + 1,
    "exactly one settlement was placed",
  );
});

test("after a roll the AI lets the dice and harvest animation play", () => {
  let g = run(started(), (x) => x.phase === "roll" && !!x.players[x.current].bot).g;
  const rolled = advanceRoom(g, g.ai!.at, { random: seeded(3) });
  assert.equal(rolled.rolled, true);
  if (pendingBot(rolled)) assert.ok(rolled.ai!.at - g.ai!.at >= 3000, "waits for the dice");
  g = rolled;
});

test("on a 7 the AI discards for itself and a person still gets the clock default", () => {
  const g = run(started(["hard", "hard", "easy"], 60), (x) => x.turn >= 3 && x.phase === "roll").g;
  const person = hostSeat(g),
    bot = g.players.findIndex((p) => p.bot === "hard");
  for (const seat of [person, bot]) {
    g.bank.wood -= 5;
    g.bank.grain -= 5;
    g.players[seat].hand.wood += 5;
    g.players[seat].hand.grain += 5;
  }
  const hands = [person, bot].map((s) => handCount(g.players[s].hand));
  g.phase = "discard";
  g.pendingDiscards = { [person]: hands[0] >> 1, [bot]: hands[1] >> 1 };
  g.resumePhase = "main";
  g.clock = { ...g.clock!, key: "discard", deadline: T0 * 2, startedAt: T0 * 2 - 30_000 };
  g.ai = { at: T0 * 2 - 10_000 };
  assert.deepEqual(pendingBot(g), { seat: bot });
  // The AI is due before the deadline and discards by its own rule.
  let next = advanceRoom(g, T0 * 2 - 5000, { random: seeded(4) });
  assert.equal(next.pendingDiscards[bot], undefined);
  assert.equal(next.pendingDiscards[person], hands[0] >> 1);
  assert.equal(handCount(next.players[bot].hand), hands[1] - (hands[1] >> 1));
  // Nobody discards for the person until the step clock runs out.
  assert.equal(advanceRoom(next, T0 * 2 - 1), next);
  next = advanceRoom(next, T0 * 2 + 1, { random: seeded(4) });
  assert.equal(next.phase, "robber");
  assert.equal(next.log.at(-1)!.k, "isle.log.discardTimeout");
  assert.equal(handCount(next.players[person].hand), hands[0] - (hands[0] >> 1));
});

test("an expired clock on an AI's turn makes the AI finish, not a random timeout move", () => {
  let g = run(started(["hard", "hard", "easy"], 60), (x) => x.turn >= 2 && x.phase === "roll").g;
  g = run(g, (x) => x.phase === "roll" && !!x.players[x.current].bot).g;
  const seat = g.current,
    late = g.clock!.deadline + 60_000;
  // No one has read the room for a minute past the deadline.
  assert.equal(expireRoom(g, late), g, "a person's write does not expire an AI's turn");
  let next = advanceRoom(g, late, { random: seeded(6) });
  assert.equal(next.rolled, true);
  assert.ok(!next.log.some((l) => l.k === "isle.log.turnRolled"), "no timeout roll was logged");
  for (let i = 0; i < 12 && next.current === seat && next.phase !== "finished"; i++)
    next = advanceRoom(next, next.clock!.deadline + 1, { random: seeded(7 + i) });
  assert.notEqual(next.current, seat);
  assert.ok(!next.log.some((l) => l.k === "isle.log.turnEnded"));
});

test("a rematch keeps the AI seats, ready and with empty hands", () => {
  const { g } = run(started(), (x) => x.phase === "finished");
  const again = applyRoomAction(g, host(g), { type: "rematch" }, T0 * 9);
  assert.equal(again.phase, "lobby");
  assert.deepEqual(again.players.map((p) => p.bot).sort(), ["easy", "hard", "medium", undefined]);
  assert.ok(again.players.every((p) => !p.bot || (p.ready && !handCount(p.hand) && !p.dev.length)));
  assert.equal(again.ai, undefined);
  const restarted = applyRoomAction(again, host(again), { type: "start" }, T0 * 9, seeded(2));
  assert.equal(restarted.phase, "setup-settlement");
});

test("rooms without AI seats behave exactly as before", () => {
  const g = lobby(3, 60);
  for (const name of ["B", "C"]) {
    const p = createPlayer(name.repeat(64), name, g.players.length);
    p.ready = true;
    g.players.push(p);
  }
  // A room saved before AI seats existed has neither field.
  assert.ok(!hasBots(g) && !("ai" in g) && g.players.every((p) => !("bot" in p)));
  const strip = (x: Game) => ({ ...x, events: x.events?.map((e) => ({ ...e, id: "" })) });
  const viaRoom = applyRoomAction(g, host(g), { type: "start" }, T0, seeded(3)),
    direct = applyTimedAction(g, host(g), { type: "start" }, T0, seeded(3));
  assert.deepEqual(strip(viaRoom), strip(direct));
  assert.equal(viaRoom.ai, undefined);
  assert.equal(pendingBot(viaRoom), null);
  assert.equal(advanceRoom(viaRoom, T0 + 1000), viaRoom);
  const late = viaRoom.clock!.deadline + 1,
    expiredRoom = advanceRoom(viaRoom, late, { random: seeded(4) }),
    expiredDirect = advanceExpiredGame(viaRoom, late, seeded(4));
  assert.deepEqual(strip(expiredRoom), strip(expiredDirect));
  assert.deepEqual(strip(expireRoom(viaRoom, late, seeded(4))), strip(expiredDirect));
  assert.equal(expiredRoom.ai, undefined);
  assert.ok(projectGame(expiredRoom, host(g)).players.every((p) => p.bot === undefined));
});
