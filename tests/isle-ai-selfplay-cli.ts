import { writeFileSync } from "node:fs";
import { playGame, summarize, TABLES, type SelfPlayGame } from "./isle-ai-selfplay";
import type { BotLevel } from "../lib/isle/ai";

// node scripts/isle-ai-selfplay.mjs [games per table] [first seed] [tables, e.g. EMH,MMHH] [json output]
const games = Number(process.argv[2] ?? 300),
  firstSeed = Number(process.argv[3] ?? 20261227),
  only = process.argv[4] && process.argv[4] !== "all" ? process.argv[4].split(",") : null,
  output = process.argv[5];
const LEVEL: Record<string, BotLevel> = { E: "easy", M: "medium", H: "hard" };
const tables = only ? only.map((t) => [...t].map((c) => LEVEL[c])) : TABLES;
const pct = (n: number | undefined) => (n === undefined ? "—" : (n * 100).toFixed(1) + "%");
const all: SelfPlayGame[] = [],
  rows = [];
console.log(`games per table: ${games}, first seed: ${firstSeed}`);
console.log(
  "table | games | easy | medium | hard | even share | avg turns | avg rounds | stalled | illegal",
);
for (const [t, levels] of tables.entries()) {
  const played: SelfPlayGame[] = [];
  for (let i = 0; i < games; i++) played.push(playGame(firstSeed + t * 100_003 + i * 7919, levels));
  const s = summarize(levels, played);
  rows.push(s);
  all.push(...played);
  console.log(
    [
      s.table,
      s.games,
      pct(s.winRate.easy),
      pct(s.winRate.medium),
      pct(s.winRate.hard),
      (["easy", "medium", "hard"] as const)
        .filter((l) => s.even[l])
        .map((l) => `${l[0].toUpperCase()} ${pct(s.even[l])}`)
        .join(" "),
      s.avgTurns.toFixed(1),
      s.avgRounds.toFixed(1),
      s.stalled,
      s.illegal,
    ].join(" | "),
  );
}
const timing = (["easy", "medium", "hard"] as const).map((level) => {
  const ms = all.flatMap((g) => g.ms[level]).sort((a, b) => a - b);
  if (!ms.length) return { level, steps: 0 };
  return {
    level,
    steps: ms.length,
    mean: ms.reduce((a, b) => a + b, 0) / ms.length,
    p50: ms[ms.length >> 1],
    p99: ms[Math.floor(ms.length * 0.99)],
    max: ms.at(-1),
  };
});
console.log("\nserver step time in ms (projection + decision + rules engine)");
for (const t of timing)
  if (t.steps)
    console.log(
      `${t.level}: steps ${t.steps}, mean ${t.mean!.toFixed(3)}, p50 ${t.p50!.toFixed(3)}, p99 ${t.p99!.toFixed(3)}, max ${t.max!.toFixed(2)}`,
    );
const illegal = all.flatMap((g) => g.illegal);
if (illegal.length) console.log("illegal samples", JSON.stringify(illegal.slice(0, 10)));
if (output)
  writeFileSync(
    output,
    JSON.stringify({ games, firstSeed, rows, timing, illegal: illegal.length }, null, 2),
  );
if (illegal.length || rows.some((r) => r.stalled)) process.exitCode = 1;
