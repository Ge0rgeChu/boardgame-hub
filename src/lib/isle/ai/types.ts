import type { GameView } from "../game";

export const BOT_LEVELS = ["easy", "medium", "hard"] as const;
export type BotLevel = (typeof BOT_LEVELS)[number];
export const isBotLevel = (value: unknown): value is BotLevel =>
  BOT_LEVELS.includes(value as BotLevel);

declare const seatView: unique symbol;
/**
 * Everything an AI seat may know: the projection a human in that seat receives.
 * The brand keeps the full server `Game` (other hands, development cards, deck
 * order) from being passed to a decision function by mistake. Only `botView`
 * in src/lib/isle/bots.ts creates one.
 */
export type AiView = GameView & { readonly [seatView]: true };

export type AiContext = {
  level: BotLevel;
  /** All AI randomness comes from here, so a fixed seed replays a decision. */
  random: () => number;
  /** This seat already proposed a player trade during the current turn. */
  offered?: boolean;
  /** The turn clock has run out: answer forced choices, then end the turn. */
  hurry?: boolean;
  /**
   * Self-play only: play the two-player variant without its optional moves (trade
   * tokens, trading in knights) and place neutral pieces at random. It measures what
   * those decisions are worth; no room ever sets it.
   */
  plain?: boolean;
};
