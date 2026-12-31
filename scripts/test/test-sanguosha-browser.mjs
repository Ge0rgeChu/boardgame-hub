import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { zhCookie } from "./browser-zh-cookie.mjs";

// CLI-first browser gate. This deliberately does not introduce @playwright/test.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const input = process.env.ISLE_TEST_ORIGIN || "http://localhost:4335";
const origin = new URL(input);
assert(
  origin.protocol === "http:" &&
    ["localhost", "127.0.0.1"].includes(origin.hostname) &&
    origin.port &&
    origin.pathname === "/" &&
    !origin.search &&
    !origin.hash &&
    !origin.username &&
    !origin.password,
  "Browser gate permits an exact localhost origin with an explicit port only",
);
const base = origin.origin;
const browser = process.env.SGS_TEST_BROWSER || "chrome";
assert(["chrome", "firefox", "webkit", "msedge"].includes(browser), "Unsupported browser");
const cliVersion = "0.1.22"; // npm registry version verified on 2026-10-28.
const runId = crypto.randomUUID().slice(0, 8);
const session = `sgs-browser-${runId}`;
const runtime = join(root, ".sites-runtime", session);
const evidence = join(root, "output", "playwright", session);
await mkdir(runtime, { recursive: true });
await mkdir(evidence, { recursive: true });

// npm's JavaScript entry avoids Windows .cmd spawn/quoting problems.
const npmCandidates = [
  process.env.npm_execpath,
  join(dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js"),
  resolve(dirname(process.execPath), "..", "lib", "node_modules", "npm", "bin", "npm-cli.js"),
].filter(Boolean);
let npm;
for (const candidate of npmCandidates) {
  try {
    await access(candidate);
    npm = candidate;
    break;
  } catch {
    /* Try next supported npm path. */
  }
}
assert(npm, "npm CLI is required; run through npm exec or install Node.js/npm");
const cliLog = [];
function cli(args, { result = false } = {}) {
  const invoked = spawnSync(
    process.execPath,
    [
      npm,
      "exec",
      "--yes",
      `--package=@playwright/cli@${cliVersion}`,
      "--",
      "playwright-cli",
      `-s=${session}`,
      ...args,
    ],
    {
      cwd: root,
      encoding: "utf8",
      timeout: process.env.SGS_TEST_TIMERS === "1" ? 240_000 : 180_000,
      maxBuffer: 10 * 1024 * 1024,
    },
  );
  const output = `${invoked.stdout || ""}${invoked.stderr || ""}`;
  cliLog.push({ command: args[0], output });
  if (invoked.error || invoked.status !== 0 || /### Error\b/.test(output))
    throw new Error(
      `Playwright CLI ${args[0]} failed: ${invoked.error?.message || output.slice(-4000)}`,
    );
  if (!result) return output;
  const match = output.match(/### Result\s*\r?\n([\s\S]*?)(?:\r?\n### |$)/);
  assert(match, `Missing structured result from ${args[0]}`);
  return JSON.parse(match[1].trim());
}
async function stage(name, config) {
  const source = await readFile(join(root, "tests", "browser", `${name}.js`), "utf8");
  const expression = source.trim().replace(/;$/, "");
  const path = join(runtime, `${name}.js`);
  await writeFile(
    path,
    `async page => {${zhCookie(base)}\n  return (${expression})(page, ${JSON.stringify(config)});\n}\n`,
  );
  return cli(["run-code", "--filename", path], { result: true });
}

let opened = false;
let recording = false;
try {
  const health = await fetch(base + "/sanguosha", { signal: AbortSignal.timeout(10_000) });
  assert.equal(health.status, 200, "Start the owned local Worker before running this gate");
  cli(["open", base + "/sanguosha", "--browser", browser]);
  opened = true;
  const config = { base, runId, evidence, hostName: `Gate-${runId}-0` };
  if (process.env.SGS_TEST_TIMERS === "1") {
    const checks = await stage("sanguosha-timer", config);
    await writeFile(join(evidence, "result.json"), JSON.stringify({ browser, checks }, null, 2));
    console.log(JSON.stringify({ browser, checks, evidence }, null, 2));
  } else if(process.env.SGS_TEST_MODES==='1') {
    const checks=await stage('sanguosha-modes',config);
    await writeFile(join(evidence,'result.json'),JSON.stringify({browser,checks},null,2));
    console.log(JSON.stringify({browser,checks,evidence},null,2));
  } else {
  const room = await stage("sanguosha-setup", config);
  assert.match(room.code, /^S[A-Z0-9]{8}$/);
  assert.equal(room.hostName, config.hostName);
  assert.equal(room.seats.length, 5);
  if (process.env.SGS_TEST_VIDEO === "1") {
    cli(["video-start", join(evidence, "flow.webm"), "--size", "1366x768", "--fps", "30"]);
    recording = true;
  }
  const manifest = join(runtime, "room.json");
  await writeFile(manifest, JSON.stringify({ ...config, ...room }));
  const fixture = join(runtime, "fixture.mjs");
  await build({
    entryPoints: [join(root, "tests/browser/sanguosha-fixture.ts")],
    outfile: fixture,
    bundle: true,
    platform: "node",
    format: "esm",
  });
  const prepared = spawnSync(process.execPath, [fixture, manifest], {
    cwd: root,
    encoding: "utf8",
    timeout: 10_000,
  });
  assert.equal(prepared.status, 0, prepared.stderr || prepared.stdout);
  const checks = await stage("sanguosha-flow", { ...config, ...room });
  await writeFile(
    join(evidence, "result.json"),
    JSON.stringify({ browser, room, checks }, null, 2),
  );
  console.log(JSON.stringify({ browser, code: room.code, checks, evidence }, null, 2));
  }
} finally {
  if (recording) {
    try {
      cli(["video-stop"]);
    } catch (error) {
      console.error(error.message);
    }
  }
  if (opened) {
    try {
      cli(["close"]);
    } catch (error) {
      console.error(error.message);
    }
  }
  await writeFile(join(evidence, "cli-log.json"), JSON.stringify(cliLog, null, 2));
}
