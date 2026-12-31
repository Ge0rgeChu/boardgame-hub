// Real HTTP regression gate. Own named rooms only; no SQL, fixtures or production origins.
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import path from "node:path";
import http from "node:http";

const base = new URL(process.env.ISLE_TEST_ORIGIN || "http://localhost:4336");
if (
  base.protocol !== "http:" ||
  !["localhost", "127.0.0.1"].includes(base.hostname) ||
  !base.port ||
  base.pathname !== "/" ||
  base.search ||
  base.hash ||
  base.username ||
  base.password
)
  throw Error("Sanguosha mode API gate permits an explicit localhost HTTP port only");
const origin = base.origin,
  root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."),
  bundled = await build({
    stdin: {
      contents:
        'export {chooseAction,randomSource} from "./tests/sanguosha/sanguosha-match-driver"; export {createDeck} from "./src/lib/sanguosha/deck";',
      resolveDir: root,
      loader: "ts",
    },
    bundle: true,
    platform: "node",
    format: "esm",
    write: false,
  }),
  { chooseAction, randomSource, createDeck } = await import(
    `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].contents).toString("base64")}`
  );
const cases = [
    ...[4, 5, 6, 7, 8, 9, 10].map((playerCount) => ({ mode: "identity", playerCount })),
    { mode: "identity", playerCount: 6, dualRenegade: true },
    { mode: "identity", playerCount: 8, dualRenegade: true },
    { mode: "duel", playerCount: 2 },
    { mode: "landlord", playerCount: 3 },
    { mode: "two-v-two", playerCount: 4 },
    { mode: "three-v-three", playerCount: 6 },
  ],
  run = crypto.randomUUID().slice(0, 4),
  results = [];
const selected = process.env.SGS_MODE_CASES?.split(",");
const caseKey = (c) => `${c.mode}-${c.playerCount}${c.dualRenegade ? "-dual" : ""}`;
let currentCase = "initialization";
let currentStage = "initialization";
let originProbe;
if (selected && selected.some((key) => !cases.some((c) => caseKey(c) === key)))
  throw Error("Unknown mode case");

// A bounded pool avoids creating a new local TCP connection for every action.
// Each HTTP request is sent once; expected room conflicts are handled explicitly
// below. A runtime failure remains a failure.
const agent = new http.Agent({ keepAlive: true, maxSockets: 10, maxFreeSockets: 4 });
function wire(url, method, headers, body, context) {
  return new Promise((resolve, reject) => {
    const started = Date.now(),
      stage = currentStage;
    const request = http.request(url, { method, headers, agent }, (response) => {
      const chunks = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("end", () => {
        clearTimeout(deadline);
        if (process.env.SGS_TRACE === "1")
          console.log(
            JSON.stringify({
              http: context,
              stage,
              status: response.statusCode,
              ms: Date.now() - started,
            }),
          );
        resolve({
          status: response.statusCode,
          headers: response.headers,
          text: Buffer.concat(chunks).toString("utf8"),
        });
      });
      response.on("error", fail);
      response.on("aborted", () => fail(Error("response aborted")));
    });
    const deadline = setTimeout(() => request.destroy(Error("request exceeded 15000ms")), 15000);
    function fail(error) {
      clearTimeout(deadline);
      reject(Error(`${context} during ${stage}: ${error.message}`));
    }
    request.on("error", fail);
    request.end(body);
  });
}
async function post(client, body, headers = {}) {
  const context = `${currentCase} POST ${body.operation}/${body.action?.type ?? ""} ${body.code ?? "new room"}`,
    payload = JSON.stringify(body),
    response = await wire(
      `${origin}/api/sanguosha`,
      "POST",
      {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(payload),
        Cookie: client.cookie || "",
        ...headers,
      },
      payload,
      context,
    );
  const cookie = response.headers["set-cookie"]?.[0];
  if (cookie) client.cookie = cookie.split(";")[0];
  let data;
  const text = response.text;
  try {
    data = JSON.parse(text);
  } catch {
    if (response.status >= 200 && response.status < 300)
      throw Error(`API returned non-JSON (${response.status})`);
    data = { error: text.slice(0, 300) };
  }
  return { status: response.status, ...data };
}
async function get(client, code, since) {
  const url = new URL(`${origin}/api/sanguosha`);
  url.searchParams.set("code", code);
  if (since !== undefined) url.searchParams.set("since", String(since));
  const context = `${currentCase} GET ${code}`;
  const response = await wire(url, "GET", { Cookie: client.cookie || "" }, undefined, context);
  if (response.status === 204) return { status: 204 };
  const text = response.text;
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw Error(`Local API GET ${response.status}: ${text.slice(0, 300).replace(/\s+/g, " ")}`);
  }
  return { status: response.status, ...data };
}
function privateView(room) {
  for (const key of ["key", "receipts", "modeSelection"]) assert(!(key in room), `${key} leaked`);
  if (room.selection?.kind === "duel") {
    if (room.phase !== "finished") assert.deepEqual(Object.keys(room.selection.picks), [room.you]);
    if (room.phase !== "finished")
      for (const entry of room.selection.pool)
        if (entry.index >= 6 && entry.owner !== room.you) assert.equal(entry.general, null);
  }
  const g = room.game;
  if (!g) return;
  for (const key of ["cards", "deck", "tasks", "receipts", "virtual"])
    assert(!(key in g), `${key} leaked`);
  for (const p of g.players) {
    if (p.id === room.you) assert(Array.isArray(p.hand));
    else {
      assert.equal(p.hand, null);
      if (
        (g.mode ?? "identity") === "identity" &&
        p.alive &&
        p.role !== "lord" &&
        g.status === "active"
      )
        assert.equal(p.role, null);
    }
  }
  if (g.modeState?.reserves) assert.deepEqual(Object.keys(g.modeState.reserves), [room.you]);
  for (const key of ["pair", "incarnations", "firstDrawPending"])
    assert(!(key in (g.modeState ?? {})));
  if (g.pending) {
    for (const key of ["resume", "judgment", "effect", "order", "index", "finishCard"])
      assert(!(key in g.pending));
    if (["guanxingArrange", "yijiGive"].includes(g.pending.kind) && g.pending.actor !== room.you)
      assert.equal(g.pending.cards, null);
  }
}

try {
  for (const [index, config] of cases.entries()) {
    if (selected && !selected.includes(caseKey(config))) continue;
    currentCase = caseKey(config);
    currentStage = "invalid-create";
    const clients = Array.from({ length: config.playerCount + 1 }, (_, n) => ({
      name: `模式${run}-${index}-${n}`,
    }));
    const invalid = await post(
      {},
      { operation: "create", name: "人数负例", mode: config.mode, playerCount: 11 },
    );
    assert.equal(invalid.status, 400);
    currentStage = "create";
    let created = await post(clients[0], { operation: "create", name: clients[0].name, ...config });
    assert.equal(created.status, 200, created.error);
    const code = created.room.code;
    console.log(JSON.stringify({ started: caseKey(config), room: code, run }));
    assert.equal(created.room.mode, config.mode);
    assert.equal(created.room.playerCount, config.playerCount);
    currentStage = "joins";
    const joins = await Promise.all(
      clients.slice(1).map((c) => post(c, { operation: "join", code, name: c.name })),
    );
    assert.equal(joins.filter((j) => j.status === 200).length, config.playerCount - 1);
    assert.equal(joins.filter((j) => j.status === 400 && /已满/.test(j.error)).length, 1);
    const members = [clients[0], ...clients.slice(1).filter((_, i) => joins[i].status === 200)],
      byId = new Map();
    currentStage = "initial-member-views";
    for (const c of members) {
      const d = await get(c, code);
      assert.equal(d.status, 200, d.error);
      c.id = d.room.you;
      byId.set(c.id, c);
      privateView(d.room);
    }
    currentStage = "anonymous-401";
    assert.equal((await get({}, code)).status, 401);
    async function action(client, move) {
      const requestId = crypto.randomUUID();
      for (let attempt = 0; attempt < 20; attempt++) {
        const current = await get(client, code);
        assert.equal(current.status, 200, current.error);
        const response = await post(client, {
          operation: "action",
          code,
          revision: current.room.revision,
          requestId,
          action: move,
        });
        if (response.status === 409) continue;
        assert.equal(
          response.status,
          200,
          `${caseKey(config)}: ${response.error}; ${JSON.stringify(move)}`,
        );
        if (response.room) privateView(response.room);
        return response.room;
      }
      throw Error("Room CAS retries exhausted");
    }
    async function rejected(client, move) {
      const before = await get(client, code);
      const response = await post(client, {
        operation: "action",
        code,
        revision: before.room.revision,
        requestId: crypto.randomUUID(),
        action: move,
      });
      assert.equal(response.status, 400, response.error);
      assert.equal((await get(client, code)).room.revision, before.room.revision);
    }
    currentStage = "settings-permission";
    await rejected(members[1], { type: "settings", includeEx: false });
    currentStage = "settings";
    const includeEx = index % 2 === 0;
    await action(members[0], { type: "settings", includeEx });
    if (config.playerCount > 4)
      await rejected(members[0], { type: "settings", mode: "identity", playerCount: 4 });
    if (["two-v-two", "three-v-three"].includes(config.mode)) {
      const v = (await get(members[0], code)).room,
        team = v.players.find((p) => p.id === members[0].id).team;
      await action(members[0], { type: "team", team: team === "warm" ? "cool" : "warm" });
      await Promise.all(members.map((c) => action(c, { type: "ready", ready: true })));
      await rejected(members[0], { type: "start" });
      await action(members[0], { type: "team", team });
    }
    currentStage = "readiness-CAS";
    const old = (await get(members[0], code)).room,
      ready = {
        operation: "action",
        code,
        revision: old.revision,
        requestId: crypto.randomUUID(),
        action: { type: "ready", ready: true },
      },
      copies = await Promise.all([post(members[0], ready), post(members[0], ready)]);
    assert(copies.every((r) => r.status === 200));
    assert.equal(copies[0].room.revision, old.revision + 1);
    assert.equal(copies[1].room.revision, old.revision + 1);
    const stale = await post(members[0], {
      ...ready,
      requestId: crypto.randomUUID(),
      action: { type: "ready", ready: false },
    });
    assert.equal(stale.status, 409);
    await Promise.all(members.slice(1).map((c) => action(c, { type: "ready", ready: true })));
    currentStage = "start";
    let room = await action(members[0], { type: "start" });
    async function snapshots(checkPhysical = false) {
      const views = await Promise.all(
        members.map(async (c) => {
          const d = await get(c, code);
          assert.equal(d.status, 200, d.error);
          privateView(d.room);
          return d.room;
        }),
      );
      assert(views.every((v) => v.revision === views[0].revision));
      if (checkPhysical && views[0].game) {
        const g = views[0].game,
          expected = new Set(
            createDeck(g.includeEx)
              .filter((c) => g.mode !== "three-v-three" || c.name !== "lightning")
              .map((c) => c.id),
          ),
          seen = new Set();
        const add = (c) => {
          for (const id of c.subcards ?? [c.id]) {
            assert(expected.has(id), `unknown physical card ${id}`);
            assert(!seen.has(id), `duplicated physical card ${id}`);
            seen.add(id);
          }
        };
        for (const v of views) {
          const self = v.game.players.find((p) => p.id === v.you);
          self.hand.forEach(add);
          Object.values(self.equipment).forEach(add);
          self.judging.forEach(add);
        }
        [...g.discard, ...g.processing, ...g.market].forEach(add);
        if (["guanxingArrange", "yijiGive"].includes(g.pending?.kind)) {
          const actorView = views.find((v) => v.you === g.pending.actor);
          for (const c of actorView.game.pending.cards ?? []) if (!seen.has(c.id)) add(c);
        }
        assert.equal(
          seen.size + g.deckCount,
          expected.size,
          "physical zones plus unknown deck do not conserve cards",
        );
      }
      return views;
    }
    currentStage = "selection";
    let views = await snapshots();
    if (config.mode === "identity") {
      const lordView = views.find((v) => v.players.find((p) => p.id === v.you).role === "lord"),
        other = views.find((v) => v.you !== lordView.you);
      assert.equal(lordView.offers.length, 5);
      assert.equal(other.offers.length, 0);
      await rejected(byId.get(other.you), { type: "select", general: lordView.offers[0] });
      await action(byId.get(lordView.you), { type: "select", general: lordView.offers[0] });
      views = await snapshots();
      const offers = views.filter((v) => v.you !== lordView.you).flatMap((v) => v.offers);
      assert.equal(offers.length, (config.playerCount - 1) * (config.playerCount === 10 ? 2 : 3));
      assert.equal(new Set(offers).size, offers.length);
    } else if (config.mode === "landlord") {
      assert(views.every((v) => v.offers.length === 3));
      assert.equal(new Set(views.flatMap((v) => v.offers)).size, 9);
      // Exercise an actual all-pass redeal, then a strictly increasing auction.
      for (let pass = 0; pass < 3; pass++) {
        room = (await get(members[0], code)).room;
        await action(byId.get(room.selection.actor), { type: "bid", score: 0 });
      }
      room = (await get(members[0], code)).room;
      assert.equal(room.selection.stage, "bid");
      assert.equal(room.selection.bids.length, 0);
      for (const score of [1, 2, 3]) {
        room = (await get(members[0], code)).room;
        if (score === 2) await rejected(byId.get(room.selection.actor), { type: "bid", score: 1 });
        await action(byId.get(room.selection.actor), { type: "bid", score });
      }
      views = await snapshots();
      for (const v of views)
        assert.equal(
          v.offers.length,
          v.players.find((p) => p.id === v.you).role === "lord" ? 5 : 3,
        );
    }
    let setupSteps = 0;
    while ((room = (await get(members[0], code)).room).phase === "selecting") {
      assert(++setupSteps < 40, "selection did not finish");
      const s = room.selection;
      if (s?.stage === "draft") {
        const actor = byId.get(s.actor),
          own = (await get(actor, code)).room,
          index = own.selection.pool.find((p) => !p.owner).index;
        await action(actor, { type: "draft", index });
      } else if (s?.stage === "lineup") {
        const own = (await snapshots()).find(
          (v) => v.offers.length >= 3 && !v.selection.ownLineup.length,
        );
        assert(own, "no lineup actor");
        await rejected(byId.get(own.you), {
          type: "lineup",
          generals: [own.offers[0], own.offers[0], own.offers[1]],
        });
        await action(byId.get(own.you), { type: "lineup", generals: own.offers.slice(0, 3) });
      } else if (s?.stage === "first") {
        const before = await snapshots(true);
        assert(before.every((v) => v.game.players.find((p) => p.id === v.you).hand.length === 4));
        const hands = new Map(
          before.map((v) => [
            v.you,
            v.game.players.find((p) => p.id === v.you).hand.map((c) => c.id),
          ]),
        );
        const after = await action(byId.get(s.actor), { type: "first-team", team: "cool" });
        // The selected team may act, but the dealt hand of all other seats is retained.
        for (const v of await snapshots(true))
          if (v.you !== after.game.turn)
            assert.deepEqual(
              v.game.players.find((p) => p.id === v.you).hand.map((c) => c.id),
              hands.get(v.you),
            );
      } else {
        const own = (await snapshots()).find(
          (v) => v.offers.length && !v.players.find((p) => p.id === v.you).selected,
        );
        assert(own, "no candidate actor");
        await action(byId.get(own.you), { type: "select", general: own.offers[0] });
      }
    }
    assert.equal(room.phase, "active");
    await snapshots(true);
    const restored = await post(members[0], { operation: "join", code, name: "刷新恢复" });
    assert.equal(restored.status, 200);
    assert.equal(restored.room.you, members[0].id);
    assert.equal(restored.room.revision, room.revision);
    assert.equal((await get(members[0], code, room.revision)).status, 204);
    currentStage = "game";
    const bot = { lastTurn: "", aidTried: false, random: randomSource(913 + index) };
    let steps = 0,
      plays = 0,
      physicalChecks = 1,
      teamDecisions = 0;
    const pending = new Set();
    while (room.phase === "active" && steps < 6000) {
      const actor = room.game.pending?.actor ?? room.game.turn,
        client = byId.get(actor);
      assert(client, "unknown game actor");
      const current = (await get(client, code)).room;
      privateView(current);
      if (current.game.pending) pending.add(current.game.pending.kind);
      if (bot.lastTurn !== current.game.turn) {
        bot.lastTurn = current.game.turn;
        bot.aidTried = false;
      }
      let move;
      try {
        move = chooseAction(current.game, actor, bot);
      } catch (error) {
        throw Error(
          `${caseKey(config)} projected driver at ${steps}, ${current.game.pending?.kind ?? current.game.phase}: ${error.message}`,
        );
      }
      const revision = current.revision;
      if (["play", "convert", "spear", "skill"].includes(move.type)) plays++;
      if (move.type === "team-turn") teamDecisions++;
      room = await action(client, { type: "game", action: move });
      assert.equal(room.revision, revision + 1);
      steps++;
      if (steps % 30 === 0 || ["guanxingArrange", "yijiGive"].includes(room.game.pending?.kind)) {
        await snapshots(true);
        physicalChecks++;
      }
    }
    assert.equal(room.phase, "finished", `HTTP match stalled at ${steps}`);
    assert(plays >= 5, "HTTP match must play actual cards, not only end turns");
    if (config.mode === "three-v-three") assert(teamDecisions > 0);
    assert(room.game.players.every((p) => p.role));
    await snapshots(true);
    physicalChecks++;
    const winner = room.game.winner;
    currentStage = "rematch";
    room = await action(members[0], { type: "rematch" });
    assert.equal(room.phase, "lobby");
    assert.equal(room.game, null);
    assert.equal(room.mode, config.mode);
    assert.equal(room.playerCount, config.playerCount);
    assert(room.players.every((p) => !p.ready && !p.role && !p.general));
    await action(members[0], { type: "leave" });
    assert.equal((await get(members[0], code)).status, 401);
    const result = {
      case: caseKey(config),
      room: code,
      steps,
      plays,
      teamDecisions,
      physicalChecks,
      winner,
      pending: [...pending].sort(),
    };
    results.push(result);
    originProbe = { client: members[0], code };
    console.log(JSON.stringify(result));
  }
  if (originProbe) {
    currentCase = "isolated negative Origin probe after all matches";
    assert.equal(
      (
        await post(
          originProbe.client,
          { operation: "action", code: originProbe.code },
          { Origin: "https://example.invalid" },
        )
      ).status,
      403,
    );
    // Earlier local runs timed out and the Worker later exhausted its heap. Do
    // not relabel those failures as passed; this probe only asserts the rejection.
    console.log(
      JSON.stringify({
        negativeOriginStatus: 403,
        immediateFollowupGET: "not claimed; earlier runtime timeouts and OOM remain recorded",
      }),
    );
  }
  console.log(
    JSON.stringify({
      origin,
      cases: results.length,
      finished: results.length,
      transitions: results.reduce((n, r) => n + r.steps, 0),
      passed:
        "real HTTP / own cookie isolation / count and permissions / duplicate CAS / stale writes / private draft and bids / explicit restore / physical checkpoints / full games / rematch / lobby leave",
    }),
  );
} finally {
  agent.destroy();
}
