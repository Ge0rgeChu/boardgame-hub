import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { detectLang, format, MessageError, type Bundle, type Msg } from "../lib/i18n/core";
import { LangProvider } from "../lib/i18n/react";
import { common } from "../lib/i18n/common";
import { avalon } from "../lib/avalon/messages";
import { hall } from "../components/game-hall";
import { renderAvalon } from "./i18n/avalon-scenarios";
import { collectAvalonErrors } from "./i18n/avalon-errors";
import { renderCatan } from "./i18n/catan-scenarios";
import { summarize, traceCatan } from "./i18n/catan-trace";

const BUNDLES: Record<string, Bundle> = { common, avalon, hall };
const CJK = /[　-〿一-鿿＀-￯]/;
const placeholders = (text: string) => new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]));
const forms = (msg: Msg) => (typeof msg === "string" ? [msg] : [msg.one, msg.other]);
const fixture = (name: string) =>
  JSON.parse(readFileSync(`tests/i18n/fixtures/${name}`, "utf-8")) as Record<string, string>;
// React separates adjacent text nodes with <!-- --> in static markup; the visible text is what counts.
const digest = (html: string) =>
  createHash("sha256").update(html.replaceAll("<!-- -->", "")).digest("hex").slice(0, 24);

test("every key exists in both languages with the same placeholders", () => {
  for (const [name, b] of Object.entries(BUNDLES)) {
    assert.deepEqual(
      Object.keys(b.en).sort(),
      Object.keys(b.zh).sort(),
      `${name}: key sets differ`,
    );
    for (const key of Object.keys(b.zh)) {
      const zh = b.zh[key],
        en = b.en[key];
      assert.ok(zh.length > 0, `${name}.${key}: empty Chinese text`);
      for (const form of forms(en)) {
        assert.ok(form.length > 0, `${name}.${key}: empty English text`);
        assert.ok(!CJK.test(form), `${name}.${key}: English text contains Chinese: ${form}`);
      }
      const want = placeholders(zh),
        got = new Set(forms(en).flatMap((form) => [...placeholders(form)]));
      // A plural's singular form may spell out the count instead of using {count}.
      if (typeof en !== "string") want.add("count");
      assert.deepEqual([...got].sort(), [...want].sort(), `${name}.${key}: placeholders differ`);
    }
  }
});

test("plural forms and placeholders", () => {
  const missing = avalon.en["avalon.lobby.missing"];
  assert.equal(format(missing, { count: 1 }), "Waiting for 1 more player.");
  assert.equal(format(missing, { count: 3 }), "Waiting for 3 more players.");
  assert.equal(format(avalon.zh["avalon.lobby.missing"], { count: 3 }), "还差 3 位朋友。");
  assert.equal(format("{a} and {b}", { a: 1 }), "1 and {b}");
});

test("language detection: a saved choice wins, otherwise English", () => {
  assert.equal(detectLang("zh"), "zh");
  assert.equal(detectLang("en"), "en");
  assert.equal(detectLang(undefined), "en");
  assert.equal(detectLang(null), "en");
  assert.equal(detectLang("fr"), "en");
  assert.equal(detectLang("zh-CN"), "en");
});

test("Avalon engine errors keep their Chinese text and carry a key", () => {
  const before = fixture("avalon-zh-errors.json");
  assert.deepEqual(collectAvalonErrors(), before);
  for (const text of Object.values(before)) {
    const key = Object.keys(avalon.zh).find((k) => avalon.zh[k as keyof typeof avalon.zh] === text);
    assert.ok(key?.startsWith("avalon.err."), `no key for ${text}`);
  }
});

test("Avalon screens render the same Chinese as before the i18n work", () => {
  const realNow = Date.now;
  Date.now = () => 1_700_000_000_000;
  try {
    const before = fixture("avalon-zh.json");
    for (const [label, wrap] of [
      ["no provider", (n: React.ReactNode) => <>{n}</>],
      ["zh provider", (n: React.ReactNode) => <LangProvider initial="zh">{n}</LangProvider>],
    ] as const) {
      const screens = renderAvalon(wrap);
      assert.deepEqual(Object.keys(screens).sort(), Object.keys(before).sort());
      const changed = Object.keys(before).filter((k) => digest(screens[k]) !== before[k]);
      assert.deepEqual(changed, [], `${label}: Chinese output changed`);
    }
  } finally {
    Date.now = realNow;
  }
});

test("Avalon screens in English contain no Chinese text", () => {
  const realNow = Date.now;
  Date.now = () => 1_700_000_000_000;
  try {
    const screens = renderAvalon((n) => <LangProvider initial="en">{n}</LangProvider>);
    for (const [name, html] of Object.entries(screens)) {
      // The test seats are named with single Chinese characters; anything else is untranslated.
      const text = html.replace(/[甲乙丙丁戊己庚辛壬癸]/g, "");
      const hit = text.match(new RegExp(`.{0,40}${CJK.source}.{0,40}`));
      assert.equal(hit, null, `${name}: untranslated text near ${hit?.[0]}`);
    }
  } finally {
    Date.now = realNow;
  }
});

test("API error codes resolve in both languages", () => {
  const api = fixture("avalon-zh-api.json") as unknown as Record<
    string,
    { status: number; error: string; code: string | null }
  >;
  for (const [name, reply] of Object.entries(api)) {
    if (!reply.error) continue;
    const key =
      Object.keys(common.zh).find((k) => common.zh[k as keyof typeof common.zh] === reply.error) ??
      Object.keys(avalon.zh).find((k) => avalon.zh[k as keyof typeof avalon.zh] === reply.error);
    assert.ok(key, `${name}: no key for ${reply.error}`);
  }
  assert.ok(new MessageError("k", undefined, "文本") instanceof Error);
});

test("Catan rules, logs and timeouts keep their Chinese text", () => {
  assert.deepEqual(summarize(traceCatan()), fixture("catan-zh-engine.json"));
});

test("Catan screens render the same Chinese as before the i18n work", () => {
  const realNow = Date.now;
  Date.now = () => 1_700_000_000_000;
  try {
    const before = fixture("catan-zh.json");
    for (const [label, wrap] of [
      ["no provider", (n: React.ReactNode) => <>{n}</>],
      ["zh provider", (n: React.ReactNode) => <LangProvider initial="zh">{n}</LangProvider>],
    ] as const) {
      const screens = renderCatan(wrap);
      assert.deepEqual(Object.keys(screens).sort(), Object.keys(before).sort());
      const changed = Object.keys(before).filter((k) => digest(screens[k]) !== before[k]);
      assert.deepEqual(changed, [], `${label}: Chinese output changed`);
    }
  } finally {
    Date.now = realNow;
  }
});
