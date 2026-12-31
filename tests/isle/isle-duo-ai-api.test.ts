import assert from "node:assert/strict";
import { RESOURCES, blankHand, seeded } from "../../src/lib/isle/board";
import { duoNeutralSpots, type Action, type Game, type GameView } from "../../src/lib/isle/game";
import { chooseAction } from "./simulation";

// One person against one AI in a two-player room, over real HTTP against an owned local
// server: ISLE_TEST_ORIGIN=http://localhost:4335 [ISLE_DUO_AI_LEVEL=hard] [ISLE_DUO_AI_TURNS=14]
const base = process.env.ISLE_TEST_ORIGIN || "http://localhost:5173";
assert.match(base, /^http:\/\/(localhost|127\.0\.0\.1):\d+(\/[a-z0-9-]+)?$/, "local origin only");
const level = process.env.ISLE_DUO_AI_LEVEL || "hard",
  untilTurn = Number(process.env.ISLE_DUO_AI_TURNS) || 14;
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
    { headers: { Cookie: c.cookie } },
  );
  if (res.status === 204) return { status: 204 };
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

const host: Client = { cookie: "" };
const created = await post(host, {
  operation: "create",
  name: "Duo Person",
  capacity: 2,
  turnSeconds: 0,
});
assert.equal(created.status, 200, JSON.stringify(created));
const code = created.game!.code;
// The host seats an AI in the only open seat; the room is then full for everyone else.
assert.equal((await act(host, { type: "add-bot", level: "expert" })).code, "isle.err.botLevel");
assert.equal((await act(host, { type: "add-bot", level })).status, 200);
assert.deepEqual(
  host.game!.players.map((p) => [p.bot ?? null, p.ready]),
  [
    [null, false],
    [level, true],
  ],
);
assert.equal((await act(host, { type: "add-bot", level: "easy" })).code, "isle.err.botFull");
assert.deepEqual(
  await post({ cookie: "" }, { operation: "join", code, name: "Late" }).then((r) => [
    r.status,
    r.code,
  ]),
  [409, "api.full"],
);
assert.ok(host.game!.players.every((p) => !("key" in p)) && !("ai" in host.game!));
assert.equal((await act(host, { type: "start" })).status, 200);
assert.deepEqual(host.game!.duo!.tokens, [5, 5]);

const policy = seeded(20261231);
let bursts = 0,
  botSteps = 0,
  doubleSteps = 0,
  humanActions = 0,
  known = host.game!.revision;
const seenAi = new Set<string>();
// Every revision a read reveals beyond the last known one is an AI move.
const observe = (reply: Reply) => {
  if (reply.game && reply.game.revision > known) {
    botSteps += reply.game.revision - known;
    known = reply.game.revision;
  }
  return reply;
};
function check(v: GameView) {
  const ai = v.players[1 - v.self];
  assert.equal(ai.hand, null, "the AI's hand is never sent");
  assert.equal(ai.dev, null, "the AI's cards are never sent");
  assert.ok(!("deck" in v) && !("ai" in v) && !("receipts" in v));
  // Nothing appears or vanishes: bank, the person's hand and the AI's card count add up.
  const cards =
    RESOURCES.reduce((n, r) => n + v.bank[r] + v.players[v.self].hand![r], 0) + ai.handCount;
  assert.equal(cards, 95, "resource cards are conserved");
  assert.equal(v.duo!.tokens[0] + v.duo!.tokens[1] + v.duo!.supply, 20);
  assert.equal(v.duo!.dice.length, v.duo!.rolls);
  for (const line of v.log) {
    if (!line.p || line.p.name !== ai.name) continue;
    if (line.k) seenAi.add(line.k);
    if (line.k === "isle.log.duoRolled") seenAi.add(`roll${line.p.nth}`);
  }
}
const deadline = Date.now() + 9 * 60_000;
while (Date.now() < deadline) {
  // Several readers at once, the way two open windows of the same seat would poll.
  const before = known,
    replies = await Promise.all(Array.from({ length: 5 }, () => get(host, code, before)));
  bursts++;
  assert.ok(
    replies.every((r) => r.status === 200 || r.status === 204),
    JSON.stringify(replies.map((r) => r.status)),
  );
  replies.forEach(observe);
  if (known - before > 1) doubleSteps++;
  const v = observe(await get(host, code)).game!,
    me = v.self;
  check(v);
  if (v.phase === "finished" || v.turn >= untilTurn) break;
  let action: Action | undefined;
  if (v.phase === "discard" && v.pendingDiscards[me]) {
    const cards = blankHand();
    let owed = v.pendingDiscards[me];
    for (const r of RESOURCES)
      while (owed && cards[r] < v.players[me].hand![r]) {
        cards[r]++;
        owed--;
      }
    action = { type: "discard", cards };
  } else if (v.phase === "main" && v.offers.some((o) => o.from !== me && !o.rejected?.includes(me)))
    action = { type: "reject", offerId: v.offers.find((o) => o.from !== me)!.id };
  else if (v.current !== me) action = undefined;
  else if (v.phase === "neutral-build") {
    const spots = duoNeutralSpots(v, v.duo!.pending!.kind),
      spot = spots[Math.floor(policy() * spots.length)];
    action = { type: "neutral-build", at: spot.at, neutral: spot.owner };
  } else if (v.phase === "forced-return") {
    const cards = blankHand(),
      left = { ...v.players[me].hand! };
    for (let i = 0; i < 2; i++) {
      const r = RESOURCES.filter((x) => left[x] > 0).sort((a, b) => left[b] - left[a])[0];
      left[r]--;
      cards[r]++;
    }
    action = { type: "duo-return", cards };
  } else {
    // The person builds with the shared test policy, seeing only this seat's own view.
    const pseudo = {
      ...v,
      deck: { length: v.deckCount },
      players: v.players.map((p) => ({ ...p, hand: p.hand ?? blankHand(), dev: p.dev ?? [] })),
    } as unknown as Game;
    action = chooseAction(pseudo, policy).action;
  }
  if (!action) {
    await sleep(250);
    continue;
  }
  const requestId = crypto.randomUUID(),
    sent = await act(host, action, requestId);
  if (sent.status === 200) {
    humanActions++;
    known = sent.game!.revision;
    // The same receipt again changes nothing.
    const again = await act(host, action, requestId);
    assert.equal(again.status, 200);
    observe(again);
  } else assert.equal(sent.status, 409, `${action.type}: ${sent.status} ${sent.code}`);
}
const end = (await get(host, code)).game!;
check(end);
assert.ok(
  end.phase === "finished" || end.turn >= untilTurn,
  `stopped at turn ${end.turn}, ${end.phase}`,
);
assert.equal(doubleSteps, 0, "a burst of readers committed more than one AI move");
assert.ok(botSteps > 20, `only ${botSteps} AI moves`);
// The AI made both rolls of its turns itself.
assert.ok(seenAi.has("roll1") && seenAi.has("roll2"), [...seenAi].join(","));
const neutral = end.duo!.neutrals.map((n) => [n.roads, n.settlements]);
console.log(
  JSON.stringify({
    code,
    level,
    bursts,
    botSteps,
    humanActions,
    turn: end.turn,
    phase: end.phase,
    points: end.players.map((p) => p.points),
    tokens: end.duo!.tokens,
    neutral,
    aiLogKinds: [...seenAi].sort(),
  }),
);
console.log("isle two-player AI HTTP check passed");
