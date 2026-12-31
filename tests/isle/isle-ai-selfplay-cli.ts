import { writeFileSync } from "node:fs";
import { playGame, summarize, TABLES, type SelfPlayGame } from "./isle-ai-selfplay";
import type { BotLevel } from "../../src/lib/isle/ai";
import { HARD } from "../../src/lib/isle/ai/hard";

// node scripts/test/isle-ai-selfplay.mjs [games per table] [first seed] [tables, e.g. EMH,MMHH] [json output]
const games = Number(process.argv[2] ?? 300),
  firstSeed = Number(process.argv[3] ?? 20261227),
  only = process.argv[4] && process.argv[4] !== "all" ? process.argv[4].split(",") : null,
  output = process.argv[5];
// ISLE_AI_HARD='{"forcedGain":[0.1,0.2]}' overrides hard-level constants for an experiment;
// a "duo" object in it replaces the two-player overrides.
if (process.env.ISLE_AI_HARD) {
  Object.assign(HARD, JSON.parse(process.env.ISLE_AI_HARD));
  console.log("hard-level overrides:", process.env.ISLE_AI_HARD);
}
// A lower-case letter is the same level playing the two-player variant without its optional
// moves, e.g. "Hh" pits the hard level against itself with and without them.
const LEVEL: Record<string, BotLevel> = { E: "easy", M: "medium", H: "hard" };
const names = only ?? TABLES.map((t) => t.map((l) => l[0].toUpperCase()).join(""));
const tables = names.map((t) => [...t].map((c) => LEVEL[c.toUpperCase()]));
const plain = names.map((t) => [...t].map((c) => c !== c.toUpperCase()));
const duoRows: string[] = [];
const pct = (n: number | undefined) => (n === undefined ? "—" : (n * 100).toFixed(1) + "%");
const all: SelfPlayGame[] = [],
  rows = [];
console.log(`games per table: ${games}, first seed: ${firstSeed}`);
console.log(
  "table | games | easy | medium | hard | even share | avg turns | avg rounds | stalled | illegal",
);
for (const [t, levels] of tables.entries()) {
  const played: SelfPlayGame[] = [];
  for (let i = 0; i < games; i++)
    played.push(playGame(firstSeed + t * 100_003 + i * 7919, levels, 600, plain[t]));
  const s = summarize(levels, played);
  if (levels.length === 2) {
    // Two-player tables: wins and use of the variant's moves per line-up position.
    const done = played.filter((g) => !g.stalled),
      label = (i: number) => names[t][i],
      side = (g: SelfPlayGame, i: number) =>
        g.seats.findIndex((l, s) => l === levels[i] && g.plain[s] === plain[t][i]),
      mirror = levels[0] === levels[1] && plain[t][0] === plain[t][1];
    const per = [0, 1].map((i) => {
      const count = (k: string) =>
        done.reduce((n, g) => {
          const seats = mirror ? [0, 1] : [side(g, i)];
          return n + seats.reduce((m, s) => m + (g.duo?.moves[s]?.[k] ?? 0), 0);
        }, 0) / Math.max(1, done.length * (mirror ? 2 : 1));
      return {
        wins: mirror
          ? done.filter((g) => g.winner === i).length
          : done.filter((g) => side(g, i) === g.winner).length,
        forced: count("forced"),
        robberHome: count("robberHome"),
        knightSold: count("knightSold"),
        neutral: count("neutralRoad") + count("neutralSettlement"),
      };
    });
    const neutralCard = done.filter((g) => (g.duo?.longest ?? -1) >= 2).length;
    duoRows.push(
      `${names[t]} | ${done.length} | ` +
        per
          .map(
            (p, i) =>
              `${mirror ? `seat ${i + 1}` : label(i)} wins ${p.wins} (${pct(p.wins / Math.max(1, done.length))}), per game: forced ${p.forced.toFixed(2)}, robber home ${p.robberHome.toFixed(2)}, knights sold ${p.knightSold.toFixed(2)}, neutral pieces ${p.neutral.toFixed(1)}`,
          )
          .join(" | ") +
        ` | games ending with a neutral holding Longest Road: ${neutralCard}`,
    );
  }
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
if (duoRows.length) {
  console.log("\ntwo-player tables");
  for (const row of duoRows) console.log(row);
}
const illegal = all.flatMap((g) => g.illegal);
if (illegal.length) console.log("illegal samples", JSON.stringify(illegal.slice(0, 10)));
if (output)
  writeFileSync(
    output,
    JSON.stringify({ games, firstSeed, rows, timing, illegal: illegal.length }, null, 2),
  );
if (illegal.length || rows.some((r) => r.stalled)) process.exitCode = 1;
