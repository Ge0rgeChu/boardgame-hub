// Turns the data from scripts/test/ui-audit.mjs into comparison tables (Markdown).
//   node scripts/test/ui-audit-report.mjs [output/ui-audit/<run>]     (default: the newest run)
// Writes report.md next to data.json and prints its path.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = "output/ui-audit";
const dir = process.argv[2] || path.join(root, readdirSync(root).sort().at(-1));
const { run, records, failures, variants } = JSON.parse(readFileSync(path.join(dir, "data.json"), "utf8"));
const GAMES = ["avalon", "world", "isle", "sanguosha"];
const NAME = { hub: "Hub", avalon: "Avalon", world: "World Tour", isle: "Catan", sanguosha: "Sanguosha" };
const SCENES = ["entry", "create", "join", "error", "manual", "tutorial", "lobby", "myTurn", "waiting", "forced", "result", "offline"];
const get = (variant, game, scene) => records.find((r) => r.variant === variant && r.game === game && r.scene === scene);
const table = (head, rows) =>
  [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
const uniq = (list) => [...new Set(list)];
const num = (a, b) => a - b;
const out = [`# UI audit data, run ${run}`, "", `Screens captured: ${records.length}. Failures: ${failures.length ? failures.join("; ") : "none"}.`, ""];

// ---- 1. The same control in each game ------------------------------------------------------
const describe = (c) =>
  c ? `${c.w}×${c.h} · ${c.font}px/${c.weight} · r${c.radius} · pad ${c.padding} · ${c.color} on ${c.fill}${c.border ? ` · border ${c.border}` : ""}` : "none";
const pick = (rec, test) => rec?.controls.find(test);
const ROWS = [
  ["Brand (top left)", "entry", (c) => c.kind === "brand"],
  ["Top bar link (rules)", "entry", (c) => c.kind === "topBar" && /手册|速查|Rules|How to play/.test(c.name)],
  ["Language button", "entry", (c) => c.kind === "language"],
  ["Sound switch", "entry", (c) => c.kind === "sound"],
  ["Entry: main button", "entry", (c) => c.kind === "primary"],
  ["Entry: second button", "entry", (c) => c.kind === "secondary" || (c.kind === "button" && /^(加入房间|Join room)$/.test(c.name))],
  ["Create: name field", "create", (c) => c.kind === "input"],
  ["Create: select", "create", (c) => c.kind === "select"],
  ["Create: submit", "create", (c) => c.kind === "primary" && (c.inDialog || /sg-primary/.test(c.cls))],
  ["Join: code field", "join", (c, i, all) => c.kind === "input" && all.filter((x) => x.kind === "input").indexOf(c) === 1],
  ["Dialog close", "create", (c) => c.kind === "dialogClose"],
];
for (const variant of variants.filter((v) => v.startsWith("zh"))) {
  out.push(`## Same control, four games (${variant})`, "");
  out.push(
    table(
      ["Control", ...GAMES.map((g) => NAME[g])],
      ROWS.map(([label, scene, test]) => [label, ...GAMES.map((g) => describe(pick(get(variant, g, scene), test)))]),
    ),
    "",
  );
  const dialogRow = (scene) => [
    `Dialog (${scene})`,
    ...GAMES.map((g) => {
      const d = get(variant, g, scene)?.dialogs[0];
      return d ? `${d.w}×${d.h} · r${d.radius} · pad ${d.padding} · title ${d.title?.font}px/${d.title?.weight}${d.taller ? " · taller than the window" : ""}` : "no dialog (inline form)";
    }),
  ];
  const h1Row = ["Entry title (h1)", ...GAMES.map((g) => (get(variant, g, "entry")?.h1 ? `${get(variant, g, "entry").h1.font}px/${get(variant, g, "entry").h1.weight} at y=${get(variant, g, "entry").h1.y}` : "none"))];
  out.push(table(["", ...GAMES.map((g) => NAME[g])], [h1Row, dialogRow("create"), dialogRow("join")]), "");
}

// ---- 2. How many different values each game uses -------------------------------------------
const merge = (recs, field) => {
  const total = {};
  for (const r of recs) for (const [k, v] of Object.entries(field(r))) total[k] = (total[k] || 0) + v;
  return total;
};
const share = (map, top = 99) => {
  const sum = Object.values(map).reduce((a, b) => a + b, 0) || 1;
  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([k, v]) => `${k} (${Math.round((v / sum) * 100)}%)`)
    .join(", ");
};
for (const variant of ["zh-1440", "zh-1024"].filter((v) => variants.includes(v))) {
  out.push(`## Variety of values per game (${variant}, all screens)`, "");
  const rows = [];
  for (const g of ["hub", ...GAMES]) {
    const recs = records.filter((r) => r.variant === variant && r.game === g);
    if (!recs.length) continue;
    const sizes = merge(recs, (r) => r.text.fontSizes),
      radii = merge(recs, (r) => r.radii),
      shadows = merge(recs, (r) => r.shadows);
    const controls = recs.flatMap((r) => r.controls).filter((c) => c.kind !== "graphic");
    const buttons = controls.filter((c) => ["primary", "secondary", "button", "topBar", "language"].includes(c.kind));
    const fields = controls.filter((c) => ["input", "select"].includes(c.kind));
    rows.push([
      NAME[g],
      `${Object.keys(sizes).length}: ${Object.keys(sizes).map(Number).sort(num).join(", ")}`,
      `${Object.keys(merge(recs, (r) => r.text.weights)).length}: ${Object.keys(merge(recs, (r) => r.text.weights)).sort().join(", ")}`,
      `${Object.keys(radii).length}: ${Object.keys(radii).sort((a, b) => (parseFloat(a) || 999) - (parseFloat(b) || 999)).join(", ")}`,
      `${uniq(buttons.map((c) => c.h)).length}: ${uniq(buttons.map((c) => c.h)).sort(num).join(", ")}`,
      `${uniq(fields.map((c) => c.h)).length}: ${uniq(fields.map((c) => c.h)).sort(num).join(", ")}`,
      `${Object.keys(shadows).length}`,
      `${Object.keys(merge(recs, (r) => r.text.textColors)).length}`,
    ]);
  }
  out.push(table(["Game", "Font sizes (px)", "Weights", "Corner radii", "Button heights", "Field heights", "Shadows", "Text colours"], rows), "");
  out.push("Most used font sizes by share of characters:", "");
  for (const g of ["hub", ...GAMES]) {
    const recs = records.filter((r) => r.variant === variant && r.game === g);
    if (recs.length) out.push(`- ${NAME[g]}: ${share(merge(recs, (r) => r.text.fontSizes), 8)}`);
  }
  out.push("");
}

// ---- 3. Targets, contrast, overflow --------------------------------------------------------
out.push("## Small targets, low contrast and overflow", "");
{
  const rows = [];
  for (const variant of variants)
    for (const g of ["hub", ...GAMES]) {
      const recs = records.filter((r) => r.variant === variant && r.game === g);
      if (!recs.length) continue;
      const controls = recs.flatMap((r) => r.controls.filter((c) => c.kind !== "graphic" && !c.disabled).map((c) => ({ ...c, scene: r.scene })));
      const under44 = controls.filter((c) => c.w < 44 || c.h < 44),
        under24 = controls.filter((c) => c.w < 24 || c.h < 24);
      const low = recs.reduce((n, r) => n + r.text.lowContrastCount, 0);
      rows.push([
        variant,
        NAME[g],
        String(controls.length),
        `${under44.length} (${Math.round((under44.length / (controls.length || 1)) * 100)}%)`,
        String(under24.length),
        String(low),
        recs.filter((r) => r.page.overflowX).map((r) => `${r.scene} +${r.page.scrollWidth - r.page.width}px`).join(", ") || "none",
        recs.filter((r) => r.errors.length).map((r) => r.scene).join(", ") || "none",
      ]);
    }
  out.push(table(["Variant", "Game", "Controls", "Under 44px", "Under 24px", "Low-contrast text", "Sideways overflow", "Page errors"], rows), "");
}

// ---- 4. Does the page jump between screens? ------------------------------------------------
out.push("## Sideways jump when a screen starts to scroll", "");
out.push("The entry page and its dialogs share one layout. If some of them scroll and others do not, the scrollbar takes space and everything shifts by its width.", "");
{
  const rows = [];
  for (const variant of variants.filter((v) => +v.split("-")[1] >= 1024))
    for (const g of GAMES) {
      const recs = ["entry", "create", "join", "error", "manual"].map((s) => get(variant, g, s)).filter(Boolean);
      const edge = (r) => r.page.brandLeft;
      const group = (bar) => recs.filter((r) => r.page.scrollbar > 0 === bar);
      const show = (list) => (list.length ? `${list.map((r) => r.scene).join(", ")} (brand at ${uniq(list.map(edge)).join(" / ")}px)` : "none");
      const all = uniq(recs.map(edge));
      const entry = recs.find((r) => r.scene === "entry");
      rows.push([
        variant,
        NAME[g],
        `${entry.page.scrollHeight} / ${entry.page.height}`,
        show(group(false)),
        show(group(true)),
        all.length > 1 ? `${Math.round((Math.max(...all) - Math.min(...all)) * 10) / 10}px` : "0",
      ]);
    }
  out.push(table(["Variant", "Game", "Entry page height / window", "Screens without a scrollbar", "Screens with a scrollbar", "Brand moves by"], rows), "");
}
out.push("## Where the table starts and how long it is", "");
{
  const rows = [];
  for (const variant of ["zh-1440", "zh-1920", "zh-1024", "zh-768", "zh-390"].filter((v) => variants.includes(v)))
    for (const g of GAMES) {
      const of = (scene) => get(variant, g, scene);
      const brand = of("myTurn")?.controls.find((c) => c.kind === "brand");
      const lang = of("myTurn")?.controls.filter((c) => c.kind === "language").at(-1);
      const len = (scene) => (of(scene) ? (of(scene).page.scrollHeight / of(scene).page.height).toFixed(1) : "?");
      rows.push([variant, NAME[g], brand ? `${brand.x}px` : "?", lang ? `${of("myTurn").page.width - (lang.x + lang.w)}px` : "?", len("lobby"), len("myTurn"), len("forced"), len("result")]);
    }
  out.push(table(["Variant", "Game", "Left margin (table)", "Right margin (table)", "Lobby length", "My turn length", "Forced length", "Result length"], rows), "", "Length is page height divided by window height: 1.0 means no scrolling.", "");
}
out.push("## The main action on turn, forced and result screens", "");
{
  const ACTION = /primary|secondary|av-ballot/;
  const AGAIN = /再来一局|再开一局|Play again|New game|Rematch/i;
  const rows = [];
  for (const variant of ["zh-1440", "zh-1024", "zh-768", "zh-390"].filter((v) => variants.includes(v)))
    for (const scene of ["myTurn", "forced", "result"])
      rows.push([
        variant,
        scene,
        ...GAMES.map((g) => {
          const r = get(variant, g, scene);
          if (!r) return "?";
          const pool = r.controls.filter((c) => c.kind !== "topBar" && c.kind !== "language");
          const c = (scene === "result" && pool.find((x) => AGAIN.test(x.name))) || pool.find((x) => ACTION.test(x.kind) || ACTION.test(x.cls));
          if (!c) return "no button found";
          const seen = c.y + c.h <= r.page.height && c.y >= 0;
          return `"${c.name.slice(0, 14)}" ${c.w}×${c.h} · ${c.font}px · r${c.radius} · ${c.fill} · y=${c.y} ${seen ? "(first screen)" : "(below the first screen)"}${c.disabled ? " · disabled" : ""}`;
        }),
      ]);
  out.push(table(["Variant", "Screen", ...GAMES.map((g) => NAME[g])], rows), "");
}

// ---- 5. Chinese against English ------------------------------------------------------------
out.push("## Where English changes the layout", "");
{
  const rows = [];
  for (const width of uniq(variants.map((v) => v.split("-")[1])))
    for (const g of ["hub", ...GAMES])
      for (const scene of SCENES) {
        const zh = get(`zh-${width}`, g, scene),
          en = get(`en-${width}`, g, scene);
        if (!zh || !en) continue;
        const notes = [];
        if (+width >= 1000 && Math.abs(zh.page.scrollHeight - en.page.scrollHeight) > 80) notes.push(`page height ${zh.page.scrollHeight} → ${en.page.scrollHeight}`);
        if (zh.page.overflowX !== en.page.overflowX) notes.push(`sideways overflow only in ${en.page.overflowX ? "English" : "Chinese"}`);
        for (const kind of ["primary", "secondary", "topBar", "brand"]) {
          const a = zh.controls.filter((c) => c.kind === kind),
            b = en.controls.filter((c) => c.kind === kind);
          for (let i = 0; i < Math.min(a.length, b.length); i++)
            if (Math.abs(a[i].h - b[i].h) > 4) notes.push(`${kind} "${b[i].name.slice(0, 24)}" height ${a[i].h} → ${b[i].h}`);
        }
        if (notes.length) rows.push([width, NAME[g], scene, notes.slice(0, 4).join("; ")]);
      }
  out.push(table(["Width", "Game", "Screen", "Chinese → English"], rows), "");
}

// ---- 6. The style sheets themselves --------------------------------------------------------
out.push("## Style sheets (source)", "");
{
  const files = readdirSync("src/app", { recursive: true }).map(String).filter((f) => f.endsWith(".css")).map((f) => path.join("src/app", f));
  let lines = 0,
    important = 0,
    fontDecl = 0,
    radiusDecl = 0;
  const fontValues = new Set(),
    radiusValues = new Set(),
    colours = new Set(),
    breakpoints = new Set(),
    variables = new Set(),
    rows = [];
  for (const f of files) {
    const css = readFileSync(f, "utf8");
    const n = css.split("\n").length,
      imp = (css.match(/!important/g) || []).length;
    lines += n;
    important += imp;
    for (const m of css.matchAll(/font-size:\s*([^;}]+)/g)) (fontDecl++, fontValues.add(m[1].trim()));
    for (const m of css.matchAll(/border-radius:\s*([^;}]+)/g)) (radiusDecl++, radiusValues.add(m[1].trim()));
    for (const m of css.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) colours.add(m[0].toLowerCase());
    for (const m of css.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)) variables.add(m[1]);
    for (const m of css.matchAll(/@media[^{]*?(max|min)-width:\s*(\d+)px/g)) breakpoints.add(`${m[1]} ${m[2]}`);
    rows.push([f.replaceAll("\\", "/"), String(n), String(imp)]);
  }
  out.push(
    `${files.length} files, ${lines} lines, ${important} uses of !important. ${fontDecl} font-size declarations with ${fontValues.size} different values; ${radiusDecl} border-radius declarations with ${radiusValues.size} different values; ${colours.size} different hex colours and ${variables.size} CSS variables; ${breakpoints.size} different width breakpoints (${[...breakpoints].sort((a, b) => parseInt(a.split(" ")[1]) - parseInt(b.split(" ")[1])).join(", ")}).`,
    "",
    table(["File", "Lines", "!important"], rows),
    "",
  );
}

writeFileSync(path.join(dir, "report.md"), out.join("\n"));
console.log(path.join(dir, "report.md").replaceAll("\\", "/"));
