// This is a bounded regression driver, not product AI or balance evaluation.
import test from "node:test";
import assert from "node:assert/strict";
import {
  createGame,
  applyAction,
  project,
  assertConservation,
  type Game,
  type Action,
} from "../lib/sanguosha/engine";
import { selection, type Mode, type TableView } from "../lib/sanguosha/controls";
import { ENABLED_GENERALS, coreGeneral, hasSkill } from "../lib/sanguosha/skills";
import { applyTimeout } from "../lib/sanguosha/timeout";

function randomSource(seed: number) {
  let state = seed >>> 0;
  return (size: number) => {
    assert(Number.isInteger(size) && size > 0);
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state % size;
  };
}
type Card = NonNullable<TableView["players"][number]["hand"]>[number];
const pairs = <T>(items: T[]) => items.flatMap((a, i) => items.slice(i + 1).map((b) => [a, b]));
const score = (c: Card) =>
  ({
    slash: 100,
    duel: 95,
    savage_assault: 90,
    archery_attack: 90,
    peach: 85,
    ex_nihilo: 80,
    dismantlement: 60,
    snatch: 55,
    collateral: 50,
    indulgence: 45,
    lightning: 10,
    jink: 0,
    nullification: 0,
  })[c.name] ?? 30;
function checkPrivacy(g: Game) {
  assertConservation(g);
  for (const seat of g.players) {
    const v = project(g, seat.id);
    assert.deepEqual(
      v.players.find((x) => x.id === seat.id)?.hand?.map((c) => c.id),
      seat.hand,
      "own hand projection changed",
    );
    for (const other of v.players) {
      assert(other.id === seat.id || other.hand === null, "opponent hand leaked");
      if (other.id !== seat.id && other.alive && other.role !== "lord" && g.status === "active")
        assert.equal(other.role, null);
    }
    for (const key of ["deck", "tasks", "receipts", "virtual"])
      assert(!(key in v), `private ${key} exposed`);
    if (v.pending) {
      for (const key of [
        "resume",
        "judgment",
        "finishCard",
        "effect",
        "order",
        "index",
        "armorAttempted",
      ])
        assert(!(key in v.pending), `private pending ${key} exposed`);
      if (
        (v.pending.kind === "guanxingArrange" || v.pending.kind === "yijiGive") &&
        v.pending.actor !== seat.id
      )
        assert.equal(v.pending.cards, null);
      if (v.pending.kind === "guanxingArrange" && v.pending.actor !== seat.id) {
        const actorView = project(g, v.pending.actor);
        const staged =
          actorView.pending?.kind === "guanxingArrange" ? (actorView.pending.cards ?? []) : [];
        assert(
          !v.processing.some((c) => staged.some((h) => h.id === c.id)),
          "Guanxing private cards leaked through processing",
        );
      }
    }
  }
}
interface Controller {
  lastTurn: string;
  aidTried: boolean;
  random: (size: number) => number;
}
function chooseAction(view: TableView, actor: string, bot: Controller): Action {
  const p = view.pending,
    self = view.players.find((x) => x.id === actor)!;
  assert(self.alive);
  assert.equal(p?.actor ?? view.turn, actor);
  const hand = [...(self.hand ?? [])],
    equipment = Object.values(self.equipment),
    own = [...hand, ...equipment],
    living = view.players.filter((x) => x.alive);
  const targetSets: string[][] = [
    [],
    ...living.map((x) => [x.id]),
    ...living.flatMap((a) => living.filter((b) => b.id !== a.id).map((b) => [a.id, b.id])),
  ];
  const valid = (mode: Mode, ids: string[], targets: string[]) =>
    selection(view, actor, mode, ids, targets).valid;
  const modes: Mode[] = ["normal"],
    playing = !p && view.phase === "play";
  const slashResponse =
    ((p?.kind === "respond" || p?.kind === "lordAid") && p.need === "slash") ||
    p?.kind === "collateral" ||
    (p?.kind === "weapon" && p.weapon === "blade");
  if (hasSkill(self, "wusheng") && (playing || slashResponse)) modes.push("wusheng");
  if (
    hasSkill(self, "longdan") &&
    (playing || p?.kind === "respond" || p?.kind === "lordAid" || slashResponse)
  )
    modes.push("longdan");
  if (
    hasSkill(self, "qingguo") &&
    (p?.kind === "respond" || p?.kind === "lordAid") &&
    p.need === "jink"
  )
    modes.push("qingguo");
  for (const mode of ["qixi", "guose"] as const)
    if (hasSkill(self, mode) && playing) modes.push(mode);
  if (hasSkill(self, "jijiu") && p?.kind === "rescue" && view.turn !== actor) modes.push("jijiu");
  if (self.equipment.weapon?.name === "spear" && (playing || slashResponse)) modes.push("spear");
  function candidate(mode: Mode, materials: string[], targets: string[]): Action {
    if (mode === "normal") {
      if (
        (!p && view.phase === "discard") ||
        p?.kind === "ganglieCost" ||
        p?.kind === "doubleSword" ||
        (p?.kind === "weapon" && p.weapon === "axe")
      )
        return { type: "discard", cards: materials };
      if (p?.kind === "yijiGive") return { type: "give", card: materials[0], target: targets[0] };
      return p
        ? { type: "respond", card: materials[0], targets }
        : { type: "play", card: materials[0], targets };
    }
    if (mode === "spear") return { type: "spear", cards: materials, targets };
    if (mode === "liuli")
      return { type: "skill", skill: "liuli", cards: materials, target: targets[0] };
    if (mode === "lijian") return { type: "skill", skill: "lijian", cards: materials, targets };
    if (mode === "fanjian") return { type: "skill", skill: "fanjian", target: targets[0] };
    if (mode === "jieyin" || mode === "qingnang" || mode === "rende")
      return { type: "skill", skill: mode, cards: materials, target: targets[0] };
    if (mode === "zhiheng") return { type: "skill", skill: "zhiheng", cards: materials };
    if (mode === "tuxi") return { type: "skill", skill: "tuxi", targets };
    if (mode === "jijiang") return { type: "lord-aid", targets };
    return {
      type: "convert",
      skill: mode as "wusheng" | "longdan" | "qingguo" | "qixi" | "jijiu" | "guose",
      card: materials[0],
      targets,
    };
  }
  function find(mode: Mode, materials: string[][], sets = targetSets): Action | undefined {
    for (const ids of materials)
      for (const targets of sets)
        if (valid(mode, ids, targets)) return candidate(mode, ids, targets);
  }
  function response(): Action | undefined {
    const ordered = [...hand].sort((a, b) => score(a) - score(b));
    for (const mode of modes) {
      const mats =
        mode === "spear"
          ? pairs(ordered).map((v) => v.map((c) => c.id))
          : (mode === "normal" || mode === "longdan" || mode === "qingguo"
              ? ordered
              : [...ordered, ...equipment]
            ).map((c) => [c.id]);
      const a = find(mode, mats);
      if (a) return a;
    }
  }
  if (p) {
    if (p.kind === "grace") {
      assert(view.market.length > 0);
      return { type: "take", card: view.market[0].id };
    }
    if (
      p.kind === "choose" ||
      p.kind === "iceDiscard" ||
      (p.kind === "weapon" && p.weapon === "kylin_bow")
    ) {
      if (p.kind === "weapon" && bot.random(3) === 0) return { type: "pass" };
      const target = living.find((x) => x.id === p.target)!;
      assert(target);
      if (p.kind === "weapon") {
        const mount = target.equipment.offensive ?? target.equipment.defensive;
        assert(mount);
        return { type: "choose", zone: "equipment", card: mount.id };
      }
      if (target.handCount) return { type: "choose", zone: "hand" };
      const equip = Object.values(target.equipment)[0];
      if (equip) return { type: "choose", zone: "equipment", card: equip.id };
      assert(p.kind === "choose" && target.judging.length);
      return { type: "choose", zone: "judging", card: target.judging[0].id };
    }
    if (p.kind === "guanxingArrange") {
      assert(p.cards);
      return { type: "arrange", top: p.cards.map((c) => c.id), bottom: [] };
    }
    if (p.kind === "yijiGive") {
      assert(p.cards?.length);
      const ids = [p.cards[0].id];
      assert(valid("normal", ids, [actor]));
      return { type: "give", card: ids[0], target: actor };
    }
    if (p.kind === "fanjian")
      return {
        type: "suit",
        suit: (["spade", "heart", "club", "diamond"] as const)[bot.random(4)],
      };
    if (p.kind === "guicai") {
      if (bot.random(2)) {
        const a = find(
          "normal",
          hand.map((c) => [c.id]),
          [[]],
        );
        if (a) return a;
      }
      return { type: "pass" };
    }
    if (p.kind === "liuli") {
      if (bot.random(2)) {
        const a = find(
          "liuli",
          own.map((c) => [c.id]),
        );
        if (a) return a;
      }
      return { type: "pass" };
    }
    if (
      p.kind === "ganglieCost" ||
      p.kind === "doubleSword" ||
      (p.kind === "weapon" && p.weapon === "axe")
    ) {
      if (bot.random(2)) {
        const count = p.kind === "doubleSword" ? 1 : 2,
          mats =
            count === 1
              ? hand.map((c) => [c.id])
              : pairs(p.kind === "weapon" ? own : hand).map((v) => v.map((c) => c.id));
        const a = find("normal", mats, [[]]);
        if (a) return a;
      }
      return { type: "pass" };
    }
    if (p.kind === "drawSkill" && p.skill === "tuxi") {
      const ids = living
        .filter((x) => x.id !== actor && x.handCount > 0)
        .slice(0, 2)
        .map((x) => x.id);
      if (ids.length && valid("tuxi", [], ids))
        return { type: "skill", skill: "tuxi", targets: ids };
      return { type: "pass" };
    }
    if (
      p.kind === "respond" ||
      p.kind === "collateral" ||
      (p.kind === "weapon" && p.weapon === "blade")
    ) {
      const need = p.kind === "respond" ? p.need : "slash",
        faction = coreGeneral(need === "slash" ? "liubei" : "caocao").faction;
      const eligible =
        self.role === "lord" &&
        ((need === "slash" && hasSkill(self, "jijiang")) ||
          (need === "jink" && hasSkill(self, "hujia")));
      const helpers = living.some(
        (x) => x.id !== actor && x.general !== null && coreGeneral(x.general).faction === faction,
      );
      if (eligible && helpers && !p.aidTried) return { type: "lord-aid" };
    }
    if ((p.kind === "respond" || p.kind === "lordAid") && p.armorAllowed && bot.random(2))
      return { type: "armor" };
    if (
      p.kind === "respond" ||
      p.kind === "collateral" ||
      p.kind === "lordAid" ||
      (p.kind === "weapon" && p.weapon === "blade")
    ) {
      const a = response();
      return a ?? { type: "pass" };
    }
    if (p.kind === "rescue") {
      if (p.victim === actor) {
        const a = response();
        if (a) return a;
      }
      return { type: "pass" };
    }
    if (p.kind === "nullify") {
      if (bot.random(6) === 0) {
        const a = response();
        if (a) return a;
      }
      return { type: "pass" };
    }
    if (
      [
        "lossSkill",
        "jizhi",
        "tiandu",
        "fankui",
        "yiji",
        "luoshen",
        "guanxing",
        "biyue",
        "ganglie",
        "tieji",
        "keji",
        "jianxiong",
        "drawSkill",
      ].includes(p.kind)
    )
      return { type: bot.random(4) ? "invoke" : "pass" };
    if (p.kind === "weapon" && ["double_sword", "ice_sword"].includes(p.weapon ?? ""))
      return { type: bot.random(2) ? "invoke" : "pass" };
    throw Error(`driver has no handler for public pending ${p.kind}`);
  }
  if (view.phase === "discard") {
    const cards = hand
      .sort((a, b) => score(a) - score(b))
      .slice(0, Math.max(0, self.handCount - self.hp))
      .map((c) => c.id);
    assert(valid("normal", cards, []));
    return { type: "discard", cards };
  }
  assert.equal(view.phase, "play");
  const ordered = [...hand].sort((a, b) => score(b) - score(a));
  for (const c of ordered) {
    const a = find("normal", [[c.id]]);
    if (a) return a;
  }
  for (const mode of modes.filter((m) => m !== "normal")) {
    const mats =
      mode === "spear" ? pairs(hand).map((v) => v.map((c) => c.id)) : own.map((c) => [c.id]);
    const a = find(mode, mats);
    if (a) return a;
  }
  for (const mode of ["fanjian", "lijian", "qingnang", "jieyin", "zhiheng"] as const) {
    if (!hasSkill(self, mode) || view.skillUses.includes(mode)) continue;
    const mats =
      mode === "fanjian"
        ? [[]]
        : mode === "jieyin"
          ? pairs(hand).map((v) => v.map((c) => c.id))
          : own.map((c) => [c.id]);
    const a = find(mode, mats);
    if (a) return a;
  }
  if (hasSkill(self, "rende") && (view.rendeGiven ?? 0) < 2 && hand.length > 3) {
    const a = find("rende", [[hand[hand.length - 1].id]]);
    if (a) return a;
  }
  if (hasSkill(self, "kurou") && self.hp > 2 && hand.length < 2 && bot.random(2))
    return { type: "skill", skill: "kurou" };
  if (self.role === "lord" && hasSkill(self, "jijiang") && !bot.aidTried) {
    bot.aidTried = true;
    const a = find("jijiang", [[]]);
    if (a) return a;
  }
  return { type: "end" };
}

// Fixed roles make the two lord fixtures exercise their faction's public aid
// windows. The deck and all random choices remain deterministic. These are
// regression fixtures, not product AI, strategy quality or balance evaluation.
const groups = [
  ["liubei", "guanyu", "zhangfei", "zhaoyun", "machao"],
  ["caocao", "simayi", "guojia", "zhenji", "zhangliao"],
  ["sunquan", "zhouyu", "ganning", "huanggai", "daqiao"],
  ["luxun", "sunshangxiang", "zhugeliang", "huangyueying", "diaochan"],
  ["lvbu", "huatuo", "lvmeng", "xuchu", "xiahoudun"],
] as const;
assert.deepEqual(
  [...groups.flat()].sort(),
  [...ENABLED_GENERALS].sort(),
  "all classic generals must be covered exactly once",
);
for (const [group, generals] of groups.entries())
  for (const seed of [181, 947]) {
    test(`classic five-seat projected match group${group + 1} seed${seed}`, (t) => {
      const random = randomSource(seed + group * 5045),
        bot: Controller = { lastTurn: "", aidTried: false, random };
      let g = createGame(
          generals.map((general, i) => ({ id: `p${i}`, name: `玩家${i}`, general })),
          true,
          random,
          { roles: ["lord", "loyalist", "rebel", "rebel", "renegade"] },
        ),
        steps = 0;
      const seenPending = new Set<string>();
      checkPrivacy(g);
      while (g.status === "active" && steps < 2500) {
        const actor = g.pending?.actor ?? g.turn,
          view = project(g, actor);
        if (view.pending) seenPending.add(view.pending.kind);
        if (bot.lastTurn !== view.turn) {
          bot.lastTurn = view.turn;
          bot.aidTried = false;
        }
        const action = chooseAction(view, actor, bot),
          beforeRevision = g.revision;
        // Deliberately no catch: a supposedly valid UI choice rejected by the engine,
        // invariant failure, unexpected pending or runtime error must fail the test.
        assert.doesNotThrow(
          () => {
            g = applyAction(
              g,
              actor,
              action,
              { revision: g.revision, requestId: `projected-match-${group}-${seed}-${++steps}` },
              random,
            );
          },
          JSON.stringify({
            group: group + 1,
            seed,
            steps,
            actor,
            phase: view.phase,
            pending: view.pending,
            action,
          }),
        );
        assert.equal(g.revision, beforeRevision + 1);
        // Each next action resumes JSON state as persisted by the real room layer.
        g = JSON.parse(JSON.stringify(g)) as Game;
        checkPrivacy(g);
      }
      assert.equal(
        g.status,
        "finished",
        `group${group + 1}/seed${seed} stalled after ${steps} transitions`,
      );
      assert(g.winner);
      if (group < 2)
        assert(seenPending.has("lordAid"), "lord fixture must reach a faction aid window");
      t.diagnostic(
        `${steps} transitions, winner ${g.winner}, pending ${[...seenPending].sort().join(",")}`,
      );
    });
  }

// Same matches with seats randomly letting the room timer expire: every pending
// window the bots reach must accept one of the conservative timeout defaults.
for (const [group, generals] of groups.entries())
  test(`classic five-seat match with timeouts group${group + 1}`, (t) => {
    const random = randomSource(7331 + group * 101),
      bot: Controller = { lastTurn: "", aidTried: false, random };
    let g = createGame(
        generals.map((general, i) => ({ id: `p${i}`, name: `玩家${i}`, general })),
        true,
        random,
        { roles: ["lord", "loyalist", "rebel", "rebel", "renegade"] },
      ),
      steps = 0,
      timeouts = 0;
    const timedOut = new Set<string>();
    while (g.status === "active" && steps < 3000) {
      const actor = g.pending?.actor ?? g.turn,
        view = project(g, actor),
        before = g.revision,
        requestId = `timeout-match-${group}-${++steps}`;
      if (bot.lastTurn !== view.turn) {
        bot.lastTurn = view.turn;
        bot.aidTried = false;
      }
      if (random(3) === 0) {
        timedOut.add(g.pending?.kind ?? g.phase);
        timeouts++;
        g = applyTimeout(g, requestId, random);
      } else
        g = applyAction(
          g,
          actor,
          chooseAction(view, actor, bot),
          { revision: g.revision, requestId },
          random,
        );
      assert.equal(g.revision, before + 1);
      assertConservation(g);
      g = JSON.parse(JSON.stringify(g)) as Game;
    }
    assert.ok(timeouts > 0);
    t.diagnostic(
      `${steps} transitions, ${timeouts} timeouts over ${[...timedOut].sort().join(",")}`,
    );
  });
