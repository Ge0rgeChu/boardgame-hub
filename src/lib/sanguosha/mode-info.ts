import { translate, type Lang } from "../i18n/core";
import type { GameMode, Team } from "./modes";
import { sgsPrompts, type SgsPromptKey } from "./prompts";

const PLAYERS: Record<GameMode, number[]> = {
  identity: [4, 5, 6, 7, 8, 9, 10],
  duel: [2],
  landlord: [3],
  "two-v-two": [4],
  "three-v-three": [6],
};
const key = (mode: GameMode, field: "name" | "edition" | "summary") =>
  `sgs.mode.${mode}.${field}` as SgsPromptKey;

/** A mode's name, edition and summary in the given language. */
export function modeText(mode: GameMode, lang: Lang = "zh") {
  return {
    name: translate(sgsPrompts, lang, key(mode, "name")),
    edition: translate(sgsPrompts, lang, key(mode, "edition")),
    summary: translate(sgsPrompts, lang, key(mode, "summary")),
  };
}

/** The Chinese text of each mode; modeText gives it in other languages. */
export const MODE_INFO: Record<
  GameMode,
  { name: string; players: number[]; edition: string; summary: string }
> = Object.fromEntries(
  (Object.keys(PLAYERS) as GameMode[]).map((mode) => [
    mode,
    { ...modeText(mode), players: PLAYERS[mode] },
  ]),
) as Record<GameMode, { name: string; players: number[]; edition: string; summary: string }>;
export const GAME_MODES = Object.keys(MODE_INFO) as GameMode[];
export function modeLabel(mode: GameMode, count: number, lang: Lang = "zh") {
  return translate(sgsPrompts, lang, "sgs.mode.label", { name: modeText(mode, lang).name, count });
}
export function teamLabel(mode: GameMode, team: Team | null, leader = false, lang: Lang = "zh") {
  const t = (k: SgsPromptKey) => translate(sgsPrompts, lang, k);
  if (!team) return t("sgs.mode.team.unset");
  if (mode === "landlord")
    return t(team === "warm" ? "sgs.mode.team.landlord" : "sgs.mode.team.farmers");
  if (mode === "duel")
    return t(team === "warm" ? "sgs.mode.team.firstPicker" : "sgs.mode.team.secondPicker");
  if (mode === "three-v-three")
    return t(`sgs.mode.team.${team}${leader ? "Leader" : "Vanguard"}` as SgsPromptKey);
  return t(`sgs.mode.team.${team}` as SgsPromptKey);
}
