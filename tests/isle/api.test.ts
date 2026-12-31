import assert from "node:assert/strict";
import { legalRoads, legalSettlements, type GameView } from "../../src/lib/isle/game";
const base = process.env.ISLE_TEST_ORIGIN || "http://localhost:5173";
type Client = { cookie: string; game?: GameView };
const clients: Client[] = Array.from({ length: 5 }, () => ({ cookie: "" }));
async function post(c: Client, body: unknown) {
  const res = await fetch(`${base}/api/game`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(c.cookie ? { Cookie: c.cookie } : {}) },
    body: JSON.stringify(body),
  });
  const raw = res.headers.get("set-cookie");
  if (raw) c.cookie = raw.split(";")[0];
  const data = (await res.json()) as { game: GameView; error?: string };
  if (data.game) c.game = data.game;
  return { status: res.status, ...data };
}
async function get(c: Client, code: string) {
  const res = await fetch(`${base}/api/game?code=${code}`, {
    headers: c.cookie ? { Cookie: c.cookie } : {},
  });
  const data = (await res.json()) as { game: GameView; error?: string };
  if (data.game) c.game = data.game;
  return { status: res.status, ...data };
}
async function action(c: Client, a: unknown) {
  const code = clients[0].game!.code;
  await get(c, code);
  return post(c, {
    operation: "action",
    code,
    revision: c.game!.revision,
    requestId: crypto.randomUUID(),
    action: a,
  });
}
const created = await post(clients[0], { operation: "create", name: "API Host", capacity: 4 });
assert.equal(created.status, 200, JSON.stringify(created));
const code = created.game.code;
assert.match(code, /^[A-HJ-NP-Z2-9]{8}$/);
assert.ok(clients[0].cookie);
const joins = await Promise.all(
  clients.slice(1).map((c, i) => post(c, { operation: "join", code, name: `API Guest ${i + 1}` })),
);
assert.equal(joins.filter((r) => r.status === 200).length, 3);
assert.equal(joins.filter((r) => r.status === 409).length, 1);
const players = clients.filter((c) => c.game);
assert.equal((await get(clients[0], code)).game.players.length, 4);
assert.equal((await get({ cookie: "" }, code)).status, 401);
const outsider = clients.find((c) => !c.game)!;
assert.equal((await get(outsider, code)).status, 401);
for (const c of players.slice(1))
  assert.equal((await action(c, { type: "ready", ready: true })).status, 200);
assert.equal((await action(clients[0], { type: "start" })).status, 200);
let view = clients[0].game!;
while (view.phase.startsWith("setup")) {
  const actor = players.find(
    (c) => c.game!.players[c.game!.self].id === view.players[view.current].id,
  )!;
  const move =
    view.phase === "setup-settlement"
      ? { type: "settlement", at: legalSettlements(view, view.current, true)[0] }
      : { type: "road", at: legalRoads(view, view.current, view.setupVertex)[0] };
  const result = await action(actor, move);
  assert.equal(result.status, 200, result.error);
  view = result.game;
}
assert.equal(view.phase, "roll");
assert.equal(Object.keys(view.buildings).length, 8);
for (const c of players) {
  const read = await get(c, code);
  const v = read.game;
  assert.ok(v.players[v.self].hand);
  for (let i = 0; i < v.players.length; i++)
    if (i !== v.self) {
      assert.equal(v.players[i].hand, null);
      assert.equal(v.players[i].dev, null);
    }
  assert.ok(v.players.every((p) => !("key" in p)));
  assert.equal("deck" in v, false);
}
const actor = players.find((c) => c.game!.self === view.current)!,
  nonactor = players.find((c) => c !== actor)!;
assert.equal((await action(nonactor, { type: "roll" })).status, 400);
await get(actor, code);
const rev = actor.game!.revision,
  id = crypto.randomUUID(),
  body = { operation: "action", code, revision: rev, requestId: id, action: { type: "roll" } };
const [one, two] = await Promise.all([post(actor, body), post(actor, body)]);
assert.equal(one.status, 200);
assert.equal(two.status, 200);
assert.deepEqual(one.game.dice, two.game.dice);
assert.equal(one.game.revision, two.game.revision);
assert.equal(one.game.revision, rev + 1);
const stale = await post(actor, { ...body, requestId: crypto.randomUUID() });
assert.equal(stale.status, 409);
const reconnect = await post(actor, { operation: "join", code, name: "Renamed?" });
assert.equal(reconnect.status, 200);
assert.equal(reconnect.game.players.length, 4);
assert.equal(reconnect.game.players[reconnect.game.self].name, view.players[view.current].name);
const unchanged = await fetch(`${base}/api/game?code=${code}&since=${reconnect.game.revision}`, {
  headers: { Cookie: actor.cookie },
});
assert.equal(unchanged.status, 204);
const crossOrigin = await fetch(`${base}/api/game`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Origin: "https://unrelated.example",
    Cookie: actor.cookie,
  },
  body: JSON.stringify(body),
});
assert.equal(crossOrigin.status, 403);
console.log(
  JSON.stringify({
    ok: true,
    checks: [
      "create room",
      "four concurrent joins enforce capacity",
      "ready/start",
      "16 setup actions",
      "private hand projection for all four identities",
      "unauthorized reads blocked",
      "out of turn rejected",
      "concurrent duplicate roll executed once",
      "stale action rejected",
      "seat restored after reconnect",
      "unchanged polling 204",
      "cross origin rejected",
    ],
    code,
    revision: reconnect.game.revision,
  }),
);
