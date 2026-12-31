import { projectGame, secureRandom, type Action, type Game } from "../game";
import { rollPresentationMs } from "../harvest-motion";
import { advanceExpiredGame, applyTimedAction } from "../turn-clock";
import { decideBotAction, safeAction, type AiView } from "./ai";

/** How long an AI waits before its next visible move, in milliseconds. */
export const BOT_DELAY = {
  /** Between two moves of the same turn. */
  step: 900,
  /** First move after the turn or setup step passes to an AI. */
  turn: 1300,
  /** Answering someone's trade offer. */
  respond: 1500,
  discard: 1200,
  /** Added to the dice and harvest animation, which is capped at `rollCap`. */
  afterRoll: 400,
  rollCap: 12000,
  /** How long an AI leaves its own offer open for people to answer. */
  offerWait: 9000,
};

/**
 * The only door between the server state and an AI: the same projection a person
 * in that seat would be sent. Nothing else about `g` reaches a decision function.
 */
export const botView = (g: Game, playerId: string): AiView => projectGame(g, playerId) as AiView;

export const hasBots = (g: Pick<Game, "players">) => g.players.some((p) => p.bot);

const TURN_PHASES = [
  "setup-settlement",
  "setup-road",
  "roll",
  "main",
  "robber",
  "steal",
  "free-roads",
  // Two-player variant: the forced steps of the seat whose turn it is.
  "neutral-build",
  "forced-return",
];
const recipients = (g: Game, o: Game["offers"][number]) =>
  g.players
    .map((_, i) => i)
    .filter(
      (i) =>
        i !== o.from &&
        (o.to === null || o.to === i) &&
        (o.from === g.current || i === g.current) &&
        !o.rejected?.includes(i),
    );

/**
 * The AI seat that owes the table a move, if any: a 7 discard, an answer to a trade
 * offer, or its own turn. `wait` is set while it leaves an offer open for people.
 */
export function pendingBot(g: Game): { seat: number; wait?: number } | null {
  if (!hasBots(g) || g.phase === "lobby" || g.phase === "finished") return null;
  const bot = (seat: number) => !!g.players[seat]?.bot;
  if (g.phase === "discard") {
    const seat = Object.keys(g.pendingDiscards).map(Number).find(bot);
    return seat === undefined ? null : { seat };
  }
  if (g.phase === "main")
    for (const o of g.offers) {
      const seat = recipients(g, o).find(bot);
      if (seat !== undefined) return { seat };
    }
  if (!bot(g.current) || !TURN_PHASES.includes(g.phase)) return null;
  const own = g.phase === "main" && g.offers.find((o) => o.from === g.current);
  // Any AI recipient was handled above, so whoever has not answered is a person.
  if (own && recipients(g, own).length) return { seat: g.current, wait: g.ai?.offerUntil ?? 0 };
  return { seat: g.current };
}

/** Record when the next AI move is due. Call after every change to a room with AI seats. */
export function scheduleBots(before: Game, next: Game, now: number, action?: Action): Game {
  if (next === before || !hasBots(next)) return next;
  const pending = pendingBot(next),
    memo =
      next.ai && next.ai.turn === next.turn
        ? {
            seat: next.ai.seat,
            turn: next.ai.turn,
            offers: next.ai.offers,
            offerUntil: next.ai.offerUntil,
          }
        : {};
  if (!pending) {
    if (next.ai) next.ai = { ...memo, at: 0 };
    return next;
  }
  let delay = BOT_DELAY.step;
  if (action?.type === "roll") {
    const event = next.events?.findLast((e) => e.type === "roll");
    delay =
      Math.min(BOT_DELAY.rollCap, rollPresentationMs(event?.type === "roll" ? event.harvest : [])) +
      BOT_DELAY.afterRoll;
  } else if (next.phase === "discard") delay = BOT_DELAY.discard;
  else if (pending.seat !== next.current || next.offers.some((o) => o.from !== pending.seat))
    delay = BOT_DELAY.respond;
  else if (before.current !== next.current || before.phase === "lobby") delay = BOT_DELAY.turn;
  next.ai = { ...memo, at: now + delay };
  return next;
}

export type BotOptions = {
  /** Dice, steals and card draws; the cryptographic source unless a test seeds it. */
  random?: () => number;
  /** The AI's own choices. */
  aiRandom?: () => number;
  /** Self-play only: extra decision context for a seat, used to compare variants. */
  context?: (seat: number) => { plain?: boolean };
  /** Called when the rules engine refused an AI's move and the safe default was used. */
  onIllegal?: (info: { level: string; phase: string; action: string; error: string }) => void;
};

function botStep(
  g: Game,
  seat: number,
  now: number,
  hurry: boolean,
  opts: BotOptions,
): Game | null {
  const player = g.players[seat],
    random = opts.random ?? secureRandom,
    aiRandom = opts.aiRandom ?? random,
    view = botView(g, player.id),
    offered = g.ai?.turn === g.turn && g.ai.seat === seat && (g.ai.offers ?? 0) > 0;
  let action: Action | null = null,
    next: Game | undefined,
    error = "no move";
  try {
    action = decideBotAction(view, {
      level: player.bot!,
      random: aiRandom,
      hurry,
      offered,
      ...opts.context?.(seat),
    });
    if (action) next = applyTimedAction(g, player.id, action, now, random);
  } catch (e) {
    error = e instanceof Error ? e.message : "unknown";
  }
  if (!next) {
    const info = { level: player.bot!, phase: g.phase, action: action?.type ?? "none", error };
    if (opts.onIllegal) opts.onIllegal(info);
    else console.error("AI move refused", info.level, info.phase, info.action);
    // If even the safe default fails, give up on this step rather than fail the read.
    try {
      action = safeAction(view, aiRandom);
      if (!action) return null;
      next = applyTimedAction(g, player.id, action, now, random);
    } catch {
      return null;
    }
  }
  if (action!.type === "offer") {
    const offer = next.offers.find((o) => o.from === seat),
      people = !!offer && recipients(next, offer).some((i) => !next!.players[i].bot);
    next.ai = {
      at: 0,
      seat,
      turn: next.turn,
      offers: (offered ? (g.ai?.offers ?? 0) : 0) + 1,
      offerUntil: people ? now + BOT_DELAY.offerWait : 0,
    };
  }
  return scheduleBots(g, next, now, action!);
}

/**
 * Advance a room by at most one step for the request that is reading it: an AI
 * move when one is due, otherwise the existing turn-clock expiry. Returns the same
 * object when nothing changed. The caller commits the result with the revision
 * compare-and-swap, so concurrent readers can never apply the same AI move twice.
 */
export function advanceRoom(g: Game, now = Date.now(), opts: BotOptions = {}): Game {
  const pending = pendingBot(g);
  if (!pending) return expireRoom(g, now, opts.random);
  const expired = !!g.turnSeconds && !!g.clock && now >= g.clock.deadline;
  // Past the deadline the AI moves at once and wraps up, instead of a random timeout move.
  if (!expired && now < Math.max(g.ai?.at ?? 0, pending.wait ?? 0)) return g;
  // An AI that cannot move at all falls back to the turn clock, as an absent person would.
  return (
    botStep(g, pending.seat, now, expired, opts) ??
    scheduleBots(g, advanceExpiredGame(g, now, opts.random ?? secureRandom), now)
  );
}

/** Turn-clock expiry that leaves a pending AI to make its own move. */
export function expireRoom(g: Game, now = Date.now(), random = secureRandom): Game {
  if (pendingBot(g)) return g;
  return scheduleBots(g, advanceExpiredGame(g, now, random), now);
}

/** A person's action, followed by scheduling whichever AI has to move next. */
export function applyRoomAction(
  g: Game,
  actor: string,
  action: Action,
  now = Date.now(),
  random = secureRandom,
): Game {
  return scheduleBots(g, applyTimedAction(g, actor, action, now, random), now, action);
}
