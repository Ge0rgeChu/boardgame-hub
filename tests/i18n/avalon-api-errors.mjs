// Records the Avalon API's error replies from a running server:
//   node tests/i18n/avalon-api-errors.mjs http://127.0.0.1:8787 [out.json]
// Used to check that the Chinese error text is unchanged by the i18n work.
// When a POST is answered without reading its body, the local runtime (wrangler dev)
// restarts the worker on the next request, so the origin check runs last and the
// content-type check is left out; its text is the same as post/bad-json.
import { writeFileSync } from "node:fs";
const base = process.argv[2] || "http://127.0.0.1:8787";
const out = {};
const jar = { a: "", b: "" };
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
  call(name, "/api/avalon", { method: "POST", headers, body: JSON.stringify(body) }, who);

await call("get/bad-code", "/api/avalon?code=XYZ");
await call("get/no-cookie", "/api/avalon?code=AAAAAAAAA");
await call("post/too-large", "/api/avalon", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ x: "y".repeat(6000) }),
});
await call("post/bad-json", "/api/avalon", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: "{",
});
await post("post/not-object", 5);
await post("post/no-token", { operation: "action" });
await post("create/name", { operation: "create", name: "", capacity: 5 }, "a");
await post("create/capacity", { operation: "create", name: "甲", capacity: 4 }, "a");
const created = await post(null, { operation: "create", name: "甲", capacity: 5 }, "a");
const code = created.game.code;
await call("get/not-joined", `/api/avalon?code=${code}`, {}, "b");
await post("join/bad-code", { operation: "join", code: "B12", name: "乙" }, "b");
await post("join/missing", { operation: "join", code: "AZZZZZZZZ", name: "乙" }, "b");
await call("get/missing", "/api/avalon?code=AZZZZZZZZ", {}, "a");
await post("join/name", { operation: "join", code, name: "" }, "b");
await post("join/duplicate", { operation: "join", code, name: "甲" }, "b");
await post("action/not-joined", { operation: "action", code, requestId: "r".repeat(12) }, "b");
await post("op/unknown", { operation: "dance", code }, "a");
await post("action/request-id", { operation: "action", code, requestId: "x" }, "a");
await post(
  "action/stale",
  { operation: "action", code, requestId: "s".repeat(12), revision: 99, action: { type: "ready" } },
  "a",
);
await post(
  "action/engine",
  {
    operation: "action",
    code,
    requestId: "e".repeat(12),
    revision: 0,
    action: { type: "configure", options: [], seconds: 9999 },
  },
  "a",
);
await post(
  "action/start",
  { operation: "action", code, requestId: "f".repeat(12), revision: 0, action: { type: "start" } },
  "a",
);
await post("post/origin", {}, null, {
  "Content-Type": "application/json",
  Origin: "https://evil.example",
});
const json = JSON.stringify(out, null, 1) + "\n";
if (process.argv[3]) writeFileSync(process.argv[3], json);
else process.stdout.write(json);
