import test from "node:test";
import assert from "node:assert/strict";
import {
  createRoom,
  newSeat,
  joinRoom,
  applyRoom,
  projectRoom,
  type Room,
  type RoomAction,
} from "../../src/lib/sanguosha/room";
import { assertConservation } from "../../src/lib/sanguosha/engine";
import { stalledActor } from "../../src/lib/sanguosha/timeout";

const fixed = (n: number) => n - 1;
let serial = 0,
  clock = 1_000_000;
function act(r: Room, id: string, a: RoomAction, now = clock) {
  return applyRoom(
    r,
    id,
    a,
    { revision: r.revision, requestId: `timeout-test-${++serial}` },
    fixed,
    now,
  );
}
function lobby(turnSeconds?: number) {
  let r = createRoom("SABCDEFGH", newSeat("key0", "玩家0"));
  for (let i = 1; i < 5; i++) r = joinRoom(r, newSeat(`key${i}`, `玩家${i}`));
  if (turnSeconds !== undefined) r = act(r, r.host, { type: "settings", turnSeconds });
  for (const p of r.players) r = act(r, p.id, { type: "ready", ready: true });
  return r;
}

test("untimed rooms keep the original shape and reject timeouts", () => {
  let r = lobby();
  r = act(r, r.host, { type: "start" });
  assert.equal("deadline" in r, false);
  assert.equal(projectRoom(r, r.host).turnSeconds, 0);
  assert.throws(() => act(r, r.host, { type: "timeout" }, clock + 10 ** 9), /超时/);
});

test("only the lobby host can set an allowed timer, and it resets readiness", () => {
  let r = lobby();
  assert.throws(() => act(r, r.players[1].id, { type: "settings", turnSeconds: 30 }), /房主/);
  assert.throws(() => act(r, r.host, { type: "settings", turnSeconds: 45 }), /设置无效/);
  assert.throws(() => act(r, r.host, { type: "settings" } as RoomAction), /设置无效/);
  r = act(r, r.host, { type: "settings", turnSeconds: 60 });
  assert.equal(r.turnSeconds, 60);
  assert.equal(r.includeEx, true);
  assert.ok(r.players.every((p) => !p.ready));
});

test("selection timeout picks the first offer, lord first", () => {
  let r = lobby(30);
  r = act(r, r.host, { type: "start" });
  assert.equal(r.deadline, clock + 30_000);
  assert.throws(() => act(r, r.host, { type: "timeout" }, clock + 29_999), /还没有超时/);
  const lord = r.players.find((p) => p.role === "lord")!;
  const first = lord.offers[0];
  r = act(r, r.players[3].id, { type: "timeout" }, clock + 30_000);
  assert.equal(r.players.find((p) => p.id === lord.id)!.general, first);
  assert.equal(r.phase, "selecting");
  assert.equal(r.deadline, clock + 60_000);
  r = act(r, lord.id, { type: "timeout" }, clock + 60_000);
  assert.equal(r.phase, "active");
  assert.ok(r.players.every((p) => p.general));
});

test("game timeouts only decline or end, and the table keeps moving", () => {
  let r = lobby(30);
  r = act(r, r.host, { type: "start" });
  r = act(r, r.host, { type: "timeout" }, (clock += 30_000));
  r = act(r, r.host, { type: "timeout" }, (clock += 30_000));
  assert.equal(r.phase, "active");
  const game = r.game!;
  // The free play phase gets twice the response window.
  if (!game.pending && game.phase === "play") assert.equal(r.deadline, clock + 60_000);
  const turns = new Set<string>();
  for (let step = 0; step < 400 && r.phase === "active"; step++) {
    const before = r.revision,
      waiting = stalledActor(r.game!);
    turns.add(r.game!.turn);
    const someone = r.players.find((p) => p.id !== waiting)!.id;
    clock = r.deadline!;
    r = act(r, someone, { type: "timeout" }, clock);
    assert.equal(r.revision, before + 1);
    assertConservation(r.game!);
  }
  assert.ok(turns.size >= 3, "turns rotate between seats");
});

test("a normal action before the deadline resets the timer", () => {
  let r = lobby(90);
  r = act(r, r.host, { type: "start" });
  const lord = r.players.find((p) => p.role === "lord")!;
  r = act(r, lord.id, { type: "select", general: lord.offers[0] }, clock + 5_000);
  assert.equal(r.deadline, clock + 95_000);
});
