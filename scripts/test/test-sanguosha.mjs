import { build } from "esbuild";
import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
await build({
  stdin: {
    contents: readdirSync("tests/sanguosha").filter(name => /^sanguosha.*\.test\.ts$/.test(name)).sort().map(name => `import "./tests/sanguosha/${name}";`).join(""),
    resolveDir: process.cwd(),
    loader: "ts",
  },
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
