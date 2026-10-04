import { build } from "esbuild";
import { spawnSync } from "node:child_process";
await build({
  entryPoints: ["tests/sanguosha.test.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: ".sites-runtime/sanguosha.test.mjs",
});
const result = spawnSync(
  process.execPath,
  ["--test", ".sites-runtime/sanguosha.test.mjs"],
  { stdio: "inherit" },
);
process.exit(result.status ?? 1);
