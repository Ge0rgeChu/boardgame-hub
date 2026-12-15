// Records the Sanguosha API's error replies from a running server:
//   node tests/i18n/sanguosha-api-errors.mjs http://127.0.0.1:8787 [out.json]
// Used to check that the Chinese error text is unchanged by the i18n work.
// As in world-api-errors.mjs, the origin check runs last and the content-type
// check is left out (wrangler dev restarts the worker after an unread POST body).
import { writeFileSync } from "node:fs";
const base = process.argv[2] || "http://127.0.0.1:8787";
const out = {};
const jar = {};
async function call(name, path, init = {}, who) {
  const headers = { ...(init.headers || {}) };
  if (who && jar[who]) headers.Cookie = jar[who];
  const res = await fetch(base + path, { ...init, headers });
  const set = res.headers.get("set-cookie");
  if (who && set) jar[who] = set.split(";")[0];
  const text = res.status === 204 ? "{}" : await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = { error: `(not JSON) ${text.slice(0, 60)}` };
  }
  if (name)
    out[name] = {
      status: res.status,
      error: body.error ?? null,
      code: body.code ?? null,
      log: body.room?.game ? (body.room.game.events.at(-1) ?? null) : null,
    };
  return body;
}
const post = (name, body, who, headers = { "Content-Type": "application/json" }) =>
  call(name, "/api/sanguosha", { method: "POST", headers, body: JSON.stringify(body) }, who);
let n = 0;
const act = (name, who, code, revision, action) =>
  post(
    name,
    { operation: "action", code, revision, requestId: `trace-request-${++n}`, action },
    who,
  );
const view = async (who, code) => (await call(null, `/api/sanguosha?code=${code}`, {}, who)).room;

await call("get/bad-code", "/api/sanguosha?code=XYZ");
await call("get/no-cookie", "/api/sanguosha?code=SAAAAAAAA");
await call("post/too-large", "/api/sanguosha", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ x: "y".repeat(6000) }),
});
await call("post/bad-json", "/api/sanguosha", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: "{",
});
await post("post/not-object", 5);
await post("post/no-token", { operation: "action" });
await post("create/name", { operation: "create", name: "" }, "a");
await post("create/mode", { operation: "create", name: "甲", mode: "dance" }, "a");
await post("create/count", { operation: "create", name: "甲", playerCount: 11 }, "a");
await post(
  "create/dual",
  { operation: "create", name: "甲", playerCount: 5, dualRenegade: true },
  "a",
);
const created = await post("create/ok", { operation: "create", name: "甲", mode: "landlord" }, "a");
const code = created.room.code;
await call("get/not-joined", `/api/sanguosha?code=${code}`, {}, "b");
await post("join/bad-code", { operation: "join", code: "S12", name: "乙" }, "b");
await post("join/missing", { operation: "join", code: "SZZZZZZZZ", name: "乙" }, "b");
await call("get/missing", "/api/sanguosha?code=SZZZZZZZZ", {}, "a");
await post("join/name", { operation: "join", code, name: "" }, "b");
await post("join/ok", { operation: "join", code, name: "乙" }, "b");
await post("action/not-joined", { operation: "action", code, requestId: "r".repeat(12) }, "c");
await post(null, { operation: "join", code, name: "丙" }, "c");
await post("join/full", { operation: "join", code, name: "丁" }, "d");
await post("op/unknown", { operation: "dance", code }, "a");
await post("action/request-id", { operation: "action", code, requestId: "x" }, "a");
let r = await view("a", code);
const id = (who) => r.players.find((p) => p.name === { a: "甲", b: "乙", c: "丙" }[who]).id;
await act("action/stale", "a", code, r.revision - 1, { type: "start" });
await act("action/start-unready", "a", code, r.revision, { type: "start" });
await act("action/settings-guest", "b", code, r.revision, { type: "settings", turnSeconds: 30 });
await act("action/settings-bad", "a", code, r.revision, { type: "settings", turnSeconds: 7 });
await act("action/unknown", "a", code, r.revision, { type: "dance" });
await act("action/game-in-lobby", "a", code, r.revision, { type: "game", action: { type: "end" } });
await act("action/select-in-lobby", "a", code, r.revision, { type: "select", general: "liubei" });
await act("action/team", "a", code, r.revision, { type: "team", team: "warm" });
await act("action/timeout-lobby", "a", code, r.revision, { type: "timeout" });
await act("action/rematch-lobby", "a", code, r.revision, { type: "rematch" });
await act("action/settings", "a", code, r.revision, { type: "settings", turnSeconds: 30 });
for (const who of ["a", "b", "c"]) {
  r = await view(who, code);
  await act(null, who, code, r.revision, { type: "ready", ready: true });
}
r = await view("a", code);
await act("action/start", "a", code, r.revision, { type: "start" });
await post("join/started", { operation: "join", code, name: "戊" }, "e");
r = await view("a", code);
await act("action/timeout-early", "a", code, r.revision, { type: "timeout" });
await act("action/leave-started", "a", code, r.revision, { type: "leave" });
await act("action/draft", "a", code, r.revision, { type: "draft", index: 0 });
await act("action/lineup", "a", code, r.revision, { type: "lineup", generals: [] });
await act("action/first-team", "a", code, r.revision, { type: "first-team", team: "warm" });
await act("action/select-early", "a", code, r.revision, { type: "select", general: "liubei" });
const bidder = r.selection?.actor ?? null;
for (const who of ["a", "b", "c"]) {
  if (id(who) !== bidder) {
    await act("action/bid-out-of-turn", who, code, r.revision, { type: "bid", score: 1 });
    break;
  }
}
await post("post/origin", {}, null, {
  "Content-Type": "application/json",
  Origin: "https://evil.example",
});
const json = JSON.stringify(out, null, 1) + "\n";
if (process.argv[3]) writeFileSync(process.argv[3], json);
else process.stdout.write(json);
