import type { Lang, Params } from "../i18n/core";
import { selection as checkSelection, slashLimit, type Mode, type TableView } from "./controls";
import { cardName, promptText, skillName, type SgsPromptKey } from "./prompts";
import { hasSkill } from "./skills";

export type InteractionKind =
  | "play"
  | "respond"
  | "discard"
  | "invoke"
  | "choose"
  | "market"
  | "arrange"
  | "give"
  | "target"
  | "wait"
  | "finished";

export interface InteractionRequest {
  kind: InteractionKind;
  selection: "single" | "multiple" | "none";
  requiredCards: number;
  maxCards: number;
  cardZone: "hand" | "materials" | "pool" | "none";
  title: string;
  instruction: string;
  confirmLabel: string;
  passLabel: string | null;
  orderedTargets?: string[];
}

export interface CardState {
  selectable: boolean;
  reason: string;
  alternatives?: { mode: Mode; label: string }[];
}

const red = (suit: string) => suit === "heart" || suit === "diamond";
const black = (suit: string) => suit === "spade" || suit === "club";

/** These are the existing UI's mode gates, not an alternative rules engine. */
export function availableModes(g: TableView, viewer: string, lang: Lang = "zh"): [Mode, string][] {
  const me = g.players.find((p) => p.id === viewer),
    p = g.pending,
    skill = (id: string) => skillName(id, lang);
  const modes: [Mode, string][] = [
    [
      "normal",
      p?.kind === "guicai"
        ? promptText(lang, "sgs.prompt.mode.guicai", { skill: skill("guicai") })
        : p?.kind === "yijiGive"
          ? promptText(lang, "sgs.prompt.mode.yijiGive", { skill: skill("yiji") })
          : p?.kind === "feiyang"
            ? promptText(lang, "sgs.prompt.mode.feiyang", { skill: skill("feiyang") })
            : promptText(lang, "sgs.prompt.mode.normal"),
    ],
  ];
  if (!me || !me.alive || g.status !== "active" || (p ? p.actor !== viewer : g.turn !== viewer))
    return modes;
  if (
    hasSkill(me, "wusheng") &&
    ((!p && g.phase === "play") ||
      ((p?.kind === "respond" || p?.kind === "lordAid") && p.need === "slash") ||
      p?.kind === "collateral" ||
      (p?.kind === "weapon" && p.weapon === "blade"))
  )
    modes.push(["wusheng", skill("wusheng")]);
  if (
    hasSkill(me, "longdan") &&
    ((!p && g.phase === "play") ||
      p?.kind === "respond" ||
      p?.kind === "lordAid" ||
      p?.kind === "collateral" ||
      (p?.kind === "weapon" && p.weapon === "blade"))
  )
    modes.push(["longdan", skill("longdan")]);
  if (
    hasSkill(me, "qingguo") &&
    (p?.kind === "respond" || p?.kind === "lordAid") &&
    p.need === "jink"
  )
    modes.push(["qingguo", skill("qingguo")]);
  if (hasSkill(me, "liuli") && p?.kind === "liuli") modes.push(["liuli", skill("liuli")]);
  if (hasSkill(me, "guose") && !p && g.phase === "play") modes.push(["guose", skill("guose")]);
  if (hasSkill(me, "qixi") && !p && g.phase === "play") modes.push(["qixi", skill("qixi")]);
  if (hasSkill(me, "jijiu") && p?.kind === "rescue" && g.turn !== me.id)
    modes.push(["jijiu", skill("jijiu")]);
  if (
    me.equipment.weapon?.name === "spear" &&
    ((!p && g.phase === "play") ||
      ((p?.kind === "respond" || p?.kind === "lordAid") && p.need === "slash") ||
      p?.kind === "collateral")
  )
    modes.push(["spear", cardName("spear", lang)]);
  if (!p && g.phase === "play") {
    if (hasSkill(me, "zhiheng") && !g.skillUses.includes("zhiheng"))
      modes.push(["zhiheng", skill("zhiheng")]);
    if (hasSkill(me, "rende") && me.handCount > 0) modes.push(["rende", skill("rende")]);
    if (hasSkill(me, "jijiang") && me.role === "lord" && (g.mode ?? "identity") === "identity")
      modes.push(["jijiang", skill("jijiang")]);
    if (hasSkill(me, "lijian") && !g.skillUses.includes("lijian"))
      modes.push(["lijian", skill("lijian")]);
    if (hasSkill(me, "jieyin") && !g.skillUses.includes("jieyin") && me.handCount >= 2)
      modes.push(["jieyin", skill("jieyin")]);
    if (hasSkill(me, "qingnang") && !g.skillUses.includes("qingnang"))
      modes.push(["qingnang", skill("qingnang")]);
    if (hasSkill(me, "fanjian") && !g.skillUses.includes("fanjian") && me.handCount > 0)
      modes.push(["fanjian", skill("fanjian")]);
  }
  return modes;
}

/** Describe only the viewer's projected request. Nothing here submits or skips an action. */
export function request(
  g: TableView,
  viewer: string,
  mode: Mode = "normal",
  lang: Lang = "zh",
): InteractionRequest {
  const me = g.players.find((p) => p.id === viewer),
    p = g.pending,
    t = (key: SgsPromptKey, params?: Params) => promptText(lang, key, params),
    card = (id: string) => cardName(id, lang),
    skill = (id: string) => skillName(id, lang),
    invoke = (id: string) => t("sgs.prompt.invoke", { skill: skill(id) }),
    decline = (id: string) => t("sgs.prompt.decline", { skill: skill(id) }),
    name = (id?: string | null) =>
      g.players.find((s) => s.id === id)?.name ?? t("sgs.prompt.someone");
  const make = (
    kind: InteractionKind,
    title: string,
    instruction: string,
    confirmLabel = "",
    passLabel: string | null = null,
    requiredCards = 0,
    maxCards = requiredCards,
    cardZone: InteractionRequest["cardZone"] = requiredCards ? "hand" : "none",
  ): InteractionRequest => ({
    kind,
    selection: maxCards === 0 ? "none" : maxCards === 1 ? "single" : "multiple",
    requiredCards,
    maxCards,
    cardZone,
    title,
    instruction,
    confirmLabel,
    passLabel,
  });
  /** A yes/no ability prompt titled with the ability's name. */
  const ask = (id: string, text: SgsPromptKey, params?: Params, pass = decline(id)) =>
    make("invoke", skill(id), t(text, params), invoke(id), pass);
  if (g.status === "finished")
    return make("finished", t("sgs.prompt.finished.title"), t("sgs.prompt.finished.text"));
  if (!me?.alive) return make("wait", t("sgs.prompt.dead.title"), t("sgs.prompt.dead.text"));
  if (p ? p.actor !== viewer : g.turn !== viewer)
    return make(
      "wait",
      t("sgs.prompt.wait.title", { name: name(p?.actor ?? g.turn) }),
      t("sgs.prompt.wait.text"),
    );
  const modes = availableModes(g, viewer, lang);
  if (!modes.some(([id]) => id === mode))
    return make("wait", t("sgs.prompt.unavailable.title"), t("sgs.prompt.unavailable.text"));
  const zone = () => (checkSelection(g, viewer, mode, [], []).materials ? "materials" : "hand");
  if (p) {
    switch (p.kind) {
      case "feiyang":
        return make(
          "discard",
          t("sgs.prompt.feiyang.title", { skill: skill("feiyang") }),
          t("sgs.prompt.feiyang.text"),
          t("sgs.prompt.feiyang.confirm"),
          decline("feiyang"),
          2,
          2,
          "materials",
        );
      case "gongku":
        return make(
          "choose",
          t("sgs.prompt.gongku.title", { skill: skill("gongku") }),
          t("sgs.prompt.gongku.text"),
          t("sgs.prompt.gongku.confirm", { skill: skill("gongku") }),
          decline("gongku"),
        );
      case "teamTurn":
        return make(
          "choose",
          t("sgs.prompt.teamTurn.title"),
          t("sgs.prompt.teamTurn.text"),
          t("sgs.prompt.teamTurn.confirm"),
        );
      case "jianxiong":
        return ask("jianxiong", "sgs.prompt.jianxiong.text");
      case "guanxing":
        return ask("guanxing", "sgs.prompt.guanxing.text");
      case "biyue":
        return ask("biyue", "sgs.prompt.drawOne");
      case "lossSkill": {
        const id = p.skill === "lianying" ? "lianying" : "xiaoji";
        return ask(id, id === "lianying" ? "sgs.prompt.drawOne" : "sgs.prompt.drawTwo");
      }
      case "jizhi":
        return ask("jizhi", "sgs.prompt.jizhi.text");
      case "tiandu":
        return ask("tiandu", "sgs.prompt.tiandu.text");
      case "fankui":
        return ask("fankui", "sgs.prompt.fankui.text", { name: name(p.source ?? undefined) });
      case "yiji":
        return ask("yiji", "sgs.prompt.yiji.text");
      case "luoshen":
        return ask(
          "luoshen",
          "sgs.prompt.luoshen.text",
          undefined,
          t("sgs.prompt.stop", { skill: skill("luoshen") }),
        );
      case "ganglie":
        return ask("ganglie", "sgs.prompt.ganglie.text");
      case "tieji":
        return ask("tieji", "sgs.prompt.tieji.text", { name: name(p.target) });
      case "keji":
        return ask("keji", "sgs.prompt.keji.text", undefined, t("sgs.prompt.normalDiscard"));
      case "drawSkill":
        if (p.skill === "tuxi")
          return make(
            "target",
            skill("tuxi"),
            t("sgs.prompt.tuxi.text"),
            invoke("tuxi"),
            t("sgs.prompt.normalDraw"),
          );
        return p.skill === "yingzi"
          ? ask("yingzi", "sgs.prompt.yingzi.text", undefined, t("sgs.prompt.normalDraw"))
          : ask("luoyi", "sgs.prompt.luoyi.text", undefined, t("sgs.prompt.normalDraw"));
      case "guanxingArrange":
        return make(
          "arrange",
          t("sgs.prompt.arrange.title", { skill: skill("guanxing") }),
          t("sgs.prompt.arrange.text"),
          t("sgs.prompt.arrange.confirm", { skill: skill("guanxing") }),
          null,
          0,
          0,
          "pool",
        );
      case "fanjian":
        return make(
          "choose",
          t("sgs.prompt.guess.title", { skill: skill("fanjian") }),
          t("sgs.prompt.guess.text"),
          t("sgs.prompt.guess.confirm"),
        );
      case "choose":
        return make(
          "choose",
          t("sgs.prompt.choose.title", { name: name(p.target) }),
          p.mode === "fankui" ? t("sgs.prompt.choose.fankui") : t("sgs.prompt.choose.any"),
          t("sgs.prompt.choose.confirm"),
        );
      case "iceDiscard":
        return make(
          "choose",
          t("sgs.prompt.ice.title", { card: card("ice_sword") }),
          t("sgs.prompt.ice.text", { name: name(p.target), count: p.remaining ?? 0 }),
          t("sgs.prompt.ice.confirm"),
        );
      case "grace":
        return make(
          "market",
          card("amazing_grace"),
          t("sgs.prompt.grace.text"),
          t("sgs.prompt.grace.confirm"),
          null,
          1,
          1,
          "pool",
        );
      case "yijiGive":
        return make(
          "give",
          t("sgs.prompt.mode.yijiGive", { skill: skill("yiji") }),
          t("sgs.prompt.give.text", { skill: skill("yiji") }),
          t("sgs.prompt.give.confirm"),
          null,
          1,
          1,
          "pool",
        );
      case "guicai":
        return make(
          "respond",
          t("sgs.prompt.guicai.title", { skill: skill("guicai") }),
          t("sgs.prompt.guicai.text"),
          t("sgs.prompt.guicai.confirm"),
          decline("guicai"),
          1,
        );
      case "ganglieCost":
        return make(
          "discard",
          t("sgs.prompt.ganglieCost.title", { skill: skill("ganglie") }),
          t("sgs.prompt.ganglieCost.text"),
          t("sgs.prompt.ganglieCost.confirm"),
          t("sgs.prompt.ganglieCost.pass"),
          2,
        );
      case "doubleSword":
        return make(
          "discard",
          card("double_sword"),
          t("sgs.prompt.doubleSword.text"),
          t("sgs.prompt.doubleSword.confirm"),
          t("sgs.prompt.doubleSword.pass"),
          1,
        );
      case "liuli":
        return make(
          "respond",
          t("sgs.prompt.liuli.title", { skill: skill("liuli") }),
          t("sgs.prompt.liuli.text", { skill: skill("liuli") }),
          invoke("liuli"),
          decline("liuli"),
          1,
          1,
          "materials",
        );
      case "lordAid": {
        const need = card(p.need === "jink" ? "jink" : "slash");
        return make(
          "respond",
          t("sgs.prompt.lordAid.title", { name: name(p.lord), card: need }),
          t("sgs.prompt.lordAid.text"),
          t("sgs.prompt.lordAid.confirm", { card: need }),
          t("sgs.prompt.lordAid.pass"),
          mode === "spear" ? 2 : 1,
          mode === "spear" ? 2 : 1,
          zone(),
        );
      }
      case "respond": {
        const need = card(p.need === "jink" ? "jink" : "slash");
        return make(
          "respond",
          t("sgs.prompt.respond.title", { card: need }),
          t("sgs.prompt.respond.text", {
            name: name(p.source),
            source: p.card ? card(p.card.name) : t("sgs.prompt.effect"),
            rest:
              (p.remaining ?? 1) > 1
                ? t("sgs.prompt.respond.more", { count: p.remaining ?? 1 })
                : t("sgs.prompt.respond.one"),
          }),
          t("sgs.prompt.playCard", { card: need }),
          t("sgs.prompt.dontPlay", { card: need }),
          mode === "spear" ? 2 : 1,
          mode === "spear" ? 2 : 1,
          zone(),
        );
      }
      case "nullify":
        return make(
          "respond",
          p.canceled
            ? t("sgs.prompt.nullify.recounter")
            : t("sgs.prompt.nullify.use", { card: card("nullification") }),
          t("sgs.prompt.nullify.text", {
            name: name(p.target),
            rest: p.canceled ? t("sgs.prompt.nullify.canceled") : t("sgs.prompt.nullify.open"),
          }),
          p.canceled
            ? t("sgs.prompt.nullify.confirmRecounter")
            : t("sgs.prompt.useCard", { card: card("nullification") }),
          t("sgs.prompt.nullify.pass"),
          1,
        );
      case "rescue":
        return make(
          "respond",
          t("sgs.prompt.rescue.title", { name: name(p.victim) }),
          t("sgs.prompt.rescue.text"),
          t("sgs.prompt.rescue.confirm"),
          t("sgs.prompt.rescue.pass"),
          1,
          1,
          mode === "jijiu" ? "materials" : "hand",
        );
      case "collateral":
        return make(
          "respond",
          t("sgs.prompt.collateral.title"),
          t("sgs.prompt.collateral.text", { name: name(p.target) }),
          t("sgs.prompt.playCard", { card: card("slash") }),
          t("sgs.prompt.collateral.pass"),
          mode === "spear" ? 2 : 1,
          mode === "spear" ? 2 : 1,
          zone(),
        );
      case "weapon": {
        if (p.weapon === "axe")
          return make(
            "discard",
            t("sgs.prompt.axe.title", { card: card("axe") }),
            t("sgs.prompt.axe.text", { card: card("axe") }),
            t("sgs.prompt.axe.confirm"),
            t("sgs.prompt.decline", { skill: card("axe") }),
            2,
            2,
            "materials",
          );
        if (p.weapon === "blade")
          return make(
            "respond",
            t("sgs.prompt.blade.title", { card: card("blade") }),
            t("sgs.prompt.blade.text", { name: name(p.target) }),
            t("sgs.prompt.blade.confirm"),
            t("sgs.prompt.blade.pass"),
            1,
            1,
            zone(),
          );
        if (p.weapon === "kylin_bow")
          return make(
            "choose",
            t("sgs.prompt.bow.title", { card: card("kylin_bow") }),
            t("sgs.prompt.bow.text", { name: name(p.target) }),
            t("sgs.prompt.bow.confirm"),
            t("sgs.prompt.decline", { skill: card("kylin_bow") }),
          );
        const weapon = p.weapon ? card(p.weapon) : t("sgs.prompt.weapon");
        return make(
          "invoke",
          weapon,
          p.weapon === "ice_sword" ? t("sgs.prompt.weapon.ice") : t("sgs.prompt.weapon.swords"),
          t("sgs.prompt.invoke", { skill: weapon }),
          t("sgs.prompt.weapon.pass"),
        );
      }
    }
  }
  if (g.phase === "discard") {
    const count = Math.max(0, me.handCount - me.hp);
    return make(
      "discard",
      t("sgs.prompt.discard.title", { count }),
      t("sgs.prompt.discard.text", { hp: me.hp }),
      t("sgs.prompt.discard.confirm", { count }),
      null,
      count,
    );
  }
  if (mode === "jijiang")
    return make("target", skill("jijiang"), t("sgs.prompt.jijiang.text"), invoke("jijiang"));
  if (mode === "fanjian")
    return make("target", skill("fanjian"), t("sgs.prompt.fanjian.text"), invoke("fanjian"));
  const hand = me.hand ?? [],
    materials = checkSelection(g, viewer, mode, [], []).materials,
    total = hand.length + (materials ? Object.keys(me.equipment).length : 0),
    count = mode === "spear" || mode === "jieyin" ? 2 : 1,
    modeName = modes.find(([id]) => id === mode)?.[1] ?? t("sgs.prompt.ability");
  const r = make(
    "play",
    mode === "normal" ? t("sgs.prompt.play.title") : modeName,
    mode === "normal"
      ? t("sgs.prompt.play.text")
      : checkSelection(g, viewer, mode, [], [], lang).hint,
    mode === "normal" ? t("sgs.prompt.play.confirm") : t("sgs.prompt.invoke", { skill: modeName }),
    null,
    count,
    mode === "zhiheng" || mode === "rende" ? Math.max(1, total) : count,
    materials ? "materials" : "hand",
  );
  if (mode === "lijian")
    r.orderedTargets = [t("sgs.prompt.lijian.first"), t("sgs.prompt.lijian.second")];
  return r;
}

type ViewCard = NonNullable<TableView["players"][number]["hand"]>[number];
function candidates(g: TableView, viewer: string, r: InteractionRequest): ViewCard[] {
  const me = g.players.find((p) => p.id === viewer);
  if (!me) return [];
  if (r.cardZone === "pool")
    return g.pending?.kind === "grace" ? g.market : (g.pending?.cards ?? []);
  if (r.cardZone === "none") return [];
  return [...(me.hand ?? []), ...(r.cardZone === "materials" ? Object.values(me.equipment) : [])];
}

function materialReason(
  g: TableView,
  viewer: string,
  mode: Mode,
  id: string,
  lang: Lang,
): string | null {
  const t = (key: SgsPromptKey, params?: Params) => promptText(lang, key, params);
  const me = g.players.find((p) => p.id === viewer)!,
    c = [...(me.hand ?? []), ...Object.values(me.equipment)].find((c) => c.id === id);
  if (!c) return t("sgs.prompt.card.notInZone");
  if ((mode === "wusheng" || mode === "jijiu") && !red(c.suit)) return t("sgs.prompt.card.needRed");
  if ((mode === "qixi" || mode === "qingguo") && !black(c.suit))
    return t("sgs.prompt.card.needBlack");
  if (mode === "guose" && c.suit !== "diamond")
    return t("sgs.prompt.card.needDiamond", { skill: skillName("guose", lang) });
  if (mode === "longdan" && !["slash", "jink"].includes(c.name))
    return t("sgs.prompt.card.longdan", { skill: skillName("longdan", lang) });
  if (g.pending?.kind === "weapon" && g.pending.weapon === "axe" && me.equipment.weapon?.id === id)
    return t("sgs.prompt.card.axeItself", { card: cardName("axe", lang) });
  if (mode !== "normal") return null;
  const p = g.pending;
  const need =
    p?.kind === "respond" || p?.kind === "lordAid"
      ? p.need
      : p?.kind === "rescue"
        ? "peach"
        : p?.kind === "nullify"
          ? "nullification"
          : p?.kind === "collateral" || (p?.kind === "weapon" && p.weapon === "blade")
            ? "slash"
            : null;
  if (need && c.name !== need) return t("sgs.prompt.card.need", { card: cardName(need, lang) });
  if (!p && g.phase === "play") {
    if (c.name === "jink") return t("sgs.prompt.card.jink");
    if (c.name === "nullification") return t("sgs.prompt.card.nullification");
    if (c.name === "peach" && me.hp >= me.maxHp) return t("sgs.prompt.card.fullLife");
    if (c.name === "slash" && g.slashUsed >= slashLimit(g, me))
      return t("sgs.prompt.card.slashLimit", { count: slashLimit(g, me) });
    if (c.name === "lightning" && me.judging.some((c) => c.name === "lightning"))
      return t("sgs.prompt.card.lightning");
  }
  return null;
}

/** Test for a legal completion, not whether an unfinished click sequence is ready to submit. */
function canComplete(g: TableView, viewer: string, mode: Mode, ids: string[], targets: string[]) {
  const walk = (chosen: string[]): boolean => {
    const controls = checkSelection(g, viewer, mode, ids, chosen);
    if (controls.valid) return true;
    if (chosen.length >= controls.maxTargets || chosen.length >= 3) return false;
    return g.players.some(
      (p) => !chosen.includes(p.id) && controls.targetAllowed(p.id) && walk([...chosen, p.id]),
    );
  };
  return (
    (new Set(targets).size === targets.length &&
      targets.length <= 3 &&
      targets.every((id) => g.players.some((p) => p.id === id)) &&
      walk(targets)) ||
    walk([])
  );
}

function stateInMode(
  g: TableView,
  viewer: string,
  mode: Mode,
  id: string,
  selected: string[],
  targets: string[],
  lang: Lang,
): CardState {
  const t = (key: SgsPromptKey, params?: Params) => promptText(lang, key, params);
  const r = request(g, viewer, mode, lang);
  if (r.kind === "wait" || r.kind === "finished") return { selectable: false, reason: r.title };
  if (r.selection === "none" && r.kind !== "arrange")
    return { selectable: false, reason: r.instruction };
  const pool = candidates(g, viewer, r);
  if (!pool.some((c) => c.id === id))
    return { selectable: false, reason: t("sgs.prompt.card.notInZone") };
  if (selected.includes(id)) return { selectable: true, reason: t("sgs.prompt.card.deselect") };
  if (r.kind === "market" || r.kind === "arrange")
    return { selectable: true, reason: r.instruction };
  const reason = materialReason(g, viewer, mode, id, lang);
  if (reason) return { selectable: false, reason };
  const ids = r.selection === "single" ? [id] : [...selected, id];
  if (ids.length > r.maxCards)
    return { selectable: false, reason: t("sgs.prompt.card.tooMany", { count: r.maxCards }) };
  if (new Set(ids).size !== ids.length || ids.some((id) => !pool.some((c) => c.id === id)))
    return { selectable: false, reason: t("sgs.prompt.card.stale") };
  const others = pool.filter(
    (c) => !ids.includes(c.id) && !materialReason(g, viewer, mode, c.id, lang),
  );
  const missing = Math.max(0, r.requiredCards - ids.length);
  let complete = false;
  if (missing === 0) complete = canComplete(g, viewer, mode, ids, targets);
  else if (r.kind === "discard") {
    if (others.length >= missing)
      complete = canComplete(
        g,
        viewer,
        mode,
        [...ids, ...others.slice(0, missing).map((c) => c.id)],
        targets,
      );
  } else if (missing === 1)
    complete = others.some((c) => canComplete(g, viewer, mode, [...ids, c.id], targets));
  return complete
    ? {
        selectable: true,
        reason:
          r.cardZone === "materials" ? t("sgs.prompt.card.material") : t("sgs.prompt.card.ok"),
      }
    : {
        selectable: false,
        reason:
          r.requiredCards > pool.length
            ? t("sgs.prompt.card.needCount", { count: r.requiredCards })
            : t("sgs.prompt.card.noCompletion"),
      };
}

export function cardState(
  g: TableView,
  viewer: string,
  mode: Mode,
  cardId: string,
  selectedCards: string[] = [],
  targets: string[] = [],
  lang: Lang = "zh",
): CardState {
  const current = stateInMode(g, viewer, mode, cardId, selectedCards, targets, lang);
  if (
    current.selectable ||
    request(g, viewer, mode).kind === "wait" ||
    request(g, viewer, mode).kind === "finished"
  )
    return current;
  const alternatives = availableModes(g, viewer, lang)
    .filter(([id]) => id !== mode && stateInMode(g, viewer, id, cardId, [], [], lang).selectable)
    .map(([mode, label]) => ({ mode, label }));
  return alternatives.length
    ? {
        ...current,
        reason: promptText(lang, "sgs.prompt.card.switch", {
          reason: current.reason,
          modes: alternatives.map((m) => m.label).join(lang === "zh" ? "、" : ", "),
        }),
        alternatives,
      }
    : current;
}

/** Single-card actions replace; explicit costs and multi-material skills accumulate. */
export function nextCards(
  g: TableView,
  viewer: string,
  mode: Mode,
  current: string[],
  id: string,
): string[] {
  if (current.includes(id)) return current.filter((c) => c !== id);
  const r = request(g, viewer, mode);
  if (r.selection === "none" || !candidates(g, viewer, r).some((c) => c.id === id)) return current;
  if (r.selection === "single") return [id];
  return current.length < r.maxCards ? [...current, id] : current;
}
