// Records the World Tour API's error replies from a running server:
//   node tests/i18n/world-api-errors.mjs http://127.0.0.1:8787 [out.json]
// Used to check that the Chinese error text is unchanged by the i18n work.
// As in catan-api-errors.mjs, the origin check runs last and the content-type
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
      log: body.game ? body.game.log.at(-1) : null,
    };
  return body;
}
const post = (name, body, who, headers = { "Content-Type": "application/json" }) =>
  call(name, "/api/world", { method: "POST", headers, body: JSON.stringify(body) }, who);
let n = 0;
const act = (name, who, code, revision, action) =>
  post(
    name,
    { operation: "action", code, revision, requestId: `trace-request-${++n}`, action },
    who,
  );
const view = async (who, code) => (await call(null, `/api/world?code=${code}`, {}, who)).game;

await call("get/bad-code", "/api/world?code=XYZ");
await call("get/no-cookie", "/api/world?code=WAAAAAAAA");
await call("post/too-large", "/api/world", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ x: "y".repeat(6000) }),
});
await call("post/bad-json", "/api/world", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: "{",
});
await post("post/not-object", 5);
await post("post/no-token", { operation: "action" });
await post("create/name", { operation: "create", name: "", capacity: 4 }, "a");
await post("create/capacity", { operation: "create", name: "甲", capacity: 7 }, "a");
const created = await post("create/ok", { operation: "create", name: "甲", capacity: 3 }, "a");
const code = created.game.code;
await call("get/not-joined", `/api/world?code=${code}`, {}, "b");
await post("join/bad-code", { operation: "join", code: "W12", name: "乙" }, "b");
await post("join/missing", { operation: "join", code: "WZZZZZZZZ", name: "乙" }, "b");
await call("get/missing", "/api/world?code=WZZZZZZZZ", {}, "a");
await post("join/name", { operation: "join", code, name: "" }, "b");
await post("join/duplicate", { operation: "join", code, name: "甲" }, "b");
await post("join/ok", { operation: "join", code, name: "乙" }, "b");
await post("action/not-joined", { operation: "action", code, requestId: "r".repeat(12) }, "c");
await post(null, { operation: "join", code, name: "丙" }, "c");
await post("join/full", { operation: "join", code, name: "丁" }, "d");
await post("op/unknown", { operation: "dance", code }, "a");
await post("action/request-id", { operation: "action", code, requestId: "x" }, "a");
let g = await view("a", code);
await act("action/stale", "a", code, g.revision - 1, { type: "start" });
await act("action/engine-start", "a", code, g.revision, { type: "start" });
await act("action/engine-host", "b", code, g.revision, { type: "start" });
await act("action/engine-unknown", "a", code, g.revision, { type: "dance" });
await act("action/engine-token", "b", code, g.revision, {
  type: "token",
  token: g.players[0].token,
});
await act("action/engine-chat", "a", code, g.revision, { type: "chat", text: "" });
await act("action/chat", "a", code, g.revision, { type: "chat", text: "你好" });
g = await view("a", code);
await act("action/chat-fast", "a", code, g.revision, { type: "chat", text: "再见" });
for (const who of ["a", "b", "c"]) {
  g = await view(who, code);
  await act(null, who, code, g.revision, { type: "ready" });
}
g = await view("a", code);
await act("action/start", "a", code, g.revision, { type: "start" });
await post("join/started", { operation: "join", code, name: "戊" }, "e");
g = await view("a", code);
const seat = (who) => ({ a: "甲", b: "乙", c: "丙" })[who];
const current = Object.keys({ a: 1, b: 1, c: 1 }).find(
  (w) => seat(w) === g.players[g.current].name,
);
const other = ["a", "b", "c"].find((w) => w !== current);
await act("action/out-of-turn", other, code, g.revision, { type: "roll" });
await act("action/leave-started", current, code, g.revision, { type: "leave" });
await act("action/roll", current, code, g.revision, { type: "roll" });
await post("post/origin", {}, null, {
  "Content-Type": "application/json",
  Origin: "https://evil.example",
});
// Seat order and dice are random on the server, so these two log lines vary.
out["action/start"].log = out["action/roll"].log = null;
const json = JSON.stringify(out, null, 1) + "\n";
if (process.argv[3]) writeFileSync(process.argv[3], json);
else process.stdout.write(json);
