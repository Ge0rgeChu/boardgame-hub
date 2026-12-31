// Plays seeded Sanguosha games in every mode with the test match driver and
// records every text the game produces: log lines, the prompts, button labels,
// hints and card reasons the table shows each actor, and rule errors from a
// fixed set of probe actions. Used to check that the Chinese text is unchanged
// by the i18n work (tests/i18n/fixtures/sanguosha-zh-engine.json).
import { createHash } from "node:crypto";
import type { Lang } from "../../src/lib/i18n/core";
import {
  applyAction,
  createGame,
  project,
  type Action,
  type Game,
} from "../../src/lib/sanguosha/engine";
import { shuffled } from "../../src/lib/sanguosha/deck";
import {
  identityRoles,
  type EngineSetup,
  type GameMode,
  type Team,
} from "../../src/lib/sanguosha/modes";
import { ENABLED_GENERALS } from "../../src/lib/sanguosha/skills";
import { selection, type Mode, type TableView } from "../../src/lib/sanguosha/controls";
import { availableModes, cardState, request } from "../../src/lib/sanguosha/interaction";
import { applyTimeout } from "../../src/lib/sanguosha/timeout";
import { randomSource, chooseAction, type Controller } from "../sanguosha/sanguosha-match-driver";
import {
  applyRoom,
  createRoom,
  joinRoom,
  newSeat,
  settingsFor,
  type Room,
  type RoomAction,
  type RoomSettings,
} from "../../src/lib/sanguosha/room";

export type SgsTrace = {
  /** Per game, in order: log lines (with any key fields the engine attached). */
  logs: Record<string, { text: string; [extra: string]: unknown }[]>;
  /** Per game, in order: everything the table tells the acting and a waiting seat. */
  prompts: Record<string, string[]>;
  /** Per game, in order: the error text of each probe, or "ok". */
  errors: Record<string, string[]>;
  /** The same prompts in English, when asked for; summarize() leaves them out. */
  english?: Record<string, string[]>;
};

const sha = (lines: string[]) =>
  createHash("sha256").update(lines.join("\n")).digest("hex").slice(0, 24);

export function summarize(t: SgsTrace) {
  const count = (lists: string[][]) => {
    const m: Record<string, number> = {};
    for (const l of lists) for (const s of l) m[s] = (m[s] || 0) + 1;
    return Object.fromEntries(Object.entries(m).sort(([a], [b]) => (a < b ? -1 : 1)));
  };
  const logs = Object.fromEntries(
    Object.entries(t.logs).map(([k, v]) => [k, v.map((e) => e.text)]),
  );
  const each = (r: Record<string, string[]>) =>
    Object.fromEntries(Object.entries(r).map(([k, v]) => [k, { count: v.length, sha: sha(v) }]));
  return {
    logs: each(logs),
    prompts: each(t.prompts),
    errors: each(t.errors),
    logCounts: count(Object.values(logs)),
    errorCounts: count(Object.values(t.errors)),
    promptLines: Object.keys(count(Object.values(t.prompts))).length,
  };
}

interface Scenario {
  mode: GameMode;
  count: number;
  dual?: boolean;
}
const SCENARIOS: Scenario[] = [
  ...[4, 5, 8].map((count) => ({ mode: "identity" as const, count })),
  { mode: "identity", count: 6, dual: true },
  { mode: "duel", count: 2 },
  { mode: "landlord", count: 3 },
  { mode: "two-v-two", count: 4 },
  { mode: "three-v-three", count: 6 },
];
function setupFor(s: Scenario): EngineSetup {
  if (s.mode === "identity")
    return { mode: "identity", roles: identityRoles(s.count, s.dual), dualRenegade: s.dual };
  const teams: Record<string, Team> = Object.fromEntries(
    Array.from({ length: s.count }, (_, i) => [
      `p${i}`,
      s.mode === "two-v-two"
        ? i === 0 || i === 3
          ? "warm"
          : "cool"
        : i < (s.mode === "three-v-three" ? 3 : 1)
          ? "warm"
          : "cool",
    ]),
  );
  return {
    mode: s.mode,
    roles: Array.from({ length: s.count }, (_, i) =>
      i === 0 ? "lord" : teams[`p${i}`] === "warm" ? "loyalist" : "rebel",
    ),
    teams,
    first: "p0",
    ...(s.mode === "three-v-three" ? { leaders: { warm: "p0", cool: "p3" } } : {}),
  };
}

const SEATS = "甲乙丙丁戊己庚辛壬癸";
let probeId = 0;
function attempt(g: Game, actor: string, action: unknown, random: (n: number) => number) {
  try {
    applyAction(
      structuredClone(g),
      actor,
      action as Action,
      { revision: g.revision, requestId: `probe-request-${++probeId}` },
      random,
    );
    return "ok";
  } catch (e) {
    return (e as Error).message;
  }
}
/** Junk and out-of-turn actions; the engine's rule errors are the point. */
function probes(g: Game, actor: string, other: string, random: (n: number) => number) {
  const hand = g.players.find((p) => p.id === actor)!.hand;
  const first = hand[0] ?? "missing";
  const ids = g.players.map((p) => p.id);
  const list: [string, unknown][] = [
    [other, { type: "end" }],
    [other, { type: "pass" }],
    [actor, { type: "play", card: "missing" }],
    [actor, { type: "play", card: first, targets: "x" }],
    [actor, { type: "play", card: first, targets: [actor] }],
    [actor, { type: "play", card: first, targets: ids }],
    [actor, { type: "play", card: first, direction: "up" }],
    [actor, { type: "respond", card: first }],
    [actor, { type: "spear", cards: [first] }],
    [actor, { type: "spear", cards: hand.slice(0, 2), targets: [other] }],
    [actor, { type: "discard", cards: [] }],
    [actor, { type: "discard", cards: ["missing"] }],
    [actor, { type: "choose", zone: "hand" }],
    [actor, { type: "take", card: "missing" }],
    [actor, { type: "give", card: first, target: other }],
    [actor, { type: "arrange", top: [], bottom: [] }],
    [actor, { type: "suit", suit: "spade" }],
    [actor, { type: "invoke" }],
    [actor, { type: "armor" }],
    [actor, { type: "lord-aid" }],
    [actor, { type: "team-turn", player: other }],
    [actor, { type: "feiyang", cards: [], card: "missing" }],
    [actor, { type: "mode-choice", choice: "heal" }],
    [actor, { type: "end" }],
    [actor, { type: "dance" }],
    ...(["wusheng", "longdan", "qixi", "jijiu", "qingguo", "guose"] as const).map(
      (skill) =>
        [actor, { type: "convert", skill, card: first, targets: [other] }] as [string, unknown],
    ),
    ...(
      [
        { skill: "zhiheng", cards: [] },
        { skill: "zhiheng", cards: [first] },
        { skill: "qingnang", cards: [first], target: other },
        { skill: "kurou" },
        { skill: "tuxi", targets: [] },
        { skill: "tuxi", targets: [other] },
        { skill: "fanjian", target: other },
        { skill: "jieyin", cards: hand.slice(0, 2), target: other },
        { skill: "liuli", cards: [first], target: other },
        { skill: "lijian", cards: [first], targets: [other, actor] },
        { skill: "rende", cards: [first], target: other },
        { skill: "rende", cards: [first], target: actor },
        { skill: "dance" },
      ] as object[]
    ).map((a) => [actor, { type: "skill", ...a }] as [string, unknown]),
  ];
  return list.map(([who, a]) => attempt(g, who, a, random));
}

/** What the table shows the acting seat and one waiting seat. */
function prompts(g: Game, actor: string, other: string, lang: Lang = "zh") {
  const out: string[] = [];
  const show = (view: TableView, viewer: string) => {
    const me = view.players.find((p) => p.id === viewer)!;
    const own = [...(me.hand ?? []), ...Object.values(me.equipment).filter((c) => !!c)];
    for (const [mode, label] of availableModes(view, viewer, lang)) {
      const r = request(view, viewer, mode, lang);
      out.push(
        `${viewer} ${mode} ${label}`,
        [r.kind, r.title, r.instruction, r.confirmLabel, r.passLabel ?? "-"].join(" | "),
      );
      for (const c of own) {
        const s = cardState(view, viewer, mode, c!.id, [], [], lang);
        out.push(`${c!.id}: ${s.selectable ? "+" : "-"} ${s.reason}`);
      }
      const pick = own.find((c) => cardState(view, viewer, mode, c!.id).selectable);
      const sel = selection(view, viewer, mode as Mode, pick ? [pick.id] : [], [], lang);
      out.push(`hint ${sel.valid} ${sel.hint ?? ""}`);
      for (const t of view.players) {
        const s = selection(view, viewer, mode as Mode, pick ? [pick.id] : [], [t.id], lang);
        out.push(`${t.id} ${s.targetReason(t.id) ?? "ok"}`);
      }
    }
  };
  show(project(g, actor), actor);
  show(project(g, other), other);
  return out;
}

/** With english set, the same prompts are also recorded in English (trace.english). */
export function traceSanguosha(english = false): SgsTrace {
  const trace: SgsTrace = {
    logs: {},
    prompts: {},
    errors: {},
    ...(english ? { english: {} } : {}),
  };
  for (const [index, s] of SCENARIOS.entries())
    for (const seed of [163, 811]) {
      const name = `${s.mode}-${s.count}${s.dual ? "-dual" : ""}-${seed}`;
      const random = randomSource(seed + index * 2179),
        generals = shuffled(ENABLED_GENERALS, random),
        setup = setupFor(s),
        bot: Controller = { lastTurn: "", aidTried: false, random };
      if (s.mode === "duel")
        setup.reserves = { p0: generals.slice(2, 4), p1: generals.slice(4, 6) };
      let g = createGame(
        Array.from({ length: s.count }, (_, seat) => ({
          id: `p${seat}`,
          name: SEATS[seat],
          general: generals[seat],
        })),
        true,
        random,
        setup,
      );
      const logs: SgsTrace["logs"][string] = [],
        shown: string[] = [],
        shownEn: string[] = [],
        errors: string[] = [];
      let last = [...g.events];
      // Each line with the key the engine attached to it (refs line up with the end of the log).
      const line = (i: number) => {
        const refs = g.eventRefs ?? [],
          ref = refs[i - (g.events.length - refs.length)];
        return { text: g.events[i], ...(ref ?? {}) };
      };
      const take = () => {
        // Lines are only ever appended (and the oldest dropped past 80).
        let overlap = Math.min(last.length, g.events.length);
        while (
          overlap > 0 &&
          last.slice(-overlap).join("\n") !== g.events.slice(0, overlap).join("\n")
        )
          overlap--;
        for (let i = overlap; i < g.events.length; i++) logs.push(line(i));
        last = [...g.events];
      };
      g.events.forEach((_, i) => logs.push(line(i)));
      for (let step = 0; g.status === "active" && step < 6000; step++) {
        const actor = g.pending?.actor ?? g.turn,
          other = g.players.find((p) => p.id !== actor && p.alive)?.id ?? actor,
          view = project(g, actor);
        if (bot.lastTurn !== view.turn) {
          bot.lastTurn = view.turn;
          bot.aidTried = false;
        }
        if (step % 3 === 0) {
          shown.push(...prompts(g, actor, other));
          if (english) shownEn.push(...prompts(g, actor, other, "en"));
        }
        if (step % 9 === 0) errors.push(...probes(g, actor, other, random));
        const action = chooseAction(view, actor, bot);
        try {
          g = applyAction(
            g,
            actor,
            action,
            { revision: g.revision, requestId: `trace-${name}-${step}` },
            random,
          );
        } catch {
          g = applyTimeout(g, `timeout-${name}-${step}`, random);
        }
        take();
      }
      shown.push(...prompts(g, g.players[0].id, g.players[1].id));
      if (trace.english) {
        shownEn.push(...prompts(g, g.players[0].id, g.players[1].id, "en"));
        trace.english[name] = shownEn;
      }
      trace.logs[name] = logs;
      trace.prompts[name] = shown;
      trace.errors[name] = errors;
    }
  // Setup errors.
  const seats = (n: number) =>
    Array.from({ length: n }, (_, i) => ({
      id: `p${i}`,
      name: SEATS[i],
      general: ENABLED_GENERALS[i],
    }));
  const setupErrors: string[] = [];
  const tryCreate = (f: () => unknown) => {
    try {
      f();
      setupErrors.push("ok");
    } catch (e) {
      setupErrors.push((e as Error).message);
    }
  };
  const r = randomSource(5);
  tryCreate(() => createGame([], true, r));
  tryCreate(() =>
    createGame([{ id: "p0", name: "", general: "liubei" }, ...seats(4).slice(1)], true, r),
  );
  tryCreate(() =>
    createGame(
      seats(4).map((s) => ({ ...s, general: "liubei" })),
      true,
      r,
    ),
  );
  tryCreate(() => createGame(seats(4), true, r, { mode: "dance" as GameMode } as EngineSetup));
  tryCreate(() => createGame(seats(4), true, r, { mode: "duel" } as EngineSetup));
  tryCreate(() =>
    createGame(seats(4), true, r, { mode: "identity", roles: ["lord", "lord", "rebel", "rebel"] }),
  );
  tryCreate(() =>
    createGame(seats(4), true, r, { mode: "identity", roles: identityRoles(4), first: "p9" }),
  );
  tryCreate(() =>
    createGame(seats(4), true, r, { mode: "identity", roles: identityRoles(4), first: "p1" }),
  );
  tryCreate(() =>
    createGame(seats(3), true, r, {
      mode: "landlord",
      roles: ["rebel", "lord", "rebel"],
      first: "p0",
    }),
  );
  tryCreate(() =>
    createGame(seats(4), true, r, {
      mode: "two-v-two",
      roles: ["lord", "rebel", "rebel", "loyalist"],
      teams: { p0: "warm", p1: "cool", p2: "cool", p3: "warm" },
      first: "p1",
    }),
  );
  tryCreate(() =>
    createGame(seats(4), true, r, {
      mode: "two-v-two",
      roles: ["lord", "rebel", "rebel", "loyalist"],
      teams: { p0: "warm", p1: "warm", p2: "cool", p3: "cool" },
      first: "p0",
    }),
  );
  tryCreate(() =>
    createGame(seats(2), true, r, {
      mode: "duel",
      roles: ["lord", "rebel"],
      teams: { p0: "warm", p1: "cool" },
      first: "p0",
    }),
  );
  tryCreate(() =>
    createGame(seats(6), true, r, {
      mode: "three-v-three",
      roles: ["lord", "loyalist", "loyalist", "rebel", "rebel", "rebel"],
      teams: { p0: "warm", p1: "warm", p2: "warm", p3: "cool", p4: "cool", p5: "cool" },
      first: "p0",
      leaders: { warm: "p1", cool: "p3" },
    }),
  );
  trace.errors.setup = setupErrors;
  trace.errors.rooms = roomProbes();
  return trace;
}

/** Junk room actions in the lobby, during selection, at the table and after the game. */
function roomProbes() {
  const out: string[] = [];
  let n = 0;
  const T = 1_700_000_000_000;
  const tryRoom = (room: Room, actor: string, action: unknown, now = T) => {
    try {
      applyRoom(
        structuredClone(room),
        actor,
        action as RoomAction,
        { revision: room.revision, requestId: `room-probe-${++n}` },
        randomSource(n),
        now,
      );
      out.push("ok");
    } catch (e) {
      out.push((e as Error).message);
    }
  };
  const tryCall = (f: () => unknown) => {
    try {
      f();
      out.push("ok");
    } catch (e) {
      out.push((e as Error).message);
    }
  };
  tryCall(() => newSeat("k", ""));
  tryCall(() => newSeat("k", "一二三四五六七八九十一二三四五六七"));
  for (const bad of [
    { mode: "dance" },
    { playerCount: 1.5 },
    { playerCount: 11 },
    { dualRenegade: "yes" },
    { playerCount: 5, dualRenegade: true },
  ])
    tryCall(() => settingsFor(bad as RoomSettings));
  const junk = (r: Room, a: string, b: string) => {
    const list: [string, unknown][] = [
      [a, { type: "dance" }],
      [a, { type: "ready", ready: "yes" }],
      [b, { type: "settings", turnSeconds: 30 }],
      [a, { type: "settings", turnSeconds: 7 }],
      [a, { type: "settings", mode: "dance" }],
      [a, { type: "settings", includeEx: "no" }],
      [a, { type: "team", team: "warm" }],
      [a, { type: "team", team: "blue" }],
      [a, { type: "draft", index: 99 }],
      [a, { type: "draft", index: 0 }],
      [a, { type: "lineup", generals: [] }],
      [a, { type: "bid", score: 5 }],
      [a, { type: "bid", score: 1 }],
      [a, { type: "first-team", team: "warm" }],
      [a, { type: "timeout" }],
      [a, { type: "start" }],
      [b, { type: "start" }],
      [a, { type: "select", general: "nobody" }],
      [a, { type: "leave" }],
      [a, { type: "rematch" }],
      [b, { type: "rematch" }],
      [a, { type: "game", action: { type: "dance" } }],
      [b, { type: "game", action: { type: "end" } }],
      ["missing", { type: "ready", ready: true }],
    ];
    for (const [who, action] of list) tryRoom(r, who, action);
    tryRoom(r, a, { type: "timeout" }, r.deadline ?? T);
    try {
      applyRoom(structuredClone(r), a, { type: "start" }, { revision: r.revision, requestId: "x" });
      out.push("ok");
    } catch (e) {
      out.push((e as Error).message);
    }
    tryRoom({ ...r, revision: r.revision + 1 }, a, { type: "start" });
  };
  const all: [RoomSettings, number][] = [
    [{}, 5],
    [{ mode: "duel" }, 2],
    [{ mode: "landlord" }, 3],
    [{ mode: "two-v-two" }, 4],
    [{ mode: "three-v-three" }, 6],
  ];
  for (const [i, [settings, count]] of all.entries()) {
    const random = randomSource(71 + i);
    let room = createRoom(`SPROBE${i}AB`, newSeat("probe-0", SEATS[0]), settings);
    for (let k = 1; k < count; k++) room = joinRoom(room, newSeat(`probe-${k}`, SEATS[k]));
    tryCall(() => joinRoom(room, newSeat("probe-x", "多")));
    tryCall(() => joinRoom(room, newSeat("probe-0", "甲")));
    const [a, b] = [room.players[0].id, room.players[1].id];
    const step = (actor: string, action: RoomAction, now = T) =>
      (room = applyRoom(
        room,
        actor,
        action,
        { revision: room.revision, requestId: `room-step-${++n}` },
        random,
        now,
      ));
    junk(room, a, b);
    step(a, { type: "settings", turnSeconds: 30 });
    for (const s of room.players) step(s.id, { type: "ready", ready: true });
    step(a, { type: "start" });
    tryCall(() => joinRoom(room, newSeat("probe-y", "迟")));
    for (let k = 0; room.phase === "selecting" && k < 40; k++) {
      junk(room, a, b);
      const m = room.modeSelection;
      if (m?.kind === "landlord" && m.stage === "bid")
        step(m.draft[m.cursor], { type: "bid", score: 3 });
      else step(a, { type: "timeout" }, room.deadline ?? T);
    }
    junk(room, a, b);
    const bot: Controller = { lastTurn: "", aidTried: false, random };
    for (let k = 0; room.phase === "active" && room.game && k < 3000; k++) {
      const g = room.game,
        actor = g.pending?.actor ?? g.turn;
      if (bot.lastTurn !== g.turn) {
        bot.lastTurn = g.turn;
        bot.aidTried = false;
      }
      try {
        step(actor, { type: "game", action: chooseAction(project(g, actor), actor, bot) });
      } catch {
        step(a, { type: "timeout" }, room.deadline ?? T);
      }
    }
    junk(room, a, b);
  }
  return out;
}
