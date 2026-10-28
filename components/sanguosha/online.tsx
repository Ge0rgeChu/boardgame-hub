"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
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
import type { RoomSettings } from "@/lib/sanguosha/room";
import { MODE_INFO, modeLabel, teamLabel } from "@/lib/sanguosha/mode-info";
import { ModeSettings, ModeSelection } from "./mode-lobby";
import type { Action } from "@/lib/sanguosha/engine";
import { selection, type Mode } from "@/lib/sanguosha/controls";
import {
  request as interactionRequest,
  cardState,
  nextCards,
  availableModes,
  type CardState,
} from "@/lib/sanguosha/interaction";
import { CardFace as Art, PlayerCard, TableCenter } from "./table-presentation";
import { useTableMotion } from "./table-motion";
import {
  PresentationLayer,
  PresentationSummary,
  type PresentationSpeed,
} from "./presentation-layer";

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
  const [teamDetails, setTeamDetails] = useState(false);
  const [newSettings, setNewSettings] = useState<Required<RoomSettings>>({
    mode: "identity",
    playerCount: 5,
    dualRenegade: false,
  });
  const [aoeDirection, setAoeDirection] = useState<"clockwise" | "counterclockwise">("clockwise");
  const [motionSpeed, setMotionSpeed] = useState<PresentationSpeed>("normal");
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
  const [inspectId, setInspectId] = useState<string | null>(null),
    [inspectReason, setInspectReason] = useState(""),
    [cardDetails, setCardDetails] = useState(false),
    [playerDetails, setPlayerDetails] = useState<string | null>(null),
    [zoneChoice, setZoneChoice] = useState<{
      zone: "hand" | "equipment" | "judging";
      card?: string;
    } | null>(null),
    [suitChoice, setSuitChoice] = useState<"spade" | "club" | "heart" | "diamond" | null>(null);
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
    const storedMotion = localStorage.getItem("sgs-motion");
    if (storedMotion === "normal" || storedMotion === "fast" || storedMotion === "off")
      setMotionSpeed(storedMotion);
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
    setZoneChoice(null);
    setSuitChoice(null);
    setInspectId(null);
    setInspectReason("");
    setCardDetails(false);
    setPlayerDetails(null);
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
  const tableRef = useTableMotion(
    room,
    !offline && motionSpeed !== "off",
    motionSpeed === "fast" ? 0.5 : 1,
  );
  const deadline = room?.deadline ?? null;
  const remaining =
    deadline === null
      ? null
      : Math.max(0, Math.ceil((deadline - now - clockOffset.current) / 1000));
  // The waiting seat applies its own default first; others step in a few seconds later
  // in case that seat is offline. The server checks the deadline and the room revision.
  const waitingOnMe =
    room?.phase === "selecting"
      ? room.selection?.actor
        ? room.selection.actor === room.you
        : room.offers.length > 0 && !seat?.selected
      : myAction;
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
  const demand = g && room ? interactionRequest(g, room.you, mode) : null;
  const poolCards = p?.kind === "yijiGive" || p?.kind === "guanxingArrange" ? (p.cards ?? []) : [];
  const handStates = useMemo<Map<string, CardState>>(() => {
    if (!g || !room) return new Map<string, CardState>();
    const own = g.players.find((s) => s.id === room.you);
    return new Map(
      [...(own?.hand ?? []), ...Object.values(own?.equipment ?? {})].map((c) => [
        c.id,
        cardState(g, room.you, mode, c.id, cards, targets),
      ]),
    );
  }, [g, room, mode, cards, targets]);
  const contextCard =
    myAction && p
      ? p.kind === "guicai" || p.kind === "tiandu"
        ? p.card
        : p.kind === "jianxiong"
          ? p.damageCard
          : null
      : null;
  const inspectedCard = [
    ...own,
    ...poolCards,
    ...(g?.market ?? []),
    ...(g?.processing ?? []),
    ...(g?.discard ?? []),
    ...(contextCard ? [contextCard] : []),
  ].find((c) => c.id === inspectId);
  const inspectedState = inspectId ? handStates.get(inspectId) : undefined;
  const toggleCard = (id: string) => {
    if (!g || !room || busy || offline || !myAction) return;
    const state = cardState(g, room.you, mode, id, cards, targets);
    setInspectId(id);
    setInspectReason(state.reason);
    if (!cards.includes(id) && !state.selectable) return;
    const next = nextCards(g, room.you, mode, cards, id);
    setCards(next);
    // Keep existing targets only while the new card/materials still allow them.
    const kept: string[] = [];
    for (const target of targets) {
      const nextControl = selection(g, room.you, mode, next, kept);
      if (kept.length < nextControl.maxTargets && nextControl.targetAllowed(target))
        kept.push(target);
      else if (targetSteps) break;
    }
    setTargets(kept);
  };
  function clearSelection() {
    setCards([]);
    setTargets([]);
    setMode("normal");
    setZoneChoice(null);
    setSuitChoice(null);
    setInspectReason("");
  }
  function chooseAlternative(nextMode: Mode, id: string) {
    if (!g || !room || busy || offline || !myAction) return;
    if (!cardState(g, room.you, nextMode, id).selectable) return;
    setMode(nextMode);
    setCards(nextCards(g, room.you, nextMode, [], id));
    setTargets([]);
    setInspectReason("");
  }
  function tableKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" && event.repeat) {
      event.preventDefault();
      return;
    }
    if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey)
      return;
    const el = event.target as HTMLElement;
    if (el.closest("input, textarea, select, [role=dialog], [contenteditable=true]")) return;
    if (
      event.key === "Escape" &&
      (cards.length || targets.length || mode !== "normal" || zoneChoice || suitChoice)
    ) {
      event.preventDefault();
      event.stopPropagation();
      clearSelection();
    } else if (
      event.key === "Enter" &&
      controls?.valid &&
      myAction &&
      !busy &&
      !offline &&
      (!el.closest("button, a, summary") ||
        el.closest('[data-hand-card][aria-pressed="true"], .sg-seat-select[aria-pressed="true"]'))
    ) {
      event.preventDefault();
      submit();
    }
  }
  const changeMode = (m: Mode) => {
    setMode(m);
    setCards([]);
    setTargets([]);
    setInspectReason("");
  };
  function submit() {
    if (!g || !myAction || busy || offline || !controls?.valid) return;
    let action: Action;
    if (p?.kind === "feiyang") {
      if (
        zoneChoice?.zone !== "judging" ||
        !zoneChoice.card ||
        !me?.judging.some((c) => c.id === zoneChoice.card)
      ) {
        setError("还需选择自己判定区的一张牌。");
        return;
      }
      action = { type: "feiyang", cards, card: zoneChoice.card };
    } else if (p?.kind === "yijiGive")
      action = { type: "give", card: cards[0], target: targets[0] };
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
    perform(action);
  }
  const perform = (action: Action) =>
    act({
      type: "game",
      action:
        room?.mode === "three-v-three" && ["play", "convert", "spear"].includes(action.type)
          ? ({ ...action, direction: aoeDirection } as Action)
          : action,
    });
  const chooseTarget =
    p?.kind === "choose" ||
    p?.kind === "iceDiscard" ||
    (p?.kind === "weapon" && p.weapon === "kylin_bow")
      ? g?.players.find((s) => s.id === p.target)
      : null;
  const canPass = !!p && !!demand?.passLabel;
  const usableModes = g && room ? availableModes(g, room.you) : [];
  const handRequest =
    !!demand && ["play", "respond", "discard", "give", "target"].includes(demand.kind);
  const selectedCardName = own.find((c) => c.id === cards[0])?.name;
  const targetSteps =
    demand?.orderedTargets ?? (selectedCardName === "collateral" ? ["持武器者", "杀的目标"] : null);
  const virtualCard = (
    {
      wusheng: "杀",
      longdan: selectedCardName === "slash" ? "闪" : "杀",
      qingguo: "闪",
      qixi: "过河拆桥",
      jijiu: "桃",
      guose: "乐不思蜀",
      spear: "杀",
    } as Partial<Record<Mode, string>>
  )[mode];
  const confirmText =
    mode === "normal" && demand?.kind === "play" && selectedCardName
      ? `使用${cardName(selectedCardName)}`
      : demand?.confirmLabel || "确认操作";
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
  const myTeam = room?.selection?.teams[room.you] ?? null;
  const ownModeLabel =
    room && room.mode !== "identity"
      ? teamLabel(
          room.mode,
          myTeam,
          Object.values(room.selection?.leaders ?? {}).includes(room.you),
        )
      : roleName(role);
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
        identityLabel={
          room.mode !== "identity"
            ? teamLabel(
                room.mode,
                room.selection?.teams[s.id] ?? null,
                Object.values(room.selection?.leaders ?? {}).includes(s.id),
              )
            : undefined
        }
        disabled={
          !myAction ||
          busy ||
          offline ||
          (!targets.includes(s.id) &&
            (!controls?.targetAllowed(s.id) ||
              ((controls?.maxTargets ?? 0) > 1 && targets.length >= (controls?.maxTargets ?? 0))))
        }
        materials={s.id === room.you && myAction && !!controls?.materials && !busy && !offline}
        selectedCards={cards}
        description={skillText[s.general!] ?? ""}
        onCard={toggleCard}
        cardStates={handStates}
        onInspect={() => setPlayerDetails(s.id)}
        targetHint={
          myAction ? controls?.targetReason(s.id) || "可以选择此角色" : "查看公开武将信息"
        }
        onTarget={() => {
          setTargets((v) =>
            v.includes(s.id)
              ? targetSteps && v[0] === s.id
                ? []
                : v.filter((x) => x !== s.id)
              : controls?.maxTargets === 1
                ? [s.id]
                : [...v, s.id],
          );
        }}
      />
    );
  }
  const actionPanel =
    g && me && room ? (
      <section
        className="sg-action sg-paper sg-request-dock"
        data-kind={demand?.kind}
        aria-label="行动区"
        tabIndex={-1}
      >
        <div className="sg-request-heading">
          <h2 aria-live="polite">
            {g.status === "finished"
              ? `对局结束 · ${g.winner === "lord" ? "主公与忠臣" : g.winner === "warm" || g.winner === "cool" ? teamLabel(room.mode, g.winner) : g.winner === "landlord" ? "地主" : g.winner === "farmers" ? "农民" : roleName(g.winner)}获胜`
              : demand?.title || promptText(g, playerName)}
          </h2>
          <p>
            {offline ? "连接恢复前暂不可操作" : busy ? "正在等待服务端确认" : demand?.instruction}
          </p>
        </div>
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
            {p?.kind === "teamTurn" && (
              <div className="sg-buttons" aria-label="主帅选择行动角色">
                <p>选择本轮尚未行动的一名角色。选前锋时，两名前锋按你选定的先后连续行动。</p>
                {p.choices?.map((id) => (
                  <button
                    key={id}
                    disabled={busy || offline}
                    aria-pressed={targets[0] === id}
                    onClick={() => setTargets([id])}
                  >
                    {playerName(id)}
                  </button>
                ))}
                <button
                  className="sg-primary"
                  data-confirm-action
                  disabled={busy || offline || !p.choices?.includes(targets[0])}
                  onClick={() => perform({ type: "team-turn", player: targets[0] })}
                >
                  确认行动角色
                </button>
              </div>
            )}
            {p?.kind === "gongku" && (
              <div className="sg-buttons" aria-label="共苦选择">
                <button
                  disabled={busy || offline || me.hp >= me.maxHp}
                  onClick={() => perform({ type: "mode-choice", choice: "heal" })}
                >
                  共苦 · 回复1点体力
                </button>
                <button
                  disabled={busy || offline}
                  onClick={() => perform({ type: "mode-choice", choice: "draw" })}
                >
                  共苦 · 摸2张牌
                </button>
              </div>
            )}
            {p?.kind === "feiyang" && (
              <div className="sg-mode-options" aria-label="飞扬判定牌">
                <p>选两张手牌／装备支付费用，再选一张自己的判定牌；确认后一起弃置。</p>
                {me.judging.map((c) => (
                  <button
                    key={c.id}
                    disabled={busy || offline}
                    aria-pressed={zoneChoice?.card === c.id}
                    onClick={() => setZoneChoice({ zone: "judging", card: c.id })}
                  >
                    弃置{cardName(c.name)}
                  </button>
                ))}
              </div>
            )}
            {room.mode === "three-v-three" &&
              !p &&
              g.phase === "play" &&
              ["savage_assault", "archery_attack", "amazing_grace"].includes(
                selectedCardName ?? "",
              ) && (
                <label className="sg-direction">
                  群体锦囊结算方向
                  <select
                    aria-label="群体牌结算方向"
                    disabled={busy || offline}
                    value={aoeDirection}
                    onChange={(e) => setAoeDirection(e.target.value as typeof aoeDirection)}
                  >
                    <option value="clockwise">顺时针（座号递增）</option>
                    <option value="counterclockwise">逆时针（座号递减）</option>
                  </select>
                </label>
              )}
            {handRequest && (
              <div className="sg-request-tools">
                {usableModes.length > 1 && (
                  <div className="sg-mode-options" aria-label="出牌与技能方式">
                    {usableModes.map(([m, label]) => (
                      <button
                        key={m}
                        aria-pressed={mode === m}
                        onClick={() => changeMode(m)}
                        disabled={busy || offline}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
                {(cards.length > 0 || targets.length > 0 || (demand?.requiredCards ?? 0) > 1) && (
                  <p className="sg-selection-summary" role="status">
                    {demand?.selection === "multiple" && (
                      <strong>
                        已选 {cards.length}
                        {demand.requiredCards > 1 ? `/${demand.requiredCards}` : ""} 张 ·{" "}
                      </strong>
                    )}
                    {cards.length
                      ? cards
                          .map((id) =>
                            cardName(
                              own.find((c) => c.id === id)?.name ??
                                poolCards.find((c) => c.id === id)?.name ??
                                id,
                            ),
                          )
                          .join("、")
                      : "请选择材料"}
                    {cards.length > 0 && virtualCard && (
                      <strong>
                        {" "}
                        · {usableModes.find(([m]) => m === mode)?.[1]}：视为{virtualCard}
                      </strong>
                    )}
                    {targetSteps ? (
                      <span>
                        {" "}
                        ·{" "}
                        {targetSteps
                          .map(
                            (step, i) =>
                              `${i + 1}. ${step}：${targets[i] ? playerName(targets[i]) : "待选"}`,
                          )
                          .join(" → ")}
                      </span>
                    ) : (
                      targets.length > 0 && <> → {targets.map(playerName).join(" → ")}</>
                    )}
                    {cards.length > 0 && !controls?.valid && <span> · {controls?.hint}</span>}
                  </p>
                )}
              </div>
            )}
            <div className="sg-request-choices">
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
                      aria-pressed={suitChoice === suit}
                      onClick={() => setSuitChoice(suit)}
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
                      aria-pressed={zoneChoice?.zone === "hand"}
                      onClick={() => setZoneChoice({ zone: "hand" })}
                    >
                      随机手牌（{chooseTarget.handCount} 张）
                    </button>
                  )}
                  {Object.entries(chooseTarget.equipment)
                    .filter(
                      ([slot]) => p?.kind !== "weapon" || ["offensive", "defensive"].includes(slot),
                    )
                    .map(([, c]) => (
                      <button
                        key={c.id}
                        disabled={busy || offline}
                        aria-pressed={zoneChoice?.card === c.id}
                        onClick={() => setZoneChoice({ zone: "equipment", card: c.id })}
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
                        aria-pressed={zoneChoice?.card === c.id}
                        onClick={() => setZoneChoice({ zone: "judging", card: c.id })}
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
                      <div key={c.id} className="sg-arrange-card">
                        <Art card={c} />
                        <p>
                          {topOrder.includes(c.id)
                            ? `顶部第 ${topOrder.indexOf(c.id) + 1} 张`
                            : bottomOrder.includes(c.id)
                              ? `底部第 ${bottomOrder.indexOf(c.id) + 1} 张`
                              : "未分配"}
                        </p>
                        <div className="sg-arrange-actions">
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
                      </div>
                    ))}
                  </div>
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
                      aria-pressed={cards.includes(c.id)}
                      onClick={() => setCards(cards.includes(c.id) ? [] : [c.id])}
                    >
                      <Art card={c} />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sg-buttons sg-request-actions">
              {handRequest && (
                <button
                  className="sg-primary"
                  data-confirm-action
                  disabled={
                    busy ||
                    offline ||
                    !controls?.valid ||
                    (p?.kind === "feiyang" && !zoneChoice?.card)
                  }
                  onClick={submit}
                >
                  {busy ? "正在提交…" : confirmText}
                </button>
              )}
              {demand?.kind === "choose" && !!chooseTarget && (
                <button
                  className="sg-primary"
                  data-confirm-action
                  disabled={busy || offline || !zoneChoice}
                  onClick={() => zoneChoice && perform({ type: "choose", ...zoneChoice })}
                >
                  {zoneChoice
                    ? `确认选择${zoneChoice.zone === "hand" ? "随机手牌" : cardName((chooseTarget?.equipment && Object.values(chooseTarget.equipment).find((c) => c.id === zoneChoice.card)?.name) || chooseTarget?.judging.find((c) => c.id === zoneChoice.card)?.name || "牌")}`
                    : "请先选择一张牌"}
                </button>
              )}
              {demand?.kind === "market" && (
                <button
                  className="sg-primary"
                  data-confirm-action
                  disabled={busy || offline || cards.length !== 1}
                  onClick={() => cards[0] && perform({ type: "take", card: cards[0] })}
                >
                  {cards[0]
                    ? `拿取${cardName(g.market.find((c) => c.id === cards[0])?.name ?? "牌")}`
                    : "请先选取一张牌"}
                </button>
              )}
              {p?.kind === "fanjian" && (
                <button
                  className="sg-primary"
                  data-confirm-action
                  disabled={busy || offline || !suitChoice}
                  onClick={() => suitChoice && perform({ type: "suit", suit: suitChoice })}
                >
                  确认猜测花色
                </button>
              )}
              {p?.kind === "guanxingArrange" && (
                <button
                  className="sg-primary"
                  data-confirm-action
                  disabled={busy || offline || !arrangementReady}
                  onClick={() => perform({ type: "arrange", top: topOrder, bottom: bottomOrder })}
                >
                  确认观星顺序
                </button>
              )}
              {(cards.length > 0 ||
                targets.length > 0 ||
                mode !== "normal" ||
                zoneChoice ||
                suitChoice) &&
                demand?.kind !== "arrange" && (
                  <button onClick={clearSelection} disabled={busy}>
                    取消选择
                  </button>
                )}

              {canPass && (
                <button disabled={busy || offline} onClick={() => perform({ type: "pass" })}>
                  {demand?.passLabel || "放弃本次响应"}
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
                (p?.kind === "drawSkill" && ["luoyi", "yingzi"].includes(p.skill ?? "")) ||
                (p?.kind === "weapon" &&
                  ["double_sword", "ice_sword"].includes(p.weapon ?? ""))) && (
                <button
                  disabled={busy || offline}
                  onClick={() => perform({ type: "invoke" })}
                  className="sg-primary"
                  data-confirm-action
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
              {room.mode === "identity" &&
                me.role === "lord" &&
                !p?.aidTried &&
                ((hasSkill(me, "hujia") && p?.kind === "respond" && p.need === "jink") ||
                  (hasSkill(me, "jijiang") &&
                    ((p?.kind === "respond" && p.need === "slash") ||
                      p?.kind === "collateral" ||
                      (p?.kind === "weapon" && p.weapon === "blade")))) && (
                  <button disabled={busy || offline} onClick={() => perform({ type: "lord-aid" })}>
                    {hasSkill(me, "jijiang") ? "发动激将，请蜀将出杀" : "发动护驾，请魏将出闪"}
                  </button>
                )}
              {p?.armorAllowed && (
                <button disabled={busy || offline} onClick={() => perform({ type: "armor" })}>
                  发动八卦阵
                </button>
              )}
              {!p && g.phase === "play" && (
                <>
                  <button disabled={busy || offline} onClick={() => perform({ type: "end" })}>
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
          </>
        ) : (
          <p>{me.alive ? "请等待当前玩家操作。" : "你已阵亡，可继续查看公开战况。"}</p>
        )}
      </section>
    ) : null;
  return (
    <main
      data-room-revision={room?.revision}
      className={`sgs-shell sg-online${g && me && room?.phase !== "selecting" ? " sg-at-table sg-playing" : ""}`}
    >
      <header className="sgs-top game-header">
        <button className="game-brand" onClick={home} aria-label="返回三国杀首页">
          <Swords size={27} />
          <strong>三国杀</strong>
          <span>{room ? modeLabel(room.mode, room.playerCount) : "经典多种玩法"}</span>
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
              <p className="sgs-eyebrow">经典卡牌 · 2–10 人</p>
              <h1>三国杀</h1>
              <p className="sg-intro">
                身份局、三将对决、斗地主与团队配合。经典 {ENABLED_GENERALS.length}{" "}
                将，和朋友凭房间码同桌出牌；每种玩法单独选将、行动和结算。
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
              <ModeSettings
                value={newSettings}
                disabled={busy}
                onChange={(s) => setNewSettings((v) => ({ ...v, ...s }))}
              />
              <button
                className="sg-primary sg-wide"
                disabled={busy || !name.trim()}
                onClick={() => void send({ operation: "create", name, ...newSettings })}
              >
                <Users size={18} />
                创建{newSettings.playerCount}人房间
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
              {room.players.length} / {room.playerCount} 人 · {MODE_INFO[room.mode].name} ·{" "}
              {room.mode === "three-v-three"
                ? "不含闪电"
                : room.includeEx
                  ? "108 张（含 EX）"
                  : "104 张"}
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
              <p>
                {room.playerCount}人全部准备后开始。
                {room.mode === "two-v-two" || room.mode === "three-v-three"
                  ? "先选好队伍，开始时在队内随机座次。"
                  : "开始时随机座次。"}
              </p>
              <p>
                {MODE_INFO[room.mode].edition} · {MODE_INFO[room.mode].summary}
              </p>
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
                      {s.team ? ` · ${teamLabel(room.mode, s.team)}` : ""}
                    </span>
                  </li>
                ))}
              </ol>
              <div className="sg-buttons">
                {(room.mode === "two-v-two" || room.mode === "three-v-three") && (
                  <label>
                    我的队伍
                    <select
                      value={seat?.team ?? "warm"}
                      disabled={busy}
                      onChange={(e) =>
                        act({ type: "team", team: e.target.value as "warm" | "cool" })
                      }
                    >
                      <option value="warm">暖色方</option>
                      <option value="cool">冷色方</option>
                    </select>
                  </label>
                )}
                <button disabled={busy} onClick={() => act({ type: "ready", ready: !seat?.ready })}>
                  {seat?.ready ? "取消准备" : "准备"}
                </button>
                {room.host === room.you && (
                  <>
                    <ModeSettings
                      value={{
                        mode: room.mode,
                        playerCount: room.playerCount,
                        dualRenegade: room.dualRenegade,
                      }}
                      disabled={busy}
                      onChange={(s) => act({ type: "settings", ...s })}
                    />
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
                        busy ||
                        room.players.length !== room.playerCount ||
                        room.players.some((s) => !s.ready)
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
                <label className="sg-motion-setting">
                  动画
                  <select
                    aria-label="动画速度"
                    value={motionSpeed}
                    onChange={(event) => {
                      const value = event.target.value as PresentationSpeed;
                      setMotionSpeed(value);
                      localStorage.setItem("sgs-motion", value);
                    }}
                  >
                    <option value="normal">默认</option>
                    <option value="fast">快速</option>
                    <option value="off">关闭</option>
                  </select>
                </label>
                <button onClick={() => setShowIdentity((v) => !v)}>
                  {showIdentity ? "收起身份" : "查看我的身份"}
                </button>

                {room.mode === "identity" ? (
                  <span>
                    主公：
                    {playerName(room.players.find((s) => s.role === "lord")?.id)}
                  </span>
                ) : (
                  <span>{ownModeLabel}</span>
                )}
                {room.mode === "two-v-two" && g?.teamHand && (
                  <button onClick={() => setTeamDetails(true)}>查看队友手牌</button>
                )}
                {room.mode === "duel" && g?.modeState && (
                  <span>
                    后备武将：
                    {Object.entries(g.modeState.remaining ?? {})
                      .map(([id, n]) => `${playerName(id)} ${n}名`)
                      .join(" · ")}
                    {g.modeState.reserves?.[room.you]?.length
                      ? ` · 我的后备：${g.modeState.reserves[room.you].map((id) => general(id)?.name).join(" → ")}`
                      : ""}
                  </span>
                )}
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
                <ModeSelection
                  room={room}
                  act={act}
                  busy={busy || offline}
                  descriptions={skillText}
                />
              ) : g && me ? (
                <div
                  className={`sg-card-table sg-play-surface${room.playerCount > 5 ? " sg-many-seats" : ""}`}
                  ref={tableRef}
                  onKeyDown={tableKeys}
                  data-revision={room.revision}
                  data-motion-speed={motionSpeed}
                  data-player-count={room.playerCount}
                >
                  <PresentationLayer
                    room={room}
                    tableRef={tableRef}
                    speed={motionSpeed}
                    connected={!offline}
                  />
                  <section className="sg-opponents" aria-label="座次与角色">
                    {g.players.filter((s) => s.id !== room.you).map(renderPlayer)}
                  </section>
                  <p className="sg-seat-scroll-hint">左右滑动查看其余座位 →</p>
                  <TableCenter
                    game={g}
                    actorName={playerName(p?.actor ?? g.turn)}
                    contextCard={contextCard}
                    summary={
                      g.presentation?.events?.length ? (
                        <PresentationSummary room={room} />
                      ) : undefined
                    }
                    onInspect={(card) => {
                      setInspectId(card.id);
                      setInspectReason("");
                      setCardDetails(true);
                    }}
                  />
                  <section className="sg-personal-mat" aria-label="你的牌区">
                    {renderPlayer(me)}
                    <section className="sg-hand-panel" aria-label="你的手牌操作区" tabIndex={-1}>
                      <div className="sg-hand-heading">
                        <h2>
                          你的手牌 <span>{me.handCount} 张</span>
                        </h2>
                        <small>点选手牌 · 可左右滑动</small>
                      </div>
                      <div className="sg-card-readout" role="status">
                        {inspectedCard ? (
                          <>
                            <strong>{cardName(inspectedCard.name)}</strong>
                            <span>{inspectReason || cardById(inspectedCard.name)?.summary}</span>
                            <button onClick={() => setCardDetails(true)}>查看牌面</button>
                          </>
                        ) : (
                          <span>
                            {myAction
                              ? "亮起的牌可以选择；灰牌可查看原因。"
                              : "等待时也可以查看自己的牌。"}
                          </span>
                        )}
                        {inspectedCard &&
                          inspectedState?.alternatives?.map((alt) => (
                            <button
                              key={alt.mode}
                              onClick={() => chooseAlternative(alt.mode, inspectedCard.id)}
                            >
                              用{alt.label}选择
                            </button>
                          ))}
                      </div>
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
                            disabled={busy || offline}
                            data-playable={
                              demand?.cardZone !== "pool" && handStates.get(c.id)?.selectable
                                ? "true"
                                : "false"
                            }
                            data-alternative={!!handStates.get(c.id)?.alternatives?.length}
                            title={handStates.get(c.id)?.reason || cardById(c.name)?.summary}
                            onFocus={() => {
                              setInspectId(c.id);
                              setInspectReason(handStates.get(c.id)?.reason || "");
                            }}
                            onPointerEnter={() => {
                              setInspectId(c.id);
                              setInspectReason(handStates.get(c.id)?.reason || "");
                            }}
                            aria-label={`${cardName(c.name)} ${c.suit} ${c.rank}，${handStates.get(c.id)?.reason || "查看此牌"}`}
                            aria-pressed={cards.includes(c.id)}
                            onClick={() => {
                              if (myAction && demand?.cardZone !== "pool") toggleCard(c.id);
                              else {
                                setInspectId(c.id);
                                setInspectReason(
                                  myAction
                                    ? "请从当前候选牌中选择，手牌在此仅供查看。"
                                    : "等待其他玩家操作，仍可查看此牌。",
                                );
                              }
                            }}
                            onContextMenu={(event) => {
                              event.preventDefault();
                              setInspectId(c.id);
                              setCardDetails(true);
                            }}
                          >
                            <Art card={c} />
                            {cards.includes(c.id) && <span className="sg-picked">已选</span>}
                            {!cards.includes(c.id) && !handStates.get(c.id)?.selectable && (
                              <span className="sg-card-state">
                                {handStates.get(c.id)?.alternatives?.length
                                  ? "可用于技能"
                                  : "暂不可用"}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </section>
                  </section>
                  {actionPanel}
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
      <Dialog
        open={teamDetails && room?.mode === "two-v-two" && !!g?.teamHand}
        onOpenChange={setTeamDetails}
      >
        <DialogContent className="sg-team-hand">
          <DialogHeader>
            <DialogTitle>队友手牌</DialogTitle>
            <DialogDescription>
              此2v2模式允许队内看牌；对手与其他模式不能查看。只能由持有者本人出牌。
            </DialogDescription>
          </DialogHeader>
          {Object.entries(g?.teamHand ?? {}).map(([id, hand]) => (
            <section key={id}>
              <h2>
                {playerName(id)} · {hand.length}张
              </h2>
              <div className="sg-hand">
                {hand.map((card) => (
                  <span key={card.id}>
                    <Art card={card} />
                  </span>
                ))}
              </div>
            </section>
          ))}
        </DialogContent>
      </Dialog>
      <Dialog open={showIdentity} onOpenChange={setShowIdentity}>
        <DialogContent className="sg-identity-inspector">
          <DialogHeader>
            <DialogTitle>我的身份</DialogTitle>
            <DialogDescription>仅自己查看；切换页面会自动收起。</DialogDescription>
          </DialogHeader>
          <div className="sg-role">
            {room?.mode === "identity" && (
              <svg
                viewBox={`${ROLES.find((r) => r.id === role)?.x ?? 0} 0 133 195`}
                role="img"
                aria-label={`${roleName(role)}身份牌`}
              >
                <image href="/sanguosha/roles.webp" width="891" height="329" />
              </svg>
            )}
            <p>
              <strong>你是{ownModeLabel}</strong>
              <br />
              {room?.mode === "identity"
                ? ROLES.find((r) => r.id === role)?.goal
                : room
                  ? MODE_INFO[room.mode].summary
                  : ""}
            </p>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={cardDetails && !!inspectedCard} onOpenChange={setCardDetails}>
        <DialogContent className="sg-card-inspector">
          <DialogHeader>
            <DialogTitle>{inspectedCard ? cardName(inspectedCard.name) : "牌面"}</DialogTitle>
            <DialogDescription>牌面与使用说明；查看不会出牌。</DialogDescription>
          </DialogHeader>
          {inspectedCard && (
            <>
              <div className="sg-inspector-art">
                <Art card={inspectedCard} />
              </div>
              <p>{cardById(inspectedCard.name)?.summary}</p>
              <p>{inspectReason}</p>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={!!playerDetails} onOpenChange={(open) => !open && setPlayerDetails(null)}>
        <DialogContent className="sg-hero-inspector">
          <DialogHeader>
            <DialogTitle>
              {general(g?.players.find((s) => s.id === playerDetails)?.general ?? null)?.name ??
                "武将"}
            </DialogTitle>
            <DialogDescription>公开武将信息；不显示未公开身份或他人手牌。</DialogDescription>
          </DialogHeader>
          {g &&
            (() => {
              const player = g.players.find((s) => s.id === playerDetails);
              if (!player) return null;
              const hero = general(player.general);
              return (
                <>
                  {hero && <img src={hero.image} alt={hero.name} />}
                  <p>
                    {player.name} · 体力 {player.hp}/{player.maxHp} · 手牌 {player.handCount} 张
                  </p>
                  <p>{skillText[player.general!]}</p>
                  {myAction && (controls?.maxTargets ?? 0) > 0 && (
                    <p>
                      {targets.includes(player.id)
                        ? `已选为目标 ${targets.indexOf(player.id) + 1}`
                        : controls?.targetReason(player.id) || "可以选择此角色作为目标。"}
                    </p>
                  )}
                  <p>
                    装备：
                    {Object.values(player.equipment)
                      .map((c) => cardName(c.name))
                      .join("、") || "无"}
                  </p>
                  <p>判定：{player.judging.map((c) => cardName(c.name)).join("、") || "无"}</p>
                </>
              );
            })()}
        </DialogContent>
      </Dialog>
      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent className="sg-help">
          <DialogHeader>
            <DialogTitle>
              经典 25 将 · {room ? MODE_INFO[room.mode].name : MODE_INFO[newSettings.mode].name}
            </DialogTitle>
            <DialogDescription>
              {room?.mode === "three-v-three"
                ? "标准牌去除闪电：103张，可选EX后106张。"
                : "经典标准104张，可选EX后108张。"}
              包含 {ENABLED_GENERALS.length} 名经典武将。
            </DialogDescription>
          </DialogHeader>
          <p>
            {MODE_INFO[room?.mode ?? newSettings.mode].edition} ·{" "}
            {MODE_INFO[room?.mode ?? newSettings.mode].summary}
          </p>
          {(room?.mode ?? newSettings.mode) === "identity" ? (
            <p>
              主公和忠臣消灭反贼及内奸；反贼令主公阵亡；内奸须成为最后生还者。双内奸各自为战，不能共同获胜。
            </p>
          ) : (
            <p>
              {(room?.mode ?? newSettings.mode) === "duel"
                ? "三名武将按秘密预定顺序依次登场。前两将阵亡清空区域，新将以完整体力及四张牌继续；第三将阵亡才败。自己的回合阵亡则结束该回合。"
                : (room?.mode ?? newSettings.mode) === "landlord"
                  ? "地主须击败两名农民；农民令地主阵亡即共同获胜。地主体力上限加一，准备阶段摸一，出牌阶段可出两杀。飞扬：判定前弃两张手牌或装备，移除一张自己的判定牌；共苦：农民队友阵亡后，可回血一或摸二。"
                  : (room?.mode ?? newSettings.mode) === "three-v-three"
                    ? "击败敌方主帅即获胜。主帅加一体力；两队交替行动，主帅选择本人一回合，或两名前锋按顺序各一回合。本轮每人只行动一次；击杀任何前锋摸三，包括友军。首动为被选阵营主帅。"
                    : "1、4号对2、3号，依1→2→3→4轮转，敌方两人全灭才获胜。1号首次摸牌减一，4号起手五张；可看队友手牌，队友阵亡摸一。无其他击杀奖惩。"}
            </p>
          )}
          <p>
            每个回合依次判定、摸牌、出牌、弃牌；斗地主地主准备阶段额外摸一，3v3回合归属由行动单元决定。通常每出牌阶段一杀，斗地主地主为两杀；默认攻击距离一，坐骑和武器影响距离。结束出牌后手牌弃至当前体力值。
          </p>
          <p>
            所有响应逐人进行：没有需要的牌也请点放弃。无懈可击可反制；濒死时可连续用桃救到正体力。断线不会自动放弃，请恢复原房间。
          </p>
          <p>点自己的手牌或装备、点目标，再确认。借刀按顺序选择持刀者与被杀者。取消选择不出牌。</p>
          <p>
            所有席位均由真人操作。团队模式不启用主公技；3v3由主帅选行动角色并可选择群体牌结算方向。没有机器人、跨设备恢复、观战或中途替补。
          </p>
          <p>
            1v1使用2011三将规则；团队和斗地主的版本以玩法说明为准。沿用经典25将牌池，不包含后续扩展将。
          </p>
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
