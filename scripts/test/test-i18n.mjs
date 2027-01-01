import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { readFile } from "node:fs/promises";

// Radix dialogs render through a portal, which static rendering skips. The
// i18n tests swap in an inline stand-in so modal text is checked too.
const inlineModal = {
  name: "inline-modal",
  setup(b) {
    b.onResolve({ filter: /^\.\.\/shared\/modal$/ }, (args) =>
      args.importer.includes(`${path.sep}components${path.sep}avalon${path.sep}`)
        ? { path: path.resolve("tests/i18n/modal-stub.tsx") }
        : undefined,
    );
    b.onResolve({ filter: /^@\/components\/ui\/dialog$/ }, (args) =>
      args.importer.includes(`${path.sep}components${path.sep}sanguosha${path.sep}`)
        ? { path: path.resolve("tests/i18n/dialog-stub.tsx") }
        : undefined,
    );
  },
};
// Test-only patches so static rendering can reach state-driven screens: each
// listed useState starts from a value the test sets on globalThis.__i18n, modal
// content renders inline, and two tutorial helpers are exported. Every patch
// must apply exactly once, so changing one of these lines fails the tests loudly.
const O = (name, fallback) => `(globalThis as any).__i18n?.${name} ?? ${fallback}`;
const PATCHES = {
  "src/components/shared/modal.tsx": [
    ["export function Modal({", "export function Modal__dialog({"],
    [
      null,
      `\nexport function Modal({ open, title, description, children }: { open: boolean; title: string; description?: string; children: React.ReactNode; [k: string]: unknown }) {\n  return open ? (<div data-modal><h2>{title}</h2><p>{description || title}</p>{children}</div>) : null;\n}\n`,
    ],
  ],
  "src/components/shared/lobby.tsx": [
    [
      "const [confirming, setConfirming] = useState(false);",
      `const [confirming, setConfirming] = useState(${O("lobbyLeave", "false")});`,
    ],
  ],
  "src/components/isle/isle.tsx": [
    ['[modal, setModal] = useState("")', `[modal, setModal] = useState(${O("isleModal", '""')})`],
    [
      "[loading, setLoading] = useState(true)",
      `[loading, setLoading] = useState(${O("isleLoading", "true")})`,
    ],
    [
      'const [variant, setVariant] = useState<"base" | "sea">("base")',
      `const [variant, setVariant] = useState<"base" | "sea">(${O("isleVariant", '"base"')})`,
    ],
    [
      '[manual, setManual] = useState<"base" | "sea" | "duo">("base")',
      `[manual, setManual] = useState<"base" | "sea" | "duo">(${O("isleManual", '"base"')})`,
    ],
  ],
  "src/components/isle/rulebook.tsx": [
    [
      "const [page, setPage] = useState(0),",
      `const [page, setPage] = useState(${O("rulePage", "0")}),`,
    ],
  ],
  "src/components/isle/seafarers.tsx": [
    [
      "const [section, setSection] = useState(0),",
      `const [section, setSection] = useState(${O("seaSection", "0")}),`,
    ],
  ],
  "src/components/isle/game-table.tsx": [
    [
      '[dialog, setDialog] = useState(""),',
      `[dialog, setDialog] = useState(${O("tableDialog", '""')}),`,
    ],
  ],
  "src/components/isle/tutorial.tsx": [
    [null, "\nexport { taskFor as __taskFor, friendSays as __friendSays };\n"],
  ],
  "src/components/world/app.tsx": [
    [
      "const [g, setG] = useState<View | null>(null),",
      `const [g, setG] = useState<View | null>(${O("worldView", "null")}),`,
    ],
    [
      '[modal, setModal] = useState(""),',
      `[modal, setModal] = useState(${O("worldModal", '""')}),`,
    ],
    [
      "[loading, setLoading] = useState(true);",
      `[loading, setLoading] = useState(${O("worldLoading", "true")});`,
    ],
  ],
  "src/components/world/table.tsx": [
    [
      "[trade, setTrade] = useState(false),",
      `[trade, setTrade] = useState(${O("worldTrade", "false")}),`,
    ],
  ],
  "src/components/world/jail-table.tsx": [
    [
      "[card, setCard] = useState<string | null>(null),",
      `[card, setCard] = useState<string | null>(${O("worldCard", "null")}),`,
    ],
    [
      "[trade, setTrade] = useState(false),",
      `[trade, setTrade] = useState(${O("worldTrade", "false")}),`,
    ],
  ],
  "src/components/sanguosha/online.tsx": [
    [
      "const [teamDetails, setTeamDetails] = useState(false);",
      `const [teamDetails, setTeamDetails] = useState(${O("sgsTeam", "false")});`,
    ],
    [
      'const [entry, setEntry] = useState<"" | "create" | "join">("");',
      `const [entry, setEntry] = useState<"" | "create" | "join">(${O("sgsEntry", '""')});`,
    ],
    [
      "const [initialized, setInitialized] = useState(false);",
      `const [initialized, setInitialized] = useState(${O("sgsInit", "false")});`,
    ],
    [
      "const [room, setRoom] = useState<RoomView | null>(null),",
      `const [room, setRoom] = useState<RoomView | null>(${O("sgsRoom", "null")}),`,
    ],
    ['[name, setName] = useState(""),', `[name, setName] = useState(${O("sgsName", '""')}),`],
    ['[code, setCode] = useState(""),', `[code, setCode] = useState(${O("sgsCode", '""')}),`],
    ['[saved, setSaved] = useState(""),', `[saved, setSaved] = useState(${O("sgsSaved", '""')}),`],
    ['[error, setError] = useState(""),', `[error, setError] = useState(${O("sgsError", '""')}),`],
    [
      '[notice, setNotice] = useState(""),',
      `[notice, setNotice] = useState(${O("sgsNotice", '""')}),`,
    ],
    [
      "[offline, setOffline] = useState(false),",
      `[offline, setOffline] = useState(${O("sgsOffline", "false")}),`,
    ],
    [
      "[showIdentity, setShowIdentity] = useState(false),",
      `[showIdentity, setShowIdentity] = useState(${O("sgsIdentity", "false")}),`,
    ],
    ["[help, setHelp] = useState(false);", `[help, setHelp] = useState(${O("sgsHelp", "false")});`],
    [
      "const [cards, setCards] = useState<string[]>([]),",
      `const [cards, setCards] = useState<string[]>(${O("sgsCards", "[]")}),`,
    ],
    [
      "[targets, setTargets] = useState<string[]>([]),",
      `[targets, setTargets] = useState<string[]>(${O("sgsTargets", "[]")}),`,
    ],
    [
      '[mode, setMode] = useState<Mode>("normal"),',
      `[mode, setMode] = useState<Mode>(${O("sgsMode", '"normal"')}),`,
    ],
    [
      "const [inspectId, setInspectId] = useState<string | null>(null),",
      `const [inspectId, setInspectId] = useState<string | null>(${O("sgsInspect", "null")}),`,
    ],
    [
      "[cardDetails, setCardDetails] = useState(false),",
      `[cardDetails, setCardDetails] = useState(${O("sgsCardDetails", "false")}),`,
    ],
    [
      "[playerDetails, setPlayerDetails] = useState<string | null>(null),",
      `[playerDetails, setPlayerDetails] = useState<string | null>(${O("sgsPlayer", "null")}),`,
    ],
    [
      '[suitChoice, setSuitChoice] = useState<"spade" | "club" | "heart" | "diamond" | null>(null);',
      `[suitChoice, setSuitChoice] = useState<"spade" | "club" | "heart" | "diamond" | null>(${O("sgsSuit", "null")});`,
    ],
  ],
  "src/components/sanguosha/preview.tsx": [
    [
      "const [state, dispatch] = useReducer(previewReducer, undefined, createPreview);",
      `const [state, dispatch] = useReducer(previewReducer, undefined, () => ${O("previewState", "createPreview()")});`,
    ],
    [
      'const [tab, setTab] = useState("table");',
      `const [tab, setTab] = useState(${O("previewTab", '"table"')});`,
    ],
    [
      'const [query, setQuery] = useState("");',
      `const [query, setQuery] = useState(${O("previewQuery", '""')});`,
    ],
    [
      'const [faction, setFaction] = useState("全部");',
      `const [faction, setFaction] = useState(["全部", "蜀", "魏", "吴", "群"][${O("previewFaction", "0")}]);`,
    ],
    [
      'const [kind, setKind] = useState("全部");',
      `const [kind, setKind] = useState(["全部", "基本牌", "锦囊牌", "装备牌"][${O("previewKind", "0")}]);`,
    ],
    [
      "const [detail, setDetail] = useState<General | CardDefinition | null>(null);",
      `const [detail, setDetail] = useState<General | CardDefinition | null>(${O("previewDetail", "null")});`,
    ],
  ],
  // Manual tabs are picked by position, so the patch survives renaming the tab values.
  "src/components/world/manual.tsx": [
    [
      'const [tab, setTab] = useState("rules"),',
      `const [tab, setTab] = useState(["rules", "cards", "properties"][${O("manualTab", "0")}]),`,
    ],
  ],
  "src/components/world/balanced-manual.tsx": [
    [
      'const [tab, setTab] = useState("rules"),',
      `const [tab, setTab] = useState(["rules", "events", "items", "properties"][${O("manualTab", "0")}]),`,
    ],
    [
      '[deck, setDeck] = useState("all");',
      `[deck, setDeck] = useState(${O("manualDeck", '"all"')});`,
    ],
  ],
  "src/components/world/jail-manual.tsx": [
    [
      'const [tab, setTab] = useState("rules"),',
      `const [tab, setTab] = useState(["rules", "items", "properties"][${O("manualTab", "0")}]),`,
    ],
    [
      '[deck, setDeck] = useState("all");',
      `[deck, setDeck] = useState(${O("manualDeck", '"all"')});`,
    ],
  ],
  "src/components/world/tutorial.tsx": [
    [
      "[index, setIndex] = useState(0),",
      `[index, setIndex] = useState(${O("tutorialIndex", "0")}),`,
    ],
    [
      "[g, setG] = useState(all[0].game),",
      `[g, setG] = useState(${O("tutorialGame", "all[0].game")}),`,
    ],
    ["[at, setAt] = useState(0),", `[at, setAt] = useState(${O("tutorialAt", "0")}),`],
  ],
};
const statePatches = {
  name: "state-patches",
  setup(b) {
    b.onLoad({ filter: /components[\\/].*\.tsx$/ }, async (args) => {
      const rel = path.relative(process.cwd(), args.path).split(path.sep).join("/");
      const list = PATCHES[rel];
      if (!list) return undefined;
      let src = await readFile(args.path, "utf8");
      for (const [find, replace] of list) {
        if (find === null) src += replace;
        else {
          const n = src.split(find).length - 1;
          if (n !== 1) throw new Error(`i18n test patch for ${rel} matched ${n} times: ${find}`);
          src = src.replace(find, replace);
        }
      }
      return { contents: src, loader: "tsx" };
    });
  },
};
const entry = process.argv[2] || "tests/i18n.test.tsx";
const outfile = `.sites-runtime/${path.basename(entry).replace(/\.tsx?$/, "")}.mjs`;
await build({
  entryPoints: [entry],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile,
  jsx: "automatic",
  plugins: [inlineModal, statePatches],
  external: ["react", "react-dom", "lucide-react", "sonner", "radix-ui"],
  logLevel: "warning",
});
const args = entry.endsWith(".test.tsx")
  ? ["--test", outfile]
  : [outfile, ...process.argv.slice(3)];
const r = spawnSync(process.execPath, args, { stdio: "inherit" });
process.exit(r.status ?? 1);
