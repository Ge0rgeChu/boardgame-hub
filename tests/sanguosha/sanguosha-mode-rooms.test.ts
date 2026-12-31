import test from "node:test";
import assert from "node:assert/strict";
import {
  applyRoom,
  createRoom,
  joinRoom,
  newSeat,
  projectRoom,
  type Room,
  type RoomAction,
  type RoomSettings,
} from "../../src/lib/sanguosha/room";
import { assertConservation } from "../../src/lib/sanguosha/engine";
import { MODE_RULESET } from "../../src/lib/sanguosha/modes";
import { RULESET } from "../../src/lib/sanguosha/deck";
import { coreGeneral, type GeneralId } from "../../src/lib/sanguosha/skills";

const fixed = (n: number) => n - 1;
let request = 0;
function act(room: Room, actor: string, action: RoomAction) {
  return applyRoom(
    room,
    actor,
    action,
    { revision: room.revision, requestId: `mode-room-${++request}` },
    fixed,
    1000,
  );
}
function table(settings: RoomSettings = {}) {
  let room = createRoom("SMODETEST", newSeat("mode-key-0", "模式玩家0"), settings);
  for (let i = 1; i < (room.playerCount ?? 5); i++)
    room = joinRoom(room, newSeat(`mode-key-${i}`, `模式玩家${i}`));
  return room;
}
function start(settings: RoomSettings = {}) {
  let room = table(settings);
  for (const seat of room.players) room = act(room, seat.id, { type: "ready", ready: true });
  return act(room, room.host, { type: "start" });
}
function timed(settings: RoomSettings) {
  let room = table(settings);
  room = act(room, room.host, { type: "settings", turnSeconds: 30 });
  for (const seat of room.players) room = act(room, seat.id, { type: "ready", ready: true });
  return act(room, room.host, { type: "start" });
}
function expire(room: Room) {
  return applyRoom(
    room,
    room.host,
    { type: "timeout" },
    { revision: room.revision, requestId: `mode-expire-${++request}` },
    fixed,
    room.deadline!,
  );
}
function rejectsUnchanged(room: Room, actor: string, action: unknown) {
  const before = JSON.stringify(room);
  assert.throws(() => act(room, actor, action as RoomAction));
  assert.equal(JSON.stringify(room), before, "rejected room action changed saved state");
}
function assertPrivate(view: ReturnType<typeof projectRoom>) {
  const json = JSON.stringify(view);
  assert.ok(!json.includes("mode-key-"), "seat credentials leaked");
  assert.ok(!("receipts" in view));
  assert.ok(!("modeSelection" in view));
  if (view.game) {
    assert.ok(!("deck" in view.game));
    assert.ok(view.game.players.every((seat) => seat.id === view.you || seat.hand === null));
    if (view.mode !== "two-v-two") assert.ok(!("teamHand" in view.game));
  }
}
function roleCounts(room: Room) {
  return ["lord", "loyalist", "rebel", "renegade"].map(
    (role) => room.players.filter((seat) => seat.role === role).length,
  );
}
function identityGame(room: Room) {
  const lord = room.players.find((seat) => seat.role === "lord")!;
  room = act(room, lord.id, { type: "select", general: "caocao" });
  for (const id of room.players.filter((seat) => seat.id !== lord.id).map((seat) => seat.id)) {
    const seat = room.players.find((seat) => seat.id === id)!;
    room = act(room, id, { type: "select", general: seat.offers[0] });
  }
  return room;
}

const IDENTITY_COUNTS = [
  [4, 1, 1, 1, 1],
  [5, 1, 1, 2, 1],
  [6, 1, 1, 3, 1],
  [7, 1, 2, 3, 1],
  [8, 1, 2, 4, 1],
  [9, 1, 3, 4, 1],
  [10, 1, 3, 4, 2],
] as const;

for (const [count, ...counts] of IDENTITY_COUNTS) {
  test(`identity ${count} seats uses the classic role table and private candidates`, () => {
    let room = start({ mode: "identity", playerCount: count });
    assert.equal(room.version, count === 5 ? 1 : 2);
    assert.deepEqual(roleCounts(room), counts);
    const lord = room.players.find((seat) => seat.role === "lord")!;
    assert.equal(lord.offers.length, 5);
    assert.ok(["caocao", "liubei", "sunquan"].every((id) => lord.offers.includes(id as GeneralId)));
    const other = room.players.find((seat) => seat.id !== lord.id)!;
    assert.equal(projectRoom(room, other.id).offers.length, 0);
    rejectsUnchanged(room, other.id, { type: "select", general: lord.offers[0] });
    room = act(room, lord.id, { type: "select", general: "caocao" });
    const offered = room.players.flatMap((seat) => seat.offers);
    assert.equal(offered.length, (count - 1) * (count === 10 ? 2 : 3));
    assert.equal(new Set(offered).size, offered.length);
    assert.ok(!offered.includes("caocao"));
    for (const seat of room.players) {
      const view = projectRoom(room, seat.id);
      assertPrivate(view);
      assert.ok(
        view.players.every((p) => p.id === seat.id || p.role === "lord" || p.role === null),
      );
    }
    for (const id of room.players.filter((seat) => seat.id !== lord.id).map((seat) => seat.id)) {
      room = act(room, id, {
        type: "select",
        general: room.players.find((seat) => seat.id === id)!.offers[0],
      });
    }
    assert.equal(room.phase, "active");
    assert.equal(room.game!.ruleset, RULESET);
    assert.equal(
      room.game!.players.find((seat) => seat.id === lord.id)!.maxHp,
      count === 4 ? 4 : 5,
    );
    assertConservation(room.game!);
    for (const seat of room.players) assertPrivate(projectRoom(room, seat.id));
  });
}

for (const count of [6, 8]) {
  test(`identity ${count} seats supports the official optional two-renegade split`, () => {
    const room = identityGame(start({ mode: "identity", playerCount: count, dualRenegade: true }));
    assert.deepEqual(roleCounts(room), count === 6 ? [1, 1, 2, 2] : [1, 2, 3, 2]);
    assert.equal(room.game!.players.filter((seat) => seat.role === "renegade").length, 2);
    assertConservation(room.game!);
  });
}

test("invalid modes, counts, settings and stale writes cannot mutate the lobby", () => {
  const room = table({ playerCount: 4 });
  for (const config of [
    { mode: "unknown" },
    { mode: null },
    { playerCount: 3 },
    { playerCount: 11 },
    { playerCount: 4.5 },
    { playerCount: null },
    { mode: "duel", playerCount: 4 },
    { dualRenegade: true },
    { dualRenegade: "true" },
  ])
    rejectsUnchanged(room, room.host, { type: "settings", ...config });
  rejectsUnchanged(room, room.players[1].id, { type: "settings", playerCount: 6 });
  rejectsUnchanged(room, room.host, { type: "team", team: "warm" });
  const before = JSON.stringify(room);
  assert.throws(() =>
    applyRoom(
      room,
      room.host,
      { type: "ready", ready: true },
      { revision: -1, requestId: "stale-mode-12345" },
      fixed,
    ),
  );
  assert.equal(JSON.stringify(room), before);
  const waiting = act(room, room.host, { type: "ready", ready: true });
  const resized = act(waiting, room.host, { type: "settings", playerCount: 6 });
  assert.ok(resized.players.every((seat) => !seat.ready));
  rejectsUnchanged(resized, room.host, { type: "start" });
});

test("legacy rooms without mode fields keep five seats and existing selection offers", () => {
  let room = start();
  delete room.mode;
  delete room.playerCount;
  delete room.dualRenegade;
  const saved = JSON.parse(JSON.stringify(room)) as Room;
  assert.equal(saved.version, 1);
  const lord = saved.players.find((seat) => seat.role === "lord")!;
  assert.deepEqual(projectRoom(saved, lord.id).offers, lord.offers);
  assert.equal(projectRoom(saved, lord.id).playerCount, 5);
  room = identityGame(saved);
  assert.equal(room.phase, "active");
  assert.equal(projectRoom(room, lord.id).mode, "identity");
  assert.equal(room.version, 1);
  assert.equal(room.game!.ruleset, RULESET);
  assertConservation(room.game!);
});

function draftedDuel() {
  let room = start({ mode: "duel" });
  while (room.modeSelection!.stage === "draft") {
    const selection = room.modeSelection!;
    const used = Object.values(selection.picks).flat();
    const index = selection.pool.findIndex((id) => !used.includes(id));
    room = act(room, selection.draft[selection.cursor], { type: "draft", index });
  }
  return room;
}

test("duel draft enforces 1-2-2-2-2-1 order and keeps claimed dark generals private", () => {
  let room = start({ mode: "duel" });
  assert.equal(room.version, 2);
  const [a, b] = room.players;
  assert.deepEqual(room.modeSelection!.draft, [
    a.id,
    b.id,
    b.id,
    a.id,
    a.id,
    b.id,
    b.id,
    a.id,
    a.id,
    b.id,
  ]);
  for (const seat of room.players) {
    const view = projectRoom(room, seat.id);
    assert.equal(view.selection!.pool.filter((entry) => entry.general !== null).length, 6);
    assert.equal(view.selection!.pool.length, 10);
    assertPrivate(view);
  }
  rejectsUnchanged(room, b.id, { type: "draft", index: 0 });
  for (const index of [-1, 10, 0.5, NaN, "0", null])
    rejectsUnchanged(room, a.id, { type: "draft", index });
  const secretA = room.modeSelection!.pool[6];
  room = act(room, a.id, { type: "draft", index: 6 });
  assert.equal(projectRoom(room, a.id).selection!.pool[6].general, secretA);
  assert.equal(projectRoom(room, b.id).selection!.pool[6].general, null);
  assert.ok(
    !JSON.stringify(projectRoom(room, b.id)).includes(`"${secretA}"`),
    "opponent's claimed blind pick leaked outside the pool",
  );
  rejectsUnchanged(room, b.id, { type: "draft", index: 6 });
  const secretB = room.modeSelection!.pool[7];
  room = act(room, b.id, { type: "draft", index: 7 });
  assert.equal(projectRoom(room, b.id).selection!.pool[7].general, secretB);
  assert.equal(projectRoom(room, a.id).selection!.pool[7].general, null);
  assert.ok(!JSON.stringify(projectRoom(room, a.id)).includes(`"${secretB}"`));
});

test("duel lineups are ordered, immutable, private and retain two reserves on restore", () => {
  let room = draftedDuel();
  const [a, b] = room.players;
  assert.equal(a.offers.length, 5);
  assert.equal(b.offers.length, 5);
  assert.equal(new Set([...a.offers, ...b.offers]).size, 10);
  rejectsUnchanged(room, a.id, { type: "lineup", generals: a.offers.slice(0, 2) });
  rejectsUnchanged(room, a.id, {
    type: "lineup",
    generals: [a.offers[0], a.offers[0], a.offers[1]],
  });
  rejectsUnchanged(room, a.id, {
    type: "lineup",
    generals: [b.offers[0], ...a.offers.slice(0, 2)],
  });
  rejectsUnchanged(room, a.id, { type: "select", general: a.offers[0] });
  const lineupA = [a.offers[4], a.offers[2], a.offers[0]];
  const lineupB = [b.offers[4], b.offers[2], b.offers[0]];
  room = act(room, a.id, { type: "lineup", generals: lineupA });
  assert.deepEqual(projectRoom(room, a.id).selection!.ownLineup, lineupA);
  assert.deepEqual(projectRoom(room, b.id).selection!.ownLineup, []);
  assert.equal(projectRoom(room, b.id).players.find((seat) => seat.id === a.id)!.general, null);
  rejectsUnchanged(room, a.id, { type: "lineup", generals: lineupA });
  room = act(room, b.id, { type: "lineup", generals: lineupB });
  assert.equal(room.phase, "active");
  assert.equal(room.game!.turn, b.id, "first drafter must act second");
  assert.equal(room.game!.ruleset, MODE_RULESET);
  assert.deepEqual(room.game!.modeState!.reserves![a.id], lineupA.slice(1));
  assert.deepEqual(room.game!.modeState!.reserves![b.id], lineupB.slice(1));
  for (const seat of room.players) {
    const view = projectRoom(JSON.parse(JSON.stringify(room)), seat.id);
    assertPrivate(view);
    const otherId = seat.id === a.id ? b.id : a.id;
    assert.ok(!(otherId in view.game!.modeState!.reserves!));
  }
  assertConservation(room.game!);
});

test("duel draft retry is acknowledged once and saved drafts keep dark picks private", () => {
  const room = start({ mode: "duel" });
  const actor = room.modeSelection!.draft[0],
    other = room.players.find((p) => p.id !== actor)!.id;
  const envelope = { revision: room.revision, requestId: "mode-draft-once-123" };
  const next = applyRoom(room, actor, { type: "draft", index: 6 }, envelope, fixed);
  assert.equal(applyRoom(next, actor, { type: "draft", index: 6 }, envelope, fixed), next);
  assert.equal(next.modeSelection!.cursor, 1);
  const restored = JSON.parse(JSON.stringify(next)) as Room;
  assert.equal(restored.modeSelection!.picks[actor].length, 1);
  assert.equal(projectRoom(restored, other).selection!.pool[6].general, null);
  assert.equal(
    projectRoom(restored, actor).selection!.pool[6].general,
    room.modeSelection!.pool[6],
  );
});

test("landlord bidding keeps three candidates private, rejects invalid bids and awards five to landlord", () => {
  let room = start({ mode: "landlord" });
  assert.equal(room.version, 2);
  assert.equal(room.modeSelection!.stage, "bid");
  assert.equal(new Set(room.players.flatMap((seat) => seat.offers)).size, 9);
  for (const seat of room.players) {
    const view = projectRoom(room, seat.id);
    assert.equal(view.offers.length, 3);
    for (const other of room.players.filter((p) => p.id !== seat.id))
      for (const id of other.offers) assert.ok(!JSON.stringify(view).includes(`"${id}"`));
  }
  const [a, b, c] = room.modeSelection!.draft;
  rejectsUnchanged(room, b, { type: "bid", score: 1 });
  for (const score of [-1, 4, 1.5, "3", null]) rejectsUnchanged(room, a, { type: "bid", score });
  rejectsUnchanged(room, a, {
    type: "select",
    general: room.players.find((s) => s.id === a)!.offers[0],
  });
  room = act(room, a, { type: "bid", score: 1 });
  rejectsUnchanged(room, b, { type: "bid", score: 1 });
  room = act(room, b, { type: "bid", score: 0 });
  room = act(room, c, { type: "bid", score: 3 });
  assert.equal(room.modeSelection!.stage, "choose");
  assert.equal(room.players.find((seat) => seat.id === c)!.offers.length, 5);
  assert.deepEqual(roleCounts(room), [1, 0, 2, 0]);
  assert.equal(new Set(room.players.flatMap((seat) => seat.offers)).size, 11);
  rejectsUnchanged(room, a, { type: "bid", score: 3 });
  for (const id of room.players.map((seat) => seat.id))
    room = act(room, id, {
      type: "select",
      general: room.players.find((seat) => seat.id === id)!.offers[0],
    });
  assert.equal(room.game!.turn, c);
  assert.equal(room.game!.ruleset, MODE_RULESET);
  for (const seat of room.game!.players) {
    assert.equal(seat.maxHp, coreGeneral(seat.general!).hp + (seat.id === c ? 1 : 0));
    assertPrivate(projectRoom(room, seat.id));
  }
  assertConservation(room.game!);
});

test("all-pass landlord auction redeals rather than silently assigning a landlord", () => {
  let room = start({ mode: "landlord" });
  for (let i = 0; i < 3; i++) {
    const selection = room.modeSelection!;
    room = act(room, selection.draft[selection.cursor], { type: "bid", score: 0 });
  }
  assert.equal(room.phase, "selecting");
  assert.equal(room.modeSelection!.stage, "bid");
  assert.equal(room.modeSelection!.cursor, 0);
  assert.deepEqual(room.modeSelection!.bids, []);
  assert.ok(room.players.every((seat) => seat.general === null && seat.offers.length === 3));
});

test("landlord auction timeout passes rather than volunteering the absent player", () => {
  let room = timed({ mode: "landlord" });
  room = expire(room);
  assert.equal(room.modeSelection!.stage, "bid");
  assert.equal(room.modeSelection!.bids[0].score, 0);
  room = expire(room);
  room = expire(room);
  assert.equal(room.phase, "selecting");
  assert.equal(room.modeSelection!.stage, "bid");
  assert.equal(room.modeSelection!.cursor, 0);
  assert.deepEqual(room.modeSelection!.bids, []);
  assert.ok(room.players.every((seat) => seat.role !== "lord"));
});

for (const [mode, count] of [
  ["identity", 10],
  ["duel", 2],
  ["two-v-two", 4],
  ["three-v-three", 6],
] as const) {
  test(`${mode} selection can be restored and completed through owned room deadlines`, () => {
    let room = timed({ mode, playerCount: count });
    assert.ok(typeof room.deadline === "number");
    rejectsUnchanged(room, room.host, { type: "timeout" });
    for (let step = 0; room.phase === "selecting" && step < 20; step++) {
      const restored = JSON.parse(JSON.stringify(room)) as Room;
      room = expire(restored);
      for (const seat of room.players) assertPrivate(projectRoom(room, seat.id));
    }
    assert.equal(room.phase, "active", "selection timeout cannot get stuck in a new mode");
    assertConservation(room.game!);
  });
}

test("two-v-two preserves chosen teams, shares ten candidates only with teammates and removes a taken pick", () => {
  let room = start({ mode: "two-v-two" });
  assert.equal(room.version, 2);
  const originalTeams = Object.fromEntries(room.players.map((seat) => [seat.id, seat.team]));
  assert.equal(room.players[0].team, room.players[3].team);
  assert.equal(room.players[1].team, room.players[2].team);
  assert.notEqual(room.players[0].team, room.players[1].team);
  for (const seat of room.players) {
    const own = room.players.find((p) => p.id !== seat.id && p.team === seat.team)!;
    const opponent = room.players.find((p) => p.team !== seat.team)!;
    assert.equal(seat.offers.length, 10);
    assert.deepEqual(seat.offers, own.offers);
    assert.ok(seat.offers.every((id) => !opponent.offers.includes(id)));
    const view = projectRoom(room, seat.id);
    assertPrivate(view);
    for (const id of opponent.offers) assert.ok(!JSON.stringify(view).includes(`"${id}"`));
    rejectsUnchanged(room, seat.id, { type: "select", general: opponent.offers[0] });
  }
  const actor = room.players[0],
    teammate = room.players[3],
    chosen = actor.offers[0];
  room = act(room, actor.id, { type: "select", general: chosen });
  assert.equal(room.players.find((seat) => seat.id === teammate.id)!.offers.length, 9);
  rejectsUnchanged(room, teammate.id, { type: "select", general: chosen });
  assert.equal(
    projectRoom(room, room.players[1].id).players.find((seat) => seat.id === actor.id)!.general,
    null,
  );
  for (const id of room.players.filter((seat) => !seat.general).map((seat) => seat.id))
    room = act(room, id, {
      type: "select",
      general: room.players.find((seat) => seat.id === id)!.offers[0],
    });
  assert.equal(room.game!.turn, room.players[0].id);
  assert.equal(room.game!.ruleset, MODE_RULESET);
  assert.deepEqual(
    Object.fromEntries(room.players.map((seat) => [seat.id, seat.team])),
    originalTeams,
  );
  for (const seat of room.game!.players) assert.equal(seat.maxHp, coreGeneral(seat.general!).hp);
  for (const seat of room.players) {
    const view = projectRoom(room, seat.id);
    const teammate = room.players.find((p) => p.id !== seat.id && p.team === seat.team)!;
    assert.deepEqual(Object.keys(view.game!.teamHand!), [teammate.id]);
    assert.deepEqual(
      view.game!.teamHand![teammate.id].map((card) => card.id),
      room.game!.players.find((p) => p.id === teammate.id)!.hand,
    );
    for (const other of room.game!.players.filter(
      (p) => room.modeSelection!.teams[p.id] !== seat.team,
    ))
      for (const id of other.hand)
        assert.ok(!JSON.stringify(view).includes(`"${id}"`), "opposing team's hand leaked");
    const before = JSON.stringify(room);
    view.game!.teamHand![teammate.id][0].id = "mutated-view-only";
    assert.equal(JSON.stringify(room), before);
  }
  assertConservation(room.game!);
});

test("unbalanced team start is atomic and only lobby team actions reset readiness", () => {
  let room = table({ mode: "three-v-three" });
  room = act(room, room.players[5].id, { type: "team", team: "warm" });
  for (const seat of room.players) room = act(room, seat.id, { type: "ready", ready: true });
  rejectsUnchanged(room, room.host, { type: "start" });
  rejectsUnchanged(room, room.players[5].id, { type: "team", team: "neutral" });
  room = act(room, room.players[5].id, { type: "team", team: "cool" });
  assert.ok(room.players.every((seat) => !seat.ready));
});

test("three-v-three leaders alone privately deploy eight candidates, then comparison winner chooses first team", () => {
  let room = start({ mode: "three-v-three" });
  assert.equal(room.version, 2);
  const selection = room.modeSelection!,
    leaders = Object.values(selection.leaders) as string[];
  assert.equal(leaders.length, 2);
  const candidates = leaders.flatMap((id) => room.players.find((seat) => seat.id === id)!.offers);
  assert.equal(candidates.length, 16);
  assert.equal(new Set(candidates).size, 16);
  for (const seat of room.players) {
    const view = projectRoom(room, seat.id);
    assert.equal(view.offers.length, leaders.includes(seat.id) ? 8 : 0);
    assertPrivate(view);
    for (const other of room.players.filter((p) => p.id !== seat.id))
      for (const id of other.offers) assert.ok(!JSON.stringify(view).includes(`"${id}"`));
  }
  const front = room.players.find((seat) => !leaders.includes(seat.id))!;
  rejectsUnchanged(room, front.id, { type: "lineup", generals: candidates.slice(0, 3) });
  for (const leaderId of leaders) {
    const seat = room.players.find((seat) => seat.id === leaderId)!;
    const enemy = candidates.find((id) => !seat.offers.includes(id))!;
    rejectsUnchanged(room, leaderId, {
      type: "lineup",
      generals: [enemy, ...seat.offers.slice(0, 2)],
    });
    const chosen = seat.offers.slice(0, 3);
    room = act(room, leaderId, { type: "lineup", generals: chosen });
    assert.equal(room.players.find((p) => p.id === leaderId)!.general, chosen[0]);
    assert.deepEqual(
      room.players.filter((p) => p.team === seat.team && p.id !== leaderId).map((p) => p.general),
      chosen.slice(1),
    );
  }
  assert.equal(room.modeSelection!.stage, "first");
  assert.equal(room.game!.ruleset, MODE_RULESET);
  assert.ok(room.game!.players.every((seat) => seat.hand.length === 4));
  const preparedHands = Object.fromEntries(
    room.game!.players.map((seat) => [seat.id, [...seat.hand]]),
  );
  for (const seat of room.players)
    assert.deepEqual(
      projectRoom(room, seat.id).players.map((p) => p.general),
      room.players.map((p) => p.general),
      "both deployments must be revealed before the comparison winner chooses first team",
    );
  for (const seat of room.players) {
    const view = projectRoom(room, seat.id);
    assertPrivate(view);
    assert.deepEqual(
      view.game!.players.find((p) => p.id === seat.id)!.hand!.map((card) => card.id),
      preparedHands[seat.id],
    );
  }
  const chooser = room.modeSelection!.chooser,
    other = leaders.find((id) => id !== chooser)!;
  rejectsUnchanged(room, other, { type: "first-team", team: "warm" });
  rejectsUnchanged(room, chooser, { type: "first-team", team: "neutral" });
  const chosenTeam =
    room.players.find((seat) => seat.id === chooser)!.team === "warm" ? "cool" : "warm";
  room = act(room, chooser, { type: "first-team", team: chosenTeam });
  assert.equal(room.phase, "active");
  assert.equal(room.game!.turn, room.modeSelection!.leaders[chosenTeam]);
  for (const seat of room.game!.players)
    assert.deepEqual(
      seat.hand.slice(0, 4),
      preparedHands[seat.id],
      "choosing the first team must retain the prepared hands",
    );
  assert.equal(
    Object.values(room.game!.cards).some((card) => card.name === "lightning"),
    false,
  );
  for (const seat of room.game!.players)
    assert.equal(seat.maxHp, coreGeneral(seat.general!).hp + (leaders.includes(seat.id) ? 1 : 0));
  assertConservation(room.game!);
});
