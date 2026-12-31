import { loggedText, lookup, type Lang, type Params, type RefParams } from "../i18n/core";
import { isle, type IsleKey } from "./messages";
import { isleUi, type IsleUiKey } from "./ui";

export type IsleTextKey = IsleKey | IsleUiKey;
const BUNDLES = [isleUi, isle];
const RESOURCES = ["wood", "brick", "wool", "grain", "ore"];

/** Catan text in one language: messages plus resource, terrain, card and log helpers. */
export function isleText(lang: Lang) {
  const t = (k: IsleTextKey, p?: Params) => lookup(BUNDLES, lang, k, p) ?? k;
  return {
    lang,
    t,
    res: (r: string) => t(`isle.res.${r}` as IsleTextKey),
    terrain: (x: string) =>
      t((RESOURCES.includes(x) ? `isle.res.${x}` : `isle.terrain.${x}`) as IsleTextKey),
    dev: (kind: string) => t(`isle.dev.${kind}` as IsleTextKey),
    log: (entry: { text: string; k?: string; p?: RefParams }) => loggedText(BUNDLES, lang, entry),
  };
}
export type IsleText = ReturnType<typeof isleText>;
