"use client";
import { COOKIE_PATH } from "../base-path";
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";
import {
  LANG_COOKIE,
  LANG_STORAGE,
  MessageError,
  htmlLang,
  isLang,
  lookup,
  translate,
  type Bundle,
  type Lang,
  type Params,
} from "./core";
import { common } from "./common";

type LangState = { lang: Lang; setLang: (lang: Lang) => void; choosable: boolean };
// Without a provider (unit tests, older entry points) everything renders in Chinese, as before.
const LangContext = createContext<LangState>({ lang: "zh", setLang: () => {}, choosable: false });

function persist(lang: Lang) {
  try {
    localStorage.setItem(LANG_STORAGE, lang);
  } catch {}
  document.cookie = `${LANG_COOKIE}=${lang}; Path=${COOKIE_PATH}; Max-Age=31536000; SameSite=Lax`;
  document.documentElement.lang = htmlLang(lang);
}

// The saved choice lives in localStorage; other tabs report changes with "storage" events.
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
function readSaved(): Lang | null {
  try {
    const saved = localStorage.getItem(LANG_STORAGE);
    return isLang(saved) ? saved : null;
  } catch {
    return null;
  }
}

/** Holds the page language. `initial` comes from the server (the cookie, else English). */
export function LangProvider({ initial, children }: { initial: Lang; children: ReactNode }) {
  // The server snapshot is null, so hydration renders `initial` and then switches if needed.
  const saved = useSyncExternalStore(subscribe, readSaved, () => null),
    [chosen, setChosen] = useState<Lang | null>(null),
    lang = chosen ?? saved ?? initial;
  useEffect(() => {
    // Keeps the cookie and <html lang> in step with a choice saved in this browser.
    if (saved) persist(saved);
  }, [saved]);
  const setLang = useCallback((next: Lang) => {
    setChosen(next);
    persist(next);
    listeners.forEach((listener) => listener());
  }, []);
  const value = useMemo(() => ({ lang, setLang, choosable: true }), [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

/** Renders part of the page in one language, for games that are not translated yet. */
export function LangScope({ lang, children }: { lang: Lang; children: ReactNode }) {
  const parent = useContext(LangContext);
  const value = useMemo(() => ({ ...parent, lang, choosable: false }), [parent, lang]);
  return (
    <LangContext.Provider value={value}>
      <div lang={htmlLang(lang)} className="lang-scope">
        {children}
      </div>
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}

export function useT<K extends string>(b: Bundle<K>) {
  const { lang } = useLang();
  return useCallback((key: K, params?: Params) => translate(b, lang, key, params), [b, lang]);
}

/**
 * Turns an API reply or a thrown error into text in the current language.
 * Replies carry `code` and `params` when the server knows the message key;
 * older servers send only the Chinese `error`, which is shown as it is.
 * Pass a module-level array so the result stays stable between renders.
 */
export function useErrorText(bundles: readonly Bundle[]) {
  const { lang } = useLang();
  const all = useMemo(() => [...bundles, common as Bundle], [bundles]);
  return useCallback(
    (source: unknown, fallback?: string): string => {
      if (source instanceof MessageError)
        return lookup(all, lang, source.key, source.params) ?? source.message;
      if (source && typeof source === "object") {
        const { code, params, error } = source as {
          code?: unknown;
          params?: Params;
          error?: unknown;
        };
        if (typeof code === "string") {
          const text = lookup(all, lang, code, params);
          if (text) return text;
        }
        if (typeof error === "string" && error) return error;
      }
      if (source instanceof Error && source.message) return source.message;
      return fallback ?? "";
    },
    [all, lang],
  );
}

const RICH = /<(b|strong|em)>(.*?)<\/\1>/g;
/**
 * Renders <b>, <strong> and <em> tags inside a message as elements; everything
 * else stays plain text. Used for prose such as the rulebook, where a sentence
 * starts with a bold lead-in.
 */
export function rich(text: string): ReactNode {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(RICH)) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(createElement(m[1], { key: parts.length }, m[2]));
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.length === 1 ? parts[0] : parts;
}
