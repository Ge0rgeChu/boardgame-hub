import test from "node:test";
import assert from "node:assert/strict";
import { project, type Game } from "../../src/lib/sanguosha/engine";
import { selection, type TableView } from "../../src/lib/sanguosha/controls";
import { availableModes, cardState, nextCards, request } from "../../src/lib/sanguosha/interaction";
import { fixture, give, equip, putJudgment } from "./sanguosha-fixtures";

type Prompt = NonNullable<TableView["pending"]>;
function projectedPrompt(g: Game, kind: Prompt["kind"], extra: Record<string, unknown> = {}) {
  return { ...project(g, "p0"), pending: { kind, actor: "p0", ...extra } } as TableView;
}

test("Single-card play replaces the old card; explicit fees and multiple materials accumulate", () => {
  const g = fixture(),
    first = give(g, "p0", "slash"),
    second = give(g, "p0", "jink");
  let v = project(g, "p0");
  assert.deepEqual(nextCards(v, "p0", "normal", [first], second), [second]);
  assert.deepEqual(nextCards(v, "p0", "normal", [first], first), []);
  g.players[0].general = "sunquan";
  v = project(g, "p0");
  assert.deepEqual(nextCards(v, "p0", "zhiheng", [first], second), [first, second]);
  assert.deepEqual(nextCards(v, "p0", "zhiheng", [first, second], first), [second]);
});

test("Slash remains selectable before a target is chosen, but not with no legal target", () => {
  const g = fixture(),
    id = give(g, "p0", "slash");
  let v = project(g, "p0");
  assert.equal(selection(v, "p0", "normal", [id], []).valid, false);
  assert.equal(cardState(v, "p0", "normal", id).selectable, true);
  g.players.slice(2).forEach((p) => (p.alive = false));
  g.players[1].general = "zhugeliang";
  v = project(g, "p0");
  assert.equal(cardState(v, "p0", "normal", id).selectable, false);
  assert.match(cardState(v, "p0", "normal", id).reason, /目标/);
});

test("Direct-card reasons distinguish response-only cards, full health and spent Slash limit", () => {
  const g = fixture(),
    jink = give(g, "p0", "jink"),
    nullify = give(g, "p0", "nullification"),
    peach = give(g, "p0", "peach"),
    slash = give(g, "p0", "slash");
  const check = (id: string) => cardState(project(g, "p0"), "p0", "normal", id);
  assert.match(check(jink).reason, /响应/);
  assert.match(check(nullify).reason, /响应窗口/);
  assert.match(check(peach).reason, /已满/);
  g.slashUsed = 1;
  assert.equal(check(slash).selectable, false);
  assert.match(check(slash).reason, /已使用过杀/);
  equip(g, "p0", "crossbow", "weapon");
  assert.equal(check(slash).selectable, true);
  g.players[0].hp--;
  assert.equal(check(peach).selectable, true);
});

test("Collateral searches the ordered holder/victim path instead of rejecting an unfinished choice", () => {
  const g = fixture(),
    id = give(g, "p0", "collateral");
  assert.equal(cardState(project(g, "p0"), "p0", "normal", id).selectable, false);
  equip(g, "p2", "crossbow", "weapon");
  const v = project(g, "p0");
  assert.equal(selection(v, "p0", "normal", [id], []).valid, false);
  assert.equal(selection(v, "p0", "normal", [id], ["p2"]).valid, false);
  assert.equal(cardState(v, "p0", "normal", id).selectable, true);
  assert.equal(cardState(v, "p0", "normal", id, [], ["p2"]).selectable, true);
  assert.equal(selection(v, "p0", "normal", [id], ["p2", "p1"]).valid, true);
});

test("Conversion alternatives are explicit and consuming a weapon recomputes attack reach", () => {
  const g = fixture();
  g.players[0].general = "guanyu";
  const redJink = give(g, "p0", "jink"),
    bow = equip(g, "p0", "kylin_bow", "weapon");
  const v = project(g, "p0");
  const direct = cardState(v, "p0", "normal", redJink);
  assert.equal(direct.selectable, false);
  assert.ok(direct.alternatives?.some((m) => m.mode === "wusheng"));
  assert.equal(cardState(v, "p0", "wusheng", redJink).selectable, true);
  assert.equal(selection(v, "p0", "wusheng", [bow], ["p2"]).valid, false);
  assert.equal(selection(v, "p0", "wusheng", [bow], ["p1"]).valid, true);
  assert.equal(cardState(v, "p0", "wusheng", bow, [], ["p2"]).selectable, true);
});

test("Spear can select the first material only when a second hand card can complete it", () => {
  const g = fixture(),
    id = give(g, "p0", "slash"),
    weapon = equip(g, "p0", "spear", "weapon");
  assert.equal(cardState(project(g, "p0"), "p0", "spear", id).selectable, false);
  const other = give(g, "p0", "jink"),
    v = project(g, "p0");
  assert.equal(cardState(v, "p0", "spear", id).selectable, true);
  assert.equal(cardState(v, "p0", "spear", other, [id]).selectable, true);
  assert.equal(cardState(v, "p0", "spear", weapon).selectable, false);
  assert.deepEqual(nextCards(v, "p0", "spear", [id], other), [id, other]);
});

test("Discard counts stay exact without enumerating every subset or allowing equipped cards", () => {
  const g = fixture(),
    ids = Array.from({ length: 6 }, () => give(g, "p0", "slash")),
    weapon = equip(g, "p0", "crossbow", "weapon");
  g.players[0].hp = 2;
  g.phase = "discard";
  const v = project(g, "p0"),
    r = request(v, "p0");
  assert.equal(r.kind, "discard");
  assert.equal(r.requiredCards, 4);
  assert.equal(r.maxCards, 4);
  assert.equal(cardState(v, "p0", "normal", ids[0]).selectable, true);
  assert.equal(cardState(v, "p0", "normal", weapon).selectable, false);
  assert.deepEqual(nextCards(v, "p0", "normal", ids.slice(0, 4), ids[4]), ids.slice(0, 4));
  assert.equal(selection(v, "p0", "normal", ids.slice(0, 4), []).valid, true);
});

test("Mode eligibility cannot be inferred by blindly trying every Mode against selection", () => {
  const g = fixture(),
    id = give(g, "p0", "slash"),
    v = project(g, "p0");
  // selection is a completeness helper whose caller already filters mode ownership.
  assert.equal(selection(v, "p0", "zhiheng", [id], []).valid, true);
  assert.equal(
    availableModes(v, "p0").some(([m]) => m === "zhiheng"),
    false,
  );
  assert.equal(cardState(v, "p0", "zhiheng", id).selectable, false);
  g.players[0].general = "sunquan";
  g.skillUses.push("zhiheng");
  assert.equal(cardState(project(g, "p0"), "p0", "zhiheng", id).selectable, false);
});

test("Every projected pending kind has a purpose-built request and required windows cannot pass", () => {
  const g = fixture(),
    card = give(g, "p0", "slash");
  const cases: [Prompt["kind"], string, Record<string, unknown>?][] = [
    ["lordAid", "respond", { need: "slash", lord: "p1", targets: ["p2"] }],
    ["jianxiong", "invoke"],
    ["liuli", "respond"],
    ["guanxing", "invoke"],
    ["biyue", "invoke"],
    ["guanxingArrange", "arrange", { cards: [] }],
    ["lossSkill", "invoke", { skill: "lianying" }],
    ["guicai", "respond"],
    ["tiandu", "invoke"],
    ["fankui", "invoke"],
    ["yiji", "invoke"],
    ["yijiGive", "give", { cards: [] }],
    ["luoshen", "invoke"],
    ["jizhi", "invoke"],
    ["fanjian", "choose"],
    ["ganglie", "invoke"],
    ["ganglieCost", "discard"],
    ["tieji", "invoke"],
    ["drawSkill", "target", { skill: "tuxi" }],
    ["keji", "invoke"],
    ["weapon", "invoke", { weapon: "ice_sword" }],
    ["doubleSword", "discard"],
    ["iceDiscard", "choose", { target: "p1", remaining: 2 }],
    ["nullify", "respond"],
    ["respond", "respond", { need: "jink", source: "p1", remaining: 2 }],
    ["rescue", "respond", { victim: "p1" }],
    ["choose", "choose", { target: "p1", mode: "snatch" }],
    ["grace", "market"],
    ["collateral", "respond", { target: "p1" }],
  ];
  for (const [kind, expected, extra] of cases) {
    const v = projectedPrompt(g, kind, extra),
      r = request(v, "p0");
    assert.equal(r.kind, expected, kind);
    if (expected === "invoke") {
      assert.equal(r.selection, "none", kind);
      assert.equal(cardState(v, "p0", "normal", card).selectable, false, kind);
    }
    if (["guanxingArrange", "yijiGive", "fanjian", "iceDiscard", "choose", "grace"].includes(kind))
      assert.equal(r.passLabel, null, kind);
    else assert.ok(r.passLabel, kind);
  }
  for (const skill of ["luoyi", "yingzi"]) {
    assert.equal(request(projectedPrompt(g, "drawSkill", { skill }), "p0").kind, "invoke");
  }
  assert.equal(
    request(projectedPrompt(g, "weapon", { weapon: "double_sword" }), "p0").kind,
    "invoke",
  );
  assert.equal(request(projectedPrompt(g, "weapon", { weapon: "axe" }), "p0").requiredCards, 2);
  assert.equal(request(projectedPrompt(g, "weapon", { weapon: "blade" }), "p0").kind, "respond");
  assert.equal(request(projectedPrompt(g, "weapon", { weapon: "kylin_bow" }), "p0").kind, "choose");
});

test("Yiji exposes only this viewer's allowed private pool, not unrelated hand cards", () => {
  const g = fixture(),
    a = give(g, "p0", "slash"),
    b = give(g, "p0", "jink"),
    old = give(g, "p0", "peach");
  g.pending = { kind: "yijiGive", actor: "p0", cards: [a, b], remaining: 1 };
  const own = project(g, "p0"),
    other = project(g, "p1");
  assert.equal(request(own, "p0").kind, "give");
  assert.equal(cardState(own, "p0", "normal", a).selectable, true);
  assert.equal(cardState(own, "p0", "normal", old).selectable, false);
  assert.equal(other.pending?.cards, null);
  assert.equal(request(other, "p1").kind, "wait");
  assert.equal(cardState(other, "p1", "normal", a).selectable, false);
});

test("Lord aid preserves fixed targets and offers only the helper's eligible conversions", () => {
  const g = fixture();
  g.players[1].general = "zhenji";
  const blackCard = give(g, "p1", "slash", (c) => c.suit === "spade" || c.suit === "club");
  g.pending = {
    kind: "lordAid",
    actor: "p1",
    lord: "p0",
    need: "jink",
    use: "response",
    targets: ["p2"],
    order: ["p1"],
    index: 0,
    armorAttempted: false,
    resume: null,
  };
  const v = project(g, "p1"),
    r = request(v, "p1", "qingguo");
  assert.equal(r.kind, "respond");
  assert.match(r.instruction, /目标已由主公固定/);
  assert.equal(cardState(v, "p1", "normal", blackCard).selectable, false);
  assert.equal(cardState(v, "p1", "qingguo", blackCard).selectable, true);
  assert.equal(selection(v, "p1", "qingguo", [blackCard], []).valid, true);
  assert.equal(selection(v, "p1", "qingguo", [blackCard], ["p2"]).valid, false);
  assert.ok(r.passLabel);
});

test("Axe excludes itself while allowing two other equipment/hand materials", () => {
  const g = fixture(),
    axe = equip(g, "p0", "axe", "weapon"),
    horse = equip(g, "p0", "chitu", "offensive"),
    hand = give(g, "p0", "jink");
  const v = projectedPrompt(g, "weapon", { weapon: "axe", target: "p1" });
  assert.equal(cardState(v, "p0", "normal", axe).selectable, false);
  assert.match(cardState(v, "p0", "normal", axe).reason, /贯石斧/);
  assert.equal(cardState(v, "p0", "normal", horse).selectable, true);
  assert.equal(cardState(v, "p0", "normal", hand, [horse]).selectable, true);
});

test("No-card response remains an explicit optional response, with no mutation or auto pass", () => {
  const g = fixture(),
    v = projectedPrompt(g, "nullify", { target: "p1", canceled: false });
  const before = JSON.stringify(v);
  const r = request(v, "p0");
  assert.equal(r.kind, "respond");
  assert.equal(r.requiredCards, 1);
  assert.equal(r.passLabel, "不使用无懈");
  assert.equal(JSON.stringify(v), before);
  g.status = "finished";
  assert.equal(request(project(g, "p0"), "p0").kind, "finished");
});

test("Target explanations keep the existing distance and consumed-weapon restrictions", () => {
  const g = fixture(),
    slash = give(g, "p0", "slash");
  let controls = selection(project(g, "p0"), "p0", "normal", [slash], []);
  assert.equal(controls.targetAllowed("p2"), false);
  assert.match(controls.targetReason("p2") ?? "", /距离2.*攻击范围1/);
  const bow = equip(g, "p0", "kylin_bow", "weapon");
  controls = selection(project(g, "p0"), "p0", "normal", [slash], []);
  assert.equal(controls.targetAllowed("p2"), true);
  assert.equal(controls.targetReason("p2"), null);
  g.players[0].general = "guanyu";
  controls = selection(project(g, "p0"), "p0", "wusheng", [bow], []);
  assert.equal(controls.targetAllowed("p2"), false);
  assert.match(controls.targetReason("p2") ?? "", /攻击范围1/);
});

test("Kongcheng and Qianxun explanations use public skills without changing target permission", () => {
  const g = fixture(),
    slash = give(g, "p0", "slash"),
    snatch = give(g, "p0", "snatch");
  g.players[1].general = "zhugeliang";
  let controls = selection(project(g, "p0"), "p0", "normal", [slash], []);
  assert.equal(controls.targetAllowed("p1"), false);
  assert.match(controls.targetReason("p1") ?? "", /空城/);
  give(g, "p1", "peach");
  controls = selection(project(g, "p0"), "p0", "normal", [slash], []);
  assert.equal(controls.targetAllowed("p1"), true);
  assert.equal(controls.targetReason("p1"), null);
  g.players[1].general = "luxun";
  controls = selection(project(g, "p0"), "p0", "normal", [snatch], []);
  assert.equal(controls.targetAllowed("p1"), false);
  assert.match(controls.targetReason("p1") ?? "", /谦逊/);
});

test("Empty zones and duplicate delayed tricks explain why a nearby role cannot be selected", () => {
  const g = fixture(),
    snatch = give(g, "p0", "snatch"),
    indulgence = give(g, "p0", "indulgence");
  let controls = selection(project(g, "p0"), "p0", "normal", [snatch], []);
  assert.equal(controls.targetAllowed("p1"), false);
  assert.match(controls.targetReason("p1") ?? "", /都没有可选/);
  putJudgment(g, "p1", "indulgence");
  controls = selection(project(g, "p0"), "p0", "normal", [indulgence], []);
  assert.equal(controls.targetAllowed("p1"), false);
  assert.match(controls.targetReason("p1") ?? "", /已有乐不思蜀/);
  controls = selection(project(g, "p0"), "p0", "normal", [snatch], []);
  assert.equal(controls.targetAllowed("p1"), true);
  assert.equal(controls.targetReason("p1"), null);
});

test("Collateral explains the current ordered target role and retains self as a possible victim", () => {
  const g = fixture(),
    card = give(g, "p0", "collateral");
  let controls = selection(project(g, "p0"), "p0", "normal", [card], []);
  assert.match(controls.targetReason("p1") ?? "", /没有装备武器/);
  equip(g, "p1", "crossbow", "weapon");
  controls = selection(project(g, "p0"), "p0", "normal", [card], []);
  assert.equal(controls.targetAllowed("p1"), true);
  controls = selection(project(g, "p0"), "p0", "normal", [card], ["p1"]);
  assert.equal(controls.targetAllowed("p1"), false);
  assert.match(controls.targetReason("p1") ?? "", /持刀者自己/);
  assert.equal(controls.targetAllowed("p0"), true);
  assert.equal(controls.targetReason("p0"), null);
});

test("Jieyin explains gender and injury while preserving the original skill limits", () => {
  const g = fixture();
  g.players[0].general = "sunshangxiang";
  const cards = [give(g, "p0", "slash"), give(g, "p0", "jink")];
  g.players[1].sex = "female";
  g.players[2].sex = "male";
  let controls = selection(project(g, "p0"), "p0", "jieyin", cards, []);
  assert.equal(controls.targetAllowed("p1"), false);
  assert.match(controls.targetReason("p1") ?? "", /男性/);
  assert.equal(controls.targetAllowed("p2"), false);
  assert.match(controls.targetReason("p2") ?? "", /体力已满/);
  g.players[2].hp--;
  controls = selection(project(g, "p0"), "p0", "jieyin", cards, []);
  assert.equal(controls.targetAllowed("p2"), true);
  assert.equal(controls.targetReason("p2"), null);
  g.skillUses.push("jieyin");
  controls = selection(project(g, "p0"), "p0", "jieyin", cards, []);
  assert.equal(controls.targetAllowed("p2"), false);
  assert.match(controls.targetReason("p2") ?? "", /已发动过/);
});
