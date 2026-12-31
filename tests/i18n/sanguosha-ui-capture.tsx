// Writes the Sanguosha screen fixture:
//   node scripts/test/test-i18n.mjs tests/i18n/sanguosha-ui-capture.tsx <hashes.json> [full.json]
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { renderSanguosha } from "./sanguosha-scenarios";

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
const screens = renderSanguosha((n) => <>{n}</>);
const digest = (html: string) =>
  createHash("sha256").update(html.replaceAll("<!-- -->", "")).digest("hex").slice(0, 24);
writeFileSync(
  process.argv[2],
  JSON.stringify(
    Object.fromEntries(Object.entries(screens).map(([k, v]) => [k, digest(v)])),
    null,
    1,
  ) + "\n",
);
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(screens));
console.log(Object.keys(screens).length, "screens");
