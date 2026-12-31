import assert from "node:assert/strict";
import { RESOURCES, blankHand, seeded, type Resource } from "../../src/lib/isle/board";
import {
  duoNeutralSpots,
  legalRoads,
  legalSettlements,
  type Action,
  type Game,
  type GameView,
} from "../../src/lib/isle/game";
import { chooseAction } from "./simulation";

// Two people, two separate cookies, a whole two-player game over real HTTP against an
// owned local server: ISLE_TEST_ORIGIN=http://localhost:4335
const base = process.env.ISLE_TEST_ORIGIN || "http://localhost:5173";
assert.match(base, /^http:\/\/(localhost|127\.0\.0\.1):\d+(\/[a-z0-9-]+)?$/, "local origin only");
type Client = { cookie: string; game?: GameView };
type Reply = { status: number; game?: GameView; error?: string; code?: string };
const stats = { posts: 0, reads: 0, notModified: 0 };
async function post(c: Client, body: unknown): Promise<Reply> {
  stats.posts++;
  const res = await fetch(`${base}/api/game`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(c.cookie ? { Cookie: c.cookie } : {}) },
    body: JSON.stringify(body),
  });
  const raw = res.headers.get("set-cookie");
  if (raw) c.cookie = raw.split(";")[0];
  const data = (await res.json()) as Reply;
  if (data.game && (!c.game || data.game.revision >= c.game.revision)) c.game = data.game;
  return { ...data, status: res.status };
}
async function get(c: Client, code: string, since?: number): Promise<Reply> {
  stats.reads++;
  const res = await fetch(
    `${base}/api/game?code=${code}${since === undefined ? "" : `&since=${since}`}`,
    { headers: { Cookie: c.cookie } },
  );
  if (res.status === 204) {
    stats.notModified++;
    return { status: 204 };
  }
  const data = (await res.json()) as Reply;
  if (data.game && (!c.game || data.game.revision >= c.game.revision)) c.game = data.game;
  return { ...data, status: res.status };
}
const act = (c: Client, action: Action, requestId = crypto.randomUUID()) =>
  post(c, {
    operation: "action",
    code: c.game!.code,
    revision: c.game!.revision,
    requestId,
    action,
  });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ok = async (reply: Promise<Reply>, what: string) => {
  const r = await reply;
  assert.equal(r.status, 200, `${what}: ${JSON.stringify({ ...r, game: undefined })}`);
  return r;
};

/** What every response to one seat must and must not contain. */
function checkPrivacy(view: GameView) {
  const other = view.players[1 - view.self];
  assert.equal(other.hand, null, "the opponent's hand is never sent");
  assert.equal(other.dev, null, "the opponent's cards are never sent");
  for (const hidden of ["deck", "receipts", "ai"])
    assert.ok(!(hidden in view), `${hidden} is server-only`);
  assert.ok(
    view.players.every((p) => !("key" in p)),
    "seat credentials stay on the server",
  );
  const text = JSON.stringify([view.log, view.events]);
  for (const line of view.log)
    if (line.k === "isle.log.duoForced" || line.k === "isle.log.duoReturned")
      assert.ok(!/wood|brick|wool|grain|ore/.test(JSON.stringify(line.p ?? {})), line.text);
  assert.ok(!/"taken"/.test(text));
  for (const e of view.events)
    if (e.type === "trade" || e.type === "robber")
      assert.deepEqual(Object.keys(e).sort(), ["id", "player", "type"]);
}
async function room(extra: Record<string, unknown>) {
  const host: Client = { cookie: "" },
    guest: Client = { cookie: "" };
  const created = await post(host, {
    operation: "create",
    name: "Duo Host",
    capacity: 2,
    ...extra,
  });
  assert.equal(created.status, 200, JSON.stringify(created));
  const code = created.game!.code;
  return { host, guest, code };
}
/** The seat that owes the table a move, and its own view of the room. */
async function sync(code: string, seats: Client[]) {
  for (const c of seats) await get(c, code);
  return seats.map((c) => c.game!);
}
async function finishSetup(code: string, seats: Client[]) {
  for (let guard = 0; guard < 40; guard++) {
    const views = await sync(code, seats),
      g = views[0];
    if (!g.phase.startsWith("setup")) return;
    const c = seats.find((s) => s.game!.self === g.current)!,
      v = c.game!;
    await ok(
      act(
        c,
        v.phase === "setup-settlement"
          ? { type: "settlement", at: legalSettlements(v, v.self, true)[0] }
          : { type: "road", at: legalRoads(v, v.self, v.setupVertex)[0] },
      ),
      v.phase,
    );
  }
  assert.fail("setup did not finish");
}

// 1. Creating and filling a two-player room.
const stranger: Client = { cookie: "" };
assert.deepEqual(
  await post(stranger, { operation: "create", name: "X", capacity: 2, scenario: "shores" }).then(
    (r) => [r.status, r.code],
  ),
  [400, "isle.api.duoBase"],
);
assert.equal(
  (await post({ cookie: "" }, { operation: "create", name: "X", capacity: 1 })).status,
  400,
);
const { host, guest, code } = await room({ turnSeconds: 0 });
assert.equal(host.game!.capacity, 2);
assert.equal(host.game!.duo, undefined, "nothing two-player exists in the lobby");
assert.deepEqual(await act(host, { type: "start" }).then((r) => [r.status, r.code]), [
  400,
  "isle.err.playersDuo",
]);
// The host may seat an AI in the open seat, and remove it again before anyone joins.
const withBot = await act(host, { type: "add-bot", level: "easy" });
assert.equal(withBot.status, 200);
assert.deepEqual(
  withBot.game!.players.map((p) => p.bot ?? null),
  [null, "easy"],
);
assert.equal(
  (await act(host, { type: "kick", playerId: withBot.game!.players[1].id })).status,
  200,
);
assert.equal(host.game!.players.length, 1);
assert.equal((await post(guest, { operation: "join", code, name: "Duo Guest" })).status, 200);
const third: Client = { cookie: "" };
assert.deepEqual(
  await post(third, { operation: "join", code, name: "Third" }).then((r) => [r.status, r.code]),
  [409, "api.full"],
);
assert.equal((await get({ cookie: "isle_guest=" + "0".repeat(64) }, code)).status, 401);
await get(host, code);
assert.deepEqual(await act(host, { type: "start" }).then((r) => [r.status, r.code]), [
  400,
  "isle.err.notReady",
]);
await get(guest, code);
await ok(act(guest, { type: "ready", ready: true }), "ready");
await get(host, code);
await ok(act(host, { type: "start" }), "start");
const seats = [host, guest];
let views = await sync(code, seats);
for (const v of views) {
  assert.equal(v.players.length, 2);
  assert.deepEqual(v.duo!.tokens, [5, 5]);
  assert.equal(v.duo!.supply, 10);
  assert.deepEqual(
    Object.values(v.buildings)
      .map((b) => b.owner)
      .sort(),
    [2, 3],
  );
  assert.deepEqual(
    v.duo!.neutrals.map((n) => [n.owner, n.roads, n.settlements]),
    [
      [2, 0, 1],
      [3, 0, 1],
    ],
  );
  checkPrivacy(v);
}
await finishSetup(code, seats);
views = await sync(code, seats);
assert.equal(views[0].phase, "roll");
assert.equal(Object.values(views[0].roads).filter((o) => o >= 2).length, 0);

// 2. A repeated request is applied once, and two requests racing on one revision
//    cannot both roll.
const first = seats.find((s) => s.game!.self === s.game!.current)!,
  second = seats.find((s) => s !== first)!;
assert.deepEqual(await act(second, { type: "roll" }).then((r) => [r.status, r.code]), [
  400,
  "isle.err.notYourTurn",
]);
const requestId = crypto.randomUUID(),
  body = {
    operation: "action",
    code,
    revision: first.game!.revision,
    requestId,
    action: { type: "roll" },
  };
const once = await post(first, body);
assert.equal(once.status, 200);
const revisionAfterRoll = once.game!.revision,
  diceAfterRoll = JSON.stringify(once.game!.duo!.dice);
const again = await post(first, body);
assert.equal(again.status, 200, "a duplicate request succeeds without acting again");
assert.equal(again.game!.revision, revisionAfterRoll);
assert.equal(JSON.stringify(again.game!.duo!.dice), diceAfterRoll);
assert.equal(again.game!.duo!.dice.length, 1);
/** Plays out whatever a 7 demands, so the table is back at a roll or the action phase. */
async function settle() {
  for (let guard = 0; guard < 12; guard++) {
    const [g] = await sync(code, seats);
    if (g.phase === "roll" || g.phase === "main" || g.phase === "finished") return g;
    await step();
  }
  throw Error("the table did not settle");
}
const policy = seeded(20261228);
const counts = {
  actions: 0,
  neutral: 0,
  forced: 0,
  robberHome: 0,
  knight: 0,
  sevens: 0,
  restored: 0,
};
const pickCards = (hand: Record<Resource, number>, count: number) => {
  const left = { ...hand },
    out = blankHand();
  for (let i = 0; i < count; i++) {
    const r = RESOURCES.filter((x) => left[x] > 0).sort((a, b) => left[b] - left[a])[0];
    left[r]--;
    out[r]++;
  }
  return out;
};
/** One legal move by whoever has to move, chosen from that seat's own view only. */
async function step() {
  const [g] = await sync(code, seats);
  for (const v of seats.map((s) => s.game!)) checkPrivacy(v);
  // Cards never appear or vanish: the bank plus both private hands is always 19 of each.
  for (const r of RESOURCES)
    assert.equal(
      g.bank[r] + seats.reduce((n, s) => n + s.game!.players[s.game!.self].hand![r], 0),
      19,
    );
  assert.ok(g.duo!.tokens.every((n) => n >= 0) && g.duo!.supply >= 0);
  assert.equal(g.duo!.tokens[0] + g.duo!.tokens[1] + g.duo!.supply, 20);
  assert.equal(g.duo!.dice.length, g.duo!.rolls);
  if (g.duo!.rolls === 2)
    assert.notEqual(g.duo!.dice[0][0] + g.duo!.dice[0][1], g.duo!.dice[1][0] + g.duo!.dice[1][1]);
  if (g.phase === "discard") {
    for (const c of seats) {
      // When both hands are over the limit, the first discard moves the revision on.
      await get(c, code);
      const v = c.game!,
        owed = v.pendingDiscards[v.self];
      if (owed)
        await ok(
          act(c, { type: "discard", cards: pickCards(v.players[v.self].hand!, owed) }),
          "discard",
        );
    }
    return;
  }
  const c = seats.find((s) => s.game!.self === g.current)!,
    v = c.game!,
    me = v.players[v.self],
    other = v.players[1 - v.self],
    duo = v.duo!;
  let action: Action;
  if (v.phase === "neutral-build") {
    // A refreshed page (plain read) and the opponent both see the same pending step.
    const fresh = await get({ cookie: c.cookie }, code),
      theirs = await get({ cookie: seats.find((s) => s !== c)!.cookie }, code);
    assert.deepEqual(fresh.game!.duo!.pending, duo.pending);
    assert.equal(theirs.game!.phase, "neutral-build");
    counts.restored++;
    const spots = duoNeutralSpots(v, duo.pending!.kind),
      spot = spots[Math.floor(policy() * spots.length)];
    action = { type: "neutral-build", at: spot.at, neutral: spot.owner };
    counts.neutral++;
  } else if (v.phase === "forced-return") {
    const fresh = await get({ cookie: c.cookie }, code),
      theirs = await get({ cookie: seats.find((s) => s !== c)!.cookie }, code);
    assert.equal(fresh.game!.phase, "forced-return");
    // Both traders see what was drawn; the hands themselves stay private.
    assert.deepEqual(theirs.game!.duo!.forced, duo.forced);
    assert.ok(duo.forced!.taken!.length >= 1 && duo.forced!.taken!.length <= 2);
    counts.restored++;
    action = { type: "duo-return", cards: pickCards(me.hand!, 2) };
  } else {
    const window = v.phase === "main" || (v.phase === "roll" && duo.rolls === 0),
      desert = v.board.tiles.find((t) => t.resource === "desert")!.id,
      roll = policy();
    if (window && !duo.knightSold && me.knights > 0 && duo.supply > 0 && roll < 0.25) {
      action = { type: "duo-sell-knight" };
      counts.knight++;
    } else if (
      window &&
      !duo.spent &&
      duo.tokens[v.self] >= duo.cost &&
      other.handCount > 0 &&
      me.handCount + Math.min(2, other.handCount) >= 2 &&
      roll < 0.4
    ) {
      action = { type: "duo-forced-trade" };
      counts.forced++;
    } else if (
      window &&
      !duo.spent &&
      duo.tokens[v.self] >= duo.cost &&
      v.robber !== desert &&
      roll < 0.55
    ) {
      action = { type: "duo-robber-home" };
      counts.robberHome++;
    } else {
      // The shared test policy reads a full game; give it this seat's view, with the
      // opponent's unknown hand as empty.
      const pseudo = {
        ...v,
        deck: { length: v.deckCount },
        players: v.players.map((p) => ({ ...p, hand: p.hand ?? blankHand(), dev: p.dev ?? [] })),
      } as unknown as Game;
      action = chooseAction(pseudo, policy).action;
    }
  }
  const before = v.duo!.dice.length;
  const reply = await ok(act(c, action), action.type);
  counts.actions++;
  if (action.type === "roll") {
    const dice = reply.game!.duo!.dice;
    assert.equal(dice.length, before + 1);
    if (dice.at(-1)![0] + dice.at(-1)![1] === 7) counts.sevens++;
  }
}
await settle();
// Two different requests on the same revision: only one may act.
{
  let [g] = await sync(code, seats);
  if (g.phase === "main") {
    // Make sure a roll is pending: finish this turn first.
    const c = seats.find((s) => s.game!.self === g.current)!;
    for (let guard = 0; guard < 6 && c.game!.phase !== "roll"; guard++) {
      if (c.game!.phase === "main") await ok(act(c, { type: "end" }), "end");
      else await step();
      await sync(code, seats);
    }
    [g] = await sync(code, seats);
  }
  const c = seats.find((s) => s.game!.self === g.current)!,
    rollsBefore = c.game!.duo!.rolls,
    race = () =>
      post(c, {
        operation: "action",
        code,
        revision: c.game!.revision,
        requestId: crypto.randomUUID(),
        action: { type: "roll" },
      });
  const stale = c.game!.revision;
  const results = await Promise.all([
    post(c, {
      operation: "action",
      code,
      revision: stale,
      requestId: crypto.randomUUID(),
      action: { type: "roll" },
    }),
    post(c, {
      operation: "action",
      code,
      revision: stale,
      requestId: crypto.randomUUID(),
      action: { type: "roll" },
    }),
  ]);
  assert.deepEqual(
    results.map((r) => r.status).sort(),
    [200, 409],
    JSON.stringify(results.map((r) => r.code)),
  );
  await get(c, code);
  assert.equal(c.game!.duo!.rolls, rollsBefore + 1, "one of the two racing rolls was refused");
  void race;
}

// 3. Play the whole game.
for (let guard = 0; guard < 6000; guard++) {
  const [g] = await sync(code, seats);
  if (g.phase === "finished") break;
  await step();
}
views = await sync(code, seats);
assert.equal(views[0].phase, "finished", `stalled at ${views[0].phase}, turn ${views[0].turn}`);
assert.ok(views[0].winner === 0 || views[0].winner === 1);
assert.ok(views[0].players[views[0].winner!].points >= 10);
// With no AI at the table the finished game shows both hands, as in every other size.
assert.ok(views.every((v) => v.players.every((p) => p.hand !== null)));
assert.ok(counts.neutral > 5, "neutral pieces were built");
assert.ok(counts.restored > 5);
const result = {
  turns: views[0].turn,
  points: views[0].players.map((p) => p.points),
  tokens: views[0].duo!.tokens,
  neutralRoads: views[0].duo!.neutrals.map((n) => n.roads),
  neutralSettlements: views[0].duo!.neutrals.map((n) => n.settlements),
  longest: views[0].longest,
  ...counts,
};

// 4. Rematch: back to a two-seat lobby with no two-player state.
const hostSeat = seats.find((s) => s.game!.players[s.game!.self].id === s.game!.host)!;
await ok(act(hostSeat, { type: "rematch" }), "rematch");
assert.equal(hostSeat.game!.phase, "lobby");
assert.equal(hostSeat.game!.capacity, 2);
assert.equal(hostSeat.game!.duo, undefined);

// 5. Timers: nobody acts, and the room rolls twice and passes the turn by itself.
const timed = await room({ turnSeconds: 30, stepSeconds: 30 });
assert.equal(
  (await post(timed.guest, { operation: "join", code: timed.code, name: "Duo Guest" })).status,
  200,
);
await ok(act(timed.guest, { type: "ready", ready: true }), "ready");
await get(timed.host, timed.code);
await ok(act(timed.host, { type: "start" }), "start");
const timedSeats = [timed.host, timed.guest];
await finishSetup(timed.code, timedSeats);
let t = (await sync(timed.code, timedSeats))[0];
assert.equal(t.phase, "roll");
const owner = t.current,
  startedTurn = t.turn,
  seen: number[] = [];
const waited = Date.now();
while (Date.now() - waited < 75_000) {
  await sleep(1500);
  t = (await sync(timed.code, timedSeats))[0];
  if (t.turn === startedTurn && !seen.includes(t.duo!.rolls)) seen.push(t.duo!.rolls);
  // A 7 leaves forced steps to their own 30-second clocks; this check is about the rolls.
  if (t.turn !== startedTurn || ["discard", "robber", "steal"].includes(t.phase)) break;
}
const timer = {
  waitedMs: Date.now() - waited,
  rollsSeen: seen,
  phase: t.phase,
  turnPassed: t.turn !== startedTurn,
};
assert.ok(
  seen.includes(1),
  `the first roll was made for the absent player: ${JSON.stringify(timer)}`,
);
if (timer.turnPassed) {
  assert.ok(seen.includes(2), JSON.stringify(timer));
  assert.equal(t.current, 1 - owner);
  assert.equal(t.duo!.rolls, 0);
  assert.ok(t.log.some((l) => l.k === "isle.log.turnRolled"));
  assert.ok(t.log.some((l) => l.k === "isle.log.turnEnded"));
}
console.log(JSON.stringify({ result, timer, http: stats }, null, 1));
console.log("isle two-player HTTP check passed");
