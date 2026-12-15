import type { project } from "./engine";
import type { Lang, Params } from "../i18n/core";
import { cardName, promptText, skillName, type SgsPromptKey } from "./prompts";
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
  lang: Lang = "zh",
) {
  const me = g.players.find((p) => p.id === viewer)!,
    pending = g.pending,
    t = (key: SgsPromptKey, params?: Params) => promptText(lang, key, params),
    skill = (id: string) => ({ skill: skillName(id, lang) });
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
    if (!turn) return t("sgs.prompt.target.notYourTurn");
    if (!max) return t("sgs.prompt.target.none");
    const target = g.players.find((p) => p.id === id);
    if (!target?.alive) return t("sgs.prompt.target.gone");
    if (mode === "rende") {
      if (pending || g.phase !== "play" || !hasSkill(me, "rende"))
        return t("sgs.prompt.target.cantUse", skill("rende"));
      return id !== viewer ? null : t("sgs.prompt.target.giveOther", skill("rende"));
    }
    if (mode === "liuli") {
      if (pending?.kind !== "liuli" || !hasSkill(me, "liuli"))
        return t("sgs.prompt.target.cantUse", skill("liuli"));
      if (id === viewer) return t("sgs.prompt.target.notSelf", skill("liuli"));
      if (id === pending.source) return t("sgs.prompt.target.notSource", skill("liuli"));
      if (emptyKongcheng(target)) return t("sgs.prompt.target.emptySlash", skill("kongcheng"));
      const attackRange = range[equipment.weapon?.name ?? ""] ?? 1;
      return dist(viewer, id) <= attackRange
        ? null
        : t("sgs.prompt.target.liuliRange", { distance: dist(viewer, id), range: attackRange });
    }
    if (mode === "lijian") {
      if (pending || g.phase !== "play" || !hasSkill(me, "lijian"))
        return t("sgs.prompt.target.cantUse", skill("lijian"));
      if (g.skillUses.includes("lijian"))
        return t("sgs.prompt.target.usedThisPhase", skill("lijian"));
      if (id === viewer) return t("sgs.prompt.target.other", skill("lijian"));
      if (target.sex !== "male") return t("sgs.prompt.target.male", skill("lijian"));
      if (targets.length === 0) return null;
      if (id === targets[0]) return t("sgs.prompt.target.anotherDuelist");
      return emptyKongcheng(target)
        ? t("sgs.prompt.target.emptyDuel", {
            skill: skillName("kongcheng", lang),
            source: skillName("lijian", lang),
          })
        : null;
    }
    if (pending?.kind === "yijiGive") return null;
    if (tuxi) {
      if (id === viewer) return t("sgs.prompt.target.other", skill("tuxi"));
      return target.handCount > 0 ? null : t("sgs.prompt.target.noHand", skill("tuxi"));
    }
    if (mode === "jieyin") {
      if (pending || g.phase !== "play" || !hasSkill(me, "jieyin"))
        return t("sgs.prompt.target.cantUse", skill("jieyin"));
      if (g.skillUses.includes("jieyin"))
        return t("sgs.prompt.target.usedThisPhase", skill("jieyin"));
      if (me.handCount < 2) return t("sgs.prompt.target.twoCards", skill("jieyin"));
      if (id === viewer) return t("sgs.prompt.target.another", skill("jieyin"));
      if (target.sex !== "male") return t("sgs.prompt.target.male", skill("jieyin"));
      return target.hp < target.maxHp ? null : t("sgs.prompt.target.jieyinFull", skill("jieyin"));
    }
    if (mode === "qingnang")
      return target.hp < target.maxHp ? null : t("sgs.prompt.target.wounded", skill("qingnang"));
    if (mode === "fanjian") {
      if (pending || g.phase !== "play" || !hasSkill(me, "fanjian"))
        return t("sgs.prompt.target.cantUse", skill("fanjian"));
      if (g.skillUses.includes("fanjian"))
        return t("sgs.prompt.target.usedThisPhase", skill("fanjian"));
      if (!(me.handCount > 0)) return t("sgs.prompt.target.noHandSelf", skill("fanjian"));
      return id !== viewer ? null : t("sgs.prompt.target.other", skill("fanjian"));
    }
    if (name === "collateral" && !pending) {
      if (targets.length === 0) {
        if (id === viewer) return t("sgs.prompt.target.holderFirst");
        return target.equipment.weapon ? null : t("sgs.prompt.target.noWeapon");
      }
      const holder = g.players.find((p) => p.id === targets[0])!;
      if (id === holder.id) return t("sgs.prompt.target.notHolder");
      if (emptyKongcheng(target)) return t("sgs.prompt.target.emptySlash", skill("kongcheng"));
      const attackRange = range[holder.equipment.weapon?.name ?? ""] ?? 1;
      return dist(holder.id, id) <= attackRange
        ? null
        : t("sgs.prompt.target.holderRange", {
            distance: dist(holder.id, id),
            range: attackRange,
          });
    }
    if (id === viewer) return t("sgs.prompt.target.notYourself");
    if (["slash", "duel"].includes(name ?? "") && emptyKongcheng(target))
      return t("sgs.prompt.target.emptyNew", skill("kongcheng"));
    if (["snatch", "indulgence"].includes(name ?? "") && hasSkill(target, "qianxun"))
      return t("sgs.prompt.target.modest", skill("qianxun"));
    if (name === "slash") {
      if (id === pending?.target) return t("sgs.prompt.target.fixed");
      const attackRange = range[equipment.weapon?.name ?? ""] ?? 1;
      return dist(viewer, id) <= attackRange
        ? null
        : t("sgs.prompt.target.range", { distance: dist(viewer, id), range: attackRange });
    }
    if (name === "snatch" && !hasSkill(me, "qicai") && dist(viewer, id) > 1)
      return t("sgs.prompt.target.snatch", { distance: dist(viewer, id) });
    if (
      ["snatch", "dismantlement"].includes(name ?? "") &&
      target.handCount + Object.keys(target.equipment).length + target.judging.length === 0
    )
      return t("sgs.prompt.target.nothing");
    if (name === "indulgence" && target.judging.some((c) => c.name === "indulgence"))
      return t("sgs.prompt.target.contented");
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
        ? t("sgs.prompt.hint.feiyang")
        : pending?.kind === "lordAid"
          ? t("sgs.prompt.hint.lordAid", {
              card: cardName(pending.need === "slash" ? "slash" : "jink", lang),
            })
          : mode === "rende"
            ? t("sgs.prompt.hint.rende")
            : mode === "jijiang"
              ? t("sgs.prompt.hint.jijiang")
              : mode === "liuli"
                ? t("sgs.prompt.hint.liuli")
                : mode === "lijian"
                  ? t("sgs.prompt.hint.lijian")
                  : pending?.kind === "guicai"
                    ? t("sgs.prompt.hint.guicai", skill("guicai"))
                    : pending?.kind === "yijiGive"
                      ? t("sgs.prompt.hint.yijiGive", skill("yiji"))
                      : mode === "jieyin"
                        ? t("sgs.prompt.hint.jieyin")
                        : mode === "fanjian"
                          ? t("sgs.prompt.hint.fanjian")
                          : pending?.kind === "ganglieCost"
                            ? t("sgs.prompt.hint.ganglieCost")
                            : tuxi
                              ? t("sgs.prompt.hint.tuxi")
                              : g.phase === "discard" && !pending
                                ? t("sgs.prompt.hint.discard", {
                                    count: Math.max(0, me.handCount - me.hp),
                                  })
                                : max
                                  ? min === max
                                    ? t("sgs.prompt.hint.targets", { count: min })
                                    : t("sgs.prompt.hint.targetRange", { min, max })
                                  : !ids.length
                                    ? materials
                                      ? t("sgs.prompt.hint.materials")
                                      : t("sgs.prompt.hint.pick")
                                    : !valid
                                      ? t("sgs.prompt.hint.invalid")
                                      : t("sgs.prompt.hint.noTarget"),
  };
}
