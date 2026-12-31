// Lists Catan screens that still show Chinese in English mode, with the text around it:
//   node scripts/test/test-i18n.mjs tests/i18n/catan-en-check.tsx [screen-prefix ...]
// Used while translating; the test suite runs the same check on every screen.
import { LangProvider } from "../../src/lib/i18n/react";
import { renderCatan } from "./catan-scenarios";

const store: Record<string, string> = {};
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => void (store[k] = v),
  removeItem: (k: string) => void delete store[k],
  clear: () => {},
  key: () => null,
  length: 0,
};
Date.now = () => 1_700_000_000_000;
const prefixes = process.argv.slice(2);
const CJK = /[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]+/g;
const screens = renderCatan((n) => <LangProvider initial="en">{n}</LangProvider>, "en");
const found = new Map<string, string[]>();
for (const [name, html] of Object.entries(screens)) {
  if (prefixes.length && !prefixes.some((p) => name.startsWith(p))) continue;
  // The test seats in the lobby are named with single Chinese characters.
  let text = html.replace(/<[^>]+>/g, " ");
  if (name.startsWith("lobby/")) text = text.replace(/[甲乙丙丁戊己]/g, "");
  for (const m of text.matchAll(CJK)) {
    const near = text.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30).trim();
    const list = found.get(m[0]) ?? [];
    if (list.length < 3) list.push(`${name}: ${near.replace(/\s+/g, " ")}`);
    found.set(m[0], list);
  }
}
console.log(`${found.size} distinct Chinese runs`);
for (const [run, where] of [...found].sort((a, b) => a[1][0].localeCompare(b[1][0])))
  console.log(`- ${run}\n    ${where.join("\n    ")}`);
