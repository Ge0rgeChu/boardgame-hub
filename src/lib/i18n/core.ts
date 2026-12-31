/**
 * Minimal i18n: one typed dictionary per language and area, plus helpers that
 * run on the server, in the engines and in the browser.
 *
 * - Chinese (zh) strings are the original copy, unchanged.
 * - English (en) entries may be plural pairs, chosen by params.count.
 * - Placeholders are written {name}.
 */
export type Lang = "en" | "zh";
export const LANGS: readonly Lang[] = ["en", "zh"];
export const LANG_COOKIE = "lang";
export const LANG_STORAGE = "lang";
export type Plural = { one: string; other: string };
export type Msg = string | Plural;
export type Params = Record<string, string | number>;
export type Bundle<K extends string = string> = {
  zh: Readonly<Record<K, string>>;
  en: Readonly<Record<K, Msg>>;
};

/** Pairs a Chinese dictionary with its English one; the type requires the same keys. */
export function bundle<const Z extends Record<string, string>>(
  zh: Z,
  en: { readonly [K in keyof Z]: Msg },
): Bundle<Extract<keyof Z, string>> {
  return { zh, en } as Bundle<Extract<keyof Z, string>>;
}

export function format(msg: Msg, params: Params = {}): string {
  const text = typeof msg === "string" ? msg : Number(params.count) === 1 ? msg.one : msg.other;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  );
}

export function translate<K extends string>(
  b: Bundle<K>,
  lang: Lang,
  key: K,
  params?: Params,
): string {
  return format(b[lang][key] ?? b.zh[key], params);
}

/** Translates a key that may belong to any of the given bundles. */
export function lookup(
  bundles: readonly Bundle[],
  lang: Lang,
  key: string,
  params?: Params,
): string | undefined {
  for (const b of bundles) if (key in b.zh) return translate(b, lang, key, params);
  return undefined;
}

/**
 * An error that carries a message key. Its message is the Chinese text, so
 * anything that only reads .message (older clients, logs) sees what it did before.
 */
export class MessageError extends Error {
  constructor(
    readonly key: string,
    readonly params: Params | undefined,
    message: string,
  ) {
    super(message);
    this.name = "MessageError";
  }
}

export function messageError<K extends string>(b: Bundle<K>, key: K, params?: Params) {
  return new MessageError(key, params, translate(b, "zh", key, params));
}

/**
 * A stored message: a key plus params. A param may be another reference (a card
 * or resource name) or a list of values, so the whole text can be rebuilt in
 * either language.
 */
export type RefValue = string | number | Ref | readonly (string | Ref)[];
export type RefParams = Record<string, RefValue>;
export type Ref = { k: string; p?: RefParams };

/** Builds the text for a reference, or undefined when a key is unknown. */
export function resolveRef(bundles: readonly Bundle[], lang: Lang, ref: Ref): string | undefined {
  const params: Params = {};
  const one = (v: string | number | Ref) =>
    typeof v === "object" ? resolveRef(bundles, lang, v) : v;
  for (const [name, value] of Object.entries(ref.p ?? {})) {
    if (Array.isArray(value)) {
      const parts = value.map(one);
      if (parts.some((x) => x === undefined)) return undefined;
      params[name] = parts.join(lang === "zh" ? "、" : ", ");
    } else {
      const text = one(value as string | number | Ref);
      if (text === undefined) return undefined;
      params[name] = text;
    }
  }
  return lookup(bundles, lang, ref.k, params);
}

/**
 * Logged lines keep their original Chinese text and carry the key they were
 * made from. A line is shown translated only when that key still produces the
 * stored Chinese; otherwise (older lines, changed wording) the stored text is shown.
 */
export function loggedText(
  bundles: readonly Bundle[],
  lang: Lang,
  entry: { text: string; k?: string; p?: RefParams },
): string {
  if (lang === "zh" || !entry.k) return entry.text;
  const ref = { k: entry.k, p: entry.p };
  if (resolveRef(bundles, "zh", ref) !== entry.text) return entry.text;
  return resolveRef(bundles, lang, ref) ?? entry.text;
}

export function isLang(value: unknown): value is Lang {
  return value === "en" || value === "zh";
}

/** A saved choice (the `lang` cookie) wins; everyone else starts in English. */
export function detectLang(saved: string | null | undefined): Lang {
  return isLang(saved) ? saved : "en";
}

export const htmlLang = (lang: Lang) => (lang === "zh" ? "zh-CN" : "en");
