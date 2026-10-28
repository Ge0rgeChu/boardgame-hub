import { cardById } from "./catalog";
import { selection as checkSelection, slashLimit, type Mode, type TableView } from "./controls";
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

const label = (name: string) => cardById(name)?.name ?? name;
const red = (suit: string) => suit === "heart" || suit === "diamond";
const black = (suit: string) => suit === "spade" || suit === "club";

/** These are the existing UI's mode gates, not an alternative rules engine. */
export function availableModes(g: TableView, viewer: string): [Mode, string][] {
  const me = g.players.find((p) => p.id === viewer),
    p = g.pending;
  const modes: [Mode, string][] = [
    [
      "normal",
      p?.kind === "guicai"
        ? "鬼才换判"
        : p?.kind === "yijiGive"
          ? "分配遗计牌"
          : p?.kind === "feiyang"
            ? "飞扬弃牌"
            : "直接用牌",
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
    modes.push(["wusheng", "武圣"]);
  if (
    hasSkill(me, "longdan") &&
    ((!p && g.phase === "play") ||
      p?.kind === "respond" ||
      p?.kind === "lordAid" ||
      p?.kind === "collateral" ||
      (p?.kind === "weapon" && p.weapon === "blade"))
  )
    modes.push(["longdan", "龙胆"]);
  if (
    hasSkill(me, "qingguo") &&
    (p?.kind === "respond" || p?.kind === "lordAid") &&
    p.need === "jink"
  )
    modes.push(["qingguo", "倾国"]);
  if (hasSkill(me, "liuli") && p?.kind === "liuli") modes.push(["liuli", "流离"]);
  if (hasSkill(me, "guose") && !p && g.phase === "play") modes.push(["guose", "国色"]);
  if (hasSkill(me, "qixi") && !p && g.phase === "play") modes.push(["qixi", "奇袭"]);
  if (hasSkill(me, "jijiu") && p?.kind === "rescue" && g.turn !== me.id)
    modes.push(["jijiu", "急救"]);
  if (
    me.equipment.weapon?.name === "spear" &&
    ((!p && g.phase === "play") ||
      ((p?.kind === "respond" || p?.kind === "lordAid") && p.need === "slash") ||
      p?.kind === "collateral")
  )
    modes.push(["spear", "丈八蛇矛"]);
  if (!p && g.phase === "play") {
    if (hasSkill(me, "zhiheng") && !g.skillUses.includes("zhiheng"))
      modes.push(["zhiheng", "制衡"]);
    if (hasSkill(me, "rende") && me.handCount > 0) modes.push(["rende", "仁德"]);
    if (hasSkill(me, "jijiang") && me.role === "lord" && (g.mode ?? "identity") === "identity")
      modes.push(["jijiang", "激将"]);
    if (hasSkill(me, "lijian") && !g.skillUses.includes("lijian")) modes.push(["lijian", "离间"]);
    if (hasSkill(me, "jieyin") && !g.skillUses.includes("jieyin") && me.handCount >= 2)
      modes.push(["jieyin", "结姻"]);
    if (hasSkill(me, "qingnang") && !g.skillUses.includes("qingnang"))
      modes.push(["qingnang", "青囊"]);
    if (hasSkill(me, "fanjian") && !g.skillUses.includes("fanjian") && me.handCount > 0)
      modes.push(["fanjian", "反间"]);
  }
  return modes;
}

/** Describe only the viewer's projected request. Nothing here submits or skips an action. */
export function request(g: TableView, viewer: string, mode: Mode = "normal"): InteractionRequest {
  const me = g.players.find((p) => p.id === viewer),
    p = g.pending,
    name = (id?: string | null) => g.players.find((s) => s.id === id)?.name ?? "该角色";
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
  if (g.status === "finished") return make("finished", "本局结束", "可查看公开身份与牌桌记录。");
  if (!me?.alive) return make("wait", "你已阵亡", "可继续查看公开战况。");
  if (p ? p.actor !== viewer : g.turn !== viewer)
    return make(
      "wait",
      `等待${name(p?.actor ?? g.turn)}`,
      "可以查看自己的牌与规则，等待行动交接。",
    );
  if (!availableModes(g, viewer).some(([id]) => id === mode))
    return make("wait", "该技能暂不可用", "请切换回当前可用的操作方式。");
  if (p) {
    switch (p.kind) {
      case "feiyang":
        return make(
          "discard",
          "飞扬：移除判定牌",
          "选择两张不同的手牌或装备作为费用，再选择自己判定区的一张牌。判定牌不能支付费用。",
          "弃牌并移除判定牌",
          "不发动飞扬",
          2,
          2,
          "materials",
        );
      case "gongku":
        return make(
          "choose",
          "共苦：队友阵亡",
          "可以回复一点体力或摸两张牌，也可以放弃。本局仅此一次。",
          "确认共苦选择",
          "不发动共苦",
        );
      case "teamTurn":
        return make(
          "choose",
          "统率本方行动",
          "选择本方本轮尚未行动的角色。选择前锋后，另一名尚未行动的前锋会接续行动。",
          "确认行动者",
        );
      case "jianxiong":
        return make("invoke", "奸雄", "是否获得造成这次伤害的牌？", "发动奸雄", "不发动奸雄");
      case "guanxing":
        return make("invoke", "观星", "是否查看并调整牌堆顶的牌？", "发动观星", "不发动观星");
      case "biyue":
        return make("invoke", "闭月", "是否摸一张牌？", "发动闭月", "不发动闭月");
      case "lossSkill": {
        const skill = p.skill === "lianying" ? "连营" : "枭姬";
        return make(
          "invoke",
          skill,
          `是否${p.skill === "lianying" ? "摸一张" : "摸两张"}牌？`,
          `发动${skill}`,
          `不发动${skill}`,
        );
      }
      case "jizhi":
        return make("invoke", "集智", "是否摸一张牌，再继续结算锦囊？", "发动集智", "不发动集智");
      case "tiandu":
        return make("invoke", "天妒", "是否获得当前判定牌？", "发动天妒", "不发动天妒");
      case "fankui":
        return make(
          "invoke",
          "反馈",
          `是否获得${name(p.source ?? undefined)}的一张手牌或装备？`,
          "发动反馈",
          "不发动反馈",
        );
      case "yiji":
        return make("invoke", "遗计", "是否摸两张牌并逐张分配？", "发动遗计", "不发动遗计");
      case "luoshen":
        return make(
          "invoke",
          "洛神",
          "是否判定？黑色牌归你，之后可以继续。",
          "发动洛神",
          "停止洛神",
        );
      case "ganglie":
        return make(
          "invoke",
          "刚烈",
          "是否判定？非红桃时令伤害来源弃牌或受伤。",
          "发动刚烈",
          "不发动刚烈",
        );
      case "tieji":
        return make(
          "invoke",
          "铁骑",
          `是否对${name(p.target)}判定？红色则其不能出闪。`,
          "发动铁骑",
          "不发动铁骑",
        );
      case "keji":
        return make(
          "invoke",
          "克己",
          "本阶段没有使用或打出杀，可以跳过弃牌。",
          "发动克己",
          "正常弃牌",
        );
      case "drawSkill":
        if (p.skill === "tuxi")
          return make(
            "target",
            "突袭",
            "选择一至两名有手牌的其他角色，各随机拿一张手牌。",
            "发动突袭",
            "正常摸牌",
          );
        return p.skill === "yingzi"
          ? make("invoke", "英姿", "是否多摸一张牌？", "发动英姿", "正常摸牌")
          : make(
              "invoke",
              "裸衣",
              "是否少摸一张牌，使本回合杀和决斗伤害加一？",
              "发动裸衣",
              "正常摸牌",
            );
      case "guanxingArrange":
        return make(
          "arrange",
          "排列观星牌",
          "将所有私有候选分配到牌堆顶或底，按显示顺序放回。",
          "确认观星顺序",
          null,
          0,
          0,
          "pool",
        );
      case "fanjian":
        return make(
          "choose",
          "反间：猜花色",
          "选择一种花色；猜错先受一点伤害，之后获得那张牌。",
          "确认花色",
        );
      case "choose":
        return make(
          "choose",
          `选择${name(p.target)}的牌`,
          p.mode === "fankui"
            ? "可选随机手牌或一张公开装备，不能选择判定区。"
            : "可选随机手牌、公开装备或判定区的牌。",
          "确认选牌",
        );
      case "iceDiscard":
        return make(
          "choose",
          "寒冰剑：弃置目标牌",
          `选择${name(p.target)}的手牌或装备，还需弃${p.remaining}张；不能中途放弃。`,
          "弃置此牌",
        );
      case "grace":
        return make(
          "market",
          "五谷丰登",
          "从公开展示的牌中选择一张获得。",
          "获得此牌",
          null,
          1,
          1,
          "pool",
        );
      case "yijiGive":
        return make(
          "give",
          "分配遗计牌",
          "选择本次遗计牌和一名存活角色，可以交给自己。",
          "确认分配",
          null,
          1,
          1,
          "pool",
        );
      case "guicai":
        return make(
          "respond",
          "鬼才：替换判定牌",
          "选择一张手牌换判；不能使用装备区的牌。",
          "确认换判",
          "不发动鬼才",
          1,
        );
      case "ganglieCost":
        return make(
          "discard",
          "刚烈：弃牌或受伤",
          "选择两张不同手牌弃置，或受到一点伤害。",
          "弃置两张手牌",
          "受到1点伤害",
          2,
        );
      case "doubleSword":
        return make(
          "discard",
          "雌雄双股剑",
          "弃一张手牌，或让出杀者摸一张牌。",
          "弃置一张手牌",
          "让对方摸一张牌",
          1,
        );
      case "liuli":
        return make(
          "respond",
          "流离：转移杀",
          "以流离选择一张手牌或装备，再选择弃牌后攻击范围内的其他角色。",
          "发动流离",
          "不发动流离",
          1,
          1,
          "materials",
        );
      case "lordAid":
        return make(
          "respond",
          `为${name(p.lord)}提供${p.need === "jink" ? "闪" : "杀"}`,
          "目标已由主公固定，不需要重新选择目标。",
          `提供${p.need === "jink" ? "闪" : "杀"}`,
          "不提供援助",
          mode === "spear" ? 2 : 1,
          mode === "spear" ? 2 : 1,
          checkSelection(g, viewer, mode, [], []).materials ? "materials" : "hand",
        );
      case "respond":
        return make(
          "respond",
          `请打出${p.need === "jink" ? "闪" : "杀"}`,
          `${name(p.source)}的${p.card ? label(p.card.name) : "效果"}需要响应。${(p.remaining ?? 1) > 1 ? `仍需${p.remaining}张，每次提交一张。` : "选择对应的牌，或明确放弃。"}`,
          `打出${p.need === "jink" ? "闪" : "杀"}`,
          p.need === "jink" ? "不出闪" : "不出杀",
          mode === "spear" ? 2 : 1,
          mode === "spear" ? 2 : 1,
          checkSelection(g, viewer, mode, [], []).materials ? "materials" : "hand",
        );
      case "nullify":
        return make(
          "respond",
          p.canceled ? "是否反无懈？" : "是否使用无懈可击？",
          `当前锦囊作用于${name(p.target)}；${p.canceled ? "效果已被抵消，可再次反制。" : "可以出无懈，或放弃本次响应。"}`,
          p.canceled ? "反无懈" : "使用无懈可击",
          "不使用无懈",
          1,
        );
      case "rescue":
        return make(
          "respond",
          `救援${name(p.victim)}`,
          "选择桃或适用的急救材料；每次提交一张，直到脱离濒死。",
          "使用桃救援",
          "放弃本次救援",
          1,
          1,
          mode === "jijiu" ? "materials" : "hand",
        );
      case "collateral":
        return make(
          "respond",
          "借刀：出杀或交出武器",
          `杀的必选目标为${name(p.target)}。方天可另选附加目标。`,
          "打出杀",
          "不出杀，交出武器",
          mode === "spear" ? 2 : 1,
          mode === "spear" ? 2 : 1,
          checkSelection(g, viewer, mode, [], []).materials ? "materials" : "hand",
        );
      case "weapon":
        if (p.weapon === "axe")
          return make(
            "discard",
            "贯石斧：强制命中",
            "弃两张手牌或其他装备，不能弃贯石斧本身。",
            "支付两张牌",
            "不发动贯石斧",
            2,
            2,
            "materials",
          );
        if (p.weapon === "blade")
          return make(
            "respond",
            "青龙偃月刀：追杀",
            `可继续对${name(p.target)}出杀，无需重新选择目标。`,
            "继续出杀",
            "不追杀",
            1,
            1,
            checkSelection(g, viewer, mode, [], []).materials ? "materials" : "hand",
          );
        if (p.weapon === "kylin_bow")
          return make(
            "choose",
            "麒麟弓：弃置坐骑",
            `选择${name(p.target)}的一张公开坐骑，或不发动。`,
            "弃置此坐骑",
            "不发动麒麟弓",
          );
        return make(
          "invoke",
          label(p.weapon ?? "武器"),
          p.weapon === "ice_sword"
            ? "防止本次伤害，改为依次弃置目标两张手牌或装备。"
            : "是否让目标选择弃一张手牌或让你摸一张牌？",
          `发动${label(p.weapon ?? "武器")}`,
          "不发动武器",
        );
    }
  }
  if (g.phase === "discard") {
    const count = Math.max(0, me.handCount - me.hp);
    return make(
      "discard",
      `弃置${count}张手牌`,
      `手牌上限为当前体力${me.hp}；只选择手牌。`,
      `确认弃置${count}张`,
      null,
      count,
    );
  }
  if (mode === "jijiang")
    return make("target", "激将", "先选择合法目标，再请蜀将提供杀。无需选择自己的牌。", "发动激将");
  if (mode === "fanjian")
    return make("target", "反间", "选择一名其他角色；送出的牌由服务器随机抽取。", "发动反间");
  const hand = me.hand ?? [],
    materials = checkSelection(g, viewer, mode, [], []).materials,
    total = hand.length + (materials ? Object.keys(me.equipment).length : 0),
    count = mode === "spear" || mode === "jieyin" ? 2 : 1;
  const r = make(
    "play",
    mode === "normal"
      ? "你的出牌阶段"
      : (availableModes(g, viewer).find(([id]) => id === mode)?.[1] ?? "技能"),
    mode === "normal"
      ? "选择可用的牌，再选择高亮目标；无目标的牌可直接确认。"
      : checkSelection(g, viewer, mode, [], []).hint,
    mode === "normal"
      ? "使用所选牌"
      : `发动${availableModes(g, viewer).find(([id]) => id === mode)?.[1] ?? "技能"}`,
    null,
    count,
    mode === "zhiheng" || mode === "rende" ? Math.max(1, total) : count,
    materials ? "materials" : "hand",
  );
  if (mode === "lijian") r.orderedTargets = ["决斗发起者", "决斗目标（先出杀）"];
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

function materialReason(g: TableView, viewer: string, mode: Mode, id: string): string | null {
  const me = g.players.find((p) => p.id === viewer)!,
    c = [...(me.hand ?? []), ...Object.values(me.equipment)].find((c) => c.id === id);
  if (!c) return "这张牌不属于当前可选区域。";
  if ((mode === "wusheng" || mode === "jijiu") && !red(c.suit)) return "此技能需要红色牌。";
  if ((mode === "qixi" || mode === "qingguo") && !black(c.suit)) return "此技能需要黑色牌。";
  if (mode === "guose" && c.suit !== "diamond") return "国色需要方块牌。";
  if (mode === "longdan" && !["slash", "jink"].includes(c.name))
    return "龙胆只能转换手牌中的杀或闪。";
  if (g.pending?.kind === "weapon" && g.pending.weapon === "axe" && me.equipment.weapon?.id === id)
    return "不能弃置正在发动的贯石斧。";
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
  if (need && c.name !== need) return `当前需要${label(need)}，这张牌不能直接响应。`;
  if (!p && g.phase === "play") {
    if (c.name === "jink") return "闪只能在需要闪的响应中打出。";
    if (c.name === "nullification") return "无懈可击只能在对应的响应窗口使用。";
    if (c.name === "peach" && me.hp >= me.maxHp) return "你当前体力已满，不能对自己使用桃。";
    if (c.name === "slash" && g.slashUsed >= slashLimit(g, me))
      return `本阶段已使用过杀，达到${slashLimit(g, me)}次上限。`;
    if (c.name === "lightning" && me.judging.some((c) => c.name === "lightning"))
      return "你的判定区已有闪电。";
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
): CardState {
  const r = request(g, viewer, mode);
  if (r.kind === "wait" || r.kind === "finished") return { selectable: false, reason: r.title };
  if (r.selection === "none" && r.kind !== "arrange")
    return { selectable: false, reason: r.instruction };
  const pool = candidates(g, viewer, r);
  if (!pool.some((c) => c.id === id))
    return { selectable: false, reason: "这张牌不属于当前可选区域。" };
  if (selected.includes(id)) return { selectable: true, reason: "再次点击取消选择。" };
  if (r.kind === "market" || r.kind === "arrange")
    return { selectable: true, reason: r.instruction };
  const reason = materialReason(g, viewer, mode, id);
  if (reason) return { selectable: false, reason };
  const ids = r.selection === "single" ? [id] : [...selected, id];
  if (ids.length > r.maxCards)
    return { selectable: false, reason: `最多选择${r.maxCards}张牌，请先取消一张。` };
  if (new Set(ids).size !== ids.length || ids.some((id) => !pool.some((c) => c.id === id)))
    return { selectable: false, reason: "已有选择已失效，请重新选择。" };
  const others = pool.filter((c) => !ids.includes(c.id) && !materialReason(g, viewer, mode, c.id));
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
          r.cardZone === "materials"
            ? "可作为本次操作的材料。"
            : "可以选择；需要目标时会显示可选角色。",
      }
    : {
        selectable: false,
        reason:
          r.requiredCards > pool.length
            ? `这项操作需要${r.requiredCards}张可用牌。`
            : "当前没有符合条件的目标或完整选择。",
      };
}

export function cardState(
  g: TableView,
  viewer: string,
  mode: Mode,
  cardId: string,
  selectedCards: string[] = [],
  targets: string[] = [],
): CardState {
  const current = stateInMode(g, viewer, mode, cardId, selectedCards, targets);
  if (
    current.selectable ||
    request(g, viewer, mode).kind === "wait" ||
    request(g, viewer, mode).kind === "finished"
  )
    return current;
  const alternatives = availableModes(g, viewer)
    .filter(([id]) => id !== mode && stateInMode(g, viewer, id, cardId, [], []).selectable)
    .map(([mode, label]) => ({ mode, label }));
  return alternatives.length
    ? {
        ...current,
        reason: `${current.reason} 可切换${alternatives.map((m) => m.label).join("、")}使用。`,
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
