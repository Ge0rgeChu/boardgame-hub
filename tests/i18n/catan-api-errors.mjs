// Records the Catan API's error replies from a running server:
//   node tests/i18n/catan-api-errors.mjs http://127.0.0.1:8787 [out.json]
// Used to check that the Chinese error text is unchanged by the i18n work.
// When a POST is answered without reading its body, the local runtime (wrangler dev)
// restarts the worker on the next request, so the origin check runs last and the
// content-type check is left out; its text is the same as post/bad-json.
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
  if (name) out[name] = { status: res.status, error: body.error ?? null, code: body.code ?? null };
  return body;
}
const post = (name, body, who, headers = { "Content-Type": "application/json" }) =>
  call(name, "/api/game", { method: "POST", headers, body: JSON.stringify(body) }, who);
let n = 0;
const act = (name, who, code, revision, action) =>
  post(
    name,
    { operation: "action", code, revision, requestId: `trace-request-${++n}`, action },
    who,
  );

await call("get/bad-code", "/api/game?code=XYZ");
await call("get/no-cookie", "/api/game?code=AAAAAAAA");
await call("post/too-large", "/api/game", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ x: "y".repeat(6000) }),
});
await call("post/bad-json", "/api/game", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: "{",
});
await post("post/not-object", 5);
await post("post/no-token", { operation: "action" });
await post("create/name", { operation: "create", name: "", capacity: 4 }, "a");
await post("create/capacity", { operation: "create", name: "甲", capacity: 7 }, "a");
await post(
  "create/scenario",
  { operation: "create", name: "甲", capacity: 4, scenario: "moon" },
  "a",
);
await post(
  "create/clock",
  { operation: "create", name: "甲", capacity: 4, turnSeconds: 5, stepSeconds: 5 },
  "a",
);
const created = await post(null, { operation: "create", name: "甲", capacity: 3 }, "a");
const code = created.game.code;
await call("get/not-joined", `/api/game?code=${code}`, {}, "b");
await post("join/bad-code", { operation: "join", code: "B12", name: "乙" }, "b");
await post("join/missing", { operation: "join", code: "ZZZZZZZZ", name: "乙" }, "b");
await call("get/missing", "/api/game?code=ZZZZZZZZ", {}, "a");
await post("join/name", { operation: "join", code, name: "" }, "b");
await post("join/duplicate", { operation: "join", code, name: "甲" }, "b");
await post(null, { operation: "join", code, name: "乙" }, "b");
await post("action/not-joined", { operation: "action", code, requestId: "r".repeat(12) }, "c");
await post(null, { operation: "join", code, name: "丙" }, "c");
await post("join/full", { operation: "join", code, name: "丁" }, "d");
await post("op/unknown", { operation: "dance", code }, "a");
await post("action/request-id", { operation: "action", code, requestId: "x" }, "a");
let g = (await call(null, `/api/game?code=${code}`, {}, "a")).game;
await act("action/stale", "a", code, g.revision - 1, { type: "start" });
await act("action/engine-start", "a", code, g.revision, { type: "start" });
await act("action/engine-host", "b", code, g.revision, { type: "start" });
await act("action/engine-unknown", "a", code, g.revision, { type: "dance" });
await act("action/chat", "a", code, g.revision, { type: "chat", text: "你好" });
g = (await call(null, `/api/game?code=${code}`, {}, "a")).game;
await act("action/chat-fast", "a", code, g.revision, { type: "chat", text: "再见" });
for (const who of ["b", "c"]) {
  g = (await call(null, `/api/game?code=${code}`, {}, who)).game;
  await act(null, who, code, g.revision, { type: "ready", ready: true });
}
g = (await call(null, `/api/game?code=${code}`, {}, "a")).game;
await act(null, "a", code, g.revision, { type: "start" });
await post("join/started", { operation: "join", code, name: "戊" }, "e");
await post("post/origin", {}, null, {
  "Content-Type": "application/json",
  Origin: "https://evil.example",
});
const json = JSON.stringify(out, null, 1) + "\n";
if (process.argv[3]) writeFileSync(process.argv[3], json);
else process.stdout.write(json);
