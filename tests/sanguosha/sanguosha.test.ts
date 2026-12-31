import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { CARDS, GENERALS, ROLES } from "../../src/lib/sanguosha/catalog";
import { createPreview, previewReducer, canConfirm } from "../../src/lib/sanguosha/preview";

test("classic catalog excludes revised/expansion generals and distinguishes EX equipment", () => {
  assert.equal(GENERALS.length, 25);
  assert.equal(new Set(GENERALS.map((g) => g.id)).size, 25);
  assert.deepEqual(
    ["蜀", "吴", "魏", "群"].map((f) => GENERALS.filter((g) => g.faction === f).length),
    [7, 8, 7, 3],
  );
  assert.equal(CARDS.length, 32);
  assert.equal(new Set(CARDS.map((c) => c.id)).size, 32);
  assert.deepEqual(
    CARDS.filter((c) => c.ex).map((c) => c.name),
    ["寒冰剑", "仁王盾"],
  );
  assert.equal(ROLES.length, 4);
});

test("all original assets match the committed provenance hashes and sprite bounds", () => {
  const manifest = JSON.parse(readFileSync("docs/assets/sanguosha-manifest.json", "utf8"));
  assert.equal(manifest.assets.length, 27);
  for (const asset of manifest.assets) {
    const data = readFileSync(`public/${asset.file}`);
    assert.equal(data.length, asset.bytes, asset.file);
    assert.equal(createHash("sha256").update(data).digest("hex"), asset.sha256, asset.file);
  }
  for (const g of GENERALS) {
    assert.ok(manifest.assets.some((a: { file: string }) => `/${a.file}` === g.art));
    assert.equal(g.image, g.art.replace(/\.png$/, ".webp"));
    assert.ok(readFileSync(`public${g.image}`).subarray(8, 12).toString() === "WEBP", g.image);
  }
  for (const c of CARDS) {
    assert.ok(c.column >= 0 && c.column * 136 + 136 <= 2046);
    assert.ok(c.row >= 0 && c.row * 191 + 190 <= 2015);
  }
});

test("selection and cancellation never spend cards; only the scripted legal target enables confirmation", () => {
  const initial = createPreview();
  assert.equal(previewReducer(initial, { type: "confirm" }), initial);
  assert.equal(previewReducer(initial, { type: "card", card: "peach" }), initial);
  assert.equal(previewReducer(initial, { type: "target", target: "neighbor" }), initial);
  const selected = previewReducer(initial, { type: "card", card: "slash" });
  assert.equal(canConfirm(selected), false);
  assert.equal(previewReducer(selected, { type: "target", target: "self" }), selected);
  const targeted = previewReducer(selected, {
    type: "target",
    target: "neighbor",
  });
  assert.equal(canConfirm(targeted), true);
  const canceled = previewReducer(targeted, { type: "cancel" });
  assert.equal(canConfirm(canceled), false);
  assert.deepEqual(canceled.hand, initial.hand);
  assert.equal(canceled.discarded.length, 0);
  assert.deepEqual(initial, createPreview(), "reducer must not mutate previous state");
});

test("attack, response and healing consume exactly one card each and stale confirmation is inert", () => {
  let s = createPreview();
  s = previewReducer(s, { type: "card", card: "slash" });
  s = previewReducer(s, { type: "target", target: "neighbor" });
  s = previewReducer(s, { type: "confirm" });
  assert.equal(s.phase, "respond");
  assert.equal(s.target, null);
  assert.deepEqual(s.hand, ["jink", "peach"]);
  assert.equal(previewReducer(s, { type: "confirm" }), s);
  assert.equal(previewReducer(s, { type: "card", card: "slash" }), s);
  s = previewReducer(s, { type: "card", card: "jink" });
  s = previewReducer(s, { type: "confirm" });
  assert.equal(s.phase, "heal");
  assert.equal(s.hp, 3);
  s = previewReducer(s, { type: "card", card: "peach" });
  s = previewReducer(s, { type: "confirm" });
  assert.equal(s.phase, "complete");
  assert.equal(s.hp, 4);
  assert.deepEqual(s.hand, []);
  assert.deepEqual(s.discarded, ["slash", "jink", "peach"]);
  assert.equal(previewReducer(s, { type: "confirm" }), s);
  assert.deepEqual(previewReducer(s, { type: "reset" }), createPreview());
});
