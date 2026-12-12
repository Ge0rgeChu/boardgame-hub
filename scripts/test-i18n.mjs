import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import path from "node:path";

// Radix dialogs render through a portal, which static rendering skips. The
// i18n tests swap in an inline stand-in so modal text is checked too.
const inlineModal = {
  name: "inline-modal",
  setup(b) {
    b.onResolve({ filter: /^\.\.\/game-panels$/ }, (args) =>
      args.importer.includes(`${path.sep}components${path.sep}avalon${path.sep}`)
        ? { path: path.resolve("tests/i18n/modal-stub.tsx") }
        : undefined,
    );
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
  plugins: [inlineModal],
  external: ["react", "react-dom", "lucide-react", "sonner", "radix-ui"],
  logLevel: "warning",
});
const args = entry.endsWith(".test.tsx") ? ["--test", outfile] : [outfile];
const r = spawnSync(process.execPath, args, { stdio: "inherit" });
process.exit(r.status ?? 1);
