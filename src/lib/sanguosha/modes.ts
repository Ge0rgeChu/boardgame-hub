import { rolesFor, type Role } from "./deck";
import type { GeneralId } from "./skills";
import { sgsError } from "./messages";

export type GameMode = "identity" | "duel" | "landlord" | "two-v-two" | "three-v-three";
/** Older engines must reject new mode saves instead of applying identity victory/turn rules. */
export const MODE_RULESET = "classic-standard-modes-v6";
export type Team = "warm" | "cool";
export type EffectDirection = "clockwise" | "counterclockwise";
export interface EngineSetup {
  roles: Role[];
  mode?: GameMode;
  reserves?: Record<string, GeneralId[]>;
  first?: string;
  leaders?: Partial<Record<Team, string>>;
  teams?: Record<string, Team>;
  dualRenegade?: boolean;
  /** Trusted 3v3 preparation: deal hands before choosing which team starts. */
  deferStart?: boolean;
}
export interface ModeState {
  teams: Record<string, Team>;
  leaders?: Partial<Record<Team, string>>;
  reserves?: Record<string, GeneralId[]>;
  defeated?: Record<string, GeneralId[]>;
  incarnations?: Record<string, number>;
  acted?: string[];
  activeTeam?: Team;
  pair?: string[];
  firstDrawPending?: boolean;
  prepared?: boolean;
}
export function identityRoles(count: number, dualRenegade = false): Role[] {
  if (!dualRenegade) return rolesFor(count);
  if (count !== 6 && count !== 8) throw sgsError("sgs.err.dualRenegadeCount");
  return [
    "lord",
    ...Array<Role>(count === 6 ? 1 : 2).fill("loyalist"),
    ...Array<Role>(count === 6 ? 2 : 3).fill("rebel"),
    "renegade",
    "renegade",
  ];
}
