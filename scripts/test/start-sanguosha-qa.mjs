// Real packaged local Worker/D1, with the Wrangler 4.92 inspector buffer disabled.
// Use this for long HTTP/browser gates; it never deploys or initializes storage.
import { projectRoot } from "../../sites/sites-env.mjs";
import { unstable_startWorker } from "wrangler";
import path from "node:path";
import { existsSync } from "node:fs";

const port = Number(process.argv[2] ?? 4340);
if (process.argv.length > 3 || !Number.isInteger(port) || port < 1024 || port > 65535)
  throw Error("Usage: node scripts/test/start-sanguosha-qa.mjs [local-port]");
const config = path.join(projectRoot, "dist/server/wrangler.json");
if (!existsSync(config)) throw Error("Build the project before starting packaged QA.");
const worker = await unstable_startWorker({
  config,
  sendMetrics: false,
  dev: {
    remote: false,
    inspector: false,
    persist: path.join(projectRoot, ".wrangler/state"),
    watch: false,
    liveReload: false,
    server: { hostname: "127.0.0.1", port, secure: false },
  },
});
let closing = false;
async function stop() {
  if (closing) return;
  closing = true;
  try {
    await worker.dispose();
    process.exitCode = 0;
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}
process.once("SIGINT", () => void stop());
process.once("SIGTERM", () => void stop());
if (process.platform === "win32") process.once("SIGBREAK", () => void stop());
console.log(`Starting packaged QA at http://127.0.0.1:${port}; wait for Wrangler's Ready message.`);
