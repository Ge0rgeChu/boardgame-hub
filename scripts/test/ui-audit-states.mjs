// Builds the room states the UI audit captures, for one game, on a local server.
//   ISLE_TEST_ORIGIN=http://localhost:4335 node scripts/test/ui-audit-states.mjs <isle|world|avalon|sanguosha>
// Prints the States object (room codes and cookies) as JSON on the last line.
import { build } from "esbuild";
import { spawnSync } from "node:child_process";
const game = process.argv[2];
if (!["isle", "world", "avalon", "sanguosha"].includes(game)) throw Error("Expected isle, world, avalon or sanguosha");
const origin = process.env.ISLE_TEST_ORIGIN || "http://localhost:4335";
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) throw Error("Local origins only");
const outfile = `.sites-runtime/ui-audit-states-${game}.mjs`;
await build({
  stdin: {
    contents: `import { prepare } from "./tests/ui-audit/${game}"; console.log(JSON.stringify(await prepare(${JSON.stringify(origin)})));`,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  platform: "node",
  format: "esm",
  outfile,
  logLevel: "error",
});
const r = spawnSync(process.execPath, [outfile], { stdio: "inherit" });
process.exit(r.status ?? 1);
