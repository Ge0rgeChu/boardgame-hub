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
} from "../lib/sanguosha/room";
import { assertConservation, project } from "../lib/sanguosha/engine";
import { selection } from "../lib/sanguosha/controls";
import { fixture, give, equip } from "./sanguosha-fixtures";
const fixed = (n: number) => n - 1;
let serial = 0;
function act(r: Room, id: string, a: RoomAction) {
  return applyRoom(
    r,
    id,
    a,
    { revision: r.revision, requestId: `room-test-${++serial}` },
    fixed,
  );
}
function full() {
  let r = createRoom("SABCDEFGH", newSeat("key0", "玩家0"));
  for (let i = 1; i < 5; i++) r = joinRoom(r, newSeat(`key${i}`, `玩家${i}`));
  return r;
}
function selecting() {
  let r = full();
  for (const p of r.players) r = act(r, p.id, { type: "ready", ready: true });
  return act(r, r.host, { type: "start" });
}
function active() {
  let r = selecting();
  const lord = r.players.find((p) => p.role === "lord")!;
  r = act(r, lord.id, { type: "select", general: lord.offers[0] });
  for (const p of r.players.filter((p) => p.role !== "lord"))
    r = act(r, p.id, { type: "select", general: p.offers[0] });
  return r;
}
test("room capacity, duplicate names, readiness and settings are authoritative", () => {
  let r = full();
  assert.throws(() => joinRoom(r, newSeat("six", "第六位")), /已满/);
  assert.throws(() => act(r, r.host, { type: "start" }), /全部准备/);
  for (const p of r.players) r = act(r, p.id, { type: "ready", ready: true });
  assert.throws(
    () => act(r, r.players[1].id, { type: "settings", includeEx: false }),
    /房主/,
  );
  r = act(r, r.host, { type: "settings", includeEx: false });
  assert.ok(r.players.every((p) => !p.ready));
  assert.throws(() => newSeat("x", null as unknown as string), /昵称/);
});
test("lobby departure transfers host and join invalidates readiness", () => {
  let r = full();
  const old = r.host;
  r = act(r, old, { type: "leave" });
  assert.equal(r.host, r.players[0].id);
  assert.ok(!r.players.some((p) => p.id === old));
  r = act(r, r.host, { type: "ready", ready: true });
  r = joinRoom(r, newSeat("six", "新人"));
  assert.ok(r.players.every((p) => !p.ready));
  assert.throws(
    () =>
      joinRoom(
        createRoom("SABCDEFGH", newSeat("a", "同名")),
        newSeat("b", "同名"),
      ),
    /昵称/,
  );
});
test("only the lord selects first; candidates are private, disjoint and supported", () => {
  let r = selecting();
  const lord = r.players.find((p) => p.role === "lord")!,
    other = r.players.find((p) => p.id !== lord.id)!;
  assert.equal(lord.offers.length, 5);
  assert.ok(["caocao", "liubei", "sunquan"].every(id => lord.offers.includes(id as typeof lord.offers[number])));
  assert.ok(lord.offers.includes("sunquan"));
  assert.equal(projectRoom(r, other.id).offers.length, 0);
  assert.throws(
    () => act(r, other.id, { type: "select", general: lord.offers[0] }),
    /候选/,
  );
  r = act(r, lord.id, { type: "select", general: "sunquan" });
  const offers = r.players.flatMap((p) => p.offers);
  assert.equal(offers.length, 12);
  assert.equal(new Set(offers).size, 12);
  assert.ok(!offers.includes("sunquan"));
  const p = r.players.find((p) => p.id === other.id)!;
  const chosen = p.offers[0];
  r = act(r, p.id, { type: "select", general: chosen });
  assert.equal(
    projectRoom(r, lord.id).players.find((s) => s.id === p.id)!.general,
    null,
  );
  assert.equal(
    projectRoom(r, p.id).players.find((s) => s.id === p.id)!.general,
    chosen,
  );
});
test("dealt seating and private roles survive final selection and serialization", () => {
  let r = active();
  assert.equal(r.phase, "active");
  assert.deepEqual(
    r.game!.players.map((p) => [p.id, p.role, p.general]),
    r.players.map((p) => [p.id, p.role, p.general]),
  );
  assert.equal(r.game!.players.find((p) => p.role === "lord")!.maxHp, 5);
  assertConservation(r.game!);
  r = JSON.parse(JSON.stringify(r));
  for (const p of r.players) {
    const v = projectRoom(r, p.id);
    assert.ok(v.game!.players.every((s) => s.id === p.id || s.hand === null));
    assert.ok(!JSON.stringify(v).includes("key0"));
    assert.ok(!("receipts" in v));
    assert.ok(!("deck" in v.game!));
    assert.equal(v.offers.length, 0);
  }
});
test("room revision rejects stale writes and retries never replay a transition", () => {
  const r = full(),
    env = { revision: r.revision, requestId: "duplicate-ready-123" };
  const next = applyRoom(r, r.host, { type: "ready", ready: true }, env);
  assert.equal(
    applyRoom(next, r.host, { type: "ready", ready: true }, env),
    next,
  );
  assert.throws(
    () =>
      applyRoom(
        next,
        r.host,
        { type: "ready", ready: false },
        { ...env, requestId: "other-ready-123" },
      ),
    /已更新/,
  );
  assert.equal(r.players[0].ready, false);
});
test("active room prevents departure, foreign actions and leaked mutable projections", () => {
  const r = active(),
    actor = r.game!.pending?.actor ?? r.game!.turn,
    other = r.players.find((p) => p.id !== actor)!;
  assert.throws(() => act(r, actor, { type: "leave" }), /保留座位/);
  assert.throws(() =>
    act(r, other.id, { type: "game", action: { type: "end" } }),
  );
  assert.throws(() => projectRoom(r, "outsider"));
  const view = projectRoom(r, actor);
  view.game!.players[0].name = "changed";
  assert.notEqual(r.game!.players[0].name, "changed");
  const action: RoomAction = {
    type: "game",
    action: r.game!.pending ? { type: "pass" } : { type: "end" },
  };
  const env = { revision: r.revision, requestId: "duplicate-game-123" };
  const next = applyRoom(r, actor, action, env, fixed);
  assert.equal(applyRoom(next, actor, action, env, fixed), next);
  assertConservation(next.game!);
});
test("only finished host can rematch, resetting identities and general candidates", () => {
  let r = active();
  assert.throws(() => act(r, r.host, { type: "rematch" }), /结束/);
  r.phase = "finished";
  r.game!.status = "finished";
  assert.throws(
    () =>
      act(r, r.players.find((p) => p.id !== r.host)!.id, { type: "rematch" }),
    /房主/,
  );
  r = act(r, r.host, { type: "rematch" });
  assert.equal(r.game, null);
  assert.equal(r.phase, "lobby");
  assert.ok(
    r.players.every(
      (p) => !p.ready && !p.role && !p.general && !p.offers.length,
    ),
  );
});
test("discard controls allow Slash cards without asking for a target", () => {
  const g = fixture();
  g.phase = "discard";
  g.pending = null;
  const p = g.players.find((p) => p.id === g.turn)!;
  give(g, p.id, "slash");
  p.hp = p.hand.length - 1;
  const v = project(g, p.id),
    id = p.hand.find((id) => g.cards[id].name === "slash")!;
  const c = selection(v, p.id, "normal", [id], []);
  assert.equal(c.valid, true);
  assert.equal(c.maxTargets, 0);
});
test("target hints recompute range after equipment conversion and allow self healing", () => {
  const g = fixture();
  const p = g.players.find((p) => p.id === g.turn)!;
  p.general = "guanyu";
  equip(g, p.id, "kylin_bow", "weapon");
  const id = p.equipment.weapon!;
  const other = g.players[(g.players.indexOf(p) + 2) % 5].id;
  assert.equal(
    selection(project(g, p.id), p.id, "wusheng", [id], []).targetAllowed(other),
    false,
  );
  p.hp--;
  assert.equal(
    selection(project(g, p.id), p.id, "qingnang", [], []).targetAllowed(p.id),
    true,
  );
});

test("saved two-candidate selections remain valid after classic pool expansion", () => {
  let r = selecting();
  const lord = r.players.find(p => p.role === "lord")!;
  r = act(r, lord.id, { type: "select", general: "sunquan" });
  for (const p of r.players.filter(p => p.role !== "lord")) p.offers = p.offers.slice(0, 2);
  r = JSON.parse(JSON.stringify(r));
  for (const p of r.players.filter(p => p.role !== "lord")) {
    assert.equal(projectRoom(r, p.id).offers.length, 2);
    r = act(r, p.id, { type: "select", general: p.offers[0] });
  }
  assert.equal(r.phase, "active");
  assertConservation(r.game!);
});
