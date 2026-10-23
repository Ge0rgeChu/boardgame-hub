// Rule pins: https://g.iqiyi.com/sanguosha/news/321009.html
// https://g.iqiyi.com/sanguosha/news/321010.html and /320817.html
import test from "node:test";
import assert from "node:assert/strict";
import {
  applyAction,
  assertConservation,
  project,
  type Game,
} from "../lib/sanguosha/engine";
import {
  act,
  equip,
  fixture,
  give,
  nullPass,
  rescuePass,
  putJudgment,
  top,
} from "./sanguosha-fixtures";
const me = (g: Game, id = "p0") => g.players.find((p) => p.id === id)!;
function liubei() {
  const g = fixture();
  me(g).general = "liubei";
  me(g).sex = "male";
  me(g, "p1").general = "guanyu";
  me(g, "p2").general = "zhaoyun";
  me(g, "p3").general = "machao";
  return g;
}
function caocao() {
  const g = fixture();
  me(g).general = "caocao";
  me(g).sex = "male";
  me(g, "p1").general = "zhenji";
  me(g, "p2").general = "xiahoudun";
  me(g, "p3").general = "guojia";
  return g;
}
function aid(g: Game, who: string, need: "slash" | "jink") {
  assert.equal(g.pending?.kind, "lordAid");
  if (g.pending?.kind !== "lordAid") throw Error("missing aid");
  assert.equal(g.pending.actor, who);
  assert.equal(g.pending.need, need);
}
function hurtCao(g = caocao(), wushuang = false) {
  g.turn = "p4";
  if (wushuang) me(g, "p4").general = "lvbu";
  const id = give(g, "p4", "slash");
  return act(g, "p4", { type: "play", card: id, targets: ["p0"] });
}

test("Rende gives hand cards repeatedly to different recipients and heals once at cumulative two", () => {
  let g = liubei();
  me(g).hp = 2;
  const a = give(g, "p0", "slash"),
    b = give(g, "p0", "jink"),
    c = give(g, "p0", "peach");
  g = act(g, "p0", { type: "skill", skill: "rende", cards: [a], target: "p1" });
  assert.equal(me(g).hp, 2);
  g = act(g, "p0", { type: "skill", skill: "rende", cards: [b], target: "p2" });
  assert.equal(me(g).hp, 3);
  g = act(g, "p0", { type: "skill", skill: "rende", cards: [c], target: "p1" });
  assert.equal(me(g).hp, 3);
  assert.equal(g.rendeGiven, 3);
  assert.deepEqual(me(g, "p1").hand, [a, c]);
  assertConservation(g);
});
test("Rende at full life spends its one automatic heal when crossing two, not after later injury", () => {
  let g = liubei();
  const a = give(g, "p0", "slash"),
    b = give(g, "p0", "jink"),
    c = give(g, "p0", "peach");
  g = act(g, "p0", {
    type: "skill",
    skill: "rende",
    cards: [a, b],
    target: "p1",
  });
  me(g).hp = 4;
  g = act(g, "p0", { type: "skill", skill: "rende", cards: [c], target: "p2" });
  assert.equal(me(g).hp, 4);
});
test("Rende rejects empty/repeated/equipment costs and self/dead targets atomically", () => {
  for (const kind of ["empty", "repeat", "equipment", "self", "dead"]) {
    const g = liubei(),
      a = give(g, "p0", "slash"),
      e = equip(g, "p0", "axe", "weapon");
    if (kind === "dead") me(g, "p1").alive = false;
    const before = structuredClone(g);
    assert.throws(() =>
      act(g, "p0", {
        type: "skill",
        skill: "rende",
        cards:
          kind === "empty"
            ? []
            : kind === "repeat"
              ? [a, a]
              : kind === "equipment"
                ? [e]
                : [a],
        target: kind === "self" ? "p0" : "p1",
      }),
    );
    assert.deepEqual(g, before);
  }
});
test("Rende is private, works without new saved fields, and resets at the next begin", () => {
  let g = liubei();
  delete g.rendeGiven;
  const a = give(g, "p0", "slash");
  g = act(g, "p0", { type: "skill", skill: "rende", cards: [a], target: "p1" });
  const v = project(g, "p2");
  assert.equal(v.players.find((p) => p.id === "p1")!.hand, null);
  assert(!g.events.some((e) => e.includes(a)));
  g.phase = "resolving";
  g.tasks = [{ kind: "begin", player: "p0" }];
  g.pending = { kind: "keji", actor: "p0" };
  g = act(g, "p0", { type: "pass" });
  assert.equal(g.rendeGiven, 0);
});
test("active Jijiang calls known Shu helpers in order and uses Liu Bei as Slash source", () => {
  let g = liubei();
  const slash = give(g, "p2", "slash");
  g = act(g, "p0", { type: "lord-aid", targets: ["p4"] });
  aid(g, "p1", "slash");
  g = act(g, "p1", { type: "pass" });
  aid(g, "p2", "slash");
  g = act(g, "p2", { type: "respond", card: slash });
  assert.equal(g.pending?.kind, "respond");
  assert.equal(g.pending?.kind === "respond" && g.pending.source, "p0");
  assert.equal(g.slashUsed, 1);
  g = act(g, "p4", { type: "pass" });
  assert.equal(me(g, "p4").hp, 3);
  assertConservation(g);
});
test("declined Jijiang preserves Slash allowance and permits a new target or own card", () => {
  let g = liubei();
  g = act(g, "p0", { type: "lord-aid", targets: ["p4"] });
  let n = 0;
  while (g.pending?.kind === "lordAid") {
    assert(++n < 10);
    g = act(g, g.pending.actor, { type: "pass" });
  }
  assert.equal(g.slashUsed, 0);
  assert.equal(g.pending, null);
  const id = give(g, "p0", "slash");
  assert.doesNotThrow(() =>
    act(g, "p0", { type: "play", card: id, targets: ["p4"] }),
  );
});
test("lord aid cannot be invoked by a nonlord general or an unrelated player", () => {
  const g = liubei();
  me(g).role = "loyalist";
  me(g, "p4").role = "lord";
  assert.throws(() => act(g, "p0", { type: "lord-aid", targets: ["p4"] }));
  const c = caocao();
  assert.throws(() => act(c, "p0", { type: "lord-aid", targets: ["p4"] }));
});
test("Jijiang enforces Liu Bei's range/count and never gains Halberd extra targets", () => {
  let g = liubei();
  assert.throws(() => act(g, "p0", { type: "lord-aid", targets: ["p2"] }));
  const halberd = equip(g, "p0", "halberd", "weapon");
  assert.throws(() =>
    act(g, "p0", { type: "lord-aid", targets: ["p1", "p2", "p3"] }),
  );
  g.slashUsed = 1;
  assert.throws(() => act(g, "p0", { type: "lord-aid", targets: ["p4"] }));
  g.discard.push(halberd);
  delete me(g).equipment.weapon;
  equip(g, "p0", "crossbow", "weapon");
  assert.doesNotThrow(() =>
    act(g, "p0", { type: "lord-aid", targets: ["p4"] }),
  );
});
test("a helper's Ma Chao or weapon effects do not become Liu Bei's effects", () => {
  let g = liubei();
  const id = give(g, "p3", "slash");
  equip(g, "p3", "double_sword", "weapon");
  me(g, "p4").sex = "female";
  g = act(g, "p0", { type: "lord-aid", targets: ["p4"] });
  g = act(g, "p1", { type: "pass" });
  g = act(g, "p2", { type: "pass" });
  g = act(g, "p3", { type: "respond", card: id });
  assert.equal(g.pending?.kind, "respond");
  assert.equal(g.pending?.actor, "p4");
});
test("Liu Bei's Double Sword remains active for a helper-provided Slash", () => {
  let g = liubei();
  const id = give(g, "p1", "slash");
  equip(g, "p0", "double_sword", "weapon");
  me(g, "p4").sex = "female";
  g = act(g, "p0", { type: "lord-aid", targets: ["p4"] });
  g = act(g, "p1", { type: "respond", card: id });
  assert.equal(g.pending?.kind, "weapon");
  assert.equal(g.pending?.actor, "p0");
});
test("Guanyu Wusheng and Zhao Yun Longdan can provide a Slash", () => {
  for (const type of ["wusheng", "longdan"] as const) {
    let g = liubei();
    const who = type === "wusheng" ? "p1" : "p2",
      id = give(g, who, "jink");
    g = act(g, "p0", { type: "lord-aid", targets: ["p4"] });
    if (who === "p2") g = act(g, "p1", { type: "pass" });
    g = act(g, who, { type: "convert", skill: type, card: id });
    assert.equal(g.pending?.kind, "respond");
    assert.equal(g.pending?.kind === "respond" && g.pending.source, "p0");
    assertConservation(g);
  }
});
test("only a helper's own Spear can provide a two-hand-card Slash", () => {
  let g = liubei();
  const spear = equip(g, "p0", "spear", "weapon");
  const a = give(g, "p1", "jink"),
    b = give(g, "p1", "peach");
  g = act(g, "p0", { type: "lord-aid", targets: ["p4"] });
  assert.throws(() => act(g, "p1", { type: "spear", cards: [a, b] }));
  delete me(g).equipment.weapon;
  me(g, "p1").equipment.weapon = spear;
  g = act(g, "p1", { type: "spear", cards: [a, b] });
  assert.equal(g.pending?.kind, "respond");
  assertConservation(g);
});
test("Zhuge Liang may provide his last Slash against himself after target validation", () => {
  let g = liubei();
  me(g, "p1").general = "zhugeliang";
  const id = give(g, "p1", "slash");
  g = act(g, "p0", { type: "lord-aid", targets: ["p1"] });
  g = act(g, "p1", { type: "respond", card: id });
  assert.equal(me(g, "p1").hand.length, 0);
  assert.equal(g.pending?.kind, "respond");
  assert.equal(g.pending?.actor, "p1");
  g = act(g, "p1", { type: "pass" });
  assert.equal(me(g, "p1").hp, 3);
});
test("Jijiang can supply a Savage Assault or Duel response without using the play-phase Slash allowance", () => {
  let g = liubei();
  g.turn = "p4";
  const duel = give(g, "p4", "duel"),
    slash = give(g, "p1", "slash");
  g = nullPass(act(g, "p4", { type: "play", card: duel, targets: ["p0"] }));
  g = act(g, "p0", { type: "lord-aid" });
  g = act(g, "p1", { type: "respond", card: slash });
  assert.equal(g.pending?.kind, "respond");
  assert.equal(g.pending?.actor, "p4");
  assert.equal(g.slashUsed, 0);
  assertConservation(g);
});
test("Hujia does not skip known Wei helpers with empty hands", () => {
  let g = hurtCao();
  g = act(g, "p0", { type: "lord-aid" });
  aid(g, "p1", "jink");
  g = act(g, "p1", { type: "pass" });
  aid(g, "p2", "jink");
});
test("Hujia can use Qingguo but only fulfills one of Wushuang's two Jinks", () => {
  let g = caocao();
  const id = give(g, "p1", "slash", (c) => c.suit === "spade");
  g = hurtCao(g, true);
  g = act(g, "p0", { type: "lord-aid" });
  g = act(g, "p1", { type: "convert", skill: "qingguo", card: id });
  assert.equal(g.pending?.kind, "respond");
  assert.equal(g.pending?.actor, "p0");
  assert.equal(g.pending?.kind === "respond" && g.pending.remaining, 1);
  assert.equal(me(g).hp, 5);
  assertConservation(g);
});
test("Hujia helper Eight Diagram works despite Qinggang ignoring only the lord's armor", () => {
  let g = caocao();
  equip(g, "p1", "eight_diagram", "armor");
  equip(g, "p4", "qinggang_sword", "weapon");
  g = hurtCao(g);
  top(g, (c) => c.suit === "heart");
  g = act(g, "p0", { type: "lord-aid" });
  assert.equal(project(g, "p1").pending?.armorAllowed, true);
  g = act(g, "p1", { type: "armor" });
  assert.equal(me(g).hp, 5);
  assert.notEqual(g.pending?.kind, "lordAid");
  assertConservation(g);
});
test("a black Hujia armor judgment cannot be repeated within the same assistance request", () => {
  let g = caocao();
  equip(g, "p1", "eight_diagram", "armor");
  g = hurtCao(g);
  top(g, (c) => c.suit === "spade");
  g = act(g, "p0", { type: "lord-aid" });
  g = act(g, "p1", { type: "armor" });
  aid(g, "p1", "jink");
  assert.equal(project(g, "p1").pending?.armorAllowed, false);
  assert.throws(() => act(g, "p1", { type: "armor" }));
});
test("Hujia Guo Jia can obtain the armor judgment through Tiandu before aiding", () => {
  let g = caocao();
  me(g, "p1").general = "guojia";
  me(g, "p3").general = null;
  equip(g, "p1", "eight_diagram", "armor");
  const id = top(g, (c) => c.name === "jink");
  g = hurtCao(g, true);
  g = act(g, "p0", { type: "lord-aid" });
  g = act(g, "p1", { type: "armor" });
  assert.equal(g.pending?.kind, "tiandu");
  g = act(g, "p1", { type: "invoke" });
  assert(me(g, "p1").hand.includes(id));
  assert.equal(g.pending?.kind, "respond");
  assert.equal(g.pending?.kind === "respond" && g.pending.remaining, 1);
});
test("lord aid serialization and duplicate helper requests neither reveal hands nor supply twice", () => {
  let g = liubei();
  const id = give(g, "p1", "slash");
  g = act(g, "p0", { type: "lord-aid", targets: ["p4"] });
  const v = project(g, "p2");
  assert(!("resume" in v.pending!));
  assert(!JSON.stringify(v.pending).includes(id));
  g = JSON.parse(JSON.stringify(g));
  const env = { revision: g.revision, requestId: "lord-aid-retry-001" };
  g = applyAction(g, "p1", { type: "respond", card: id }, env, () => 0);
  assert.equal(
    applyAction(g, "p1", { type: "respond", card: id }, env, () => 0),
    g,
  );
  assert.equal(g.slashUsed, 1);
  assertConservation(g);
});
test("an unsuccessful Hujia request cannot repeat for the same demand, but Cao Cao may still use his own Jink", () => {
  let g = caocao();
  const jink = give(g, "p0", "jink");
  g = act(hurtCao(g), "p0", { type: "lord-aid" });
  while (g.pending?.kind === "lordAid")
    g = act(g, g.pending.actor, { type: "pass" });
  assert.equal(g.pending?.kind, "respond");
  assert.equal(project(g, "p0").pending?.aidTried, true);
  assert.throws(() => act(g, "p0", { type: "lord-aid" }), /已经/);
  g = act(g, "p0", { type: "respond", card: jink });
  assert.equal(me(g).hp, 5);
  assertConservation(g);
});
test("Wushuang's second Jink demand allows a fresh Hujia request", () => {
  let g = caocao();
  const a = give(g, "p1", "jink"),
    b = give(g, "p1", "jink");
  g = act(hurtCao(g, true), "p0", { type: "lord-aid" });
  g = act(g, "p1", { type: "respond", card: a });
  assert.equal(project(g, "p0").pending?.aidTried, false);
  g = act(g, "p0", { type: "lord-aid" });
  g = act(g, "p1", { type: "respond", card: b });
  assert.equal(me(g).hp, 5);
  assert.equal(g.pending, null);
  assertConservation(g);
});
test("Jijiang supplies Collateral's locked Slash using Liu Bei's own weapon", () => {
  let g = liubei();
  const weapon = equip(g, "p0", "double_sword", "weapon"),
    collateral = give(g, "p4", "collateral"),
    slash = give(g, "p1", "slash");
  me(g, "p2").sex = "female";
  g.turn = "p4";
  g = nullPass(
    act(g, "p4", { type: "play", card: collateral, targets: ["p0", "p2"] }),
  );
  assert.equal(g.pending?.kind, "collateral");
  g = act(g, "p0", { type: "lord-aid" });
  assert.deepEqual(project(g, "p1").pending?.targets, ["p2"]);
  assert.throws(
    () => act(g, "p1", { type: "respond", card: slash, targets: ["p3"] }),
    /目标/,
  );
  g = act(g, "p1", { type: "respond", card: slash });
  assert.equal(g.pending?.kind, "weapon");
  assert.equal(g.pending?.actor, "p0");
  assert.equal(me(g).equipment.weapon, weapon);
  assert.equal(g.slashUsed, 0);
  assertConservation(g);
});
test("an empty-handed Liu Bei can request Jijiang for Blade's follow-up Slash", () => {
  let g = liubei();
  equip(g, "p0", "blade", "weapon");
  const first = give(g, "p0", "slash"),
    follow = give(g, "p1", "slash"),
    jink = give(g, "p4", "jink");
  g = act(g, "p0", { type: "play", card: first, targets: ["p4"] });
  g = act(g, "p4", { type: "respond", card: jink });
  assert.equal(g.pending?.kind, "weapon");
  assert.equal(me(g).hand.length, 0);
  g = act(g, "p0", { type: "lord-aid" });
  g = act(g, "p1", { type: "respond", card: follow });
  assert.equal(g.pending?.actor, "p4");
  g = act(g, "p4", { type: "pass" });
  assert.equal(me(g, "p4").hp, 3);
  assert.equal(g.slashUsed, 1);
  assertConservation(g);
});
test("Hujia armor judgment uses the helper as judgment owner and supports Guicai", () => {
  let g = caocao();
  me(g, "p2").general = "simayi";
  equip(g, "p1", "eight_diagram", "armor");
  top(g, (c) => c.suit === "spade");
  const red = give(g, "p2", "jink");
  g = act(hurtCao(g), "p0", { type: "lord-aid" });
  g = act(g, "p1", { type: "armor" });
  assert.equal(g.pending?.kind, "guicai");
  assert.equal(project(g, "p2").pending?.target, "p1");
  g = act(g, "p2", { type: "respond", card: red });
  assert.equal(me(g).hp, 5);
  assert.equal(g.pending, null);
  assertConservation(g);
});
test("Jianxiong takes the damaging physical Slash after damage, optionally", () => {
  let g = caocao();
  g.turn = "p4";
  const id = give(g, "p4", "slash");
  g = act(g, "p4", { type: "play", card: id, targets: ["p0"] });
  g = act(g, "p0", { type: "pass" });
  assert.equal(g.pending?.kind, "jianxiong");
  assert(g.processing.includes(id));
  g = act(g, "p0", { type: "invoke" });
  assert(me(g).hand.includes(id));
  assert(!g.discard.includes(id));
  assertConservation(g);
});
test("a rescued Cao Cao receives the Jianxiong choice only after leaving the dying window", () => {
  let g = caocao();
  me(g).hp = 1;
  const peach = give(g, "p4", "peach");
  g = act(hurtCao(g), "p0", { type: "pass" });
  assert.equal(g.pending?.kind, "rescue");
  assert.equal(g.pending?.actor, "p4");
  g = act(g, "p4", { type: "respond", card: peach });
  assert.equal(g.pending?.kind, "jianxiong");
  assert.equal(me(g).hp, 1);
  assertConservation(g);
});
test("Jianxiong waits for dying rescue and is unavailable when Cao Cao dies", () => {
  let g = caocao();
  me(g).hp = 1;
  g.turn = "p4";
  const id = give(g, "p4", "slash");
  g = act(g, "p4", { type: "play", card: id, targets: ["p0"] });
  g = act(g, "p0", { type: "pass" });
  assert.equal(g.pending?.kind, "rescue");
  g = rescuePass(g);
  assert.equal(me(g).alive, false);
  assert.notEqual(g.pending?.kind, "jianxiong");
  assertConservation(g);
});
test("Jianxiong collects both Spear subcards rather than the virtual ID", () => {
  let g = caocao();
  g.turn = "p4";
  equip(g, "p4", "spear", "weapon");
  const a = give(g, "p4", "jink"),
    b = give(g, "p4", "peach");
  g = act(g, "p4", { type: "spear", cards: [a, b], targets: ["p0"] });
  g = act(g, "p0", { type: "pass" });
  assert.equal(g.pending?.kind, "jianxiong");
  g = act(g, "p0", { type: "invoke" });
  assert(me(g).hand.includes(a));
  assert(me(g).hand.includes(b));
  assertConservation(g);
});
test("Jianxiong acquisition of a converted Halberd Slash preserves later target effects", () => {
  let g = fixture();
  me(g).general = "zhaoyun";
  me(g, "p1").general = "caocao";
  equip(g, "p0", "halberd", "weapon");
  const id = give(g, "p0", "jink");
  g = act(g, "p0", {
    type: "convert",
    skill: "longdan",
    card: id,
    targets: ["p1", "p2", "p3"],
  });
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.pending?.kind, "jianxiong");
  g = act(g, "p1", { type: "invoke" });
  assert(me(g, "p1").hand.includes(id));
  assert.equal(g.pending?.actor, "p2");
  assertConservation(g);
  g = act(g, "p2", { type: "pass" });
  g = act(g, "p3", { type: "pass" });
  assert.equal(me(g, "p2").hp, 3);
  assert.equal(me(g, "p3").hp, 3);
  assertConservation(g);
});
test("Jianxiong can take a resolving AOE while remaining targets continue", () => {
  let g = fixture();
  me(g, "p1").general = "caocao";
  const id = give(g, "p0", "archery_attack");
  g = nullPass(act(g, "p0", { type: "play", card: id }));
  g = act(g, "p1", { type: "pass" });
  assert.equal(g.pending?.kind, "jianxiong");
  g = act(g, "p1", { type: "invoke" });
  assert(me(g, "p1").hand.includes(id));
  let n = 0;
  while (g.pending) {
    assert(++n < 80);
    g = act(g, g.pending.actor, { type: "pass" });
  }
  for (const p of g.players.filter((p) => p.id !== "p0")) assert.equal(p.hp, 3);
  assertConservation(g);
});
test("Jianxiong retains an AOE's physical cause after Ganglie kills its source", () => {
  let g = fixture();
  me(g).role = "loyalist";
  me(g).hp = 1;
  me(g, "p1").general = "xiahoudun";
  me(g, "p2").role = "lord";
  me(g, "p2").general = "caocao";
  const aoe = give(g, "p0", "archery_attack");
  top(g, (c) => c.suit !== "heart");
  g = nullPass(act(g, "p0", { type: "play", card: aoe }));
  g = act(g, "p1", { type: "pass" });
  g = act(g, "p1", { type: "invoke" });
  g = nullPass(rescuePass(act(g, "p0", { type: "pass" })));
  assert.equal(me(g).alive, false);
  assert.equal(g.pending?.actor, "p2");
  g = act(g, "p2", { type: "pass" });
  assert.equal(g.pending?.kind, "jianxiong");
  g = act(g, "p2", { type: "invoke" });
  assert(me(g, "p2").hand.includes(aoe));
  g = nullPass(g);
  assert.equal(g.pending?.actor, "p3");
  assertConservation(g);
});
test("Jianxiong takes Lightning itself rather than its judgment card", () => {
  let g = caocao();
  me(g, "p1").general = null;
  me(g, "p2").general = null;
  me(g, "p3").general = null;
  const lightning = putJudgment(g, "p0", "lightning"),
    judged = top(g, (c) => c.suit === "spade" && c.rank >= 2 && c.rank <= 9);
  g.turn = "p4";
  g = act(g, "p4", { type: "end" });
  g = nullPass(g);
  assert.equal(g.pending?.kind, "jianxiong");
  g = act(g, "p0", { type: "invoke" });
  assert(me(g).hand.includes(lightning));
  assert(!me(g).hand.includes(judged));
  assertConservation(g);
});
test("Jianxiong cannot collect Ganglie skill damage or its discarded judgment", () => {
  let g = caocao();
  me(g, "p1").general = "xiahoudun";
  me(g, "p2").general = null;
  me(g, "p3").general = null;
  const slash = give(g, "p0", "slash");
  top(g, (c) => c.suit !== "heart");
  g = act(g, "p0", { type: "play", card: slash, targets: ["p1"] });
  g = act(g, "p1", { type: "pass" });
  g = act(g, "p1", { type: "invoke" });
  g = act(g, "p0", { type: "pass" });
  assert.notEqual(g.pending?.kind, "jianxiong");
  assert.equal(me(g).hp, 4);
  assertConservation(g);
});
test("Jianxiong invocation is deduplicated and its queued cause never leaks private state", () => {
  let g = caocao();
  g.turn = "p4";
  const slash = give(g, "p4", "slash");
  g = act(g, "p4", { type: "play", card: slash, targets: ["p0"] });
  g = act(g, "p0", { type: "pass" });
  assert.equal(g.pending?.kind, "jianxiong");
  const v = project(g, "p2");
  assert(!("resume" in v.pending!));
  assert(!("tasks" in v));
  const env = { revision: g.revision, requestId: "jianxiong-once-001" };
  g = applyAction(
    JSON.parse(JSON.stringify(g)),
    "p0",
    { type: "invoke" },
    env,
    () => 0,
  );
  assert.equal(
    applyAction(g, "p0", { type: "invoke" }, env, () => 0),
    g,
  );
  assert.equal(me(g).hand.filter((x) => x === slash).length, 1);
  assertConservation(g);
});
