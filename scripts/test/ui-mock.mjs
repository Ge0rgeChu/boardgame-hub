// Tries a proposed look on the real local tables without changing the site: it opens a prepared
// local room in Chrome and adds a mock style sheet from docs/ui-mocks/ to the page.
//
//   UI_AUDIT_PLAYWRIGHT=<folder of playwright-core> ISLE_TEST_ORIGIN=http://localhost:4335 \
//     node scripts/test/ui-mock.mjs <isle|sanguosha> <a|b|all> [--open] [--states=myTurn,forced]
//
// Without --open it writes before/after screenshots to output/ui-mocks/. With --open it shows
// one direction in a visible Chrome window on the "my turn" room, to click around in.
import { build } from "esbuild";
import { createRequire } from "node:module";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const origin = process.env.ISLE_TEST_ORIGIN || "http://localhost:4335";
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) throw Error("Local origins only");
const [game, direction = "all"] = process.argv.slice(2);
if (!["isle", "sanguosha"].includes(game) || !["a", "b", "all"].includes(direction))
  throw Error("Usage: ui-mock.mjs <isle|sanguosha> <a|b|all> [--open] [--states=...]");
const open = process.argv.includes("--open");
const statesFlag = process.argv.find((a) => a.startsWith("--states="));
const STATES = statesFlag ? statesFlag.slice(9).split(",") : ["myTurn", "waiting", "forced", "result"];
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.UI_AUDIT_PLAYWRIGHT || "playwright-core");

const outfile = path.resolve(`.sites-runtime/ui-mock-states-${game}.mjs`);
await build({
  stdin: { contents: `export { prepare } from "./tests/ui-audit/${game}";`, resolveDir: process.cwd(), loader: "ts" },
  bundle: true,
  platform: "node",
  format: "esm",
  outfile,
  logLevel: "error",
});
const states = await (await import(pathToFileURL(outfile).href)).prepare(origin);
// Direction B builds on A: it loads A's sheet first, then its own layout changes.
const css = async (dir) => {
  const parts = ["tokens", `${game}-a`, ...(dir === "b" ? [`${game}-b`] : [])];
  return (await Promise.all(parts.map((name) => readFile(`docs/ui-mocks/${name}.css`, "utf8")))).join("\n");
};
const url = (code) => origin + (game === "sanguosha" ? `/sanguosha?room=${code}` : `/?game=${game}&room=${code}`);

async function visit(context, state, sheet) {
  await context.clearCookies();
  const [name, value] = states[state].cookie.split("=");
  await context.addCookies([
    { name: "lang", value: "zh", url: origin },
    { name, value, url: origin },
  ]);
  const page = await context.newPage();
  // The mock sheet goes in last, on every load, so it wins over the site's own styles.
  if (sheet)
    await page.addInitScript((text) => {
      const add = () => {
        const style = document.createElement("style");
        style.id = "ui-mock";
        style.textContent = text;
        document.head.append(style);
      };
      if (document.head) add();
      else document.addEventListener("DOMContentLoaded", add);
    }, sheet);
  await page.addInitScript(() => {
    try {
      localStorage.setItem("isle-sound", "false");
    } catch {}
  });
  await page.goto(url(states[state].code), { waitUntil: "load" });
  if (game === "sanguosha") {
    // Sanguosha reopens a seat through its "resume" button.
    await page.evaluate((room) => {
      localStorage.setItem("sgs-room", room);
      localStorage.setItem("sgs-name", "Ada");
    }, states[state].code);
    await page.reload({ waitUntil: "load" });
    await page.locator("button.sg-wide:not(.sg-primary)").click();
  }
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  return page;
}

if (open) {
  if (direction === "all") throw Error("Pick a or b with --open");
  const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--mute-audio"] });
  const context = await browser.newContext({ viewport: null });
  await visit(context, "myTurn", await css(direction));
  console.log(`Showing ${game} direction ${direction.toUpperCase()}. Close the window to finish.`);
  await new Promise((done) => browser.on("disconnected", done));
} else {
  const out = path.resolve("output/ui-mocks");
  await mkdir(out, { recursive: true });
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--mute-audio"],
    ignoreDefaultArgs: ["--hide-scrollbars"],
  });
  const looks = [["before", null]];
  for (const dir of direction === "all" ? ["a", "b"] : [direction]) looks.push([dir, await css(dir)]);
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [768, 1024],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: "reduce",
      ...(width <= 1024 ? { hasTouch: true } : {}),
    });
    for (const state of STATES)
      for (const [look, sheet] of looks) {
        const page = await visit(context, state, sheet);
        const size = await page.evaluate(() => ({
          pageHeight: document.documentElement.scrollHeight,
          overflowX: document.documentElement.scrollWidth > innerWidth + 1,
        }));
        await page.screenshot({ path: path.join(out, `${game}-${state}-${width}-${look}.png`) });
        await page.screenshot({ path: path.join(out, `${game}-${state}-${width}-${look}-full.png`), fullPage: true });
        console.log(`${game} ${state} ${width} ${look}: page ${size.pageHeight}px${size.overflowX ? ", OVERFLOWS sideways" : ""}`);
        await page.close();
      }
    await context.close();
  }
  await browser.close();
  console.log(out.replaceAll("\\", "/"));
}
