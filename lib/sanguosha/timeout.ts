// Conservative defaults applied when a player lets the room timer run out.
// This is not an AI: it only declines optional choices, takes the smallest
// forced choice and ends the play phase, so a stalled seat cannot block the table.
import { uniformIndex } from "../random";
import { applyAction, type Action, type Game } from "./engine";
import { sgsError } from "./messages";
import type { RandomIndex } from "./deck";

export const TURN_SECONDS = [0, 30, 60, 90] as const;
export type TurnSeconds = (typeof TURN_SECONDS)[number];

/** Seat whose input the game is waiting for. */
export function stalledActor(g: Game) {
  return g.pending?.actor ?? g.turn;
}

/** How long the current wait may last; the free play phase gets twice the response window. */
export function waitMs(g: Game, seconds: number) {
  return (g.pending || g.phase !== "play" ? 1 : 2) * seconds * 1000;
}

/** Candidate actions in order of preference. The engine validates each one. */
export function timeoutCandidates(g: Game, random: RandomIndex = uniformIndex): Action[] {
  const p = g.pending,
    actor = stalledActor(g),
    self = g.players.find((x) => x.id === actor)!;
  if (!p) {
    if (g.phase === "discard") {
      const extra = Math.max(0, self.hand.length - self.hp);
      return [{ type: "discard", cards: self.hand.slice(0, extra) }];
    }
    return [{ type: "end" }];
  }
  const out: Action[] = [{ type: "pass" }];
  switch (p.kind) {
    case "teamTurn":
      out.unshift(...p.choices.map((player) => ({ type: "team-turn" as const, player })));
      break;
    case "feiyang":
    case "gongku":
      // Optional mode powers never spend cards or pick a benefit on timeout.
      break;
    case "grace":
      out.unshift(...g.market.map((card) => ({ type: "take" as const, card })));
      break;
    case "guanxingArrange":
      out.unshift({ type: "arrange", top: [...p.cards], bottom: [] });
      break;
    case "yijiGive":
      out.unshift(...p.cards.map((card) => ({ type: "give" as const, card, target: actor })));
      break;
    case "fanjian": {
      const suits = ["spade", "heart", "club", "diamond"] as const;
      out.unshift({ type: "suit", suit: suits[random(4)] });
      break;
    }
    case "choose":
    case "iceDiscard": {
      const target = g.players.find((x) => x.id === p.target);
      if (target) {
        if (target.hand.length) out.push({ type: "choose", zone: "hand" });
        for (const card of Object.values(target.equipment))
          if (card) out.push({ type: "choose", zone: "equipment", card });
        for (const card of target.judging) out.push({ type: "choose", zone: "judging", card });
      }
      break;
    }
  }
  return out;
}

/** Apply the first candidate the engine accepts; throws if none fits. */
export function applyTimeout(g: Game, requestId: string, random: RandomIndex = uniformIndex) {
  const actor = stalledActor(g);
  for (const action of timeoutCandidates(g, random)) {
    try {
      return applyAction(g, actor, action, { revision: g.revision, requestId }, random);
    } catch {
      // Try the next, more specific default.
    }
  }
  throw sgsError("sgs.err.noAutoAction");
}
