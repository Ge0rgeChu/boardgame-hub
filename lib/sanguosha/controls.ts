import type { project } from "./engine";
import { hasSkill } from "./skills";
export type TableView = ReturnType<typeof project>;
export type Mode =
  | "normal"
  | "wusheng"
  | "longdan"
  | "qingguo"
  | "qixi"
  | "jijiu"
  | "spear"
  | "zhiheng"
  | "qingnang"
  | "tuxi"
  | "fanjian"
  | "jieyin"
  | "guose"
  | "liuli"
  | "lijian"
  | "rende"
  | "jijiang";
const range: Record<string, number> = {
  crossbow: 1,
  double_sword: 2,
  qinggang_sword: 2,
  blade: 3,
  spear: 3,
  axe: 3,
  halberd: 4,
  kylin_bow: 5,
  ice_sword: 2,
};
/** A missing mode denotes an existing classic identity game. */
export function slashLimit(
  g: TableView,
  p: TableView["players"][number],
  weapon: string | null = p.equipment.weapon?.name ?? null,
) {
  if (weapon === "crossbow" || hasSkill(p, "paoxiao")) return Infinity;
  return g.mode === "landlord" && p.role === "lord" ? 2 : 1;
}
/** Hints use only the viewer's projection; server validation remains authoritative. */
export function selection(
  g: TableView,
  viewer: string,
  mode: Mode,
  ids: string[],
  targets: string[],
) {
  const me = g.players.find((p) => p.id === viewer)!,
    pending = g.pending;
  const own = [...(me.hand ?? []), ...Object.values(me.equipment)],
    cards = ids.map((id) => own.find((c) => c.id === id)).filter((c) => !!c);
  const turn = g.status === "active" && (pending ? pending.actor === viewer : g.turn === viewer);
  const materials =
    mode === "wusheng" ||
    mode === "qixi" ||
    mode === "jijiu" ||
    mode === "zhiheng" ||
    mode === "guose" ||
    mode === "liuli" ||
    mode === "lijian" ||
    pending?.kind === "feiyang" ||
    (pending?.kind === "weapon" && pending.weapon === "axe");
  const equipment = { ...me.equipment };
  if (mode === "wusheng" || mode === "liuli")
    for (const [slot, c] of Object.entries(equipment))
      if (ids.includes(c.id)) delete equipment[slot];
  const living = g.players.filter((p) => p.alive);
  const dist = (from: string, to: string) => {
    const a = living.findIndex((p) => p.id === from),
      b = living.findIndex((p) => p.id === to),
      delta = Math.abs(a - b),
      f = g.players.find((p) => p.id === from)!,
      t = g.players.find((p) => p.id === to)!;
    const e = from === viewer ? equipment : f.equipment;
    return Math.max(
      1,
      Math.min(delta, living.length - delta) -
        (e.offensive ? 1 : 0) +
        (t.equipment.defensive ? 1 : 0) -
        (hasSkill(f, "mashu") ? 1 : 0),
    );
  };
  const name =
    mode === "jijiang" || mode === "spear" || mode === "wusheng"
      ? "slash"
      : mode === "guose"
        ? "indulgence"
        : mode === "qixi"
          ? "dismantlement"
          : mode === "longdan"
            ? cards[0]?.name === "jink"
              ? "slash"
              : "jink"
            : mode === "qingguo"
              ? "jink"
              : mode === "jijiu"
                ? "peach"
                : cards[0]?.name;
  let min = 0,
    max = 0;
  const tuxi = pending?.kind === "drawSkill" && pending.skill === "tuxi";
  const emptyKongcheng = (p: TableView["players"][number]) =>
    hasSkill(p, "kongcheng") && p.handCount === 0;
  if ((mode === "rende" || mode === "jijiang") && !pending && g.phase === "play") {
    min = max = 1;
  } else if (mode === "liuli" && pending?.kind === "liuli") {
    min = max = 1;
  } else if (mode === "lijian" && !pending && g.phase === "play") {
    min = max = 2;
  } else if (pending?.kind === "yijiGive") {
    min = 1;
    max = 1;
  } else if (tuxi) {
    min = 1;
    max = 2;
  } else if (mode === "fanjian" && !pending && g.phase === "play") {
    min = 1;
    max = 1;
  } else if (mode === "jieyin" && !pending && g.phase === "play") {
    min = 1;
    max = 1;
  } else if (mode === "qingnang") {
    min = 1;
    max = 1;
  } else if (!pending && g.phase === "play" && mode !== "zhiheng") {
    if (name === "slash") {
      min = 1;
      max =
        equipment.weapon?.name === "halberd" &&
        me.handCount === 1 &&
        ids.length === 1 &&
        (me.hand ?? []).some((c) => c.id === ids[0])
          ? 3
          : 1;
    } else if (["duel", "snatch", "dismantlement", "indulgence"].includes(name ?? "")) {
      min = 1;
      max = 1;
    } else if (name === "collateral") {
      min = 2;
      max = 2;
    }
  } else if (
    pending?.kind === "collateral" &&
    equipment.weapon?.name === "halberd" &&
    me.handCount === 1 &&
    ids.length === 1
  )
    max = 2;
  function targetReason(id: string): string | null {
    if (!turn) return "当前由其他玩家操作。";
    if (!max) return "这项操作无需指定目标。";
    const t = g.players.find((p) => p.id === id);
    if (!t?.alive) return "该角色不存在或已阵亡。";
    if (mode === "rende") {
      if (pending || g.phase !== "play" || !hasSkill(me, "rende")) return "当前不能发动仁德。";
      return id !== viewer ? null : "仁德必须交给其他角色。";
    }
    if (mode === "liuli") {
      if (pending?.kind !== "liuli" || !hasSkill(me, "liuli")) return "当前不能发动流离。";
      if (id === viewer) return "流离不能转给自己。";
      if (id === pending.source) return "流离不能转给出杀者。";
      if (emptyKongcheng(t)) return "空城：没有手牌，不能成为杀的目标。";
      const attackRange = range[equipment.weapon?.name ?? ""] ?? 1;
      return dist(viewer, id) <= attackRange
        ? null
        : `弃牌后距离${dist(viewer, id)}，超出攻击范围${attackRange}。`;
    }
    if (mode === "lijian") {
      if (pending || g.phase !== "play" || !hasSkill(me, "lijian")) return "当前不能发动离间。";
      if (g.skillUses.includes("lijian")) return "本阶段已发动过离间。";
      if (id === viewer) return "离间必须选择其他角色。";
      if (t.sex !== "male") return "离间只能选择男性角色。";
      if (targets.length === 0) return null;
      if (id === targets[0]) return "必须选择另一名决斗角色。";
      return emptyKongcheng(t) ? "空城：不能作为离间的决斗目标。" : null;
    }
    if (pending?.kind === "yijiGive") return null;
    if (tuxi) {
      if (id === viewer) return "突袭必须选择其他角色。";
      return t.handCount > 0 ? null : "该角色没有手牌，不能成为突袭目标。";
    }
    if (mode === "jieyin") {
      if (pending || g.phase !== "play" || !hasSkill(me, "jieyin")) return "当前不能发动结姻。";
      if (g.skillUses.includes("jieyin")) return "本阶段已发动过结姻。";
      if (me.handCount < 2) return "结姻需要两张手牌。";
      if (id === viewer) return "结姻必须选择另一名角色。";
      if (t.sex !== "male") return "结姻只能选择男性角色。";
      return t.hp < t.maxHp ? null : "该角色体力已满，结姻需要受伤男性。";
    }
    if (mode === "qingnang") return t.hp < t.maxHp ? null : "青囊需要选择已受伤的角色。";
    if (mode === "fanjian") {
      if (pending || g.phase !== "play" || !hasSkill(me, "fanjian")) return "当前不能发动反间。";
      if (g.skillUses.includes("fanjian")) return "本阶段已发动过反间。";
      if (!(me.handCount > 0)) return "没有手牌，不能发动反间。";
      return id !== viewer ? null : "反间必须选择其他角色。";
    }
    if (name === "collateral" && !pending) {
      if (targets.length === 0) {
        if (id === viewer) return "借刀先选择其他持武器角色。";
        return t.equipment.weapon ? null : "该角色没有装备武器。";
      }
      const holder = g.players.find((p) => p.id === targets[0])!;
      if (id === holder.id) return "杀的目标不能是持刀者自己。";
      if (emptyKongcheng(t)) return "空城：没有手牌，不能成为杀的目标。";
      const attackRange = range[holder.equipment.weapon?.name ?? ""] ?? 1;
      return dist(holder.id, id) <= attackRange
        ? null
        : `与持刀者距离${dist(holder.id, id)}，超出其攻击范围${attackRange}。`;
    }
    if (id === viewer) return "这张牌不能指定自己。";
    if (["slash", "duel"].includes(name ?? "") && emptyKongcheng(t))
      return "空城：没有手牌，不能成为杀或决斗的新目标。";
    if (["snatch", "indulgence"].includes(name ?? "") && hasSkill(t, "qianxun"))
      return "谦逊：不能成为顺手牵羊或乐不思蜀的目标。";
    if (name === "slash") {
      if (id === pending?.target) return "必选的出杀目标已经固定，不需要再次选择。";
      const attackRange = range[equipment.weapon?.name ?? ""] ?? 1;
      return dist(viewer, id) <= attackRange
        ? null
        : `距离${dist(viewer, id)}，超出攻击范围${attackRange}。`;
    }
    if (name === "snatch" && !hasSkill(me, "qicai") && dist(viewer, id) > 1)
      return `距离${dist(viewer, id)}，顺手牵羊要求距离1。`;
    if (
      ["snatch", "dismantlement"].includes(name ?? "") &&
      t.handCount + Object.keys(t.equipment).length + t.judging.length === 0
    )
      return "该角色的手牌、装备和判定区都没有可选的牌。";
    if (name === "indulgence" && t.judging.some((c) => c.name === "indulgence"))
      return "该角色的判定区已有乐不思蜀。";
    return null;
  }
  function targetAllowed(id: string) {
    return targetReason(id) === null;
  }
  let valid = turn && cards.length === ids.length && targets.length >= min && targets.length <= max;
  if (name === "collateral" && !pending && targets.length === 2) {
    const holder = g.players.find((p) => p.id === targets[0]),
      victim = g.players.find((p) => p.id === targets[1]);
    valid =
      valid &&
      !!holder?.alive &&
      !!victim?.alive &&
      holder.id !== viewer &&
      holder.id !== victim.id &&
      !emptyKongcheng(victim) &&
      !!holder.equipment.weapon &&
      dist(holder.id, victim.id) <= (range[holder.equipment.weapon.name] ?? 1);
  } else if (mode === "lijian") {
    valid =
      valid &&
      !pending &&
      g.phase === "play" &&
      targets.length === 2 &&
      new Set(targets).size === 2 &&
      targets.every((id) => {
        const t = g.players.find((p) => p.id === id);
        return !!t?.alive && t.sex === "male" && id !== viewer;
      }) &&
      !emptyKongcheng(g.players.find((p) => p.id === targets[1])!);
  } else if (targets.some((id) => !targetAllowed(id))) valid = false;
  if (mode === "rende")
    valid =
      valid &&
      !pending &&
      g.phase === "play" &&
      hasSkill(me, "rende") &&
      ids.length > 0 &&
      new Set(ids).size === ids.length &&
      cards.every((c) => (me.hand ?? []).some((h) => h.id === c.id));
  else if (mode === "jijiang")
    valid =
      valid &&
      !pending &&
      g.phase === "play" &&
      (g.mode ?? "identity") === "identity" &&
      me.role === "lord" &&
      hasSkill(me, "jijiang") &&
      ids.length === 0;
  else if (mode === "liuli")
    valid = valid && pending?.kind === "liuli" && hasSkill(me, "liuli") && ids.length === 1;
  else if (mode === "lijian")
    valid =
      valid &&
      !pending &&
      g.phase === "play" &&
      hasSkill(me, "lijian") &&
      !g.skillUses.includes("lijian") &&
      ids.length === 1;
  else if (mode === "guose")
    valid =
      valid &&
      !pending &&
      g.phase === "play" &&
      hasSkill(me, "guose") &&
      ids.length === 1 &&
      cards[0]?.suit === "diamond";
  else if (pending?.kind === "yijiGive")
    valid =
      valid &&
      mode === "normal" &&
      ids.length === 1 &&
      !!pending.cards?.some((c) => c.id === ids[0]);
  else if (pending?.kind === "guicai")
    valid =
      valid &&
      mode === "normal" &&
      ids.length === 1 &&
      (me.hand ?? []).some((c) => c.id === ids[0]);
  else if (mode === "jieyin")
    valid =
      valid &&
      !pending &&
      g.phase === "play" &&
      hasSkill(me, "jieyin") &&
      !g.skillUses.includes("jieyin") &&
      ids.length === 2 &&
      new Set(ids).size === 2 &&
      cards.every((c) => (me.hand ?? []).some((h) => h.id === c.id));
  else if (mode === "fanjian")
    valid =
      valid &&
      !pending &&
      g.phase === "play" &&
      hasSkill(me, "fanjian") &&
      !g.skillUses.includes("fanjian") &&
      me.handCount > 0 &&
      ids.length === 0;
  else if (tuxi) valid = valid && ids.length === 0;
  else if (mode === "zhiheng") valid = valid && ids.length > 0;
  else if (mode === "qingnang")
    valid = valid && ids.length === 1 && (me.hand ?? []).some((c) => c.id === ids[0]);
  else if (mode === "spear")
    valid =
      valid && ids.length === 2 && cards.every((c) => (me.hand ?? []).some((h) => h.id === c.id));
  else if (mode === "qingguo")
    valid =
      valid &&
      hasSkill(me, "qingguo") &&
      (pending?.kind === "respond" || pending?.kind === "lordAid") &&
      pending.need === "jink" &&
      ids.length === 1 &&
      ["spade", "club"].includes(cards[0]?.suit ?? "") &&
      (me.hand ?? []).some((c) => c.id === ids[0]);
  else if (mode !== "normal")
    valid =
      valid &&
      ids.length === 1 &&
      (mode === "longdan"
        ? ["slash", "jink"].includes(cards[0]?.name ?? "") &&
          (me.hand ?? []).some((c) => c.id === ids[0])
        : mode === "qixi"
          ? ["spade", "club"].includes(cards[0]?.suit ?? "")
          : ["heart", "diamond"].includes(cards[0]?.suit ?? ""));
  else if (!pending && g.phase === "discard")
    valid =
      valid &&
      ids.length === Math.max(0, me.handCount - me.hp) &&
      cards.every((c) => (me.hand ?? []).some((h) => h.id === c.id));
  else if (pending?.kind === "ganglieCost")
    valid =
      valid && ids.length === 2 && cards.every((c) => (me.hand ?? []).some((h) => h.id === c.id));
  else if (pending?.kind === "feiyang")
    valid =
      valid &&
      mode === "normal" &&
      ids.length === 2 &&
      new Set(ids).size === 2 &&
      me.judging.length > 0;
  else if (pending?.kind === "doubleSword")
    valid = valid && ids.length === 1 && (me.hand ?? []).some((c) => c.id === ids[0]);
  else if (pending?.kind === "weapon" && pending.weapon === "axe")
    valid = valid && ids.length === 2 && !ids.includes(me.equipment.weapon?.id ?? "");
  else valid = valid && ids.length === 1 && (me.hand ?? []).some((c) => c.id === ids[0]);
  if (
    mode !== "rende" &&
    mode !== "liuli" &&
    mode !== "lijian" &&
    mode !== "jieyin" &&
    mode !== "fanjian" &&
    mode !== "qingnang" &&
    mode !== "zhiheng" &&
    !tuxi &&
    g.phase !== "discard" &&
    pending?.kind !== "doubleSword" &&
    pending?.kind !== "ganglieCost" &&
    pending?.kind !== "feiyang" &&
    pending?.kind !== "guicai" &&
    pending?.kind !== "yijiGive" &&
    !(pending?.kind === "weapon" && pending.weapon === "axe")
  ) {
    if (!pending) {
      if (["jink", "nullification"].includes(name ?? "")) valid = false;
      if (name === "peach" && me.hp >= me.maxHp) valid = false;
      if (name === "slash" && g.slashUsed >= slashLimit(g, me, equipment.weapon?.name ?? null))
        valid = false;
      if (name === "lightning" && me.judging.some((c) => c.name === "lightning")) valid = false;
    } else {
      const need =
        pending.kind === "respond" || pending.kind === "lordAid"
          ? pending.need
          : pending.kind === "rescue"
            ? "peach"
            : pending.kind === "nullify"
              ? "nullification"
              : pending.kind === "collateral" ||
                  (pending.kind === "weapon" && pending.weapon === "blade")
                ? "slash"
                : null;
      if (!need || name !== need) valid = false;
      if (
        pending.kind === "collateral" ||
        (pending.kind === "weapon" && pending.weapon === "blade")
      ) {
        const victim = g.players.find((p) => p.id === pending.target);
        if (victim && emptyKongcheng(victim)) valid = false;
      }
    }
  }
  return {
    valid,
    materials,
    targetAllowed,
    targetReason,
    maxTargets: max,
    hint:
      pending?.kind === "feiyang"
        ? "选择两张不同的手牌或装备作为费用，再选择自己判定区的一张牌移除；也可放弃。"
        : pending?.kind === "lordAid"
          ? `代主公提供${pending.need === "slash" ? "杀" : "闪"}。目标已固定，不需要重新选择；可放弃。`
          : mode === "rende"
            ? "选择任意数量的手牌和一名其他角色；本回合累计给出至少两张时回复 1 点体力。"
            : mode === "jijiang"
              ? "选择主公攻击范围内的一名合法目标，请其他蜀势力角色提供杀。"
              : mode === "liuli"
                ? "选择一张手牌或装备，再选一名你弃牌后的攻击范围内角色；不能选出杀者、自己或空城角色。"
                : mode === "lijian"
                  ? "选择一张手牌或装备，再依次选决斗发起者和目标（目标先出杀）。两人须为其他男性，空城只能选作发起者。"
                  : pending?.kind === "guicai"
                    ? "选择一张手牌替换当前判定牌，或放弃鬼才。不能用装备区的牌。"
                    : pending?.kind === "yijiGive"
                      ? "从本次遗计牌中选一张，再选一名存活角色（可选自己），逐张分配。"
                      : mode === "jieyin"
                        ? "选择两张不同手牌和一名其他受伤男性。双方各回复 1 点体力；你可以未受伤。"
                        : mode === "fanjian"
                          ? "选择一名其他角色。随机抽出一张手牌，猜错先受到 1 点伤害；结算后存活才获得该牌。"
                          : pending?.kind === "ganglieCost"
                            ? "选择两张不同的手牌弃置（不能用装备），或选择受到 1 点伤害。"
                            : tuxi
                              ? "选择一至两名有手牌的其他角色。"
                              : g.phase === "discard" && !pending
                                ? `请选择 ${Math.max(0, me.handCount - me.hp)} 张手牌弃置。`
                                : max
                                  ? `选择 ${min === max ? min : `${min}–${max}`} 名目标；可选目标已启用。`
                                  : !ids.length
                                    ? materials
                                      ? "先选择可用的手牌或装备作为材料。"
                                      : "先选择一张可用手牌；需要目标时，再点选角色。"
                                    : !valid
                                      ? "所选牌不符合当前操作，请更换手牌或使用适用的技能。"
                                      : "这项操作不需要指定目标，可以确认。",
  };
}
