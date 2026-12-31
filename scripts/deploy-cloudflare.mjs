// Build the site for a sub-path on a Cloudflare zone and deploy it as a Worker.
//
//   node scripts/deploy-cloudflare.mjs scripts/deploy/qixuanchu.json            build + deploy
//   node scripts/deploy-cloudflare.mjs scripts/deploy/qixuanchu.json --dry-run  build + package only
//   ... --skip-build                                                    reuse the existing dist/
//
// This is separate from the Sites release in docs/DEPLOYMENT.md: it has its own
// Worker, its own D1 database and its own rooms. Credentials come from the
// local `wrangler login`; none are read from or written to the repository.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const [targetFile, ...flags] = process.argv.slice(2);
if (!targetFile)
  throw new Error("Usage: node scripts/deploy-cloudflare.mjs <target.json> [--dry-run] [--skip-build]");
const dryRun = flags.includes("--dry-run");
const target = JSON.parse(readFileSync(path.resolve(root, targetFile), "utf8"));
const { name, basePath, zone, d1 } = target;
if (!/^\/[a-z0-9-]+$/.test(basePath)) throw new Error(`basePath must be one segment such as "/boardgame"`);
if (!/^[0-9a-f-]{36}$/.test(d1?.id ?? "")) throw new Error(`${targetFile} needs the D1 database id`);

function run(args, env = {}) {
  const result = spawnSync(process.execPath, args, {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!flags.includes("--skip-build")) run(["sites/run-framework.mjs", "build"], { HUB_BASE_PATH: basePath });

// The build puts hashed bundles under dist/client/<basePath> but copies
// public/ to dist/client itself. The Worker only receives <basePath>/*, so
// the public files have to sit under the same prefix.
const client = path.join(root, "dist/client");
const mount = path.join(client, basePath.slice(1));
const keepAtRoot = new Set([basePath.slice(1), "_headers", "vinext-client-entry-manifest.json"]);
mkdirSync(mount, { recursive: true });
for (const entry of readdirSync(client)) {
  if (keepAtRoot.has(entry)) continue;
  if (existsSync(path.join(mount, entry))) throw new Error(`public/${entry} collides with a build output`);
  renameSync(path.join(client, entry), path.join(mount, entry));
}

// Under a basePath, vinext 1.0.0-beta.5 writes url() references to public
// files as <basePath>/_next/static/<file>, where nothing is emitted. Point
// them back at the public file, then require every local url() to resolve.
const cssFiles = readdirSync(mount, { recursive: true })
  .map(String)
  .filter((file) => file.endsWith(".css"))
  .map((file) => path.join(mount, file));
const misplaced = `${basePath}/_next/static/`;
let cssUrls = 0;
for (const file of cssFiles) {
  const css = readFileSync(file, "utf8");
  const fixed = css.replace(/url\((["']?)(\/[^)"'?#]+)([^)"']*)\1\)/g, (match, quote, url, suffix) => {
    let target = url;
    if (!existsSync(path.join(client, target)) && target.startsWith(misplaced))
      target = `${basePath}/${target.slice(misplaced.length)}`;
    if (!target.startsWith(`${basePath}/`) || !existsSync(path.join(client, target)))
      throw new Error(`${path.relative(root, file)} references ${url}, which is not in the build`);
    cssUrls++;
    return `url(${quote}${target}${suffix}${quote})`;
  });
  if (fixed !== css) writeFileSync(file, fixed);
}
console.log(`Checked ${cssUrls} url() references in ${cssFiles.length} stylesheets.`);

const generated = JSON.parse(readFileSync(path.join(root, "dist/server/wrangler.json"), "utf8"));
const config = {
  ...generated,
  name,
  topLevelName: name,
  workers_dev: false,
  preview_urls: false,
  // One wildcard route: an exact "<zone>/boardgame" route does not match
  // "/boardgame?game=isle&room=...", which is what invite links look like.
  routes: [{ pattern: `${zone}${basePath}*`, zone_name: zone }],
  d1_databases: [{ binding: d1.binding, database_name: d1.name, database_id: d1.id }],
};
const configFile = path.join(root, "dist/server/wrangler.cloudflare.json");
writeFileSync(configFile, JSON.stringify(config, null, 2));

run(
  ["node_modules/wrangler/bin/wrangler.js", "deploy", "--config", configFile, ...(dryRun ? ["--dry-run"] : [])],
  { WRANGLER_SEND_METRICS: "false" },
);
