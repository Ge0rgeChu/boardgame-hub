import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import { applyAction, legalSettlements, legalRoads, type Game } from "../../src/lib/isle/game";
import { syncClock } from "../../src/lib/isle/turn-clock";
import { seeded, RESOURCES } from "../../src/lib/isle/board";
const origin = process.env.ISLE_TEST_ORIGIN || "http://localhost:5174";
if (!["localhost", "127.0.0.1"].includes(new URL(origin).hostname)) throw Error("Local test only");
const path =
  ".wrangler/state/v3/d1/miniflare-D1DatabaseObject/faaf2b0445ab934c3aac48ddf0cdfade8f9bac050be98993748742cdd2cb05fb.sqlite";
if (!existsSync(path)) throw Error("Migrated local DB required");
const db = new DatabaseSync(path);
type Client = { cookie: string };
const clients: Client[] = Array.from({ length: 3 }, () => ({ cookie: "" }));
async function post(c: Client, b: unknown) {
  const r = await fetch(origin + "/api/game", {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: c.cookie },
    body: JSON.stringify(b),
  });
  if (r.headers.has("set-cookie")) c.cookie = r.headers.get("set-cookie")!.split(";")[0];
  return { status: r.status, ...((await r.json()) as any) };
}
async function get(c: Client, code: string, since?: number) {
  const r = await fetch(
    `${origin}/api/game?code=${code}${since === undefined ? "" : "&since=" + since}`,
    { headers: { Cookie: c.cookie } },
  );
  return { status: r.status, ...(r.status === 204 ? {} : ((await r.json()) as any)) };
}
const created = await post(clients[0], {
  operation: "create",
  name: "Session API QA",
  capacity: 3,
  turnSeconds: 90,
  stepSeconds: 30,
});
assert.equal(created.status, 200);
const code = created.game.code;
for (let i = 1; i < 3; i++)
  assert.equal((await post(clients[i], { operation: "join", code, name: "QA " + i })).status, 200);
function read(): Game {
  return JSON.parse((db.prepare("SELECT state FROM rooms WHERE code=?").get(code) as any).state);
}
function write(g: Game) {
  assert.equal(g.code, code);
  assert.ok(g.players.some((p) => p.name === "Session API QA"));
  g.revision++;
  db.prepare("UPDATE rooms SET state=?,revision=? WHERE code=?").run(
    JSON.stringify(g),
    g.revision,
    code,
  );
}
const clientFor = (g: Game, p: number) =>
  clients[g.players[p].name === "Session API QA" ? 0 : Number(g.players[p].name.slice(-1))];
async function action(
  c: Client,
  a: unknown,
  requestId = crypto.randomUUID(),
  revision = read().revision,
) {
  return post(c, { operation: "action", code, requestId, revision, action: a });
}
assert.equal(
  (await action(clients[1], { type: "configure-clock", turnSeconds: 60, stepSeconds: 30 })).status,
  400,
);
await action(clients[1], { type: "ready", ready: true });
await action(clients[2], { type: "ready", ready: true });
const oldRevision = read().revision;
await action(clients[1], { type: "ready", ready: false });
const staleSettings = await action(
  clients[0],
  { type: "configure-clock", turnSeconds: 75, stepSeconds: 45 },
  crypto.randomUUID(),
  oldRevision,
);
assert.equal(staleSettings.status, 409);
assert.equal(staleSettings.game.turnSeconds, 90);
const settingsId = crypto.randomUUID(),
  settingsRevision = read().revision;
const savedSettings = await Promise.all(
  [0, 1].map(() =>
    action(
      clients[0],
      { type: "configure-clock", turnSeconds: 75, stepSeconds: 45 },
      settingsId,
      settingsRevision,
    ),
  ),
);
assert.ok(savedSettings.every((r) => r.status === 200));
assert.equal(read().revision, settingsRevision + 1);
for (const c of clients) {
  const v = (await get(c, code, oldRevision)).game;
  assert.equal(v.turnSeconds, 75);
  assert.equal(v.stepSeconds, 45);
  assert.ok(v.players.every((p: any) => !p.ready));
}
assert.equal(
  (await post(clients[2], { operation: "join", code, name: "QA 2" })).game.turnSeconds,
  75,
);
await action(clients[1], { type: "ready", ready: true });
await action(clients[2], { type: "ready", ready: true });
await action(clients[0], { type: "configure-clock", turnSeconds: 75, stepSeconds: 45 });
assert.ok(
  read()
    .players.filter((p) => p.id !== read().host)
    .every((p) => p.ready),
);
await action(clients[0], { type: "configure-clock", turnSeconds: 0, stepSeconds: 45 });
assert.equal((await get(clients[1], code)).game.turnSeconds, 0);
assert.ok(read().players.every((p) => !p.ready));
assert.equal(
  (await action(clients[0], { type: "configure-clock", turnSeconds: 60, stepSeconds: 30 })).status,
  200,
);
let g = read();
g.players.forEach((p) => (p.ready = true));
g = applyAction(g, g.host, { type: "start" }, seeded(33));
while (g.phase.startsWith("setup"))
  g = applyAction(
    g,
    g.players[g.current].id,
    g.phase === "setup-settlement"
      ? { type: "settlement", at: legalSettlements(g, g.current, true)[0] }
      : { type: "road", at: legalRoads(g, g.current, g.setupVertex)[0] },
    seeded(1),
  );
g.phase = "main";
g.rolled = true;
g = syncClock(g, g, Date.now());
g.clock!.deadline = Date.now() - 1000;
write(g);
const rev = g.revision;
assert.equal((await get({ cookie: "" }, code)).status, 401);
assert.equal(read().revision, rev);
const reads = await Promise.all(clients.map((c) => get(c, code, rev)));
assert.ok(reads.every((r) => r.status === 200));
const advanced = read();
assert.equal(advanced.revision, rev + 1);
assert.equal(advanced.turn, g.turn + 1);
assert.equal(advanced.current, 1);
assert.equal((await get(clients[0], code, advanced.revision)).status, 204);
g = advanced;
g.phase = "main";
g.clock!.deadline = Date.now() - 1000;
write(g);
const deadlineRevision = g.revision;
const rejected = await action(clientFor(g, g.current), { type: "end" });
assert.equal(rejected.status, 409);
assert.ok(rejected.game);
assert.equal(read().turn, g.turn + 1);
assert.equal(read().revision, deadlineRevision + 1);
g = read();
g.phase = "main";
g.clock!.deadline = Date.now() + 60000;
g.offers = [];
for (const p of g.players) p.hand = { wood: 2, brick: 1, wool: 1, grain: 1, ore: 2 };
for (const r of RESOURCES) g.bank[r] = 19 - g.players.reduce((s, p) => s + p.hand[r], 0);
write(g);
const sender = clientFor(g, g.current),
  recipientIndex = (g.current + 1) % 3,
  recipient = clientFor(g, recipientIndex);
let r = await action(sender, { type: "offer", give: { wood: 1 }, want: { ore: 1 } });
assert.equal(r.status, 200);
const offerId = r.game.offers[0].id,
  id = crypto.randomUUID(),
  revision = read().revision;
const duplicate = await Promise.all([
  action(recipient, { type: "reject", offerId }, id, revision),
  action(recipient, { type: "reject", offerId }, id, revision),
]);
assert.ok(duplicate.every((x) => x.status === 200));
assert.equal(read().revision, revision + 1);
assert.deepEqual(read().offers[0].rejected, [recipientIndex]);
assert.equal((await get(sender, code)).game.offers[0].rejected.length, 1);
assert.equal((await action(recipient, { type: "accept", offerId })).status, 400);
g = read();
g.phase = "discard";
g.offers = [];
g.players[0].hand.wood += 3;
g.bank.wood -= 3;
g.pendingDiscards = { 0: Math.floor(g.players[0].hand.wood / 2) + 2 };
g.pendingDiscards[0] = Math.floor(RESOURCES.reduce((s, r) => s + g.players[0].hand[r], 0) / 2);
g.clock = {
  key: "discard",
  startedAt: Date.now() - 31000,
  deadline: Date.now() - 1,
  durationMs: 30000,
  remainingMs: 20000,
  ending: false,
};
g.resumePhase = "main";
write(g);
const held = RESOURCES.reduce((s, r) => s + g.players[0].hand[r], 0),
  needed = g.pendingDiscards[0];
await Promise.all(clients.map((c) => get(c, code)));
assert.equal(read().phase, "robber");
assert.equal(read().revision, g.revision + 1);
assert.equal(
  RESOURCES.reduce((s, r) => s + read().players[0].hand[r], 0),
  held - needed,
);
db.close();
console.log(
  JSON.stringify({
    ok: true,
    code,
    checks: [
      "host-only clock configuration",
      "stale settings rejected with current lobby",
      "duplicate settings stored once",
      "all guests receive saved time and readiness reset",
      "reconnect keeps settings",
      "unchanged settings preserve readiness",
      "unlimited setting synchronizes",
      "unauthorized polling cannot advance",
      "three concurrent observers advance once",
      "since polling sees timeout",
      "late manual action rejected with refreshed state",
      "concurrent duplicate rejection stored once",
      "sender sees rejection",
      "rejected offer cannot be accepted",
      "concurrent auto discard executes once",
    ],
  }),
);
