import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { BASE_PATH, COOKIE_PATH, withBase } from "../src/lib/base-path";

test("without a mount path, site paths and cookies stay at the root", () => {
  assert.equal(BASE_PATH, "");
  assert.equal(withBase("/api/game"), "/api/game");
  assert.equal(COOKIE_PATH, "/");
});

// The site can be mounted under a sub-path, so a bare "/api/game", href="/" or
// Path=/ would leave the mount. Every such literal has to pass through src/lib/base-path.
test("site paths in the source go through withBase", () => {
  const files = ["src/app", "src/components", "src/lib"].flatMap((dir) =>
    readdirSync(dir, { recursive: true })
      .map((file) => `${dir}/${String(file).replaceAll("\\", "/")}`)
      .filter((file) => /\.tsx?$/.test(file)),
  );
  assert.ok(files.length > 100, `only ${files.length} source files found`);
  const bare = [
    /(?<!withBase\()(["`])\/(?:api|artwork|avalon-roles|fonts|sanguosha|sanguosha-preview)\b[^"`\n]*\1/,
    /(?<!withBase\()["`]\/[\w${}-]+\.(?:webp|png|svg|woff2)\b/,
    /\b(?:href|src)="\//,
    /location\.href\s*=\s*["`]\//,
    /Path=\//,
  ];
  const found: string[] = [];
  for (const file of files) {
    if (file === "src/lib/base-path.ts") continue; // the helper itself
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, index) => {
        if (bare.some((pattern) => pattern.test(line)))
          found.push(`${file}:${index + 1}: ${line.trim()}`);
      });
  }
  assert.deepEqual(found, []);
});
