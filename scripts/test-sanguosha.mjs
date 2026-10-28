import { build } from "esbuild";
import { spawnSync } from "node:child_process";
await build({
  stdin: {
    contents:
      'import "./tests/sanguosha.test.ts"; import "./tests/sanguosha-engine.test.ts"; import "./tests/sanguosha-weapons.test.ts"; import "./tests/sanguosha-skills.test.ts"; import "./tests/sanguosha-active-skills.test.ts"; import "./tests/sanguosha-turn-skills.test.ts"; import "./tests/sanguosha-room.test.ts"; import "./tests/sanguosha-timeout.test.ts"; import "./tests/sanguosha-machao.test.ts"; import "./tests/sanguosha-ganglie.test.ts"; import "./tests/sanguosha-court-skills.test.ts"; import "./tests/sanguosha-court-controls.test.ts"; import "./tests/sanguosha-judgment-skills.test.ts"; import "./tests/sanguosha-judgment-controls.test.ts"; import "./tests/sanguosha-loss-skills.test.ts"; import "./tests/sanguosha-loss-controls.test.ts"; import "./tests/sanguosha-strategy-skills.test.ts"; import "./tests/sanguosha-strategy-controls.test.ts"; import "./tests/sanguosha-lord-skills.test.ts"; import "./tests/sanguosha-lord-controls.test.ts"; import "./tests/sanguosha-classic-matches.test.ts"; import "./tests/sanguosha-interaction.test.ts"; import "./tests/sanguosha-presentation.test.ts"; import "./tests/sanguosha-playback.test.ts";',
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
