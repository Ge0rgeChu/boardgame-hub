import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  detectLang,
  format,
  loggedText,
  MessageError,
  resolveRef,
  type Bundle,
  type Msg,
  type Ref,
  type RefParams,
} from "../src/lib/i18n/core";
import { isle } from "../src/lib/isle/messages";
import { isleUi } from "../src/lib/isle/ui";
import { isleBook } from "../src/lib/isle/book";
import { isleTutorial } from "../src/lib/isle/tutorial";
import { LangProvider } from "../src/lib/i18n/react";
import { common } from "../src/lib/i18n/common";
import { avalon } from "../src/lib/avalon/messages";
import { hall } from "../src/components/game-hall";
import { renderAvalon } from "./i18n/avalon-scenarios";
import { collectAvalonErrors } from "./i18n/avalon-errors";
import { renderCatan } from "./i18n/catan-scenarios";
import { summarize, traceCatan, type CatanTrace } from "./i18n/catan-trace";
import { renderWorld } from "./i18n/world-scenarios";
import { world, WORLD_BUNDLES } from "../src/lib/world/messages";
import { worldCards } from "../src/lib/world/card-text";
import { worldUi } from "../src/lib/world/ui";
import { worldBook } from "../src/lib/world/book";
import { worldTutorial } from "../src/lib/world/tutorial-text";
import { summarize as summarizeWorld, traceWorld, type WorldTrace } from "./i18n/world-trace";
import { renderSanguosha } from "./i18n/sanguosha-scenarios";
import { sgsNames } from "../src/lib/sanguosha/names";
import { logText, sgs, sgsError } from "../src/lib/sanguosha/messages";
import { eventLines, eventText, shownText } from "../src/lib/sanguosha/view-text";
import { createGame as createSgsGame } from "../src/lib/sanguosha/engine";
import { sgsPrompts } from "../src/lib/sanguosha/prompts";
import { GAME_MODES, modeLabel, modeText, teamLabel } from "../src/lib/sanguosha/mode-info";
import { describePublicCue } from "../src/lib/sanguosha/presentation-playback";
import { cardName } from "../src/lib/sanguosha/prompts";
import type { PublicCardCue } from "../src/lib/sanguosha/presentation";
import {
  summarize as summarizeSanguosha,
  traceSanguosha,
  type SgsTrace,
} from "./i18n/sanguosha-trace";

const BUNDLES: Record<string, Bundle> = {
  common,
  avalon,
  hall,
  isle,
  isleUi,
  isleBook,
  isleTutorial,
  world,
  worldUi,
  worldCards,
  worldBook,
  worldTutorial,
  sgsNames,
  sgs,
  sgsPrompts,
};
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

const TOGGLE = /<div class="lang-toggle"[^>]*>(?:<button[^>]*>[^<]*<\/button>)*<\/div>/g;

// The engine trace plays 33 seeded games; it is shared by the tests below.
let catanTrace: CatanTrace | undefined;
const catan = () => (catanTrace ??= traceCatan());

test("Catan rules, logs and timeouts keep their Chinese text", () => {
  assert.deepEqual(summarize(catan()), fixture("catan-zh-engine.json"));
});

test("Catan log lines rebuild their Chinese text from their key, and read in English", () => {
  const seen = new Set<string>();
  for (const [game, lines] of Object.entries(catan().logs))
    for (const line of lines) {
      const k = line.k as string | undefined,
        p = line.p as RefParams | undefined;
      assert.ok(k, `${game}: log line without a key: ${line.text}`);
      if (seen.has(line.text)) continue;
      seen.add(line.text);
      assert.equal(resolveRef([isle], "zh", { k, p }), line.text, `${game}: ${k}`);
      const en = loggedText([isle], "en", { text: line.text, k, p });
      assert.ok(!CJK.test(en), `${game}: English log line contains Chinese: ${en}`);
    }
  // A line whose stored text no longer matches its key falls back to the stored text.
  const stale = { text: "旧的文字", k: "isle.log.portPlaced", p: { name: "A" } };
  assert.equal(loggedText([isle], "en", stale), "旧的文字");
  assert.equal(loggedText([isle], "en", { text: "没有键的旧记录" }), "没有键的旧记录");
  assert.equal(
    loggedText([isle], "zh", { ...stale, text: "A 放置了一个港口。" }),
    "A 放置了一个港口。",
  );
});

test("Catan rule errors map to keys", () => {
  const texts = new Set(Object.values(catan().errors).flat());
  texts.delete("ok");
  for (const text of texts) {
    if (text.startsWith("stopped: ")) continue;
    const key = Object.keys(isle.zh).find((k) => isle.zh[k as keyof typeof isle.zh] === text);
    assert.ok(key?.startsWith("isle.err."), `no key for ${text}`);
  }
});

test("Catan API errors map to keys", () => {
  const api = fixture("catan-zh-api.json") as unknown as Record<string, { error: string | null }>;
  for (const [name, reply] of Object.entries(api)) {
    if (!reply.error) continue;
    const key =
      Object.keys(common.zh).find((k) => common.zh[k as keyof typeof common.zh] === reply.error) ??
      Object.keys(isle.zh).find((k) => isle.zh[k as keyof typeof isle.zh] === reply.error);
    assert.ok(key, `${name}: no key for ${reply.error}`);
  }
});

test("Catan screens in English contain no Chinese text", () => {
  const realNow = Date.now;
  Date.now = () => 1_700_000_000_000;
  try {
    const screens = renderCatan((n) => <LangProvider initial="en">{n}</LangProvider>, "en");
    // The toggle offers "中文" on purpose, and the test seats are named with single
    // Chinese characters standing alone; anything else is untranslated.
    const seat = new RegExp(`(?<!${CJK.source})[甲乙丙丁戊己](?!${CJK.source})`, "g");
    for (const [name, html] of Object.entries(screens)) {
      const text = html
        .replace(TOGGLE, "")
        .replace(/<[^>]+>/g, " ")
        .replace(seat, "");
      const hit = text.match(new RegExp(`.{0,40}${CJK.source}.{0,40}`));
      assert.equal(hit, null, `${name}: untranslated text near ${hit?.[0]}`);
    }
  } finally {
    Date.now = realNow;
  }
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
      // The language toggle is new on Catan's header; it shows only inside a language provider.
      const changed = Object.keys(before).filter(
        (k) => digest(screens[k].replace(TOGGLE, "")) !== before[k],
      );
      assert.deepEqual(changed, [], `${label}: Chinese output changed`);
    }
  } finally {
    Date.now = realNow;
  }
});

// The World Tour trace plays 24 seeded games across the three rule versions.
let worldTrace: WorldTrace | undefined;
const worldRun = () => (worldTrace ??= traceWorld());

test("World Tour rules, logs and events keep their Chinese text", () => {
  assert.deepEqual(summarizeWorld(worldRun()), fixture("world-zh-engine.json"));
});

test("World Tour log lines, events and payment reasons rebuild their Chinese from their key", () => {
  const seen = new Set<string>();
  for (const [game, texts] of Object.entries(worldRun().texts))
    for (const t of texts) {
      if (t.kind === "die") continue; // the die face is shown from its own key
      const isReason = ["debt", "queue", "prompt"].includes(t.kind as string);
      const ref = (isReason ? t.reasonRef : t) as { k?: string; p?: RefParams } | undefined;
      assert.ok(ref?.k, `${game}: ${t.kind} without a key: ${t.text}`);
      const id = `${ref.k} ${JSON.stringify(ref.p)}`;
      if (seen.has(id)) continue;
      seen.add(id);
      assert.equal(
        resolveRef(WORLD_BUNDLES, "zh", { k: ref.k, p: ref.p }),
        t.text,
        `${game}: ${ref.k}`,
      );
      const en = loggedText(WORLD_BUNDLES, "en", { text: t.text, k: ref.k, p: ref.p });
      assert.ok(!CJK.test(en), `${game}: English contains Chinese: ${en}`);
    }
});

test("World Tour rule errors map to keys", () => {
  const texts = new Set(Object.values(worldRun().errors).flat());
  texts.delete("ok");
  const zh = Object.entries(world.zh);
  for (const text of texts) {
    const key = zh.find(([, v]) => v === text)?.[0];
    assert.ok(key?.startsWith("world.err."), `no key for ${text}`);
  }
  // Messages the games above don't reach still have to keep their exact text.
  const all = JSON.parse(
    readFileSync("tests/i18n/fixtures/world-zh-errors.json", "utf-8"),
  ) as string[];
  const values = new Set([...Object.values(world.zh), ...Object.values(common.zh)]);
  for (const text of all) assert.ok(values.has(text), `no key keeps the text ${text}`);
});

test("World Tour API errors map to keys", () => {
  const api = fixture("world-zh-api.json") as unknown as Record<string, { error: string | null }>;
  for (const [name, reply] of Object.entries(api)) {
    if (!reply.error) continue;
    const key =
      Object.keys(common.zh).find((k) => common.zh[k as keyof typeof common.zh] === reply.error) ??
      Object.keys(world.zh).find((k) => world.zh[k as keyof typeof world.zh] === reply.error);
    assert.ok(key, `${name}: no key for ${reply.error}`);
  }
});

test("World Tour screens in English contain no Chinese text", () => {
  const realNow = Date.now;
  Date.now = () => 1_700_000_000_000;
  try {
    const screens = renderWorld((n) => <LangProvider initial="en">{n}</LangProvider>, "en");
    // The toggle offers "中文" on purpose, and the test seats are named with single
    // Chinese characters standing alone; anything else is untranslated.
    const seat = new RegExp(`(?<!${CJK.source})[甲乙丙丁戊己](?!${CJK.source})`, "g");
    for (const [name, html] of Object.entries(screens)) {
      const text = html
        .replace(TOGGLE, "")
        .replace(/<[^>]+>/g, " ")
        .replace(seat, "");
      const hit = text.match(new RegExp(`.{0,40}${CJK.source}.{0,40}`));
      assert.equal(hit, null, `${name}: untranslated text near ${hit?.[0]}`);
    }
  } finally {
    Date.now = realNow;
  }
});

test("World Tour screens render the same Chinese as before the i18n work", () => {
  const realNow = Date.now;
  Date.now = () => 1_700_000_000_000;
  try {
    const before = fixture("world-zh.json");
    for (const [label, wrap] of [
      ["no provider", (n: React.ReactNode) => <>{n}</>],
      ["zh provider", (n: React.ReactNode) => <LangProvider initial="zh">{n}</LangProvider>],
    ] as const) {
      const screens = renderWorld(wrap);
      assert.deepEqual(Object.keys(screens).sort(), Object.keys(before).sort());
      const changed = Object.keys(before).filter(
        (k) => digest(screens[k].replace(TOGGLE, "")) !== before[k],
      );
      assert.deepEqual(changed, [], `${label}: Chinese output changed`);
    }
  } finally {
    Date.now = realNow;
  }
});

// The Sanguosha trace plays 16 seeded games across the five modes.
let sgsTrace: SgsTrace | undefined;
const sgsRun = () => (sgsTrace ??= traceSanguosha(true));

test("Sanguosha logs, prompts and rule errors keep their Chinese text", () => {
  assert.deepEqual(summarizeSanguosha(sgsRun()), fixture("sanguosha-zh-engine.json"));
});

test("Sanguosha screens render the same Chinese as before the i18n work", () => {
  const realNow = Date.now;
  Date.now = () => 1_700_000_000_000;
  try {
    const before = fixture("sanguosha-zh.json");
    for (const [label, wrap] of [
      ["no provider", (n: React.ReactNode) => <>{n}</>],
      ["zh provider", (n: React.ReactNode) => <LangProvider initial="zh">{n}</LangProvider>],
    ] as const) {
      const screens = renderSanguosha(wrap);
      assert.deepEqual(Object.keys(screens).sort(), Object.keys(before).sort());
      const changed = Object.keys(before).filter(
        (k) => digest(screens[k].replace(TOGGLE, "")) !== before[k],
      );
      assert.deepEqual(changed, [], `${label}: Chinese output changed`);
    }
  } finally {
    Date.now = realNow;
  }
});

test("Sanguosha log lines rebuild their Chinese from their key, and read in English", () => {
  const seat = new RegExp(`(?<!${CJK.source})[甲乙丙丁戊己庚辛壬癸](?!${CJK.source})`, "g");
  const seen = new Set<string>();
  for (const [game, lines] of Object.entries(sgsRun().logs))
    for (const line of lines) {
      const k = line.k as string | undefined,
        p = line.p as RefParams | undefined;
      if (!k?.startsWith("sgs.log.")) assert.fail(`${game}: log line without a key: ${line.text}`);
      const id = `${k} ${JSON.stringify(p)}`;
      if (seen.has(id)) continue;
      seen.add(id);
      assert.equal(logText({ k, p }), line.text, `${game}: ${k}`);
      const en = eventText("en", line.text, { k, p });
      assert.notEqual(en, shownText(line.text), `${game}: ${k} was not translated`);
      const hit = en.replace(seat, "").match(new RegExp(`.{0,40}${CJK.source}.{0,40}`));
      assert.equal(hit, null, `${game}: English log line contains Chinese: ${en}`);
    }
  // Chinese reads exactly as the table showed it, card and role names swapped in.
  const g: { events: string[]; eventRefs: Ref[] } = {
    events: ["旧的记录", "甲使用slash。", "甲阵亡，身份为rebel。", "改过的文字"],
    eventRefs: [
      { k: "sgs.log.use", p: { name: "甲", card: { k: "sgs.card.slash", p: { id: "slash" } } } },
      {
        k: "sgs.log.defeatedRole",
        p: { name: "甲", role: { k: "sgs.role.rebel", p: { id: "rebel" } } },
      },
      { k: "sgs.log.draw", p: { name: "甲" } },
    ],
  };
  assert.deepEqual(eventLines(g, "zh"), [
    "旧的记录",
    "甲使用杀。",
    "甲阵亡，身份为反贼。",
    "改过的文字",
  ]);
  // Older lines have no key and stale lines no longer match theirs: both keep the Chinese.
  assert.deepEqual(eventLines(g, "en"), [
    "旧的记录",
    "甲 plays Strike.",
    "甲 is defeated. Role: Rebel.",
    "改过的文字",
  ]);
  assert.deepEqual(eventLines({ events: ["甲摸牌。"] }, "en"), ["甲摸牌。"]);
});

// The key whose Chinese text gives this message; {placeholders} match any value.
const sgsKeyFor = (text: string) =>
  [...Object.entries(sgs.zh), ...Object.entries(common.zh)].find(([, v]) =>
    new RegExp(`^${v.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{\w+\}/g, ".+")}$`).test(text),
  )?.[0];

test("Sanguosha rule and room errors map to keys", () => {
  const texts = new Set(Object.values(sgsRun().errors).flat());
  texts.delete("ok");
  for (const text of texts)
    assert.ok(/^(sgs\.(err|room)|api)\./.test(sgsKeyFor(text) ?? ""), `no key for ${text}`);
  // Messages the games above don't reach still have to keep their exact text.
  const all = JSON.parse(
    readFileSync("tests/i18n/fixtures/sanguosha-zh-errors.json", "utf-8"),
  ) as string[];
  const values = new Set([...Object.values(sgs.zh), ...Object.values(common.zh)]);
  for (const text of all) assert.ok(values.has(text), `no key keeps the text ${text}`);
  // Errors carry their key and params; the message stays the Chinese text.
  const e = (() => {
    try {
      createSgsGame([], true, () => 0);
    } catch (err) {
      return err;
    }
  })();
  assert.ok(e instanceof MessageError);
  assert.equal(e.key, "sgs.err.identityCount");
  assert.equal(e.message, "身份局支持 4–10 人");
  const ready = sgsError("sgs.room.needReady", { count: 3 });
  assert.equal(ready.message, "需要3人全部准备。");
  assert.equal(
    format(sgs.en["sgs.room.needReady"], ready.params),
    "All 3 players need to be ready.",
  );
});

test("Sanguosha API errors map to keys", () => {
  const api = fixture("sanguosha-zh-api.json") as unknown as Record<
    string,
    { error: string | null }
  >;
  for (const [name, reply] of Object.entries(api)) {
    if (!reply.error) continue;
    assert.ok(sgsKeyFor(reply.error), `${name}: no key for ${reply.error}`);
  }
});

test("Sanguosha screens in English contain no Chinese text", () => {
  const screens = renderSanguosha((n) => <LangProvider initial="en">{n}</LangProvider>, "en");
  // The toggle offers "中文" on purpose, and the test seats are named with single
  // Chinese characters standing alone; anything else is untranslated. Labels,
  // tooltips and alt text count too.
  const seat = new RegExp(`(?<!${CJK.source})[甲乙丙丁戊己庚辛壬癸](?!${CJK.source})`, "g");
  for (const [name, html] of Object.entries(screens)) {
    const text = html
      .replace(TOGGLE, "")
      .replace(
        /<[^>]+>/g,
        (tag) =>
          " " +
          [...tag.matchAll(/(?:aria-label|title|alt|placeholder)="([^"]*)"/g)]
            .map((m) => m[1])
            .join(" ") +
          " ",
      );
    const hit = text.replace(seat, "").match(new RegExp(`.{0,40}${CJK.source}.{0,40}`));
    assert.equal(hit, null, `${name}: untranslated text near ${hit?.[0]}`);
  }
});

test("Sanguosha table prompts in English contain no Chinese", () => {
  // The test seats are named with single Chinese characters standing alone;
  // anything else is untranslated.
  const seat = new RegExp(`(?<!${CJK.source})[甲乙丙丁戊己庚辛壬癸](?!${CJK.source})`, "g");
  const english = sgsRun().english!;
  assert.deepEqual(Object.keys(english).sort(), Object.keys(sgsRun().prompts).sort());
  for (const [game, lines] of Object.entries(english)) {
    assert.equal(lines.length, sgsRun().prompts[game].length, `${game}: prompt count differs`);
    for (const line of new Set(lines)) {
      const hit = line.replace(seat, "").match(new RegExp(`.{0,40}${CJK.source}.{0,40}`));
      assert.equal(hit, null, `${game}: untranslated text near ${hit?.[0]}`);
    }
  }
});

test("Sanguosha mode and team labels in English contain no Chinese", () => {
  for (const mode of GAME_MODES) {
    const texts = [...Object.values(modeText(mode, "en")), modeLabel(mode, 4, "en")];
    for (const team of [null, "warm", "cool"] as const)
      for (const leader of [false, true]) texts.push(teamLabel(mode, team, leader, "en"));
    for (const text of texts) assert.ok(!CJK.test(text), `${mode}: ${text}`);
  }
});

test("Sanguosha card cues in English contain no Chinese", () => {
  const name = (id: string) => ({ p0: "Ann", p1: "Bo", p2: "Cy" })[id] ?? id;
  for (const kind of ["equip", "respond", "play"])
    for (const card of ["peach", "nullification", "slash", "duel", "crossbow"])
      for (const targets of [[], ["p1"], ["p1", "p2"]]) {
        const cue = {
          kind,
          actor: "p0",
          card: { name: card },
          targets,
        } as unknown as PublicCardCue;
        const text = describePublicCue(cue, name, (id) => cardName(id, "en"), "en");
        assert.ok(!CJK.test(text), text);
      }
});
