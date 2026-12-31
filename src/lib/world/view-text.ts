import { useMemo } from "react";
import { loggedText, lookup, type Lang, type Ref } from "../i18n/core";
import { useLang } from "../i18n/react";
import { cardTextKeys, worldCards } from "./card-text";
import { WORLD_BUNDLES } from "./messages";

type Logged = { log: string[]; logRefs?: (Ref | null)[] };

/** The log in the given language. Refs line up with the end of the log, so older lines may have none. */
export function logLines(g: Logged, lang: Lang): string[] {
  const refs = g.logRefs ?? [],
    offset = g.log.length - refs.length;
  return g.log.map((text, i) => {
    const ref = i >= offset ? refs[i - offset] : null;
    return ref ? loggedText(WORLD_BUNDLES, lang, { text, k: ref.k, p: ref.p }) : text;
  });
}

/** A stored Chinese text with the key it was made from, shown in the given language. */
export function storedText(lang: Lang, text: string, ref?: Ref | null): string {
  return ref ? loggedText(WORLD_BUNDLES, lang, { text, k: ref.k, p: ref.p }) : text;
}

/** Names that come from the shared card dictionary, in the current language. */
export function useWorldText() {
  const { lang } = useLang();
  return useMemo(() => {
    const card = (k: string) => lookup([worldCards], lang, k) ?? k;
    return {
      lang,
      log: (g: Logged) => logLines(g, lang),
      stored: (text: string, ref?: Ref | null) => storedText(lang, text, ref),
      space: (id: number) => card(`world.space.${id}`),
      group: (i: number) => card(`world.group.${i}`),
      token: (i: number) => card(`world.token.${i}`),
      cardTitle: (id: string, classic = false) => card(cardTextKeys(id, classic).title),
      cardBody: (id: string, classic = false) => card(cardTextKeys(id, classic).body),
      card,
    };
  }, [lang]);
}
