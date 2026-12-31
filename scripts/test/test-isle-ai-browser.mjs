import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { zhCookie } from "./browser-zh-cookie.mjs";

// One person against three AI seats in a real browser, on an owned local server only.
// ISLE_TEST_ORIGIN=http://localhost:4335 node scripts/test/test-isle-ai-browser.mjs
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const origin = new URL(process.env.ISLE_TEST_ORIGIN || "http://localhost:4335");
assert(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname) && origin.port && /^\/([a-z0-9-]+)?$/.test(origin.pathname) && !origin.search && !origin.hash && !origin.username && !origin.password, "Exact localhost origin required");
// A local sub-path build is served from, for example, http://localhost:4340/boardgame.
const site = origin.origin + (origin.pathname === "/" ? "" : origin.pathname);
const runId = crypto.randomUUID().slice(0, 8), session = `isle-ai-${runId}`;
const evidence = join(root, "output/playwright", session), runtime = join(root, ".sites-runtime", session);
await mkdir(evidence, { recursive: true });
await mkdir(runtime, { recursive: true });
const browser = process.env.SGS_TEST_BROWSER || "chrome";
assert(["chrome", "firefox", "webkit", "msedge"].includes(browser), "Unsupported browser");
const levels = (process.env.ISLE_AI_LEVELS || "easy,medium,hard").split(",");
assert(levels.length >= 2 && levels.length <= 3 && levels.every((l) => ["easy", "medium", "hard"].includes(l)), "Two or three AI levels");
let npm;
for (const candidate of [process.env.npm_execpath,
  join(dirname(process.execPath), "node_modules/npm/bin/npm-cli.js"),
  resolve(dirname(process.execPath), "../lib/node_modules/npm/bin/npm-cli.js"),
].filter(Boolean)) {
  try { await access(candidate); npm = candidate; break; } catch { /* Try another npm path. */ }
}
assert(npm, "Node.js and npm are required for the CLI browser gate");
const log = [];
function cli(args, result = false) {
  const r = spawnSync(process.execPath, [npm, "exec", "--yes", "--package=@playwright/cli@0.1.22", "--", "playwright-cli", `-s=${session}`, ...args], {
    cwd: root, encoding: "utf8", timeout: 45 * 60_000, maxBuffer: 10 * 1024 * 1024,
  });
  const output = (r.stdout || "") + (r.stderr || "");
  log.push({ command: args[0], output });
  assert(!r.error && r.status === 0 && !/### Error\b/.test(output), output.slice(-5000));
  if (!result) return;
  const matched = output.match(/### Result\s*\r?\n([\s\S]*?)(?:\r?\n### |$)/);
  assert(matched, output.slice(-5000));
  return JSON.parse(matched[1].trim());
}
let opened = false;
try {
  const health = await fetch(site, { signal: AbortSignal.timeout(10000) });
  assert.equal(health.status, 200, "Start the owned local server first");
  cli(["open", site, "--browser", browser]);
  opened = true;
  const source = (await readFile(join(root, "tests/browser/isle-ai.js"), "utf8")).trim().replace(/;$/, "");
  const stage = join(runtime, "stage.js");
  await writeFile(stage, `async page => {${zhCookie(origin.origin)}\n  return (${source})(page, ${JSON.stringify({ base: site, runId, evidence: evidence.replaceAll("\\", "/"), levels })});\n}\n`);
  const checks = cli(["run-code", "--filename", stage], true);
  await writeFile(join(evidence, "result.json"), JSON.stringify(checks, null, 2));
  console.log(JSON.stringify({ checks, evidence }, null, 2));
} finally {
  if (opened) { try { cli(["close"]); } catch (error) { console.error(error.message); } }
  await writeFile(join(evidence, "cli-log.json"), JSON.stringify(log, null, 2));
}
