import { secureRandom, randomIndex } from "../random";
import { messageError } from "../i18n/core";
import { avalon, type AvalonKey } from "./messages";
export type Role =
  "merlin" | "percival" | "loyal" | "assassin" | "morgana" | "mordred" | "oberon" | "minion";
// Names and texts are the Chinese copy; the interface translates with the role keys.
function role(r: Role, evil: boolean) {
  return {
    name: avalon.zh[`avalon.role.${r}`],
    evil,
    text: avalon.zh[`avalon.role.${r}.text`],
  };
}
export type ReasonKey = Extract<AvalonKey, `avalon.reason.${string}`>;
type ErrorKey = Extract<AvalonKey, `avalon.err.${string}`>;
export const ROLES: Record<Role, { name: string; evil: boolean; text: string }> = {
  merlin: role("merlin", false),
  percival: role("percival", false),
  loyal: role("loyal", false),
  assassin: role("assassin", true),
  morgana: role("morgana", true),
  mordred: role("mordred", true),
  oberon: role("oberon", true),
  minion: role("minion", true),
};
export const SIZES: Record<number, number[]> = {
  5: [2, 3, 2, 3, 3],
  6: [2, 3, 4, 3, 4],
  7: [2, 3, 3, 4, 4],
  8: [3, 4, 4, 5, 5],
  9: [3, 4, 4, 5, 5],
  10: [3, 4, 4, 5, 5],
};
export const EVIL: Record<number, number> = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
export type Phase =
  | "lobby"
  | "reveal"
  | "team-discussion"
  | "team"
  | "discussion"
  | "vote"
  | "vote-result"
  | "quest"
  | "quest-result"
  | "assassinate"
  | "finished";
export type Player = { id: string; key: string; name: string; ready: boolean };
export type VoteRound = {
  quest: number;
  leader: number;
  team: number[];
  votes: boolean[];
  approved: boolean;
};
export type Quest = { team: number[]; fails: number; success: boolean };
export type Speech = { order: number[]; index: number };
export type Game = {
  discussionBeforeTeam?: boolean;
  orderedDiscussion?: boolean;
  speech?: Speech;
  kind: "avalon";
  code: string;
  capacity: number;
  host: string;
  players: Player[];
  roles: Role[];
  options: Role[];
  phase: Phase;
  leader: number;
  team: number[];
  votes: Record<number, boolean>;
  cards: Record<number, boolean>;
  ack: number[];
  rejects: number;
  history: VoteRound[];
  quests: Quest[];
  winner: "good" | "evil" | null;
  reason: string;
  reasonKey?: ReasonKey;
  target: number | null;
  revision: number;
  receipts: { id: string; actor: string }[];
  discussionSeconds: number;
  discussionStarted: number;
  createdAt: number;
};
export type Action = {
  type: string;
  ready?: boolean;
  team?: number[];
  choice?: boolean;
  target?: number;
  options?: Role[];
  seconds?: number;
  playerId?: string;
};
// Throws with a message key; the error's message is the Chinese text, as before.
function must(ok: unknown, key: ErrorKey): asserts ok {
  if (!ok) throw messageError(avalon, key);
}
export function player(key: string, name: string): Player {
  return { id: crypto.randomUUID(), key, name, ready: false };
}
export function recommended(n: number): Role[] {
  return n >= 7 ? ["percival", "morgana", "mordred"] : ["percival", "morgana"];
}
export function roleDeck(n: number, options: Role[]): Role[] {
  must(!!SIZES[n], "avalon.err.size");
  must(
    Array.isArray(options) &&
      new Set(options).size === options.length &&
      options.every((r) => ["percival", "morgana", "mordred", "oberon"].includes(r)),
    "avalon.err.options",
  );
  const deck: Role[] = ["merlin", "assassin", ...options],
    evil = deck.filter((r) => ROLES[r].evil).length,
    good = deck.length - evil;
  must(evil <= EVIL[n] && good <= n - EVIL[n], "avalon.err.tooManySpecial");
  must(
    n !== 5 ||
      !options.includes("percival") ||
      options.includes("morgana") ||
      options.includes("mordred"),
    "avalon.err.percivalFive",
  );
  return [
    ...deck,
    ...Array(EVIL[n] - evil).fill("minion"),
    ...Array(n - EVIL[n] - good).fill("loyal"),
  ];
}
export function create(code: string, host: Player, capacity: number): Game {
  roleDeck(capacity, recommended(capacity));
  return {
    discussionBeforeTeam: true,
    orderedDiscussion: true,
    kind: "avalon",
    code,
    capacity,
    host: host.id,
    players: [host],
    roles: [],
    options: recommended(capacity),
    phase: "lobby",
    leader: 0,
    team: [],
    votes: {},
    cards: {},
    ack: [],
    rejects: 0,
    history: [],
    quests: [],
    winner: null,
    reason: "",
    target: null,
    revision: 0,
    receipts: [],
    discussionSeconds: 0,
    discussionStarted: 0,
    createdAt: Date.now(),
  };
}
export function shuffle<T>(arr: T[], random = secureRandom) {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1, random);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export const threshold = (n: number, quest: number) => (n >= 7 && quest === 3 ? 2 : 1);
function finish(g: Game, winner: "good" | "evil", reason: ReasonKey) {
  g.phase = "finished";
  g.winner = winner;
  // reason keeps the Chinese text that older versions read; reasonKey is for translation.
  g.reason = avalon.zh[reason];
  g.reasonKey = reason;
  g.votes = {};
  g.cards = {};
}
function newTeam(g: Game, now: number) {
  g.phase = "team";
  g.team = [];
  g.votes = {};
  g.cards = {};
  g.discussionStarted = now;
  delete g.speech;
  if (g.discussionBeforeTeam) {
    g.phase = "team-discussion";
    g.speech = { order: g.players.map((_, i) => (g.leader + i) % g.capacity), index: 0 };
  }
}
export function apply(
  original: Game,
  actor: string,
  a: Action,
  random = secureRandom,
  now = Date.now(),
): Game {
  const g = structuredClone(original),
    p = g.players.findIndex((p) => p.id === actor);
  must(p >= 0, "avalon.err.noSeat");
  must(a && typeof a.type === "string", "avalon.err.invalid");
  const host = actor === g.host;
  if (a.type === "rematch") {
    must(host && g.phase === "finished", "avalon.err.rematchHost");
    const next = create(g.code, g.players[0], g.capacity);
    next.host = g.host;
    next.players = g.players.map((p) => ({ ...p, ready: false }));
    next.options = [...g.options];
    next.discussionSeconds = g.discussionSeconds;
    next.revision = g.revision;
    next.receipts = g.receipts;
    return next;
  }
  if (g.phase === "lobby") {
    if (a.type === "leave" || a.type === "kick") {
      const who = a.type === "leave" ? actor : a.playerId;
      must(a.type === "leave" || (host && who !== actor), "avalon.err.kickHost");
      must(
        g.players.some((x) => x.id === who),
        "avalon.err.noSuchSeat",
      );
      g.players = g.players.filter((x) => x.id !== who);
      if (who === g.host) g.host = g.players[0]?.id ?? "";
      g.players.forEach((x) => (x.ready = false));
      return g;
    }
    if (a.type === "ready") {
      g.players[p].ready = !!a.ready;
      return g;
    }
    if (a.type === "configure") {
      must(host, "avalon.err.configureHost");
      roleDeck(g.capacity, a.options!);
      must(
        Number.isInteger(a.seconds) && a.seconds! >= 0 && a.seconds! <= 600,
        "avalon.err.seconds",
      );
      g.options = [...a.options!];
      g.discussionSeconds = a.seconds!;
      g.players.forEach((x) => (x.ready = false));
      return g;
    }
    must(a.type === "start" && host, "avalon.err.waitHost");
    must(
      g.players.length === g.capacity && g.players.every((x) => x.id === g.host || x.ready),
      "avalon.err.notReady",
    );
    g.players = shuffle(g.players, random);
    g.roles = shuffle(roleDeck(g.capacity, g.options), random);
    g.leader = randomIndex(g.capacity, random);
    g.phase = "reveal";
    return g;
  }
  must(g.phase !== "finished", "avalon.err.finished");
  if (g.phase === "reveal") {
    must(a.type === "ack", "avalon.err.ackFirst");
    if (!g.ack.includes(p)) g.ack.push(p);
    if (g.ack.length === g.capacity) newTeam(g, now);
    return g;
  }
  if (g.phase === "team") {
    must(p === g.leader && a.type === "propose", "avalon.err.waitLeader");
    must(
      Array.isArray(a.team) &&
        a.team.length === SIZES[g.capacity][g.quests.length] &&
        new Set(a.team).size === a.team.length &&
        a.team.every((i) => Number.isInteger(i) && i >= 0 && i < g.capacity),
      "avalon.err.team",
    );
    g.team = [...a.team].sort((x, y) => x - y);
    if (g.orderedDiscussion && !g.discussionBeforeTeam) {
      g.phase = "discussion";
      g.speech = { order: g.players.map((_, i) => (g.leader + i) % g.capacity), index: 0 };
      g.discussionStarted = now;
    } else g.phase = "vote";
    return g;
  }
  if (g.phase === "discussion" || g.phase === "team-discussion") {
    must(
      g.speech && a.type === "end-speech" && p === g.speech.order[g.speech.index],
      "avalon.err.speaker",
    );
    g.speech.index++;
    g.discussionStarted = now;
    if (g.speech.index === g.speech.order.length) {
      g.phase = g.phase === "team-discussion" ? "team" : "vote";
      delete g.speech;
    }
    return g;
  }
  if (g.phase === "vote") {
    must(a.type === "vote" && typeof a.choice === "boolean", "avalon.err.voteChoice");
    must(g.votes[p] === undefined, "avalon.err.voteSealed");
    g.votes[p] = a.choice;
    if (Object.keys(g.votes).length === g.capacity) {
      const votes = g.players.map((_, i) => g.votes[i]),
        approved = votes.filter(Boolean).length > g.capacity / 2;
      g.history.push({
        quest: g.quests.length,
        leader: g.leader,
        team: [...g.team],
        votes,
        approved,
      });
      g.votes = {};
      g.rejects = approved ? 0 : g.rejects + 1;
      if (g.rejects === 5) finish(g, "evil", "avalon.reason.fiveRejects");
      else g.phase = "vote-result";
    }
    return g;
  }
  if (g.phase === "vote-result") {
    must(p === g.leader && a.type === "continue", "avalon.err.waitContinue");
    if (g.history.at(-1)!.approved) g.phase = "quest";
    else {
      g.leader = (g.leader + 1) % g.capacity;
      newTeam(g, now);
    }
    return g;
  }
  if (g.phase === "quest") {
    must(
      a.type === "quest" && g.team.includes(p) && typeof a.choice === "boolean",
      "avalon.err.questMember",
    );
    must(g.cards[p] === undefined, "avalon.err.questSealed");
    must(a.choice || ROLES[g.roles[p]].evil, "avalon.err.goodSuccess");
    g.cards[p] = a.choice;
    if (Object.keys(g.cards).length === g.team.length) {
      const fails = Object.values(g.cards).filter((x) => !x).length,
        success = fails < threshold(g.capacity, g.quests.length);
      g.quests.push({ team: [...g.team], fails, success });
      g.cards = {};
      const wins = g.quests.filter((q) => q.success).length;
      if (g.quests.length - wins === 3) finish(g, "evil", "avalon.reason.threeFails");
      else if (wins === 3) g.phase = "assassinate";
      else g.phase = "quest-result";
    }
    return g;
  }
  if (g.phase === "quest-result") {
    must(p === g.leader && a.type === "continue", "avalon.err.waitContinue");
    g.leader = (g.leader + 1) % g.capacity;
    newTeam(g, now);
    return g;
  }
  if (g.phase === "assassinate") {
    must(a.type === "assassinate" && g.roles[p] === "assassin", "avalon.err.assassinOnly");
    must(
      Number.isInteger(a.target) && a.target! >= 0 && a.target! < g.capacity && a.target !== p,
      "avalon.err.otherPlayer",
    );
    g.target = a.target!;
    finish(
      g,
      g.roles[g.target] === "merlin" ? "evil" : "good",
      g.roles[g.target] === "merlin" ? "avalon.reason.merlinFound" : "avalon.reason.merlinSurvived",
    );
    return g;
  }
  throw messageError(avalon, "avalon.err.unknown");
}
export function project(g: Game, actor: string) {
  const self = g.players.findIndex((p) => p.id === actor);
  must(self >= 0, "avalon.err.noSeat");
  const role = g.roles[self] ?? null,
    known =
      role === "merlin"
        ? g.roles.flatMap((r, i) => (ROLES[r].evil && r !== "mordred" ? [i] : []))
        : role === "percival"
          ? g.roles.flatMap((r, i) => (r === "merlin" || r === "morgana" ? [i] : []))
          : role && ROLES[role].evil && role !== "oberon"
            ? g.roles.flatMap((r, i) => (ROLES[r].evil && r !== "oberon" && i !== self ? [i] : []))
            : [];
  return {
    code: g.code,
    capacity: g.capacity,
    host: g.host,
    players: g.players.map(({ id, name, ready }) => ({ id, name, ready })),
    options: g.options,
    orderedDiscussion: g.orderedDiscussion ?? false,
    discussionBeforeTeam: g.discussionBeforeTeam ?? false,
    phase: g.phase,
    speech: g.phase === "discussion" || g.phase === "team-discussion" ? (g.speech ?? null) : null,
    leader: g.leader,
    team: g.team,
    ack: g.ack,
    rejects: g.rejects,
    history: g.history,
    quests: g.quests,
    winner: g.winner,
    reason: g.reason,
    reasonKey: g.reasonKey ?? null,
    target: g.target,
    revision: g.revision,
    discussionSeconds: g.discussionSeconds,
    discussionStarted: g.discussionStarted,
    serverNow: Date.now(),
    self,
    role,
    known,
    submitted:
      g.phase === "vote"
        ? Object.keys(g.votes).map(Number)
        : g.phase === "quest"
          ? Object.keys(g.cards).map(Number)
          : [],
    ownChoice:
      g.phase === "vote"
        ? (g.votes[self] ?? null)
        : g.phase === "quest"
          ? (g.cards[self] ?? null)
          : null,
    assassin: g.phase === "assassinate" ? g.roles.indexOf("assassin") : null,
    revealed: g.phase === "finished" ? g.roles : null,
  };
}
export type View = ReturnType<typeof project>;
