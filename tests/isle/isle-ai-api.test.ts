import assert from "node:assert/strict";
import { legalRoads, legalSettlements, type Action, type GameView } from "../../src/lib/isle/game";

// Real HTTP against an owned local server: ISLE_TEST_ORIGIN=http://localhost:4335
const base = process.env.ISLE_TEST_ORIGIN || "http://localhost:5173";
assert.match(base, /^http:\/\/(localhost|127\.0\.0\.1):\d+(\/[a-z0-9-]+)?$/, "local origin only");
type Client = { cookie: string; game?: GameView };
type Reply = { status: number; game?: GameView; error?: string; code?: string };
async function post(c: Client, body: unknown): Promise<Reply> {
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
  const res = await fetch(
    `${base}/api/game?code=${code}${since === undefined ? "" : `&since=${since}`}`,
    {
      headers: { Cookie: c.cookie },
    },
  );
  if (res.status === 204) return { status: 204 };
  const data = (await res.json()) as Reply;
  if (data.game && (!c.game || data.game.revision >= c.game.revision)) c.game = data.game;
  return { ...data, status: res.status };
}
const act = (
  c: Client,
  action: Action | { type: string; level?: string },
  requestId = crypto.randomUUID(),
) =>
  post(c, {
    operation: "action",
    code: c.game!.code,
    revision: c.game!.revision,
    requestId,
    action,
  });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const host: Client = { cookie: "" },
  guest: Client = { cookie: "" };
const created = await post(host, {
  operation: "create",
  name: "AI Host",
  capacity: 4,
  turnSeconds: 0,
});
assert.equal(created.status, 200, JSON.stringify(created));
const code = created.game!.code;
assert.equal((await post(guest, { operation: "join", code, name: "AI Guest" })).status, 200);

// Lobby: only the host adds AI seats, with a valid level, while a seat is free.
await get(guest, code);
const denied = await act(guest, { type: "add-bot", level: "easy" });
assert.deepEqual([denied.status, denied.code], [400, "isle.err.botHost"]);
await get(host, code);
assert.equal((await act(host, { type: "add-bot", level: "expert" })).code, "isle.err.botLevel");
assert.equal((await act(host, { type: "add-bot", level: "easy" })).status, 200);
assert.equal((await act(host, { type: "add-bot", level: "hard" })).status, 200);
assert.equal((await act(host, { type: "add-bot", level: "medium" })).code, "isle.err.botFull");
let lobby = host.game!;
assert.deepEqual(
  lobby.players.map((p) => [p.name, p.bot, p.ready]),
  [
    ["AI Host", undefined, false],
    ["AI Guest", undefined, false],
    ["AI 1", "easy", true],
    ["AI 2", "hard", true],
  ],
);
// A nickname an AI already uses is refused like any other duplicate, and the table is full.
assert.equal((await post({ cookie: "" }, { operation: "join", code, name: "AI 1" })).status, 409);
// Remove an AI before the start, then seat a different level.
const removed = await act(host, { type: "kick", playerId: lobby.players[2].id });
assert.equal(removed.game!.players.length, 3);
assert.equal((await act(host, { type: "add-bot", level: "medium" })).status, 200);
lobby = host.game!;
assert.deepEqual(
  lobby.players.map((p) => p.bot),
  [undefined, undefined, "hard", "medium"],
);
assert.ok(lobby.players.every((p) => !("key" in p)) && !("ai" in lobby));

// AI seats are limited to the base game for up to four players.
const paired: Client = { cookie: host.cookie },
  sea: Client = { cookie: host.cookie };
await post(paired, { operation: "create", name: "AI Host", capacity: 6, turnSeconds: 0 });
assert.equal((await act(paired, { type: "add-bot", level: "easy" })).code, "isle.err.botBaseOnly");
await post(sea, {
  operation: "create",
  name: "AI Host",
  capacity: 4,
  turnSeconds: 0,
  scenario: "shores",
});
assert.equal((await act(sea, { type: "add-bot", level: "easy" })).code, "isle.err.botBaseOnly");
// A room without AI seats stays quiet: an unchanged read is 204 and writes nothing.
const quiet = paired.game!.revision;
assert.equal((await get(paired, paired.game!.code, quiet)).status, 204);
assert.equal((await get(paired, paired.game!.code)).game!.revision, quiet);

await get(guest, code);
assert.equal((await act(guest, { type: "ready", ready: true })).status, 200);
await get(host, code);
assert.equal((await act(host, { type: "start" })).status, 200);

const people = [host, guest];
let bursts = 0,
  botSteps = 0,
  doubleSteps = 0,
  humanActions = 0,
  known = host.game!.revision;
// Every revision a read reveals beyond the last known one is an AI move.
const observe = (reply: Reply) => {
  if (reply.game && reply.game.revision > known) {
    botSteps += reply.game.revision - known;
    known = reply.game.revision;
  }
  return reply;
};
const deadline = Date.now() + 240_000;
while (Date.now() < deadline) {
  // Both people poll at once, several requests each, the way two open tabs would.
  const before = known,
    replies = await Promise.all(
      Array.from({ length: 6 }, (_, i) => get(people[i % 2], code, before)),
    );
  bursts++;
  assert.ok(
    replies.every((r) => r.status === 200 || r.status === 204),
    JSON.stringify(replies.map((r) => r.status)),
  );
  replies.forEach(observe);
  // However many readers raced, at most one AI move was committed.
  if (known - before > 1) doubleSteps++;
  let moved = false;
  for (const c of people) {
    const v = observe(await get(c, code)).game!,
      me = v.self;
    if (v.phase === "finished" || v.turn >= 9) break;
    let action: Action | undefined;
    if (v.phase === "discard" && v.pendingDiscards[me]) {
      const cards = { wood: 0, brick: 0, wool: 0, grain: 0, ore: 0 };
      let owed = v.pendingDiscards[me];
      for (const r of Object.keys(cards) as (keyof typeof cards)[])
        while (owed && cards[r] < v.players[me].hand![r]) {
          cards[r]++;
          owed--;
        }
      action = { type: "discard", cards };
    } else if (
      v.phase === "main" &&
      v.offers.some(
        (o) =>
          o.from !== me &&
          !o.rejected?.includes(me) &&
          (o.to === null || o.to === me) &&
          (o.from === v.current || me === v.current),
      )
    )
      action = { type: "reject", offerId: v.offers.find((o) => o.from !== me)!.id };
    else if (v.current !== me) continue;
    else if (v.phase === "setup-settlement")
      action = { type: "settlement", at: legalSettlements(v, me, true)[0] };
    else if (v.phase === "setup-road")
      action = { type: "road", at: legalRoads(v, me, v.setupVertex)[0] };
    else if (v.phase === "roll") action = { type: "roll" };
    else if (v.phase === "robber")
      action = { type: "robber", at: v.board.tiles.find((t) => t.id !== v.robber)!.id };
    else if (v.phase === "steal") action = { type: "steal", victim: v.victims[0] };
    else if (v.phase === "main") action = { type: "end" };
    if (!action) continue;
    const requestId = crypto.randomUUID(),
      sent = await act(c, action, requestId);
    if (sent.status === 200) {
      humanActions++;
      moved = true;
      known = sent.game!.revision;
      // The same receipt again changes nothing.
      const again = await act(c, action, requestId);
      assert.equal(again.status, 200);
      assert.ok(again.game!.revision >= sent.game!.revision);
      observe(again);
    } else assert.equal(sent.status, 409, `${sent.status} ${sent.error}`);
  }
  if (host.game!.phase === "finished" || host.game!.turn >= 9) break;
  if (!moved) await sleep(250);
}
const end = (await get(host, code)).game!;
assert.ok(end.turn >= 9 || end.phase === "finished", `stopped at turn ${end.turn}, ${end.phase}`);
assert.equal(doubleSteps, 0, "a burst of readers committed more than one AI move");
assert.ok(botSteps > 15, `only ${botSteps} AI moves`);
for (const c of people) {
  const v = (await get(c, code)).game!;
  for (let i = 0; i < v.players.length; i++)
    if (i !== v.self) {
      assert.equal(v.players[i].hand, null);
      assert.equal(v.players[i].dev, null);
    }
  assert.ok(!("deck" in v) && !("ai" in v));
}
for (const r of ["wood", "brick", "wool", "grain", "ore"] as const) {
  const views = await Promise.all(people.map((c) => get(c, code)));
  assert.ok(end.bank[r] >= 0 && views.every((v) => v.game!.players[v.game!.self].hand![r] >= 0));
}
console.log(
  JSON.stringify({ code, bursts, botSteps, humanActions, turn: end.turn, phase: end.phase }),
);
