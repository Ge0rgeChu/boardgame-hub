import { legalShips, goldPlayer, land } from "../../src/lib/isle/seafarers";
import assert from "node:assert/strict";
import { legalRoads, legalSettlements, type GameView } from "../../src/lib/isle/game";
const base = process.env.ISLE_TEST_ORIGIN || "http://localhost:5174";
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+(\/[a-z0-9-]+)?$/.test(base))
  throw Error("Use a local preview for integration tests.");
type Client = { cookie: string; id?: string; game?: GameView };
async function post(c: Client, body: unknown) {
  const res = await fetch(base + "/api/game", {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: c.cookie },
    body: JSON.stringify(body),
  });
  const raw = res.headers.get("set-cookie");
  if (raw) c.cookie = raw.split(";")[0];
  const data = (await res.json()) as { game: GameView; error?: string };
  if (data.game) {
    c.game = data.game;
    c.id = data.game.players[data.game.self].id;
  }
  return { status: res.status, ...data };
}
async function get(c: Client, code: string) {
  const res = await fetch(base + "/api/game?code=" + code, { headers: { Cookie: c.cookie } });
  const data = (await res.json()) as { game: GameView };
  if (data.game) c.game = data.game;
  return data.game;
}
for (const n of [3, 6]) {
  const clients: Client[] = Array.from({ length: n + 1 }, () => ({ cookie: "" }));
  let res = await post(clients[0], {
    operation: "create",
    name: "Expansion QA",
    capacity: n,
    turnSeconds: 0,
    scenario: "fog",
  });
  assert.equal(res.status, 200);
  let g = res.game;
  const code = g.code;
  const joins = await Promise.all(
    clients.slice(1).map((c, i) => post(c, { operation: "join", code, name: "Guest " + i })),
  );
  assert.equal(joins.filter((r) => r.status === 200).length, n - 1);
  assert.equal(joins.filter((r) => r.status === 409).length, 1);
  const seats = clients.filter((c) => c.id);
  g = await get(seats[0], code);
  assert.equal(new Set(g.players.map((p) => p.color)).size, n);
  const action = async (c: Client, a: unknown) => {
    const fresh = await get(c, code);
    return post(c, {
      operation: "action",
      code,
      revision: fresh.revision,
      requestId: crypto.randomUUID(),
      action: a,
    });
  };
  for (const c of seats.slice(1))
    assert.equal((await action(c, { type: "ready", ready: true })).status, 200);
  res = await action(seats[0], { type: "start" });
  assert.equal(res.status, 200);
  g = res.game;
  while (g.phase.startsWith("setup") || g.phase === "gold-choice") {
    const who = g.phase === "gold-choice" ? goldPlayer(g) : g.current;
    const c = seats.find((c) => c.id === g.players[who].id)!;
    const a =
      g.phase === "gold-choice"
        ? { type: "gold-choice", cards: { wood: g.sea!.pendingGold[who] } }
        : g.phase === "setup-settlement"
          ? { type: "settlement", at: legalSettlements(g, g.current, true)[0] }
          : legalShips(g, g.current, g.setupVertex).length
            ? { type: "ship", at: legalShips(g, g.current, g.setupVertex)[0] }
            : { type: "road", at: legalRoads(g, g.current, g.setupVertex)[0] };
    res = await action(c, a);
    assert.equal(res.status, 200, res.error);
    g = res.game;
  }
  assert.equal(g.board.tiles.length, n === 3 ? 42 : 56);
  assert.equal(g.deckCount, n === 3 ? 25 : 34);
  assert.equal(Object.keys(g.buildings).length, n * 2);
  for (const c of seats) {
    const view = await get(c, code);
    assert.equal(view.players.filter((p) => p.hand !== null).length, 1);
    assert.equal(view.players.filter((p) => p.dev !== null).length, 1);
    assert.ok(!JSON.stringify(view).includes('"key"'));
    assert.ok(!("deck" in view));
    assert.ok(!("fogDeck" in view.sea!));
    assert.ok(!("fogNumbers" in view.sea!));
  }
  const primary = g.current,
    c = seats.find((c) => c.id === g.players[primary].id)!;
  res = await action(c, { type: "roll" });
  assert.equal(res.status, 200);
  g = res.game;
  if (g.phase === "gold-choice") {
    const who = goldPlayer(g),
      gc = seats.find((c) => c.id === g.players[who].id)!;
    res = await action(gc, { type: "gold-choice", cards: { wood: g.sea!.pendingGold[who] } });
    assert.equal(res.status, 200);
    g = res.game;
  }
  if (g.phase === "robber") {
    const at = g.board.tiles.find(
      (t) =>
        t.resource === "sea" &&
        t.id !== g.sea!.pirate &&
        !g.board.edges.some((e) => e.tiles.includes(t.id) && g.sea!.ships[e.id] !== undefined),
    )!.id;
    res = await action(c, { type: "pirate", at });
    assert.equal(res.status, 200);
    g = res.game;
  }
  assert.equal(g.phase, "main");
  const before = await get(c, code),
    body = {
      operation: "action",
      code,
      revision: before.revision,
      requestId: crypto.randomUUID(),
      action: { type: "end" },
    };
  const both = await Promise.all([post(c, body), post(c, body)]);
  assert.ok(both.every((r) => r.status === 200));
  assert.equal(both[0].game.revision, both[1].game.revision);
  g = both[0].game;
  if (n === 3) {
    assert.equal(g.current, (primary + 1) % n);
    assert.equal(g.phase, "roll");
    assert.equal((await post(c, { operation: "join", code, name: "Ignored" })).game.self, primary);
    console.log({
      ok: true,
      players: n,
      code,
      checks: "capacity/setup/ships/privacy/fog secrecy/dedup/turn/reconnect",
    });
    continue;
  }
  assert.equal(g.current, (primary + 3) % n);
  assert.equal(g.paired?.stage, 2);
  assert.equal(g.phase, "main");
  const extra = seats.find((c) => c.id === g.players[g.current].id)!;
  assert.equal((await action(extra, { type: "roll" })).status, 400);
  for (const s of seats)
    assert.match(
      (await action(s, { type: "offer", give: { wood: 1 }, want: { brick: 1 } })).error!,
      /额外行动/,
    );
  res = await action(extra, { type: "end" });
  assert.equal(res.status, 200);
  assert.equal(res.game.current, (primary + 1) % n);
  assert.equal(res.game.phase, "roll");
  assert.equal(
    (await post(extra, { operation: "join", code, name: "Ignored name" })).game.self,
    g.current,
  );
  console.log(
    JSON.stringify({
      ok: true,
      players: n,
      code,
      checks: [
        "concurrent capacity",
        "unique colors",
        "setup",
        "private seats",
        "single paired handoff under duplicate requests",
        "secondary roll/trade guards",
        "next primary",
        "reconnect",
      ],
    }),
  );
}

import { legalPortEdges, legalRobberTiles } from "../../src/lib/isle/seafarers-advanced";
for (const scenario of ["tribes", "cloth", "pirates", "wonders", "world"])
  for (const n of [3, 6]) {
    const cs: Client[] = Array.from({ length: n }, () => ({ cookie: "" }));
    let result = await post(cs[0], {
      operation: "create",
      name: "Scenario QA",
      capacity: n,
      turnSeconds: 0,
      scenario,
    });
    assert.equal(result.status, 200);
    let g = result.game;
    const code = g.code;
    for (const [i, c] of cs.slice(1).entries())
      assert.equal((await post(c, { operation: "join", code, name: "QA " + i })).status, 200);
    const send = async (c: Client, action: unknown) => {
      const view = await get(c, code);
      const r = await post(c, {
        operation: "action",
        code,
        revision: view.revision,
        requestId: crypto.randomUUID(),
        action,
      });
      assert.equal(r.status, 200, r.error);
      g = r.game;
    };
    for (const c of cs.slice(1)) await send(c, { type: "ready", ready: true });
    await send(cs[0], { type: "start" });
    while (g.phase.startsWith("setup") || g.phase === "gold-choice") {
      const who = g.phase === "gold-choice" ? goldPlayer(g) : g.current,
        c = cs.find((c) => c.id === g.players[who].id)!;
      const a =
        g.phase === "setup-port"
          ? { type: "place-port", at: legalPortEdges(g)[0] }
          : g.phase === "gold-choice"
            ? { type: "gold-choice", cards: { wood: g.sea!.pendingGold[who] } }
            : g.phase === "setup-settlement"
              ? { type: "settlement", at: legalSettlements(g, who, true)[0] }
              : legalShips(g, who, g.setupVertex).length
                ? { type: "ship", at: legalShips(g, who, g.setupVertex)[0] }
                : { type: "road", at: legalRoads(g, who, g.setupVertex)[0] };
      await send(c, a);
    }
    assert.equal(g.phase, "roll");
    for (const c of cs) {
      const view = await get(c, code);
      assert.equal(view.sea!.scenario, scenario);
      assert.equal(view.players.filter((p) => p.hand !== null).length, 1);
      assert(!("tribeCards" in view.sea!));
      assert(!("deck" in view));
      assert.deepEqual(view.sea!.advanced, g.sea!.advanced);
    }
    console.log({
      ok: true,
      scenario,
      n,
      code,
      checks: "independent guests/setup/port placement/public sync/private hands/decks",
    });
  }
