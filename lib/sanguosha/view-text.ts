import { resolveRef, type Lang, type Ref } from "../i18n/core";
import { CARDS, ROLES } from "./catalog";
import { logText, SGS_BUNDLES } from "./messages";

type Logged = { events: string[]; eventRefs?: (Ref | null)[] };

/**
 * A stored log line as the Chinese table shows it: the log writes cards and
 * roles by id, and the table swaps in their Chinese names.
 */
export function shownText(text: string): string {
  return CARDS.reduce(
    (t, c) => t.replaceAll(c.id, c.name),
    ROLES.reduce((t, r) => t.replaceAll(r.id, r.name), text),
  );
}

/** A stored log line with the key it was made from, ready to show in the given language. */
export function eventText(lang: Lang, text: string, ref?: Ref | null): string {
  if (lang === "zh" || !ref) return shownText(text);
  // Lines from older saves or with changed wording show the stored Chinese.
  let same = false;
  try {
    same = logText(ref) === text;
  } catch {
    same = false;
  }
  return (same && resolveRef(SGS_BUNDLES, lang, ref)) || shownText(text);
}

/**
 * The table log in the given language, ready to show. Refs line up with the
 * end of the log, so older lines may have none. Chinese is exactly what the
 * table showed before, card and role names included.
 */
export function eventLines(g: Logged, lang: Lang): string[] {
  const all = g.eventRefs ?? [],
    refs = all.slice(Math.max(0, all.length - g.events.length)),
    offset = g.events.length - refs.length;
  return g.events.map((text, i) => eventText(lang, text, i >= offset ? refs[i - offset] : null));
}
