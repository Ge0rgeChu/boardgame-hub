"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, BookOpen, Swords, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { GENERALS, ROLES, CARDS, cardById } from "@/lib/sanguosha/catalog";
import { ENABLED_GENERALS, hasSkill } from "@/lib/sanguosha/skills";
import type { RoomView, RoomAction } from "@/lib/sanguosha/room";
import type { Action } from "@/lib/sanguosha/engine";
import { selection, type Mode } from "@/lib/sanguosha/controls";
import { CardFace as Art, PlayerCard, TableCenter } from "./table-presentation";
import { useTableMotion } from "./table-motion";

type View = NonNullable<RoomView["game"]>;
const roleName = (id: string | null) => ROLES.find((r) => r.id === id)?.name ?? "身份未公开";
const general = (id: string | null) => GENERALS.find((g) => g.id === id);
const cardName = (id: string) => cardById(id)?.name ?? id;
const skillText: Record<string, string> = {
  guanyu: "武圣：红色手牌或装备当杀。装备转杀后重新计算距离。",
  zhangfei: "咆哮：出牌阶段使用杀不限次数，仍需满足距离。",
  zhaoyun: "龙胆：手牌中的杀和闪可互相转换。",
  lvbu: "无双：目标需依次打出两张闪；决斗对手每轮需打出两张杀。",
  sunquan:
    "制衡：每回合一次，弃任意数量手牌/装备，摸等量牌。救援：作为主公濒死时，其他吴将的桃回复两点。",
  ganning: "奇袭：黑色手牌或装备当过河拆桥。",
  huanggai: "苦肉：失去一点体力，再摸两张牌。濒死先求桃，存活后才摸牌。",
  huatuo:
    "青囊：每回合一次，弃一张手牌，为自己或他人回复一点体力。急救：回合外，红色手牌或装备当桃救援。",
  lvmeng: "克己：本人出牌阶段没有使用或打出杀，可跳过弃牌。",
  zhangliao: "突袭：可替代摸两张牌，从一至两名其他角色各随机拿一张手牌。",
  xuchu: "裸衣：可少摸一张牌，本回合出牌阶段自己造成的杀/决斗伤害加一。",
  machao:
    "马术：计算与其他角色的距离减一。铁骑：对杀的目标可判定，红色则该目标不能出闪；不忽略仁王盾。",
  xiahoudun:
    "刚烈：每次受伤后可判定，非红桃时伤害来源选择弃两张手牌或受到一点伤害。濒死先完成救援。",
  liubei:
    "仁德：将任意数量手牌交给其他角色；本回合累计至少两张时回复一点体力，限一次。激将：主公可请其他蜀势力角色提供杀。",
  caocao: "奸雄：受伤后可获得造成此次伤害的牌。护驾：主公需要闪时，可请其他魏势力角色提供。",
  daqiao:
    "国色：方块手牌或装备当乐不思蜀。流离：成为杀的目标时，可弃一张牌，转给弃牌后攻击范围内的其他角色，不能转给出杀者。",
  diaochan:
    "离间：每回合一次，弃一张牌，使另外两名男性决斗，不能无懈。闭月：回合结束时可摸一张牌。",
  zhugeliang:
    "观星：回合开始可看牌堆顶至多五张牌，按任意顺序放回顶部或底部。空城：没有手牌时，不能成为杀或决斗的新目标。",
  luxun: "谦逊：不能成为顺手牵羊或乐不思蜀的目标。连营：每次失去最后一张手牌后，可立即摸一张。",
  sunshangxiang:
    "结姻：每回合一次，弃两张手牌，与另一名受伤男性各回复一点体力。枭姬：每失去一张装备区的牌，可摸两张。",
  simayi: "反馈：受伤后可获得伤害来源的一张手牌或装备。鬼才：判定生效前，可用一张手牌替换判定牌。",
  guojia: "天妒：判定生效后可获得判定牌。遗计：每受到一点伤害，可摸两张牌并分配给任意存活角色。",
  zhenji: "倾国：黑色手牌当闪。洛神：回合开始可连续判定，获得黑色牌；红色或主动放弃时停止。",
  huangyueying: "集智：使用非延时锦囊时，可摸一张牌。奇才：使用锦囊不受距离限制。",
  zhouyu:
    "英姿：摸牌阶段可多摸一张。反间：每回合一次，令其他角色猜花色并随机抽出你的一张手牌；猜错先受到一点伤害，结算后存活才获得该牌。",
};
function promptText(g: View, name: (id?: string) => string) {
  const p = g.pending;
  if (!p)
    return g.phase === "discard"
      ? `弃牌至当前体力值（${name(g.turn)}）`
      : `${name(g.turn)}的出牌阶段`;
  switch (p.kind) {
    case "lordAid":
      return `${name(p.actor)}：是否为${name(p.lord)}提供${p.need === "slash" ? "杀" : "闪"}？目标由主公固定，可放弃`;
    case "jianxiong":
      return `${name(p.actor)}：是否发动奸雄，获得造成此次伤害的牌？`;
    case "liuli":
      return `${name(p.actor)}：可弃一张牌发动流离，转移${name(p.source ?? undefined)}的杀，或放弃`;
    case "guanxing":
      return `${name(p.actor)}：是否发动观星，调整牌堆顶和底？`;
    case "guanxingArrange":
      return `${name(p.actor)}：排列观星牌（共 ${p.cardCount ?? 0} 张），牌名仅自己可见`;
    case "biyue":
      return `${name(p.actor)}：是否发动闭月，摸一张牌？`;
    case "lossSkill":
      return `${name(p.actor)}：是否发动${p.skill === "lianying" ? "连营，摸一张牌" : "枭姬，摸两张牌"}？`;
    case "guicai":
      return `${name(p.actor)}：可用一张手牌替换${name(p.target)}的判定牌，或放弃鬼才`;
    case "tiandu":
      return `${name(p.actor)}：是否发动天妒，获得判定牌？`;
    case "fankui":
      return `${name(p.actor)}：是否发动反馈，获得${name(p.source ?? undefined)}的一张手牌或装备？`;
    case "yiji":
      return `${name(p.actor)}：是否发动遗计，摸两张牌并分配？`;
    case "yijiGive":
      return `${name(p.actor)}：分配本次遗计牌（剩余 ${p.cardCount ?? 0} 张），可以交给自己`;
    case "luoshen":
      return `${name(p.actor)}：是否发动洛神？黑色判定牌归你，之后可继续`;
    case "jizhi":
      return `${name(p.actor)}：是否发动集智，摸一张牌？`;
    case "fanjian":
      return `${name(p.actor)}：请猜测反间牌的花色；猜错会受到 1 点伤害`;
    case "ganglie":
      return `${name(p.actor)}：是否发动刚烈？非红桃则由伤害来源弃两张手牌或受一点伤害`;
    case "ganglieCost":
      return `${name(p.actor)}：弃两张手牌，或受到${name(p.source ?? undefined)}的刚烈伤害`;
    case "tieji":
      return `${name(p.actor)}：是否对${name(p.target)}发动铁骑？判红则该目标不能出闪`;
    case "respond":
      return `${name(p.actor)}：请出${p.need === "jink" ? "闪" : "杀"}${p.remaining && p.remaining > 1 ? `，还需 ${p.remaining} 张` : ""}，或放弃响应`;
    case "nullify":
      return `${name(p.actor)}：是否对${name(p.target)}的${p.card ? cardName(p.card.name) : "锦囊"}使用无懈可击？${p.canceled ? "当前效果已被抵消，可反无懈。" : ""}`;
    case "rescue":
      return `${name(p.victim)}濒死。${name(p.actor)}可出桃救援，或放弃`;
    case "drawSkill":
      return `${name(p.actor)}：是否发动${p.skill === "tuxi" ? "突袭，选择一至两名有手牌的对手" : p.skill === "yingzi" ? "英姿，多摸一张牌" : "裸衣，少摸一张，本回合杀/决斗伤害加一"}？`;
    case "keji":
      return `${name(p.actor)}：是否发动克己，跳过弃牌？`;
    case "choose":
    case "iceDiscard":
      return `${name(p.actor)}：选择${name(p.target)}的牌区${p.kind === "iceDiscard" ? `，还需弃 ${p.remaining} 张` : ""}`;
    case "grace":
      return `${name(p.actor)}：从五谷丰登中选一张牌`;
    case "collateral":
      return `${name(p.actor)}：对${name(p.target)}出杀，或放弃并交出武器。方天可另选附加目标。`;
    case "doubleSword":
      return `${name(p.actor)}：弃一张手牌，或让${name(p.source ?? undefined)}摸一张牌`;
    case "weapon":
      return `${name(p.actor)}：${p.weapon ? cardName(p.weapon) : "武器"}${p.weapon === "axe" ? "，选两张手牌或其他装备强制命中" : p.weapon === "blade" ? "，可继续出杀" : p.weapon === "kylin_bow" ? "，选择目标的坐骑弃置" : ""}，或放弃`;
  }
}
export default function Sanguosha() {
  const [initialized, setInitialized] = useState(false);
  const [room, setRoom] = useState<RoomView | null>(null),
    [name, setName] = useState(""),
    [code, setCode] = useState(""),
    [saved, setSaved] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [offline, setOffline] = useState(false),
    [showIdentity, setShowIdentity] = useState(false),
    [help, setHelp] = useState(false),
    [leave, setLeave] = useState(false);
  const [cards, setCards] = useState<string[]>([]),
    [targets, setTargets] = useState<string[]>([]),
    [mode, setMode] = useState<Mode>("normal"),
    [topOrder, setTopOrder] = useState<string[]>([]),
    [bottomOrder, setBottomOrder] = useState<string[]>([]);
  const current = useRef<RoomView | null>(null),
    pending = useRef(false),
    epoch = useRef(0),
    clockOffset = useRef(0),
    timedOut = useRef({ key: "", at: 0 });
  const [now, setNow] = useState(() => Date.now());
  const accept = useCallback((r: RoomView) => {
    if (current.current?.code === r.code && current.current.revision > r.revision) return;
    current.current = r;
    clockOffset.current = r.serverNow - Date.now();
    setRoom(r);
    setOffline(false);
    localStorage.setItem("sgs-room", r.code);
    setSaved(r.code);
    const u = new URL(location.href);
    u.searchParams.set("room", r.code);
    history.replaceState(null, "", u);
  }, []);
  useEffect(() => {
    setName(localStorage.getItem("sgs-name") || "");
    setSaved(localStorage.getItem("sgs-room") || "");
    setCode(new URL(location.href).searchParams.get("room") || "");
    setInitialized(true);
  }, []);
  useEffect(() => {
    const hideIdentity = () => setShowIdentity(false);
    const onVisibility = () => {
      if (document.hidden) hideIdentity();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", hideIdentity);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", hideIdentity);
    };
  }, []);
  useEffect(() => {
    setCards([]);
    setTargets([]);
    setMode("normal");
    setTopOrder([]);
    setBottomOrder([]);
  }, [room?.revision, room?.code]);
  useEffect(() => {
    if (!room) return;
    let canceled = false,
      timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    async function poll() {
      try {
        const r = current.current;
        if (!r) return;
        const res = await fetch(`/api/sanguosha?code=${r.code}&since=${r.revision}`, {
          cache: "no-store",
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        });
        if (!canceled && current.current?.code === r.code) {
          if (res.status === 204) setOffline(false);
          else {
            const body = (await res.json()) as {
              room?: RoomView;
              error?: string;
            };
            if (res.ok && body.room) accept(body.room);
            else {
              setOffline(true);
              setError(body.error ?? "连接失败。");
            }
          }
        }
      } catch {
        if (!canceled) setOffline(true);
      } finally {
        // Same cadence as the other tables: slow down while the tab is hidden.
        if (!canceled) timer = setTimeout(poll, document.hidden ? 5000 : 1500);
      }
    }
    timer = setTimeout(poll, 800);
    return () => {
      canceled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [room?.code, accept]);
  function home() {
    epoch.current++;
    current.current = null;
    setRoom(null);
    setShowIdentity(false);
    setLeave(false);
    setError("");
    const u = new URL(location.href);
    u.searchParams.delete("room");
    history.replaceState(null, "", u);
  }
  async function send(body: Record<string, unknown>, silent = false) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    const version = epoch.current;
    try {
      const res = await fetch("/api/sanguosha", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(15000),
        }),
        data = (await res.json()) as {
          room?: RoomView;
          error?: string;
          left?: boolean;
        };
      if (epoch.current !== version) return;
      if (data.room) accept(data.room);
      if (!res.ok) throw new Error(data.error || "操作未完成。");
      if (data.left) {
        localStorage.removeItem("sgs-room");
        setSaved("");
        home();
      }
      localStorage.setItem("sgs-name", name);
    } catch (e) {
      if (epoch.current === version && !silent)
        setError(
          e instanceof Error && e.name === "TimeoutError"
            ? "操作响应超时，结果可能已提交。请等待棋桌同步，再确认结果。"
            : e instanceof TypeError
              ? "连接中断，结果可能已提交。恢复连接后，请先确认棋桌状态。"
              : e instanceof Error
                ? e.message
                : "连接失败，请恢复棋桌后确认。",
        );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  function act(action: RoomAction, silent = false) {
    if (room)
      void send(
        {
          operation: "action",
          code: room.code,
          revision: room.revision,
          requestId: crypto.randomUUID(),
          action,
        },
        silent,
      );
  }
  const g = room?.game,
    me = g?.players.find((p) => p.id === room?.you),
    seat = room?.players.find((p) => p.id === room.you),
    p = g?.pending;
  const myAction =
    !!g && g.status === "active" && (p ? p.actor === room?.you : g.turn === room?.you);
  const tableRef = useTableMotion(room);
  function focusTableArea(selector: string) {
    const area = tableRef.current?.querySelector<HTMLElement>(selector);
    if (!area) return;
    area.focus({ preventScroll: true });
    area.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }
  const deadline = room?.deadline ?? null;
  const remaining =
    deadline === null
      ? null
      : Math.max(0, Math.ceil((deadline - now - clockOffset.current) / 1000));
  // The waiting seat applies its own default first; others step in a few seconds later
  // in case that seat is offline. The server checks the deadline and the room revision.
  const waitingOnMe =
    room?.phase === "selecting" ? room.offers.length > 0 && !seat?.selected : myAction;
  useEffect(() => {
    if (deadline === null) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [deadline]);
  useEffect(() => {
    if (!room || deadline === null || busy) return;
    const key = `${room.code}:${room.revision}`;
    // Retry every few seconds if a request was lost or the clocks disagreed.
    if (timedOut.current.key === key && now - timedOut.current.at < 4000) return;
    if (now + clockOffset.current >= deadline + (waitingOnMe ? 500 : 3000)) {
      timedOut.current = { key, at: now };
      act({ type: "timeout" }, true);
    }
  });
  const playerName = (id?: string) => room?.players.find((p) => p.id === id)?.name ?? "玩家";
  const controls = g && room ? selection(g, room.you, mode, cards, targets) : null;
  const own = me ? [...(me.hand ?? []), ...Object.values(me.equipment)] : [];
  const toggleCard = (id: string) => {
    setTargets([]);
    setCards((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
  };
  const changeMode = (m: Mode) => {
    setMode(m);
    setCards([]);
    setTargets([]);
  };
  function submit() {
    if (!g || !myAction) return;
    let action: Action;
    if (p?.kind === "yijiGive") action = { type: "give", card: cards[0], target: targets[0] };
    else if (mode === "zhiheng") action = { type: "skill", skill: "zhiheng", cards };
    else if (mode === "rende")
      action = { type: "skill", skill: "rende", cards, target: targets[0] };
    else if (mode === "jijiang") action = { type: "lord-aid", targets };
    else if (mode === "liuli")
      action = { type: "skill", skill: "liuli", cards, target: targets[0] };
    else if (mode === "lijian") action = { type: "skill", skill: "lijian", cards, targets };
    else if (mode === "jieyin")
      action = { type: "skill", skill: "jieyin", cards, target: targets[0] };
    else if (mode === "qingnang")
      action = { type: "skill", skill: "qingnang", cards, target: targets[0] };
    else if (mode === "fanjian") action = { type: "skill", skill: "fanjian", target: targets[0] };
    else if (mode === "tuxi" || (p?.kind === "drawSkill" && p.skill === "tuxi"))
      action = { type: "skill", skill: "tuxi", targets };
    else if (mode === "spear") action = { type: "spear", cards, targets };
    else if (["wusheng", "longdan", "qixi", "jijiu", "qingguo", "guose"].includes(mode)) {
      if (cards.length !== 1) {
        setError("请选一张转换材料。");
        return;
      }
      action = {
        type: "convert",
        skill: mode as "wusheng",
        card: cards[0],
        targets,
      };
    } else if (
      (g.phase === "discard" && !p) ||
      p?.kind === "doubleSword" ||
      p?.kind === "ganglieCost" ||
      (p?.kind === "weapon" && p.weapon === "axe")
    )
      action = { type: "discard", cards };
    else {
      if (cards.length !== 1) {
        setError("请选择一张牌。");
        return;
      }
      action = { type: p ? "respond" : "play", card: cards[0], targets };
    }
    act({ type: "game", action });
  }
  const perform = (action: Action) => act({ type: "game", action });
  const chooseTarget =
    p?.kind === "choose" ||
    p?.kind === "iceDiscard" ||
    (p?.kind === "weapon" && p.weapon === "kylin_bow")
      ? g?.players.find((s) => s.id === p.target)
      : null;
  const choiceOnly =
    p?.kind === "jianxiong" ||
    p?.kind === "guanxing" ||
    p?.kind === "guanxingArrange" ||
    p?.kind === "biyue" ||
    p?.kind === "lossSkill" ||
    p?.kind === "jizhi" ||
    p?.kind === "fanjian" ||
    p?.kind === "tiandu" ||
    p?.kind === "fankui" ||
    p?.kind === "yiji" ||
    p?.kind === "luoshen" ||
    (p?.kind === "drawSkill" && p.skill === "yingzi");
  // Some prompts use their own cards/buttons above the hand, not normal hand selection.
  const requiresActionArea =
    !!chooseTarget ||
    choiceOnly ||
    (!!p && ["grace", "yijiGive", "ganglie", "tieji", "keji"].includes(p.kind)) ||
    (p?.kind === "drawSkill" && p.skill === "luoyi") ||
    (p?.kind === "weapon" && ["double_sword", "ice_sword"].includes(p.weapon ?? ""));
  const canPass =
    !!p &&
    !["choose", "iceDiscard", "grace", "fanjian", "yijiGive", "guanxingArrange"].includes(p.kind);
  const usableModes: [Mode, string][] = [
    [
      "normal",
      p?.kind === "guicai" ? "鬼才换判" : p?.kind === "yijiGive" ? "分配遗计牌" : "直接用牌",
    ],
  ];
  if (me && myAction) {
    if (
      hasSkill(me, "wusheng") &&
      ((!p && g?.phase === "play") ||
        ((p?.kind === "respond" || p?.kind === "lordAid") && p.need === "slash") ||
        p?.kind === "collateral" ||
        (p?.kind === "weapon" && p.weapon === "blade"))
    )
      usableModes.push(["wusheng", "武圣"]);
    if (
      hasSkill(me, "longdan") &&
      ((!p && g?.phase === "play") ||
        p?.kind === "respond" ||
        p?.kind === "lordAid" ||
        p?.kind === "collateral" ||
        (p?.kind === "weapon" && p.weapon === "blade"))
    )
      usableModes.push(["longdan", "龙胆"]);
    if (
      hasSkill(me, "qingguo") &&
      (p?.kind === "respond" || p?.kind === "lordAid") &&
      p.need === "jink"
    )
      usableModes.push(["qingguo", "倾国"]);
    if (hasSkill(me, "liuli") && p?.kind === "liuli") usableModes.push(["liuli", "流离"]);
    if (hasSkill(me, "guose") && !p && g?.phase === "play") usableModes.push(["guose", "国色"]);
    if (hasSkill(me, "qixi") && !p && g?.phase === "play") usableModes.push(["qixi", "奇袭"]);
    if (hasSkill(me, "jijiu") && p?.kind === "rescue" && g?.turn !== me.id)
      usableModes.push(["jijiu", "急救"]);
    if (
      me.equipment.weapon?.name === "spear" &&
      ((!p && g?.phase === "play") ||
        ((p?.kind === "respond" || p?.kind === "lordAid") && p.need === "slash") ||
        p?.kind === "collateral")
    )
      usableModes.push(["spear", "丈八蛇矛"]);
    if (!p && g?.phase === "play") {
      if (hasSkill(me, "zhiheng") && !g.skillUses.includes("zhiheng"))
        usableModes.push(["zhiheng", "制衡"]);
      if (hasSkill(me, "rende") && me.handCount > 0) usableModes.push(["rende", "仁德"]);
      if (hasSkill(me, "jijiang") && me.role === "lord") usableModes.push(["jijiang", "激将"]);
      if (hasSkill(me, "lijian") && !g.skillUses.includes("lijian"))
        usableModes.push(["lijian", "离间"]);
      if (hasSkill(me, "jieyin") && !g.skillUses.includes("jieyin") && me.handCount >= 2)
        usableModes.push(["jieyin", "结姻"]);
      if (hasSkill(me, "qingnang") && !g.skillUses.includes("qingnang"))
        usableModes.push(["qingnang", "青囊"]);
      if (hasSkill(me, "fanjian") && !g.skillUses.includes("fanjian") && me.handCount > 0)
        usableModes.push(["fanjian", "反间"]);
    }
  }
  const guanxingCards = p?.kind === "guanxingArrange" ? p.cards : null;
  const orderedIds = [...topOrder, ...bottomOrder];
  const arrangementReady =
    !!guanxingCards &&
    orderedIds.length === guanxingCards.length &&
    new Set(orderedIds).size === orderedIds.length &&
    guanxingCards.every((c) => orderedIds.includes(c.id));
  function arrangeCard(id: string, zone: "top" | "bottom" | null) {
    setTopOrder((v) =>
      zone === "top" ? [...v.filter((x) => x !== id), id] : v.filter((x) => x !== id),
    );
    setBottomOrder((v) =>
      zone === "bottom" ? [...v.filter((x) => x !== id), id] : v.filter((x) => x !== id),
    );
  }
  const orderText = (ids: string[]) =>
    ids
      .map((id, i) => {
        const c = guanxingCards?.find((c) => c.id === id);
        return `${i + 1}. ${cardName(c?.name ?? id)} ${c?.suit ?? ""} ${c?.rank ?? ""}`;
      })
      .join("；") || "无";
  const role = me?.role ?? seat?.role ?? null;
  if (!initialized)
    return (
      <main className="sgs-shell sg-online">
        <p role="status">正在打开三国杀…</p>
      </main>
    );
  function renderPlayer(s: View["players"][number]) {
    if (!g || !room) return null;
    return (
      <PlayerCard
        key={s.id}
        player={s}
        number={g.players.findIndex((p) => p.id === s.id) + 1}
        self={s.id === room.you}
        current={g.turn === s.id}
        waiting={p?.actor === s.id}
        targetIndex={targets.indexOf(s.id)}
        showIdentity={showIdentity}
        disabled={
          !myAction ||
          (!targets.includes(s.id) &&
            (!controls?.targetAllowed(s.id) || targets.length >= (controls?.maxTargets ?? 0)))
        }
        materials={s.id === room.you && myAction && !!controls?.materials && !busy && !offline}
        selectedCards={cards}
        description={skillText[s.general!] ?? ""}
        onCard={toggleCard}
        onTarget={() =>
          setTargets((v) => (v.includes(s.id) ? v.filter((x) => x !== s.id) : [...v, s.id]))
        }
      />
    );
  }
  return (
    <main className={`sgs-shell sg-online${g && me ? " sg-at-table" : ""}`}>
      <header className="sgs-top game-header">
        <button className="game-brand" onClick={home} aria-label="返回三国杀首页">
          <Swords size={27} />
          <strong>三国杀</strong>
          <span>五人身份局</span>
        </button>
        <div className="game-actions">
          <button onClick={() => setHelp(true)}>
            <BookOpen size={17} />
            <span>规则速查</span>
          </button>
          <a href="/">
            <ArrowLeft size={16} />
            <span>桌游大厅</span>
          </a>
        </div>
      </header>
      <div className="sg-feedback" aria-live="polite">
        {error && <p role="alert">{error}</p>}
        {notice && <p>{notice}</p>}
        {offline && <p role="status">连接中断，正在重连；请等待同步后继续。</p>}
      </div>
      {!room ? (
        <>
          <section className="sg-entry">
            <div className="sg-entry-copy">
              <p className="sgs-eyebrow">经典身份局 · 5 人</p>
              <h1>三国杀</h1>
              <p className="sg-intro">
                主公、忠臣、两名反贼、一名内奸。经典 {ENABLED_GENERALS.length} 将，标准牌＋可选
                EX，和朋友凭房间码同桌出牌。
              </p>
              <label className="sg-field">
                你的昵称
                <input
                  value={name}
                  maxLength={16}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="朋友们怎么称呼你"
                />
              </label>
              <button
                className="sg-primary sg-wide"
                disabled={busy || !name.trim()}
                onClick={() => void send({ operation: "create", name })}
              >
                <Users size={18} />
                创建五人房间
              </button>
              <div className="sg-join">
                <input
                  aria-label="房间码"
                  value={code}
                  maxLength={12}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="S 开头的 9 位房间码"
                />
                <button
                  disabled={busy || !code || !name.trim()}
                  onClick={() => void send({ operation: "join", code, name })}
                >
                  加入房间
                </button>
              </div>
              {saved && (
                <button
                  className="sg-wide"
                  disabled={busy}
                  onClick={() => void send({ operation: "join", code: saved, name })}
                >
                  回到上次棋桌 · {saved}
                </button>
              )}
              <a className="sg-learn" href="/sanguosha-preview">
                <BookOpen size={20} />
                <span>
                  武将与牌面图鉴<small>{ENABLED_GENERALS.length} 名武将的技能与全部牌面</small>
                </span>
              </a>
              <p className="sg-muted">
                无需注册；同一浏览器保留座位。房主可设置回应时限，超时自动跳过。
              </p>
            </div>
            <div className="sg-entry-portraits" aria-hidden="true">
              {["guanyu", "sunquan", "lvbu"].map((id) => (
                <img key={id} src={general(id)!.image} alt="" />
              ))}
            </div>
          </section>
          <footer className="game-footer">
            <span>创建房间后，把邀请链接发给朋友。</span>
            <span>非官方桌游改编 · 使用原版数字素材</span>
          </footer>
        </>
      ) : (
        <>
          <div className="sg-roombar">
            <strong>房间 {room.code}</strong>
            <span>
              {room.players.length} / 5 人 · {room.includeEx ? "108 张（含 EX）" : "104 张"}
              {room.turnSeconds ? ` · 限时 ${room.turnSeconds} 秒` : ""}
            </span>
            <button
              onClick={async () => {
                try {
                  const u = new URL("/sanguosha", location.href);
                  u.searchParams.set("room", room.code);
                  await navigator.clipboard.writeText(u.href);
                  setNotice("邀请链接已复制。");
                } catch {
                  setNotice(`邀请朋友打开 /sanguosha?room=${room.code}`);
                }
              }}
            >
              复制邀请
            </button>
            <button
              disabled={busy}
              onClick={() => (room.phase === "lobby" ? setLeave(true) : home())}
            >
              {room.phase === "lobby" ? "退出房间" : "返回首页（保留座位）"}
            </button>
          </div>
          {room.phase === "lobby" ? (
            <section className="sg-paper">
              <h1>等朋友入座</h1>
              <p>五人全部准备后，房主开始分配身份。开始时重新随机座次。</p>
              <p className="sg-muted">
                {room.turnSeconds
                  ? `回应时限 ${room.turnSeconds} 秒，出牌阶段加倍。超时会自动选择第一名候选武将、放弃可选响应，或结束出牌并弃掉多余手牌。`
                  : "不限时：有人离开时，棋桌会一直等待。房主可以设置回应时限。"}
              </p>
              <ol className="sg-lobby">
                {room.players.map((s) => (
                  <li key={s.id}>
                    <strong>
                      {s.name}
                      {s.id === room.you ? "（你）" : ""}
                    </strong>
                    <span>
                      {s.id === room.host ? "房主 · " : ""}
                      {s.ready ? "已准备" : "等待准备"}
                    </span>
                  </li>
                ))}
              </ol>
              <div className="sg-buttons">
                <button disabled={busy} onClick={() => act({ type: "ready", ready: !seat?.ready })}>
                  {seat?.ready ? "取消准备" : "准备"}
                </button>
                {room.host === room.you && (
                  <>
                    <label>
                      回应时限
                      <select
                        value={room.turnSeconds}
                        disabled={busy}
                        onChange={(e) =>
                          act({ type: "settings", turnSeconds: Number(e.target.value) })
                        }
                      >
                        <option value={0}>不限时</option>
                        <option value={30}>30 秒</option>
                        <option value={60}>60 秒</option>
                        <option value={90}>90 秒</option>
                      </select>
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={room.includeEx}
                        disabled={busy}
                        onChange={(e) => act({ type: "settings", includeEx: e.target.checked })}
                      />
                      加入 4 张 EX（修改后全员重新准备）
                    </label>
                    <button
                      className="sg-primary"
                      disabled={
                        busy || room.players.length !== 5 || room.players.some((s) => !s.ready)
                      }
                      onClick={() => act({ type: "start" })}
                    >
                      开始选将
                    </button>
                  </>
                )}
              </div>
            </section>
          ) : (
            <>
              <div className="sg-statusbar">
                <button onClick={() => setShowIdentity((v) => !v)}>
                  {showIdentity ? "收起身份" : "查看我的身份"}
                </button>
                {g && <button onClick={() => focusTableArea(".sg-hand-panel")}>我的手牌 ↓</button>}
                {showIdentity && (
                  <div className="sg-role">
                    <svg
                      viewBox={`${ROLES.find((r) => r.id === role)?.x ?? 0} 0 133 195`}
                      role="img"
                      aria-label={`${roleName(role)}身份牌`}
                    >
                      <image href="/sanguosha/roles.webp" width="891" height="329" />
                    </svg>
                    <span>
                      <strong>你是{roleName(role)}</strong>
                      <br />
                      {ROLES.find((r) => r.id === role)?.goal}
                    </span>
                  </div>
                )}
                <span>
                  主公：
                  {playerName(room.players.find((s) => s.role === "lord")?.id)}
                </span>
                {remaining !== null && (
                  <span
                    className={`sg-timer${remaining <= 10 ? " urgent" : ""}`}
                    role="timer"
                    aria-label={`剩余 ${remaining} 秒`}
                  >
                    {waitingOnMe
                      ? "你的剩余时间"
                      : room.phase === "selecting"
                        ? "等待选将"
                        : `等待${playerName(p?.actor ?? g?.turn)}`}{" "}
                    · {remaining} 秒
                  </span>
                )}
              </div>
              {room.phase === "selecting" ? (
                <section className="sg-paper">
                  <h1>
                    {room.offers.length
                      ? "选择你的武将"
                      : seat?.selected
                        ? "已选定，等待其他玩家"
                        : "等待主公选将"}
                  </h1>
                  <p>
                    主公从曹操、刘备、孙权和两名随机武将中选一名；其他玩家各获三名不重复的候选，选定后统一亮将。
                  </p>
                  <div className="sg-generals">
                    {room.offers.map((id) => (
                      <button
                        disabled={busy}
                        key={id}
                        onClick={() => act({ type: "select", general: id })}
                      >
                        <img src={general(id)!.image} alt={general(id)!.name} />
                        <strong>
                          {general(id)!.name} · {general(id)!.hp} 体力
                        </strong>
                        <span>{skillText[id]}</span>
                        <b>选择{general(id)!.name}</b>
                      </button>
                    ))}
                  </div>
                  <ul>
                    {room.players.map((s) => (
                      <li key={s.id}>
                        {s.name}：{s.selected ? "已选定" : "等待选择"}
                        {s.general ? ` · ${general(s.general)?.name}` : ""}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : g && me ? (
                <div className="sg-card-table" ref={tableRef}>
                  <section className="sg-opponents" aria-label="座次与角色">
                    {g.players.filter((s) => s.id !== room.you).map(renderPlayer)}
                  </section>
                  <p className="sg-seat-scroll-hint">左右滑动查看其余座位 →</p>
                  <TableCenter game={g} actorName={playerName(p?.actor ?? g.turn)} />
                  <section className="sg-action sg-paper" aria-label="行动区" tabIndex={-1}>
                    <h2 aria-live="polite">
                      {g.status === "finished"
                        ? `对局结束 · ${g.winner === "lord" ? "主公与忠臣" : roleName(g.winner)}获胜`
                        : promptText(g, playerName)}
                    </h2>
                    {g.status === "finished" ? (
                      room.host === room.you ? (
                        <button disabled={busy} onClick={() => act({ type: "rematch" })}>
                          再来一局（重新准备）
                        </button>
                      ) : (
                        <p>等待房主重开。</p>
                      )
                    ) : myAction ? (
                      <>
                        {p?.kind === "jianxiong" && p.damageCard && (
                          <div aria-label="造成伤害的牌" style={{ width: 112 }}>
                            <Art card={p.damageCard} />
                          </div>
                        )}
                        {p?.kind === "lordAid" && (
                          <p>
                            主公：{playerName(p.lord)}；固定目标：
                            {p.targets?.map(playerName).join("、") || "响应主公当前需求"}。
                          </p>
                        )}
                        {(p?.kind === "guicai" || p?.kind === "tiandu") && p.card && (
                          <div className="sg-judgment-card" aria-label="当前判定牌">
                            <p>{playerName(p.target)}的判定牌</p>
                            <Art card={p.card} />
                          </div>
                        )}
                        {!chooseTarget && p?.kind !== "grace" && !choiceOnly && (
                          <>
                            <div className="sg-buttons">
                              {usableModes.map(([m, label]) => (
                                <button
                                  key={m}
                                  aria-pressed={mode === m}
                                  onClick={() => changeMode(m)}
                                >
                                  {label}
                                </button>
                              ))}
                            </div>
                            <details className="sg-action-guide">
                              <summary>操作提示</summary>
                              <p className="sg-muted">
                                {p?.kind === "guicai"
                                  ? "选择一张手牌换判；新牌的花色和点数决定判定结果。"
                                  : p?.kind === "yijiGive"
                                    ? "只能分配本次遗计摸到的牌，选目标后逐张确认。"
                                    : mode === "normal"
                                      ? "点击自己的手牌；需要目标时，再按顺序点击角色。借刀先选持武器者，再选杀的目标。"
                                      : mode === "zhiheng"
                                        ? "选至少一张手牌或装备，确认后弃置并摸等量牌。"
                                        : mode === "rende"
                                          ? "仅选择自己的手牌，可以一次给出多张，再选择一名其他角色。"
                                          : mode === "jijiang"
                                            ? "不用选择自己的牌，选择目标后请其他蜀势力角色提供杀。"
                                            : mode === "guose"
                                              ? "选一张方块手牌或装备，再选择没有乐不思蜀且不受谦逊保护的目标。"
                                              : mode === "liuli"
                                                ? "弃牌后重新计算攻击范围，选择另一名合法目标。"
                                                : mode === "lijian"
                                                  ? "选一张手牌或装备，再依次选决斗发起者和目标；第二人先出杀。"
                                                  : mode === "jieyin"
                                                    ? "选择两张手牌，再选择另一名受伤男性。你和他各回复一点体力。"
                                                    : mode === "qingnang"
                                                      ? "选一张手牌和一名受伤角色（可选自己）。"
                                                      : mode === "fanjian"
                                                        ? "不用选择手牌，选择一名其他角色发动反间；送出的手牌由服务器随机抽取。"
                                                        : mode === "spear"
                                                          ? "选两张手牌，作为一张杀。"
                                                          : "选一张符合技能的手牌或装备，再选择所需目标。"}
                              </p>
                            </details>
                            <p className="sg-mode-hint">{controls?.hint}</p>
                            <p>
                              已选 {cards.length} 张 · 目标：
                              {targets.map(playerName).join("、") || "无"}
                            </p>
                            <div className="sg-buttons">
                              <button
                                className="sg-primary"
                                disabled={busy || offline || !controls?.valid}
                                onClick={submit}
                              >
                                确认
                                {p?.kind === "guicai"
                                  ? "换判"
                                  : p?.kind === "yijiGive"
                                    ? "分配"
                                    : p?.kind === "ganglieCost"
                                      ? "弃牌"
                                      : p?.kind === "drawSkill" && p.skill === "tuxi"
                                        ? "突袭"
                                        : mode === "normal"
                                          ? "用牌"
                                          : usableModes.find((v) => v[0] === mode)?.[1]}
                              </button>
                              <button
                                onClick={() => {
                                  setCards([]);
                                  setTargets([]);
                                }}
                              >
                                取消选择
                              </button>
                            </div>
                          </>
                        )}
                        <div className="sg-buttons">
                          {canPass && (
                            <button
                              disabled={busy || offline}
                              onClick={() => perform({ type: "pass" })}
                            >
                              {p?.kind === "ganglieCost"
                                ? "受到 1 点伤害"
                                : p?.kind === "doubleSword"
                                  ? "让对方摸牌"
                                  : "放弃响应 / 技能"}
                            </button>
                          )}
                          {(p?.kind === "jianxiong" ||
                            p?.kind === "guanxing" ||
                            p?.kind === "biyue" ||
                            p?.kind === "lossSkill" ||
                            p?.kind === "tiandu" ||
                            p?.kind === "fankui" ||
                            p?.kind === "yiji" ||
                            p?.kind === "luoshen" ||
                            p?.kind === "jizhi" ||
                            p?.kind === "ganglie" ||
                            p?.kind === "tieji" ||
                            p?.kind === "keji" ||
                            (p?.kind === "drawSkill" &&
                              ["luoyi", "yingzi"].includes(p.skill ?? "")) ||
                            (p?.kind === "weapon" &&
                              ["double_sword", "ice_sword"].includes(p.weapon ?? ""))) && (
                            <button
                              disabled={busy || offline}
                              onClick={() => perform({ type: "invoke" })}
                            >
                              发动
                              {p.kind === "jianxiong"
                                ? "奸雄"
                                : p.kind === "guanxing"
                                  ? "观星"
                                  : p.kind === "biyue"
                                    ? "闭月"
                                    : p.kind === "lossSkill"
                                      ? p.skill === "lianying"
                                        ? "连营"
                                        : "枭姬"
                                      : p.kind === "tiandu"
                                        ? "天妒"
                                        : p.kind === "fankui"
                                          ? "反馈"
                                          : p.kind === "yiji"
                                            ? "遗计"
                                            : p.kind === "luoshen"
                                              ? "洛神"
                                              : p.kind === "jizhi"
                                                ? "集智"
                                                : p.kind === "ganglie"
                                                  ? "刚烈"
                                                  : p.kind === "tieji"
                                                    ? "铁骑"
                                                    : p.kind === "keji"
                                                      ? "克己"
                                                      : p.kind === "drawSkill"
                                                        ? p.skill === "yingzi"
                                                          ? "英姿"
                                                          : "裸衣"
                                                        : cardName(p.weapon!)}
                            </button>
                          )}
                          {me.role === "lord" &&
                            !p?.aidTried &&
                            ((hasSkill(me, "hujia") &&
                              p?.kind === "respond" &&
                              p.need === "jink") ||
                              (hasSkill(me, "jijiang") &&
                                ((p?.kind === "respond" && p.need === "slash") ||
                                  p?.kind === "collateral" ||
                                  (p?.kind === "weapon" && p.weapon === "blade")))) && (
                              <button
                                disabled={busy || offline}
                                onClick={() => perform({ type: "lord-aid" })}
                              >
                                {hasSkill(me, "jijiang")
                                  ? "发动激将，请蜀将出杀"
                                  : "发动护驾，请魏将出闪"}
                              </button>
                            )}
                          {p?.armorAllowed && (
                            <button
                              disabled={busy || offline}
                              onClick={() => perform({ type: "armor" })}
                            >
                              发动八卦阵
                            </button>
                          )}
                          {!p && g.phase === "play" && (
                            <>
                              <button
                                disabled={busy || offline}
                                onClick={() => perform({ type: "end" })}
                              >
                                结束出牌
                              </button>
                              {hasSkill(me, "kurou") && (
                                <button
                                  disabled={busy || offline}
                                  onClick={() => perform({ type: "skill", skill: "kurou" })}
                                >
                                  苦肉 · 失去 1 体力摸 2 张
                                </button>
                              )}
                            </>
                          )}
                        </div>
                        {p?.kind === "fanjian" && (
                          <div className="sg-buttons" aria-label="反间猜花色">
                            {(
                              [
                                ["spade", "黑桃 ♠"],
                                ["club", "梅花 ♣"],
                                ["heart", "红桃 ♥"],
                                ["diamond", "方块 ♦"],
                              ] as const
                            ).map(([suit, label]) => (
                              <button
                                key={suit}
                                disabled={busy || offline}
                                onClick={() => perform({ type: "suit", suit })}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        )}
                        {chooseTarget && (
                          <div className="sg-buttons">
                            {p?.kind !== "weapon" && chooseTarget.handCount > 0 && (
                              <button
                                disabled={busy || offline}
                                onClick={() => perform({ type: "choose", zone: "hand" })}
                              >
                                随机手牌（{chooseTarget.handCount} 张）
                              </button>
                            )}
                            {Object.entries(chooseTarget.equipment)
                              .filter(
                                ([slot]) =>
                                  p?.kind !== "weapon" || ["offensive", "defensive"].includes(slot),
                              )
                              .map(([, c]) => (
                                <button
                                  key={c.id}
                                  disabled={busy || offline}
                                  onClick={() =>
                                    perform({
                                      type: "choose",
                                      zone: "equipment",
                                      card: c.id,
                                    })
                                  }
                                >
                                  装备 · {cardName(c.name)}
                                </button>
                              ))}
                            {p?.kind === "choose" &&
                              p.mode !== "fankui" &&
                              chooseTarget.judging.map((c) => (
                                <button
                                  key={c.id}
                                  disabled={busy || offline}
                                  onClick={() =>
                                    perform({
                                      type: "choose",
                                      zone: "judging",
                                      card: c.id,
                                    })
                                  }
                                >
                                  判定 · {cardName(c.name)}
                                </button>
                              ))}
                          </div>
                        )}
                        {p?.kind === "guanxingArrange" && (
                          <section aria-label="观星排列">
                            <p>逐张放到牌堆顶或底；顺序按点击先后排列。可取消后重新选择。</p>
                            <p>牌堆顶（第一张是下次摸牌）：{orderText(topOrder)}</p>
                            <p>牌堆底（第一张在这组牌最上方）：{orderText(bottomOrder)}</p>
                            <div className="sg-hand">
                              {(guanxingCards ?? []).map((c) => (
                                <div key={c.id} style={{ width: 140, maxWidth: "100%" }}>
                                  <Art card={c} />
                                  <p>
                                    {topOrder.includes(c.id)
                                      ? `顶部第 ${topOrder.indexOf(c.id) + 1} 张`
                                      : bottomOrder.includes(c.id)
                                        ? `底部第 ${bottomOrder.indexOf(c.id) + 1} 张`
                                        : "未分配"}
                                  </p>
                                  <button
                                    disabled={busy || offline}
                                    onClick={() => arrangeCard(c.id, "top")}
                                  >
                                    放到顶部
                                  </button>
                                  <button
                                    disabled={busy || offline}
                                    onClick={() => arrangeCard(c.id, "bottom")}
                                  >
                                    放到底部
                                  </button>
                                  <button
                                    disabled={busy || offline || !orderedIds.includes(c.id)}
                                    onClick={() => arrangeCard(c.id, null)}
                                  >
                                    取消分配
                                  </button>
                                </div>
                              ))}
                            </div>
                            <button
                              className="sg-primary"
                              disabled={busy || offline || !arrangementReady}
                              onClick={() =>
                                perform({ type: "arrange", top: topOrder, bottom: bottomOrder })
                              }
                            >
                              确认观星顺序
                            </button>
                          </section>
                        )}
                        {p?.kind === "yijiGive" && (
                          <div className="sg-hand" aria-label="本次遗计牌">
                            {(p.cards ?? []).map((c) => (
                              <button
                                key={c.id}
                                disabled={busy || offline}
                                aria-label={`分配${cardName(c.name)} ${c.suit} ${c.rank}`}
                                aria-pressed={cards.includes(c.id)}
                                onClick={() => toggleCard(c.id)}
                              >
                                <Art card={c} />
                                {cards.includes(c.id) && <span className="sg-picked">已选</span>}
                              </button>
                            ))}
                          </div>
                        )}
                        {p?.kind === "grace" && (
                          <div className="sg-hand">
                            {g.market.map((c) => (
                              <button
                                key={c.id}
                                disabled={busy || offline}
                                aria-label={`获得${cardName(c.name)}`}
                                onClick={() => perform({ type: "take", card: c.id })}
                              >
                                <Art card={c} />
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <p>{me.alive ? "请等待当前玩家操作。" : "你已阵亡，可继续查看公开战况。"}</p>
                    )}
                  </section>
                  <section className="sg-personal-mat" aria-label="你的牌区">
                    {renderPlayer(me)}
                    <section className="sg-hand-panel" aria-label="你的手牌操作区" tabIndex={-1}>
                      <div className="sg-hand-heading">
                        <h2>
                          你的手牌 <span>{me.handCount} 张</span>
                        </h2>
                        <small>点选手牌 · 可左右滑动</small>
                      </div>
                      <div
                        className={"sg-hand-instruction" + (myAction ? " active" : "")}
                        id="sg-hand-instruction"
                        role="status"
                      >
                        <strong>
                          {offline
                            ? "正在恢复连接"
                            : busy
                              ? "正在提交…"
                              : g.status === "finished"
                                ? "本局已结束"
                                : myAction
                                  ? "现在由你操作"
                                  : me.alive
                                    ? "等待其他玩家"
                                    : "你已阵亡"}
                        </strong>
                        <span>
                          {offline
                            ? "同步完成后再操作，以免重复提交。"
                            : myAction
                              ? requiresActionArea
                                ? "请在当前行动区完成选择。"
                                : controls?.hint
                              : g.status === "finished"
                                ? "本局结束，可查看公开身份与牌桌记录。"
                                : promptText(g, playerName)}
                        </span>
                      </div>
                      {myAction && (
                        <button
                          className="sg-action-jump"
                          onClick={() => focusTableArea(".sg-action")}
                        >
                          前往当前行动 ↑
                        </button>
                      )}
                      <div className="sg-hand sg-hand-fan">
                        {me.handCount === 0 && <span className="sg-empty-hand">暂无手牌</span>}
                        {me.hand?.map((c, index) => (
                          <button
                            key={c.id}
                            data-hand-card={c.id}
                            style={
                              {
                                "--card-index": index,
                                "--card-tilt": `${(index - (me.handCount - 1) / 2) * Math.min(2, 14 / Math.max(1, me.handCount))}deg`,
                              } as import("react").CSSProperties
                            }
                            disabled={
                              !myAction ||
                              busy ||
                              choiceOnly ||
                              mode === "fanjian" ||
                              mode === "jijiang" ||
                              p?.kind === "yijiGive"
                            }
                            aria-label={`${cardName(c.name)} ${c.suit} ${c.rank}`}
                            aria-pressed={cards.includes(c.id)}
                            onClick={() => toggleCard(c.id)}
                          >
                            <Art card={c} />
                            {cards.includes(c.id) && <span className="sg-picked">已选</span>}
                          </button>
                        ))}
                      </div>
                      {cards.length > 0 && (
                        <p className="sg-selected-copy">
                          已选：
                          {cards
                            .map((id) => cardName(own.find((c) => c.id === id)?.name ?? id))
                            .join("、")}
                        </p>
                      )}
                      {myAction && !requiresActionArea && (
                        <div className="sg-hand-controls">
                          <span>
                            目标：
                            {targets.map(playerName).join("、") ||
                              (controls?.maxTargets === 0 ? "无需目标" : "尚未选择")}
                          </span>
                          <button
                            className="sg-primary"
                            disabled={busy || offline || !controls?.valid}
                            onClick={submit}
                          >
                            确认操作
                          </button>
                          <button
                            disabled={busy || (cards.length === 0 && targets.length === 0)}
                            onClick={() => {
                              setCards([]);
                              setTargets([]);
                            }}
                          >
                            取消选择
                          </button>
                        </div>
                      )}
                    </section>
                  </section>
                  <details className="sg-paper sg-table-history">
                    <summary>
                      牌桌记录 · 牌堆 {g.deckCount} 张 / 弃牌 {g.discard.length} 张
                    </summary>
                    <ol>
                      {g.events.slice(-20).map((e, i) => (
                        <li key={i}>
                          {CARDS.reduce(
                            (t, c) => t.replaceAll(c.id, c.name),
                            ROLES.reduce((t, r) => t.replaceAll(r.id, r.name), e),
                          )}
                        </li>
                      ))}
                    </ol>
                    <p>
                      结算中：
                      {g.processing.map((c) => cardName(c.name)).join("、") || "无"}
                    </p>
                  </details>
                </div>
              ) : null}
            </>
          )}
        </>
      )}
      {myAction && controls?.valid && (
        <div className="sg-confirmbar">
          <span>
            已选 {cards.length} 张 · {targets.map(playerName).join("、") || "无需目标"}
          </span>
          <button className="sg-primary" disabled={busy || offline} onClick={submit}>
            确认操作
          </button>
          <button
            onClick={() => {
              setCards([]);
              setTargets([]);
            }}
          >
            取消
          </button>
        </div>
      )}
      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent className="sg-help">
          <DialogHeader>
            <DialogTitle>经典 25 将 · 五人身份局</DialogTitle>
            <DialogDescription>
              经典标准 104 张牌，可加 4 张 EX。包含 {ENABLED_GENERALS.length} 名经典武将。
            </DialogDescription>
          </DialogHeader>
          <p>主公和忠臣消灭反贼及内奸；反贼令主公阵亡；内奸须最后单独与主公对决并获胜。</p>
          <p>
            回合依次判定、摸牌、出牌、弃牌。通常每回合出一张杀，默认攻击距离为一；坐骑和武器影响距离。结束出牌后，手牌须弃至当前体力值。
          </p>
          <p>
            所有响应逐人进行：没有需要的牌也请点放弃。无懈可击可反制；濒死时可连续用桃救到正体力。断线不会自动放弃，请恢复原房间。
          </p>
          <p>点自己的手牌或装备、点目标，再确认。借刀按顺序选择持刀者与被杀者。取消选择不出牌。</p>
          <p>五位真人同桌。主公五选一，其他玩家三选一；没有机器人、跨设备恢复、观战或中途替补。</p>
          <a href="/sanguosha-preview" target="_blank" rel="noreferrer">
            查看 32 种牌面与图鉴（独立演示）
          </a>
        </DialogContent>
      </Dialog>
      <Dialog open={leave} onOpenChange={setLeave}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>退出等待房间？</DialogTitle>
            <DialogDescription>
              释放你的座位，其他玩家需要重新准备。对局开始后返回首页会保留座位。
            </DialogDescription>
          </DialogHeader>
          <button disabled={busy} onClick={() => act({ type: "leave" })}>
            确认退出
          </button>
          <button onClick={() => setLeave(false)}>留下</button>
        </DialogContent>
      </Dialog>
    </main>
  );
}
