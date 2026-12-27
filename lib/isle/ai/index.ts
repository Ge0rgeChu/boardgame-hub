import type { Action } from "../../game";
import { decideEasy } from "./easy";
import { decideHard } from "./hard";
import { decideMedium } from "./medium";
import type { AiContext, AiView } from "./types";

export { safeAction } from "./analysis";
export { BOT_LEVELS, isBotLevel, type AiContext, type AiView, type BotLevel } from "./types";

/**
 * The move an AI seat wants to make, or null when it has nothing to do. The answer
 * depends only on the seat's own projection, the level and the supplied randomness;
 * the caller still validates it through the rules engine like any human action.
 */
export function decideBotAction(view: AiView, ctx: AiContext): Action | null {
  if (ctx.level === "easy") return decideEasy(view, ctx);
  if (ctx.level === "medium") return decideMedium(view, ctx);
  return decideHard(view, ctx);
}
