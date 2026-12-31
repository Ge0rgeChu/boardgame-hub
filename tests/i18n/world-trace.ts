// Plays seeded World Tour games (classic, item rules and Chance/Fate rules) with
// simple bots and records every text the engine produces: log lines, event text,
// debt reasons, finish reasons, event-die labels and rule errors. Used to check
// that the Chinese text is unchanged by the i18n work
// (tests/i18n/fixtures/world-zh-engine.json).
import { createHash } from "node:crypto";
import {
  apply,
  createBalanced,
  createJail,
  create,
  player,
  liquidValue,
  complete,
  type Action,
  type Game,
} from "../../src/lib/world/game";
import { SPACES, GROUPS } from "../../src/lib/world/data";
import { validateCard } from "../../src/lib/world/jail";
import { balancedEvent } from "../../src/lib/world/balanced-cards";

/** One recorded text, with whatever key fields the engine attached (none before i18n). */
export type Text = { text: string; [extra: string]: unknown };
export type WorldTrace = {
  /** Per game, in order: log lines, event texts, debt reasons and other engine text. */
  texts: Record<string, Text[]>;
  /** Per game, in order: the error text of each probe, or "ok". */
  errors: Record<string, string[]>;
};

const T0 = 1_700_000_000_000;
const sha = (lines: string[]) =>
  createHash("sha256").update(lines.join("\n")).digest("hex").slice(0, 24);

export function summarize(t: WorldTrace) {
  const count = (lists: string[][]) => {
    const m: Record<string, number> = {};
    for (const l of lists) for (const s of l) m[s] = (m[s] || 0) + 1;
    return Object.fromEntries(Object.entries(m).sort(([a], [b]) => (a < b ? -1 : 1)));
  };
  const texts = Object.fromEntries(
    Object.entries(t.texts).map(([k, v]) => [k, v.map((e) => e.text)]),
  );
  return {
    texts: Object.fromEntries(
      Object.entries(texts).map(([k, v]) => [k, { count: v.length, sha: sha(v) }]),
    ),
    errors: Object.fromEntries(
      Object.entries(t.errors).map(([k, v]) => [k, { count: v.length, sha: sha(v) }]),
    ),
    textCounts: count(Object.values(texts)),
    errorCounts: count(Object.values(t.errors)),
  };
}

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** The log is a sliding window: the lines added are those past the old window's overlap. */
function added<T>(before: T[], after: T[], same: (a: T, b: T) => boolean) {
  for (let m = Math.min(before.length, after.length); m >= 0; m--) {
    let ok = true;
    for (let i = 0; i < m && ok; i++) ok = same(before[before.length - m + i], after[i]);
    if (ok) return after.slice(m);
  }
  return after;
}

/** Engine text gained by one step. Key fields, once added, ride along for checking. */
function gained(before: Game, after: Game): Text[] {
  const out: Text[] = [];
  const logRefs = (g: Game) => {
    const refs = (g as Game & { logRefs?: unknown[] }).logRefs ?? [];
    return g.log.map((text, i) => ({
      text,
      ...((refs[i - (g.log.length - refs.length)] as object | null) ?? {}),
    }));
  };
  for (const e of added(logRefs(before), logRefs(after), (a, b) => a.text === b.text))
    out.push({ kind: "log", ...e });
  for (const e of after.events.filter((e) => e.id > before.eventSeq))
    out.push({ ...e, kind: "event", text: e.text });
  const reasons = (g: Game) => g.debts.map((d) => JSON.stringify(d)).join("|");
  if (reasons(before) !== reasons(after))
    for (const d of after.debts) out.push({ ...d, kind: "debt", text: d.reason });
  const j = after.j;
  if (j?.prompt?.kind === "debt" && JSON.stringify(j.prompt) !== JSON.stringify(before.j?.prompt))
    out.push({ ...j.prompt, kind: "prompt", text: j.prompt.reason });
  for (const t of j?.queue ?? [])
    if (t.kind === "debt" && !before.j?.queue.includes(t))
      out.push({ ...t, kind: "queue", text: t.reason });
  if (j?.finishReason && j.finishReason !== before.j?.finishReason)
    out.push({ ...j.finishRef, kind: "finish", text: j.finishReason });
  if (j?.eventDie && JSON.stringify(j.eventDie) !== JSON.stringify(before.j?.eventDie))
    out.push({ ...j.eventDie, kind: "die", text: j.eventDie.label });
  return out;
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Actions that are usually illegal at this point, to record the rule errors. */
function probes(g: Game, p: number): [number, Action][] {
  const other = (p + 1) % g.players.length,
    own = SPACES.find((s) => g.deeds[s.id]?.owner === p)?.id ?? 1,
    theirs = SPACES.find((s) => g.deeds[s.id]?.owner === other)?.id ?? 3;
  return [
    [other, { type: "roll" }],
    [p, { type: "buy" }],
    [p, { type: "build", tile: 1 }],
    [p, { type: "build", tile: own }],
    [p, { type: "sell", tile: own }],
    [p, { type: "mortgage", tile: theirs }],
    [p, { type: "redeem", tile: own }],
    [p, { type: "bid", bid: 0 }],
    [p, { type: "pass" }],
    [p, { type: "offer", to: p }],
    [p, { type: "offer", to: other, give: [theirs], want: [] }],
    [p, { type: "accept", id: "missing" }],
    [p, { type: "bail" }],
    [p, { type: "pay" }],
    [p, { type: "draw" }],
    [p, { type: "play", card: "missing#0" }],
    [p, { type: "chat", text: "" }],
    [p, { type: "choose", choice: "nothing" }],
    [p, { type: "nonsense" }],
  ];
}

export type Bot = (g: Game, random: () => number, notes: string[]) => { p: number; a: Action };

function itemCard(g: Game, p: number, notes: string[]): Action | null {
  for (const card of g.players[p].cards)
    for (let to = 0; to < g.players.length; to++)
      for (const tile of [-1, ...SPACES.map((s) => s.id)]) {
        const own = SPACES.filter((s) => g.deeds[s.id]?.owner === p).map((s) => s.id),
          theirs = SPACES.filter((s) => g.deeds[s.id]?.owner === to).map((s) => s.id);
        const a: Action = {
          type: "play",
          card,
          to,
          tile,
          count: 1,
          give: own.slice(0, 1),
          want: theirs.slice(0, 1),
          choice: "one",
        };
        try {
          validateCard(g, p, a);
          return a;
        } catch (e) {
          if (tile === -1) notes.push(message(e));
        }
      }
  return null;
}

function debtAction(g: Game, p: number, notes: string[], sellAll: boolean): Action {
  const build = SPACES.find((s) => g.deeds[s.id]?.owner === p && g.deeds[s.id].level > 0),
    mortgage = SPACES.find(
      (s) => g.deeds[s.id]?.owner === p && !g.deeds[s.id].mortgaged && !g.deeds[s.id].level,
    );
  if (g.players[p].cash >= g.debts[0].amount) return { type: "pay" };
  if (g.j) {
    const card = itemCard(g, p, notes);
    if (card) return card;
  } else if (liquidValue(g, p) < g.debts[0].amount) return { type: "bankrupt" };
  return build
    ? { type: sellAll ? "sell-all" : "sell-group", tile: build.id }
    : mortgage
      ? { type: "mortgage", tile: mortgage.id }
      : { type: "bankrupt" };
}

export const classicBot: Bot = (g, random, notes) => {
  const p = g.current;
  if (g.phase === "debt")
    return { p: g.debts[0].from, a: debtAction(g, g.debts[0].from, notes, false) };
  if (g.phase === "mortgage") {
    const q = g.mortgages!,
      cost = Math.ceil(SPACES[q.tiles[0]].price! * 0.05);
    return {
      p: q.player,
      a:
        g.players[q.player].cash >= cost
          ? { type: "transfer-mortgage", redeem: random() < 0.5 }
          : { type: "mortgage-debt" },
    };
  }
  if (g.phase === "auction") {
    const q = g.auction!,
      who = g.players.findIndex((x, i) => !x.out && !q.passed.includes(i) && q.leader !== i);
    return {
      p: who,
      a:
        q.leader === null && g.players[who].cash > 10 ? { type: "bid", bid: 10 } : { type: "pass" },
    };
  }
  if (g.phase === "buy")
    return {
      p,
      a:
        g.players[p].cash > SPACES[g.players[p].position].price! && random() < 0.8
          ? { type: "buy" }
          : { type: "auction" },
    };
  if (g.phase === "card") return { p, a: { type: "draw" } };
  if (g.phase === "roll") {
    if (g.players[p].jail && random() < 0.3) return { p, a: { type: "bail" } };
    return { p, a: { type: "roll" } };
  }
  if (g.phase === "manage") {
    for (const s of SPACES) {
      if (
        s.group === undefined ||
        !complete(g, p, s.id) ||
        g.deeds[s.id].level >= 5 ||
        g.players[p].cash < GROUPS[s.group].cost + 100
      )
        continue;
      try {
        apply(g, g.players[p].id, { type: "build", tile: s.id }, random);
        return { p, a: { type: "build", tile: s.id } };
      } catch (e) {
        notes.push(message(e));
      }
    }
    return { p, a: { type: "end" } };
  }
  throw Error("Unexpected phase " + g.phase);
};

export const itemBot =
  (balanced: boolean): Bot =>
  (g, random, notes) => {
    let p = g.current,
      a: Action | undefined;
    const x = g.j!;
    if (g.phase === "response") {
      p = g.players.findIndex((_, i) => !x.passed.includes(i));
      if (random() < 0.35) a = itemCard(g, p, notes) ?? undefined;
      a ??= { type: "respond-pass" };
    } else if (g.phase === "choice") {
      p = x.prompt!.player;
      a = {
        type: "choose",
        choice:
          x.prompt!.kind === "mortgage"
            ? "keep"
            : x.prompt!.kind === "itinerary"
              ? random() < 0.5
                ? "cash"
                : "2"
              : g.players[p].cash >= 100 && random() < 0.75
                ? "pay"
                : "jail",
      };
    } else if (g.phase === "discard") a = { type: "discard", cards: g.players[p].cards.slice(6) };
    else if (g.phase === "auction") {
      const au = g.auction!;
      p = g.players.findIndex((_, i) => !au.passed.includes(i) && au.leader !== i);
      a =
        au.leader === null && g.players[p].cash > SPACES[au.tile].price! / 3
          ? { type: "bid", bid: Math.ceil(SPACES[au.tile].price! / 3) }
          : { type: "pass" };
    } else if (g.phase === "debt") {
      p = g.debts[0].from;
      a = debtAction(g, p, notes, true);
    } else if (g.phase === "buy" && !balanced)
      a = { type: g.players[p].cash >= SPACES[g.players[p].position].price! ? "buy" : "auction" };
    else if (g.phase === "card") a = { type: balanced ? "draw" : "event-roll" };
    else if (g.phase === "roll" && x.prison[p]) {
      if (balanced) {
        const free = g.players[p].cards.find((id) => balancedEvent(id)?.effect === "free");
        a = free
          ? { type: "jail-card", card: free }
          : { type: random() < 0.5 && g.players[p].cash >= 50 ? "bail" : "roll" };
      } else
        a = {
          type:
            x.prison[p].stays < 2 && random() < 0.5
              ? "stay"
              : x.prison[p].kind === "super" &&
                  !x.prison[p].broken &&
                  x.prison[p].collected.length &&
                  x.prison[p].collected.every((id) => g.players[p].cards.includes(id))
                ? "bail-cards"
                : "bail",
        };
    } else {
      if (random() < (balanced ? 1 : 0.45)) a = itemCard(g, p, notes) ?? undefined;
      if (!a && g.phase === "buy")
        a = { type: g.players[p].cash >= SPACES[g.players[p].position].price! ? "buy" : "auction" };
      if (!a && g.phase === "roll") a = { type: "roll" };
      if (!a && x.build) {
        try {
          apply(g, g.players[p].id, { type: "build", tile: x.build.tile }, random);
          a = { type: "build", tile: x.build.tile };
        } catch (e) {
          notes.push(message(e));
        }
      }
      a ??= { type: "end" };
    }
    return { p, a };
  };

function play(
  name: string,
  version: "classic" | "jail" | "balanced",
  n: number,
  seed: number,
  trace: WorldTrace,
  develop: boolean,
) {
  const random = seeded(seed),
    texts: Text[] = [],
    errors: string[] = [];
  const make = version === "classic" ? create : version === "jail" ? createJail : createBalanced;
  let g = make("WTRACE234", player("s0", "A"), n, random);
  for (let i = 1; i < n; i++) g.players.push(player(`s${i}`, String.fromCharCode(65 + i), i));
  texts.push(...g.log.map((text, i) => ({ kind: "log", text, ...(g.logRefs?.[i] ?? {}) })));
  const step = (p: number, a: Action) => {
    const next = apply(g, g.players[p].id, a, random);
    texts.push(...gained(g, next));
    g = next;
  };
  const probe = (p: number, a: Action) => {
    try {
      apply(g, g.players[p].id, a, random);
      errors.push("ok");
    } catch (e) {
      errors.push(message(e));
    }
  };
  // Lobby rules, before the game starts.
  probe(0, { type: "start" }); // not everyone is ready yet
  probe(1, { type: "start" }); // not the host
  probe(1, { type: "token", token: g.players[0].token });
  probe(0, { type: "chat", text: "" });
  probe(0, { type: "bail" });
  probe(0, { type: "roll" });
  g.players.forEach((x) => (x.ready = true));
  step(0, { type: "start" });
  if (develop)
    for (const s of SPACES.filter((s) => s.price))
      g.deeds[s.id].owner = (s.group ?? s.id) % g.players.length;
  probe(0, { type: "leave" });
  probe(0, { type: "ready" });
  probe(0, { type: "start" });
  // A trade between the current player and the next one, accepted or refused.
  const trade = () => {
    const p = g.current,
      to = (p + 1) % g.players.length;
    if (g.players[to].out) return;
    const mine = SPACES.filter((s) => g.deeds[s.id]?.owner === p).map((s) => s.id),
      theirs = SPACES.filter((s) => g.deeds[s.id]?.owner === to).map((s) => s.id),
      r = random();
    const offer: Action = {
      type: "offer",
      to,
      give: r < 0.5 ? mine.slice(0, 1) : [],
      want: r > 0.3 ? theirs.slice(0, 1) : [],
      cashGive: r < 0.3 ? 50 : 0,
      cashWant: r > 0.7 ? 40 : 0,
      cardGive: r < 0.2 ? g.players[p].cards.slice(0, 1) : [],
    };
    try {
      step(p, offer);
    } catch (e) {
      errors.push(message(e));
      return;
    }
    const id = g.offer!.id;
    probe(p, { type: "accept", id });
    probe(p, { type: "offer", to });
    const answer = random();
    try {
      if (answer < 0.6) step(to, { type: "accept", id });
      else step(answer < 0.8 ? to : p, { type: "reject", id });
    } catch (e) {
      errors.push(message(e));
      if (g.offer) step(p, { type: "reject", id });
    }
  };
  const bot = version === "classic" ? classicBot : itemBot(version === "balanced");
  for (let count = 0; g.phase !== "finished" && count < 4000; count++) {
    const notes: string[] = [];
    const { p, a } = bot(g, random, notes);
    errors.push(...notes);
    if (count % 7 === 0) for (const [who, x] of probes(g, p)) probe(who, x);
    if (["roll", "manage"].includes(g.phase) && !g.offer && random() < 0.04) {
      trade();
      continue;
    }
    if (count % 53 === 0) step(p, { type: "chat", text: "hi" });
    try {
      step(p, a);
    } catch (e) {
      errors.push(message(e));
      try {
        step(g.current, { type: "end" });
      } catch (e2) {
        errors.push(message(e2));
        break;
      }
    }
  }
  trace.texts[name] = texts;
  trace.errors[name] = errors;
}

export function traceWorld(): WorldTrace {
  const realNow = Date.now;
  Date.now = () => T0;
  try {
    const trace: WorldTrace = { texts: {}, errors: {} };
    for (const version of ["classic", "jail", "balanced"] as const)
      for (let i = 0; i < 8; i++) {
        const n = [2, 3, 4, 5, 6, 3, 4, 2][i];
        play(`${version}-${n}-${i}`, version, n, 101 + i * 37, trace, i % 2 === 0);
      }
    return trace;
  } finally {
    Date.now = realNow;
  }
}
