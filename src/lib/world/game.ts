// Unversioned saved rooms retain the original engine. New rooms opt into the jail rules.
export * from "./classic";
import * as classic from "./classic";
import { applyJail, projectJail, jailRent } from "./jail";
import { secureRandom } from "../random";
import type { Game, Action } from "./classic";
export { createJail, createBalanced } from "./jail";
export const apply = (
  g: Game,
  actor: string,
  a: Action,
  rng = g.j ? secureRandom : classic.random,
) => (g.j ? applyJail(g, actor, a, rng) : classic.apply(g, actor, a, rng));
export const project = (g: Game, id: string) => (g.j ? projectJail(g, id) : classic.project(g, id));
export const rent = (
  g: Pick<Game, "deeds" | "j">,
  tile: number,
  dice = 7,
  special: "rail" | "utility" | null = null,
) => (g.j?.version === 1 ? jailRent(g, tile, dice) : classic.rent(g, tile, dice, special));
