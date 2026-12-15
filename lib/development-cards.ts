import type { DevKind } from "./game";
import { translate, type Lang } from "./i18n/core";
import { isle } from "./isle/messages";
import { isleBook, type BookKey } from "./isle/book";

export type DevelopmentCardInfo = {
  name: string;
  english: string;
  count: number;
  index: number;
  color: string;
  effect: string;
  timing: string;
  steps: string[];
  example: string;
  note: string;
};

export const DEVELOPMENT_ORDER: DevKind[] = ["knight", "roads", "plenty", "monopoly", "vp"];

const META: Record<DevKind, { english: string; count: number; index: number; color: string }> = {
  knight: { english: "KNIGHT", count: 14, index: 0, color: "#92b6c2" },
  roads: { english: "ROAD BUILDING", count: 2, index: 1, color: "#cc9b6d" },
  plenty: { english: "YEAR OF PLENTY", count: 2, index: 2, color: "#c3c983" },
  monopoly: { english: "MONOPOLY", count: 2, index: 3, color: "#daa979" },
  vp: { english: "VICTORY POINT", count: 5, index: 4, color: "#e6c37b" },
};

/** A development card with its text in the given language. */
export function developmentCard(kind: DevKind, lang: Lang = "zh"): DevelopmentCardInfo {
  const text = (part: string) => translate(isleBook, lang, `isle.card.${kind}.${part}` as BookKey);
  return {
    ...META[kind],
    name: translate(isle, lang, `isle.dev.${kind}`),
    effect: text("effect"),
    timing: text("timing"),
    steps: [text("step1"), text("step2"), text("step3")],
    example: text("example"),
    note: text("note"),
  };
}

/** The cards with their Chinese text, as before; use developmentCard() for other languages. */
export const DEVELOPMENT_CARDS = Object.fromEntries(
  DEVELOPMENT_ORDER.map((kind) => [kind, developmentCard(kind)]),
) as Record<DevKind, DevelopmentCardInfo>;
