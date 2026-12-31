import assert from "node:assert/strict";
import { RESOURCES, seeded } from "../../src/lib/isle/board";
import {
  applyAction,
  createGame,
  createPlayer,
  totalPoints,
  type Game,
} from "../../src/lib/isle/game";
import { advanceRoom, pendingBot } from "../../src/lib/isle/bots";
import type { BotLevel } from "../../src/lib/isle/ai";

export type SelfPlayGame = {
  seed: number;
  /** Level in each seat after the start shuffle. */
  seats: BotLevel[];
  winner: number | null;
  turns: number;
  steps: number;
  stalled: boolean;
  illegal: { level: string; phase: string; action: string; error: string }[];
  points: number[];
  /** Milliseconds per server step (projection, decision and rules engine), by level. */
  ms: Record<BotLevel, number[]>;
  /** Two-player games: which seats played without the variant's optional moves. */
  plain: boolean[];
  /** Two-player games: how often each seat used each two-player move, and who held Longest Road. */
  duo?: { moves: Record<string, number>[]; longest: number | null; tokens: number[] };
};

/** One complete AI-only game through the same room advance the server uses. */
export function playGame(
  seed: number,
  levels: BotLevel[],
  maxTurns = 600,
  /** By original line-up position: seats that skip the two-player variant's optional moves. */
  plainLevels: boolean[] = [],
): SelfPlayGame {
  const random = seeded(seed),
    aiRandom = seeded(seed ^ 0x5bd1e995),
    illegal: SelfPlayGame["illegal"] = [],
    ms: SelfPlayGame["ms"] = { easy: [], medium: [], hard: [] };
  const players = levels.map((level, i) => {
    const p = createPlayer(`bot:${i}`, `AI ${i + 1}`, i);
    p.bot = level;
    p.ready = true;
    return p;
  });
  let g: Game = createGame("SELF2345", players[0], levels.length, random);
  g.players = players;
  // Starting shuffles the seats with the seeded dice source, so seating is random but repeatable.
  g = applyAction(g, g.host, { type: "start" }, random);
  const seats = g.players.map((p) => p.bot!),
    plain = g.players.map((p) => !!plainLevels[+p.key.slice(4)]),
    moves: Record<string, number>[] = g.players.map(() => ({}));
  const DUO_LOG: Record<string, string> = {
    "isle.log.neutralRoad": "neutralRoad",
    "isle.log.neutralSettlement": "neutralSettlement",
    "isle.log.neutralSkipped": "neutralSkipped",
    "isle.log.duoForced": "forced",
    "isle.log.duoRobberHome": "robberHome",
    "isle.log.duoKnightSold": "knightSold",
  };
  let now = 1_000_000,
    steps = 0,
    stalled = false;
  while (g.phase !== "finished") {
    const pending = pendingBot(g);
    if (!pending || g.turn > maxTurns || steps > maxTurns * 40) {
      stalled = true;
      break;
    }
    now += 60_000;
    const level = g.players[pending.seat].bot!,
      started = performance.now(),
      last = g.log.at(-1)?.id ?? 0,
      next = advanceRoom(g, now, {
        random,
        aiRandom,
        context: (seat) => ({ plain: plain[seat] }),
        onIllegal: (info) => illegal.push(info),
      });
    for (const line of next.log)
      if (line.id > last && line.k && DUO_LOG[line.k])
        moves[pending.seat][DUO_LOG[line.k]] = (moves[pending.seat][DUO_LOG[line.k]] ?? 0) + 1;
    ms[level].push(performance.now() - started);
    if (next === g) {
      stalled = true;
      break;
    }
    g = next;
    steps++;
    for (const r of RESOURCES) {
      const total = g.bank[r] + g.players.reduce((n, p) => n + p.hand[r], 0);
      assert.equal(total, 19, `seed ${seed}: ${r} is no longer conserved`);
      assert.ok(g.bank[r] >= 0 && g.players.every((p) => p.hand[r] >= 0));
    }
  }
  if (!stalled) assert.ok(totalPoints(g, g.winner!) >= 10, `seed ${seed}: winner below ten points`);
  return {
    seed,
    seats,
    winner: g.winner,
    turns: g.turn,
    steps,
    stalled,
    illegal,
    points: g.players.map((_, i) => totalPoints(g, i)),
    ms,
    plain,
    duo: g.duo ? { moves, longest: g.longest, tokens: g.duo.tokens } : undefined,
  };
}

export type SelfPlaySummary = {
  table: string;
  games: number;
  /** Share of games won by a seat of each level present, and the even-odds share. */
  winRate: Partial<Record<BotLevel, number>>;
  even: Partial<Record<BotLevel, number>>;
  wins: Partial<Record<BotLevel, number>>;
  avgTurns: number;
  avgRounds: number;
  stalled: number;
  illegal: number;
  firstSeatWins: number;
};

export function summarize(levels: BotLevel[], games: SelfPlayGame[]): SelfPlaySummary {
  const wins: Partial<Record<BotLevel, number>> = {},
    even: Partial<Record<BotLevel, number>> = {},
    winRate: Partial<Record<BotLevel, number>> = {},
    done = games.filter((g) => !g.stalled);
  for (const level of new Set(levels)) {
    wins[level] = done.filter((g) => g.seats[g.winner!] === level).length;
    even[level] = levels.filter((l) => l === level).length / levels.length;
    winRate[level] = done.length ? wins[level]! / done.length : 0;
  }
  const turns = done.reduce((n, g) => n + g.turns, 0) / Math.max(1, done.length);
  return {
    table: levels.map((l) => l[0].toUpperCase()).join(""),
    games: games.length,
    winRate,
    even,
    wins,
    avgTurns: turns,
    avgRounds: turns / levels.length,
    stalled: games.length - done.length,
    illegal: games.reduce((n, g) => n + g.illegal.length, 0),
    firstSeatWins: done.filter((g) => g.winner === 0).length,
  };
}

/** Every table used for the published difficulty results: mixed 3- and 4-seat line-ups. */
export const TABLES: BotLevel[][] = [
  ["easy", "medium", "hard"],
  ["easy", "easy", "medium"],
  ["easy", "medium", "medium"],
  ["medium", "medium", "hard"],
  ["medium", "hard", "hard"],
  ["easy", "easy", "hard"],
  ["easy", "easy", "medium", "medium"],
  ["medium", "medium", "hard", "hard"],
  ["easy", "easy", "hard", "hard"],
  ["easy", "medium", "medium", "hard"],
  ["easy", "easy", "easy", "medium"],
  ["medium", "medium", "medium", "hard"],
  ["easy", "easy", "easy", "easy"],
  ["medium", "medium", "medium", "medium"],
  ["hard", "hard", "hard", "hard"],
];
