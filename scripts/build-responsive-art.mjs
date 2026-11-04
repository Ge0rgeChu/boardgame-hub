import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = new URL("../", import.meta.url);
const originals = ["avalon", "world", "isle"];
const widths = [320, 640, 960];
await mkdir(new URL("public/artwork/", root), { recursive: true });
for (const name of originals) {
  const source = new URL(`public/${name}-print.webp`, root);
  const before = await readFile(source);
  const metadata = await sharp(before).metadata();
  assert(metadata.width === 1200 && metadata.height === 800, `${name}: unexpected source size`);
  const hash = createHash("sha256").update(before).digest("hex");
  for (const width of widths) {
    const output = new URL(`public/artwork/${name}-print-${width}.webp`, root);
    const result = await sharp(before)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82, effort: 6 })
      .toFile(fileURLToPath(output));
    console.log(`${name} ${width}w: ${result.size} bytes`);
  }
  const after = await readFile(source);
  assert(before.equals(after), `${name}: source artwork changed`);
  console.log(`${name} original retained: ${hash}`);
}
