// Local-only visual QA fixture. Never connects to the hosted database.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import {
  createPlayer,
  applyAction,
  legalSettlements,
  legalRoads,
  type Game,
  type DevKind,
} from "../../src/lib/isle/game";
import { seeded, RESOURCES } from "../../src/lib/isle/board";
const code = process.argv[2],
  phase = process.argv[3] || "main";
if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code) || !["main", "roll"].includes(phase))
  throw Error("Expected a local test room code and main/roll");
const config = "dist/server/wrangler.json";
if (!fs.readFileSync(config, "utf8").includes("00000000-0000-4000-8000-000000000000"))
  throw Error("Only the placeholder local DB is allowed");
function sql(query: string) {
  const result = spawnSync(
    process.execPath,
    [
      "--import",
      "./sites/sites-env.mjs",
      "./node_modules/wrangler/bin/wrangler.js",
      "d1",
      "execute",
      "DB",
      "--local",
      "--config",
      config,
      "--persist-to",
      ".wrangler/state",
      "--command",
      query,
      "--json",
    ],
    { encoding: "utf8", maxBuffer: 8e6 },
  );
  if (result.status !== 0) throw Error(result.stderr || result.stdout);
  return JSON.parse(result.stdout);
}
const row = sql(`SELECT state FROM rooms WHERE code = '${code}'`)[0].results[0];
if (!row) throw Error("Create a local room in the browser first");
let g = JSON.parse(row.state) as Game;
const revision = g.revision;
if (g.players[0].name !== "动效验收") throw Error("Only a room created by 动效验收 may be changed");
const host = g.players[0];
g.players = [host, createPlayer("visual-b", "海风", 1), createPlayer("visual-c", "松林", 2)];
g.phase = "setup-settlement";
g.current = 0;
g.turn = 0;
g.setupStep = 0;
g.buildings = {};
g.roads = {};
g.events = [];
g.offers = [];
g.pendingDiscards = {};
g.victims = [];
g.winner = null;
g.longest = null;
g.army = null;
g.devPlayed = false;
g.deck = [];
g.players.forEach((p) => {
  p.hand = { wood: 0, brick: 0, wool: 0, grain: 0, ore: 0 };
  p.dev = [];
});
g.bank = { wood: 19, brick: 19, wool: 19, grain: 19, ore: 19 };
while (g.phase.startsWith("setup")) {
  const p = g.players[g.current];
  g = applyAction(
    g,
    p.id,
    g.phase === "setup-settlement"
      ? { type: "settlement", at: legalSettlements(g, g.current, true)[0] }
      : { type: "road", at: legalRoads(g, g.current, g.setupVertex)[0] },
    seeded(42),
  );
}
g.events = [];
g.current = 0;
g.turn = 7;
g.phase = phase as "main" | "roll";
g.rolled = phase === "main";
g.dice = phase === "main" ? [3, 5] : [];
g.players[0].hand = { wood: 0, brick: 1, wool: 3, grain: 2, ore: 3 };
g.players[0].dev = (["knight", "roads", "plenty", "monopoly", "vp"] as DevKind[]).map(
  (kind, i) => ({ id: `visual-${kind}`, kind, bought: i === 0 ? g.turn : 0 }),
);
g.deck = ["knight", "vp", "roads", "plenty", "monopoly"];
for (const r of RESOURCES) g.bank[r] = 19 - g.players.reduce((n, p) => n + p.hand[r], 0);
g.revision = revision + 1;
sql(
  `UPDATE rooms SET state = '${JSON.stringify(g).replaceAll("'", "''")}', revision = ${g.revision} WHERE code = '${code}'`,
);
process.stdout.write(JSON.stringify({ code, phase: g.phase, revision: g.revision }) + "\n");
