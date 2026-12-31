// UI audit: opens every kind of screen of the hub and the four games in a real browser, at desktop
// and iPad sizes and in both languages, and records what the controls and text actually measure.
// It reads and photographs only; it never changes the site. Local servers only.
//
//   UI_AUDIT_PLAYWRIGHT=<folder of playwright-core> ISLE_TEST_ORIGIN=http://localhost:4335 \
//     node scripts/test/ui-audit.mjs [--games=isle,world] [--variants=zh-1440,en-768] [--scenes=entry,lobby]
//
// Output: output/ui-audit/<run>/data.json and one PNG per screen. Turn the data into tables with
// scripts/test/ui-audit-report.mjs. Room states come from tests/ui-audit/<game>.ts.
import { build } from "esbuild";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const origin = process.env.ISLE_TEST_ORIGIN || "http://localhost:4335";
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) throw Error("Local origins only");
const flag = (name, all) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3).split(",") : all;
};
const GAMES = flag("games", ["hub", "avalon", "world", "isle", "sanguosha"]);
// The sizes the site is designed for: two monitors and an iPad both ways round. 390 (a phone)
// can still be asked for by name; phones only have to keep working, not look their best.
const VARIANTS = flag("variants", ["zh-1440", "en-1440", "zh-1920", "en-1920", "zh-1024", "en-1024", "zh-768", "en-768"]);
const SCENES = flag("scenes", null);
const HEIGHT = { 1440: 900, 1920: 1080, 1024: 768, 768: 1024, 390: 844 };

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require(process.env.UI_AUDIT_PLAYWRIGHT || "playwright-core"));
} catch {
  throw Error("Set UI_AUDIT_PLAYWRIGHT to a folder that contains playwright-core.");
}

// ---- Room states -------------------------------------------------------------------------
const roomGames = GAMES.filter((g) => g !== "hub");
const statesFile = path.resolve(".sites-runtime/ui-audit-states.mjs");
await build({
  stdin: {
    contents: roomGames.map((g) => `export { prepare as ${g} } from "./tests/ui-audit/${g}";`).join("\n"),
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: statesFile,
  logLevel: "error",
});
const drivers = await import(pathToFileURL(statesFile).href);
const states = {};
for (const g of roomGames) {
  states[g] = await drivers[g](origin);
  console.log(`states ready: ${g}`);
}

// ---- Screens -----------------------------------------------------------------------------
const ENTRY = { hub: "/", avalon: "/?game=avalon", world: "/?game=world", isle: "/?game=isle", sanguosha: "/sanguosha" };
const roomUrl = (game, code) => (game === "sanguosha" ? `/sanguosha?room=${code}` : `/?game=${game}&room=${code}`);
const RULES = /^(玩法手册|规则速查|Rules|How to play|Quick rules)$/;
const JOIN = /^(加入房间|Join room)$/;
const TUTORIAL = { avalon: ".av-learn", world: ".world-learn", isle: ".tutorial-link", sanguosha: "a.sg-learn" };
// A well-formed code that no room has, so the join request reaches the server and is refused.
const MISSING = { avalon: "A22222222", world: "W22222222", isle: "22222222", sanguosha: "S22222222" };
const settle = async (page, ms = 900) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(ms);
};
const dialog = (page) => page.locator("[role=dialog]").first();

/** Every screen of one game: an id, the page to open, who is looking, and the clicks to get there. */
function scenes(game) {
  if (game === "hub") return [{ id: "entry", url: ENTRY.hub }];
  const s = states[game];
  const inline = game === "sanguosha"; // its create and join forms sit on the entry page
  const list = [
    { id: "entry", url: ENTRY[game] },
    {
      id: "create",
      url: ENTRY[game],
      note: inline ? "The create form is part of the entry page." : "",
      steps: async (page) => {
        if (!inline) await page.locator("button.primary").first().click();
        if (!inline) await dialog(page).waitFor();
      },
    },
    {
      id: "join",
      url: ENTRY[game],
      note: inline ? "The join form is part of the entry page." : "",
      steps: async (page) => {
        if (!inline) await page.locator("button.secondary").first().click();
        if (!inline) await dialog(page).waitFor();
      },
    },
    {
      id: "error",
      url: ENTRY[game],
      note: "Joining with a room code that does not exist.",
      steps: async (page) => {
        if (inline) {
          await page.locator("input").nth(0).fill("Ada");
          await page.locator("input").nth(1).fill(MISSING[game]);
          await page.getByRole("button", { name: JOIN }).click();
        } else {
          await page.locator("button.secondary").first().click();
          await dialog(page).waitFor();
          await dialog(page).locator("input").nth(0).fill("Ada");
          await dialog(page).locator("input").nth(1).fill(MISSING[game]);
          await dialog(page).locator("button.primary").click();
        }
        await page.waitForTimeout(1200);
      },
    },
    {
      id: "manual",
      url: ENTRY[game],
      steps: async (page) => {
        await page.getByRole("button", { name: RULES }).first().click();
        await page.waitForTimeout(600);
      },
    },
    {
      id: "tutorial",
      url: ENTRY[game],
      note: game === "sanguosha" ? "Sanguosha has no tutorial; this is its card gallery." : "",
      steps: async (page) => {
        await page.locator(TUTORIAL[game]).first().click();
        await page.waitForLoadState("load");
        await page.waitForTimeout(1500);
      },
    },
  ];
  // The other three games reopen a seat from the room link. Sanguosha shows its entry page and
  // offers a "resume" button for the room this browser last sat in, so the audit clicks that.
  const reopen = async (page, code) => {
    if (game !== "sanguosha") return;
    await page.evaluate((room) => {
      localStorage.setItem("sgs-room", room);
      localStorage.setItem("sgs-name", "Ada");
    }, code);
    await page.reload({ waitUntil: "load" });
    await page.locator("button.sg-wide:not(.sg-primary)").click();
    await page.waitForTimeout(1500);
  };
  const forget = async (page) => page.evaluate(() => localStorage.removeItem("sgs-room")).catch(() => {});
  for (const id of ["lobby", "myTurn", "waiting", "forced", "result"])
    list.push({
      id,
      url: roomUrl(game, s[id].code),
      cookie: s[id].cookie,
      note: s.notes[id],
      steps: (page) => reopen(page, s[id].code),
      after: forget,
    });
  list.push({
    id: "offline",
    url: roomUrl(game, s.myTurn.code),
    cookie: s.myTurn.cookie,
    note: "The turn screen three seconds after the browser goes offline.",
    steps: async (page) => {
      await reopen(page, s.myTurn.code);
      await page.context().setOffline(true);
      await page.waitForTimeout(3000);
    },
    after: async (page) => {
      await page.context().setOffline(false);
      await forget(page);
    },
  });
  return list;
}

// ---- What gets measured (runs inside the page) -------------------------------------------
function measure() {
  const px = (v) => Math.round(parseFloat(v) * 10) / 10 || 0;
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0) return false;
      if (e.getAttribute("aria-hidden") === "true") return false;
    }
    return true;
  };
  const rgba = (c) => (c.match(/[\d.]+/g) || []).map(Number);
  const hex = (c) => {
    const [r, g, b, a = 1] = rgba(c);
    if (a === 0) return "transparent";
    return "#" + [r, g, b].map((n) => Math.round(n).toString(16).padStart(2, "0")).join("") + (a < 1 ? `/${Math.round(a * 100)}` : "");
  };
  // The first opaque background behind an element; null when a picture or gradient is in the way.
  const backdrop = (el) => {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.backgroundImage !== "none") return null;
      const c = rgba(s.backgroundColor);
      if (c.length && (c[3] ?? 1) >= 0.95) return c;
      if (c.length && (c[3] ?? 1) > 0.05) return null;
    }
    return [255, 255, 255, 1];
  };
  const lum = ([r, g, b]) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const contrast = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
  const label = (el) =>
    (el.getAttribute("aria-label") || el.innerText || el.value || el.placeholder || "").replace(/\s+/g, " ").trim().slice(0, 48);
  const kindOf = (el, s, r) => {
    const tag = el.tagName.toLowerCase(),
      role = el.getAttribute("role") || "",
      cls = typeof el.className === "string" ? el.className : "",
      name = label(el);
    const group = el.closest("[role=group][aria-label]");
    if (group && /语言|language/i.test(group.getAttribute("aria-label")) && tag === "button") return "language";
    if (role === "switch" && /音效|sound/i.test(name)) return "sound";
    if (/(^|\s)game-brand(\s|$)/.test(cls)) return "brand";
    if (/^(关闭|close)/i.test(name) && el.closest("[role=dialog]")) return "dialogClose";
    if (tag === "select" || role === "combobox") return "select";
    if (tag === "textarea" || (tag === "input" && !/^(radio|checkbox|range|hidden|button|submit)$/.test(el.type))) return "input";
    if (/^(radio|checkbox|switch)$/.test(role) || (tag === "input" && /^(radio|checkbox)$/.test(el.type))) return "toggle";
    if (role === "tab") return "tab";
    if (!(el instanceof HTMLElement)) return "graphic";
    if (!el.closest("[role=dialog]") && r.top < 80 && r.height <= 60) return "topBar";
    if (/(^|\s)(primary|sg-primary)(\s|$)/.test(cls)) return "primary";
    if (/(^|\s)(secondary|sg-secondary)(\s|$)/.test(cls)) return "secondary";
    return tag === "a" ? "link" : "button";
  };

  const controls = [];
  const interactive =
    "button, a[href], input, select, textarea, summary, [role=button], [role=tab], [role=switch], [role=radio], [role=checkbox], [role=combobox]";
  for (const el of document.querySelectorAll(interactive)) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect(),
      s = getComputedStyle(el);
    controls.push({
      kind: kindOf(el, s, r),
      tag: el.tagName.toLowerCase(),
      role: el.getAttribute("role") || "",
      cls: (typeof el.className === "string" ? el.className : "").slice(0, 80),
      name: label(el),
      disabled: !!el.disabled || el.getAttribute("aria-disabled") === "true",
      inDialog: !!el.closest("[role=dialog]"),
      x: Math.round(r.left),
      y: Math.round(r.top),
      w: Math.round(r.width),
      h: Math.round(r.height),
      font: px(s.fontSize),
      weight: +s.fontWeight,
      family: s.fontFamily.split(",")[0].replace(/["']/g, "").trim(),
      radius: px(s.borderTopLeftRadius),
      padding: [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(px).join(" "),
      color: hex(s.color),
      fill: hex(s.backgroundColor),
      border: px(s.borderTopWidth) ? `${px(s.borderTopWidth)} ${hex(s.borderTopColor)}` : "",
    });
  }

  // Text: every element that directly holds text, weighted by how many characters it shows.
  const count = (map, key, n = 1) => (map[key] = (map[key] || 0) + n);
  const fontSizes = {},
    weights = {},
    families = {},
    textColors = {},
    lowContrast = [];
  let textElements = 0;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.nodeValue.trim(),
      el = n.parentElement;
    if (!text || !el || seen.has(el) || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName) || !visible(el)) continue;
    seen.add(el);
    textElements++;
    const s = getComputedStyle(el),
      size = px(s.fontSize);
    count(fontSizes, size, text.length);
    count(weights, s.fontWeight, text.length);
    count(families, s.fontFamily.split(",")[0].replace(/["']/g, "").trim(), text.length);
    count(textColors, hex(s.color), text.length);
    const back = backdrop(el),
      fore = rgba(s.color);
    if (back && (fore[3] ?? 1) >= 0.95) {
      const ratio = contrast(fore, back),
        large = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700);
      if (ratio < (large ? 3 : 4.5))
        lowContrast.push({ text: text.slice(0, 30), ratio: Math.round(ratio * 100) / 100, font: size, color: hex(s.color), on: hex(`rgb(${back.slice(0, 3)})`) });
    }
  }

  // Shapes: corner radii and shadows on anything that draws a box.
  const radii = {},
    shadows = {};
  for (const el of document.body.querySelectorAll("*")) {
    if (!(el instanceof HTMLElement)) continue;
    const s = getComputedStyle(el);
    const boxed = s.backgroundColor !== "rgba(0, 0, 0, 0)" || px(s.borderTopWidth) > 0 || s.boxShadow !== "none";
    if (!boxed || !visible(el)) continue;
    const radius = px(s.borderTopLeftRadius);
    if (radius) count(radii, radius >= 100 || s.borderTopLeftRadius.includes("%") ? "pill" : radius);
    if (s.boxShadow !== "none") count(shadows, s.boxShadow.replace(/\s+/g, " ").slice(0, 90));
  }

  const dialogs = [...document.querySelectorAll("[role=dialog]")].filter(visible).map((el) => {
    const r = el.getBoundingClientRect(),
      s = getComputedStyle(el),
      title = el.querySelector("h1, h2, h3");
    return {
      w: Math.round(r.width),
      h: Math.round(r.height),
      top: Math.round(r.top),
      taller: r.height > innerHeight || el.scrollHeight > el.clientHeight + 1,
      radius: px(s.borderTopLeftRadius),
      padding: [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(px).join(" "),
      title: title ? { font: px(getComputedStyle(title).fontSize), weight: +getComputedStyle(title).fontWeight } : null,
    };
  });
  const h1 = [...document.querySelectorAll("h1")].find(visible);
  const doc = document.documentElement;
  return {
    page: {
      width: innerWidth,
      height: innerHeight,
      scrollWidth: doc.scrollWidth,
      scrollHeight: doc.scrollHeight,
      overflowX: doc.scrollWidth > innerWidth + 1,
      scrolls: doc.scrollHeight > innerHeight + 1,
      scrollbar: innerWidth - doc.clientWidth,
      // Plain geometry, so it is still known while a dialog hides the page from assistive tech.
      brandLeft: Math.round((document.querySelector(".game-brand")?.getBoundingClientRect().left ?? -1) * 10) / 10,
      background: hex(getComputedStyle(document.body).backgroundColor),
      title: document.title,
    },
    h1: h1 ? { font: px(getComputedStyle(h1).fontSize), weight: +getComputedStyle(h1).fontWeight, y: Math.round(h1.getBoundingClientRect().top) } : null,
    controls,
    dialogs,
    text: { elements: textElements, fontSizes, weights, families, textColors, lowContrast: lowContrast.slice(0, 40), lowContrastCount: lowContrast.length },
    radii,
    shadows,
  };
}

// ---- Run ---------------------------------------------------------------------------------
const run = new Date().toISOString().replace(/[-:]/g, "").slice(0, 13);
const out = path.resolve("output/ui-audit", run);
await mkdir(out, { recursive: true });
// Headless Chrome hides scrollbars by default. Keep them, so a page that starts to scroll moves
// its content sideways here the same way it does on a desktop.
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--mute-audio"],
  ignoreDefaultArgs: ["--hide-scrollbars"],
});
const records = [];
const failures = [];

async function variantRun(variant) {
  const [lang, w] = variant.split("-"),
    width = +w;
  const context = await browser.newContext({
    viewport: { width, height: HEIGHT[width] },
    reducedMotion: "reduce",
    ...(width <= 1024 ? { hasTouch: true } : {}),
    ...(width < 500 ? { isMobile: true } : {}),
  });
  await context.addInitScript(() => {
    try {
      localStorage.setItem("isle-sound", "false");
      localStorage.setItem("avalon-sound", "off");
    } catch {}
  });
  await mkdir(path.join(out, variant), { recursive: true });
  for (const game of GAMES) {
    for (const scene of scenes(game)) {
      if (SCENES && !SCENES.includes(scene.id)) continue;
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
      try {
        await context.clearCookies();
        const cookies = [{ name: "lang", value: lang, url: origin }];
        if (scene.cookie) {
          const [name, value] = scene.cookie.split("=");
          cookies.push({ name, value, url: origin });
        }
        await context.addCookies(cookies);
        await page.goto(origin + scene.url, { waitUntil: "load" });
        await settle(page);
        if (scene.steps) await scene.steps(page);
        await settle(page, 500);
        const data = await page.evaluate(measure);
        const shot = `${variant}/${game}-${scene.id}.png`;
        await page.screenshot({ path: path.join(out, shot) });
        records.push({ variant, lang, width, game, scene: scene.id, note: scene.note || "", shot, errors, ...data });
      } catch (e) {
        failures.push(`${variant} ${game} ${scene.id}: ${String(e.message).split("\n")[0].slice(0, 200)}`);
      } finally {
        if (scene.after) await scene.after(page).catch(() => {});
        await page.close();
      }
    }
    console.log(`captured: ${variant} ${game}`);
  }
  await context.close();
}
// Two variants at a time keeps the local server responsive.
for (let i = 0; i < VARIANTS.length; i += 2) await Promise.all(VARIANTS.slice(i, i + 2).map(variantRun));
await browser.close();
await writeFile(path.join(out, "data.json"), JSON.stringify({ run, origin, games: GAMES, variants: VARIANTS, records, failures }));
console.log(JSON.stringify({ out: out.replaceAll("\\", "/"), screens: records.length, failures }));
process.exit(failures.length ? 1 : 0);
