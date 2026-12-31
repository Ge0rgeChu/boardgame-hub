// Plays seeded Catan games with the test bots and records every log line and
// every rule error the engine produces. Used to check that the Chinese text is
// unchanged by the i18n work (tests/i18n/fixtures/catan-zh-engine.json).
import { createHash } from "node:crypto";
import { seeded } from "../../src/lib/isle/board";
import {
  applyAction,
  createGame,
  createPlayer,
  type Action,
  type Game,
} from "../../src/lib/isle/game";
import { legalPortEdges } from "../../src/lib/isle/seafarers-advanced";
import { advanceExpiredGame, applyTimedAction } from "../../src/lib/isle/turn-clock";
import { initSeafarers } from "../../src/lib/isle/seafarers";
import { SEA_SCENARIOS, type SeaScenario } from "../../src/lib/isle/seafarers-maps";
import { chooseAction } from "../isle/simulation";
import { chooseSeaAction } from "../isle/seafarers-simulation";

export type LogEntry = { id: number; text: string; [extra: string]: unknown };
export type CatanTrace = {
  /** Every log entry, in order, per game (kept whole so key/params can be checked too). */
  logs: Record<string, LogEntry[]>;
  /** Every probe result in order, per game: the error text, or "ok". */
  errors: Record<string, string[]>;
};

const T0 = 1_700_000_000_000;
const sha = (lines: string[]) =>
  createHash("sha256").update(lines.join("\n")).digest("hex").slice(0, 24);

/** The fixture form: per game a count and hash, plus every distinct text for diagnosis. */
export function summarize(t: CatanTrace) {
  const count = (lists: string[][]) => {
    const m: Record<string, number> = {};
    for (const l of lists) for (const s of l) m[s] = (m[s] || 0) + 1;
    return Object.fromEntries(Object.entries(m).sort(([a], [b]) => (a < b ? -1 : 1)));
  };
  const logText = Object.fromEntries(
    Object.entries(t.logs).map(([k, v]) => [k, v.map((e) => e.text)]),
  );
  return {
    logs: Object.fromEntries(
      Object.entries(logText).map(([k, v]) => [k, { count: v.length, sha: sha(v) }]),
    ),
    errors: Object.fromEntries(
      Object.entries(t.errors).map(([k, v]) => [k, { count: v.length, sha: sha(v) }]),
    ),
    logTexts: count(Object.values(logText)),
    errorTexts: count(Object.values(t.errors)),
  };
}

function lobby(n: number, random: () => number, scenario?: SeaScenario) {
  const g = createGame("TRACE234", createPlayer("0", "A"), n, random);
  for (let i = 1; i < n; i++) {
    const p = createPlayer(String(i), String.fromCharCode(65 + i), i);
    p.ready = true;
    g.players.push(p);
  }
  if (scenario) initSeafarers(g, scenario, n, random);
  return g;
}

function probes(g: Game, p: number): [string, Action][] {
  const me = g.players[p],
    other = (p + 1) % g.players.length,
    card = me.dev[0];
  return [
    ["roll", { type: "roll" }],
    ["end", { type: "end" }],
    ["settlement-bad", { type: "settlement", at: -1 }],
    ["settlement-0", { type: "settlement", at: 0 }],
    ["road-0", { type: "road", at: 0 }],
    ["road-bad", { type: "road", at: 99999 }],
    ["city-0", { type: "city", at: 0 }],
    ["ship-0", { type: "ship", at: 0 }],
    ["move-ship", { type: "move-ship", from: 0, to: 1 }],
    ["robber-same", { type: "robber", at: g.robber }],
    ["robber-0", { type: "robber", at: 0 }],
    ["pirate-0", { type: "pirate", at: 0 }],
    ["steal-self", { type: "steal", victim: p }],
    ["steal-other", { type: "steal", victim: other }],
    ["steal-cloth", { type: "steal-cloth", victim: other }],
    ["discard-1", { type: "discard", cards: { wood: 1 } }],
    ["discard-99", { type: "discard", cards: { wood: 99 } }],
    ["development", { type: "development" }],
    ["play-dev-bad", { type: "play-dev", cardId: "missing" }],
    [
      "play-dev-own",
      { type: "play-dev", cardId: card?.id, resource: "ore", resources: ["wood", "ore"] },
    ],
    ["bank-4", { type: "bank", give: { wood: 4 }, want: { ore: 1 } }],
    ["bank-1", { type: "bank", give: { wood: 1 }, want: { ore: 1 } }],
    ["bank-same", { type: "bank", give: { wood: 4 }, want: { wood: 1 } }],
    ["offer", { type: "offer", give: { wood: 1 }, want: { ore: 1 }, to: null }],
    ["offer-empty", { type: "offer", give: {}, want: {}, to: null }],
    ["offer-self", { type: "offer", give: { wood: 1 }, want: { ore: 1 }, to: p }],
    ["accept", { type: "accept", offerId: "missing" }],
    ["reject", { type: "reject", offerId: "missing" }],
    ["cancel-offer", { type: "cancel-offer", offerId: "missing" }],
    ["gold-choice", { type: "gold-choice", resources: ["wood"] }],
    ["place-port", { type: "place-port", at: 0 }],
    ["claim-wonder", { type: "claim-wonder", wonderId: "great-wall" as Action["wonderId"] }],
    ["build-wonder", { type: "build-wonder" }],
    ["start", { type: "start" }],
    ["ready", { type: "ready", ready: true }],
    ["kick", { type: "kick", playerId: g.players[other].id }],
    ["rematch", { type: "rematch" }],
    ["clock-bad", { type: "configure-clock", turnSeconds: 5, stepSeconds: 5 }],
    ["chat-empty", { type: "chat", text: "" }],
    ["chat-long", { type: "chat", text: "x".repeat(500) }],
    ["unknown", { type: "dance" }],
  ];
}

function probe(g: Game, out: string[]) {
  for (const p of new Set([g.current, (g.current + 1) % g.players.length])) {
    for (const [, action] of probes(g, p)) {
      try {
        applyAction(g, g.players[p].id, action, seeded(1));
        out.push("ok");
      } catch (e) {
        out.push(e instanceof Error ? e.message : String(e));
      }
    }
  }
}

function play(
  name: string,
  trace: CatanTrace,
  start: Game,
  choose: (g: Game, r: () => number) => { action: Action; player: number },
  random: () => number,
  opts: { probeEvery?: number; clockEvery?: number; maxSteps?: number } = {},
) {
  const logs: LogEntry[] = [],
    errors: string[] = [],
    clockLogs: LogEntry[] = [];
  let seen = -1;
  const record = (g: Game) => {
    for (const e of g.log) if (e.id > seen) logs.push({ ...e });
    seen = g.log.at(-1)?.id ?? seen;
  };
  if (opts.clockEvery)
    start = applyAction(
      start,
      start.host,
      { type: "configure-clock", turnSeconds: 60, stepSeconds: 30 },
      random,
    );
  // Changing the timer un-readies everyone, as in a real lobby.
  start.players.forEach((x, i) => (x.ready = i > 0));
  record(start);
  probe(start, errors);
  let g = applyAction(start, start.host, { type: "start" }, random);
  record(g);
  for (let step = 0; g.phase !== "finished" && step < (opts.maxSteps ?? 15000); step++) {
    if (opts.probeEvery && step % opts.probeEvery === 0) probe(g, errors);
    if (opts.clockEvery && step % opts.clockEvery === 0) {
      const last = g.log.at(-1)?.id ?? -1;
      try {
        const late = advanceExpiredGame(g, T0 + 10 ** 9, seeded(5));
        for (const e of late.log) if (e.id > last) clockLogs.push({ ...e });
      } catch (e) {
        clockLogs.push({ id: -1, text: `error: ${e instanceof Error ? e.message : e}` });
      }
    }
    // The test bots don't handle the Forgotten Tribe's port reward; place it on the first legal edge.
    const { action, player } =
      g.phase === "place-port" || g.phase === "setup-port"
        ? {
            action: {
              type: "place-port",
              at: legalPortEdges(g, g.phase === "setup-port" ? undefined : g.current)[0],
              from: 0,
            },
            player: g.current,
          }
        : choose(g, random);
    try {
      // Clock games go through the timed path with a fixed fake clock, as the API does.
      g = opts.clockEvery
        ? applyTimedAction(g, g.players[player].id, action, T0 + step * 1000, random)
        : applyAction(g, g.players[player].id, action, random);
    } catch (e) {
      // A bot move the rules reject is one more rule error; then try to end the turn.
      errors.push(e instanceof Error ? e.message : String(e));
      try {
        g = applyAction(g, g.players[g.current].id, { type: "end" }, random);
      } catch (e2) {
        errors.push(`stopped: ${e2 instanceof Error ? e2.message : String(e2)}`);
        break;
      }
    }
    record(g);
  }
  probe(g, errors);
  trace.logs[name] = logs;
  trace.errors[name] = errors;
  if (opts.clockEvery) trace.logs[`${name}/clock`] = clockLogs;
}

export function traceCatan(): CatanTrace {
  const trace: CatanTrace = { logs: {}, errors: {} };
  for (const [seed, n] of [
    [723, 3],
    [1446, 4],
    [1055, 5],
    [2066, 6],
  ] as const) {
    const random = seeded(seed);
    play(`base/${n}`, trace, lobby(n, random), chooseAction, random, { probeEvery: 40 });
  }
  {
    const random = seeded(4321);
    play("base/4-clock", trace, lobby(4, random), chooseAction, random, { clockEvery: 7 });
  }
  for (const scenario of Object.keys(SEA_SCENARIOS) as SeaScenario[]) {
    for (const n of [3, 6]) {
      const random = seeded(7200 + n);
      play(`sea/${scenario}/${n}`, trace, lobby(n, random, scenario), chooseSeaAction, random, {
        probeEvery: n === 3 ? 60 : 0,
        clockEvery: n === 6 ? 25 : 0,
      });
    }
  }
  return trace;
}
