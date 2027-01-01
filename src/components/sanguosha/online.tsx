"use client";
import { withBase } from "@/lib/base-path";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, BookOpen, RotateCcw, Swords, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { GENERALS, ROLES, cardById } from "@/lib/sanguosha/catalog";
import { ENABLED_GENERALS, hasSkill } from "@/lib/sanguosha/skills";
import type { RoomView, RoomAction } from "@/lib/sanguosha/room";
import type { RoomSettings } from "@/lib/sanguosha/room";
import { modeLabel, modeText, teamLabel } from "@/lib/sanguosha/mode-info";
import { startRoomPolling } from "@/lib/room-poll";
import { ModeSettings, ModeSelection } from "./mode-lobby";
import { RoomTimer } from "./room-timer";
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
import { useErrorText, useLang, useT } from "@/lib/i18n/react";
import { SGS_BUNDLES } from "@/lib/sanguosha/messages";
import { eventLines } from "@/lib/sanguosha/view-text";
import { LanguageToggle } from "../language-toggle";
import { Brand, TopBar, TopLink } from "../shared/top-bar";
import { UiButton } from "../shared/ui-button";
import { EntryHero, EntryLink, PageFooter } from "../shared/entry";
import { CheckField, FormFooter, FormNotice, SelectField, TextField } from "../shared/form";
import { LobbyBlock, LobbyPage, ReadyButton, Seat, SeatList, StartButton } from "../shared/lobby";
import { common } from "@/lib/i18n/common";
import { Modal } from "../shared/modal";
import { sgsUi, type SgsUiKey } from "@/lib/sanguosha/ui";
import { useNames } from "./use-names";
import { RoleArtLabel } from "./art-labels";

type View = NonNullable<RoomView["game"]>;
const general = (id: string | null) => GENERALS.find((g) => g.id === id);
type UiT = ReturnType<typeof useT<SgsUiKey>>;
type Names = ReturnType<typeof useNames>;
function promptText(g: View, name: (id?: string) => string, t: UiT, n: Names) {
  const p = g.pending;
  if (!p)
    return g.phase === "discard"
      ? t("sgs.ui.prompt.discard", { name: name(g.turn) })
      : t("sgs.ui.prompt.play", { name: name(g.turn) });
  const actor = name(p.actor);
  switch (p.kind) {
    case "lordAid":
      return t("sgs.ui.prompt.lordAid", {
        actor,
        lord: name(p.lord),
        card: n.card(p.need === "slash" ? "slash" : "jink"),
      });
    case "jianxiong":
      return t("sgs.ui.prompt.jianxiong", { actor });
    case "liuli":
      return t("sgs.ui.prompt.liuli", { actor, source: name(p.source ?? undefined) });
    case "guanxing":
      return t("sgs.ui.prompt.guanxing", { actor });
    case "guanxingArrange":
      return t("sgs.ui.prompt.guanxingArrange", { actor, count: p.cardCount ?? 0 });
    case "biyue":
      return t("sgs.ui.prompt.biyue", { actor });
    case "lossSkill":
      return t(p.skill === "lianying" ? "sgs.ui.prompt.lianying" : "sgs.ui.prompt.xiaoji", {
        actor,
      });
    case "guicai":
      return t("sgs.ui.prompt.guicai", { actor, target: name(p.target) });
    case "tiandu":
      return t("sgs.ui.prompt.tiandu", { actor });
    case "fankui":
      return t("sgs.ui.prompt.fankui", { actor, source: name(p.source ?? undefined) });
    case "yiji":
      return t("sgs.ui.prompt.yiji", { actor });
    case "yijiGive":
      return t("sgs.ui.prompt.yijiGive", { actor, count: p.cardCount ?? 0 });
    case "luoshen":
      return t("sgs.ui.prompt.luoshen", { actor });
    case "jizhi":
      return t("sgs.ui.prompt.jizhi", { actor });
    case "fanjian":
      return t("sgs.ui.prompt.fanjian", { actor });
    case "ganglie":
      return t("sgs.ui.prompt.ganglie", { actor });
    case "ganglieCost":
      return t("sgs.ui.prompt.ganglieCost", { actor, source: name(p.source ?? undefined) });
    case "tieji":
      return t("sgs.ui.prompt.tieji", { actor, target: name(p.target) });
    case "respond":
      return t("sgs.ui.prompt.respond", {
        actor,
        card: n.card(p.need === "jink" ? "jink" : "slash"),
        more:
          p.remaining && p.remaining > 1
            ? t("sgs.ui.prompt.respondMore", { count: p.remaining })
            : "",
      });
    case "nullify":
      return t("sgs.ui.prompt.nullify", {
        actor,
        target: name(p.target),
        card: p.card ? n.card(p.card.name) : t("sgs.ui.prompt.scroll"),
        canceled: p.canceled ? t("sgs.ui.prompt.canceled") : "",
      });
    case "rescue":
      return t("sgs.ui.prompt.rescue", { victim: name(p.victim), actor });
    case "drawSkill":
      return t(
        p.skill === "tuxi"
          ? "sgs.ui.prompt.tuxi"
          : p.skill === "yingzi"
            ? "sgs.ui.prompt.yingzi"
            : "sgs.ui.prompt.luoyi",
        { actor },
      );
    case "keji":
      return t("sgs.ui.prompt.keji", { actor });
    case "choose":
    case "iceDiscard":
      return t("sgs.ui.prompt.choose", {
        actor,
        target: name(p.target),
        more:
          p.kind === "iceDiscard" ? t("sgs.ui.prompt.iceMore", { count: p.remaining ?? 0 }) : "",
      });
    case "grace":
      return t("sgs.ui.prompt.grace", { actor });
    case "collateral":
      return t("sgs.ui.prompt.collateral", { actor, target: name(p.target) });
    case "doubleSword":
      return t("sgs.ui.prompt.doubleSword", { actor, source: name(p.source ?? undefined) });
    case "weapon":
      return t("sgs.ui.prompt.weapon", {
        actor,
        weapon: p.weapon ? n.card(p.weapon) : t("sgs.ui.prompt.weaponGeneric"),
        extra:
          p.weapon === "axe"
            ? t("sgs.ui.prompt.axe")
            : p.weapon === "blade"
              ? t("sgs.ui.prompt.blade")
              : p.weapon === "kylin_bow"
                ? t("sgs.ui.prompt.kylin")
                : "",
      });
  }
}
export default function Sanguosha() {
  const t = useT(sgsUi),
    tc = useT(common),
    n = useNames(),
    { lang } = useLang(),
    errorText = useErrorText(SGS_BUNDLES);
  const roleName = (id: string | null) =>
    ROLES.some((r) => r.id === id) ? n.role(id!) : t("sgs.ui.roleHidden");
  const cardName = n.card;
  const skillText: Record<string, string> = Object.fromEntries(
    GENERALS.map((g) => [g.id, n.skillText(g.id)]),
  );
  const [teamDetails, setTeamDetails] = useState(false);
  const [newSettings, setNewSettings] = useState<Required<RoomSettings>>({
    mode: "identity",
    playerCount: 5,
    dualRenegade: false,
  });
  const [aoeDirection, setAoeDirection] = useState<"clockwise" | "counterclockwise">("clockwise");
  const [motionSpeed, setMotionSpeed] = useState<PresentationSpeed>("normal");
  const [initialized, setInitialized] = useState(false);
  const [entry, setEntry] = useState<"" | "create" | "join">("");
  const [clockOffset, setClockOffset] = useState(0);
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
    timedOut = useRef({ key: "", at: 0 });
  const accept = useCallback((r: RoomView) => {
    if (current.current?.code === r.code && current.current.revision > r.revision) return;
    current.current = r;
    setClockOffset(r.serverNow - Date.now());
    setRoom(r);
    setEntry("");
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
    const linked = new URL(location.href).searchParams.get("room") || "";
    setCode(linked);
    setInitialized(true);
    // A room link goes straight back to the seat this browser holds, as in the other games.
    if (linked) void reopen(linked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    let canceled = false;
    const stop = startRoomPolling(
      async (signal) => {
        try {
          const r = current.current;
          if (!r) return;
          const res = await fetch(withBase(`/api/sanguosha?code=${r.code}&since=${r.revision}`), {
            cache: "no-store",
            signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
          });
          if (!canceled && current.current?.code === r.code) {
            if (res.status === 204) {
              setOffline(false);
              return true;
            } else {
              const body = (await res.json()) as {
                room?: RoomView;
                error?: string;
              };
              if (canceled || current.current?.code !== r.code) return;
              if (res.ok && body.room) {
                accept(body.room);
                return true;
              } else {
                setOffline(true);
                setError(errorText(body, t("sgs.ui.error.connection")));
              }
            }
          }
        } catch {
          if (!canceled) setOffline(true);
        }
      },
      { interval: 1500, initialDelay: 800, onOffline: () => setOffline(true) },
    );
    return () => {
      canceled = true;
      stop();
    };
  }, [room?.code, accept, t, errorText]);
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
      const res = await fetch(withBase("/api/sanguosha"), {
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
      if (!res.ok) throw new Error(errorText(data, t("sgs.ui.error.incomplete")));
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
            ? t("sgs.ui.error.timeout")
            : e instanceof TypeError
              ? t("sgs.ui.error.dropped")
              : e instanceof Error
                ? e.message
                : t("sgs.ui.error.restore"),
        );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  /**
   * Returns to a seat this browser already holds. It is a plain read, so nothing is written.
   * Someone who is not seated yet gets the join dialog with the code filled in.
   */
  async function reopen(target: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    const version = epoch.current;
    try {
      const res = await fetch(withBase(`/api/sanguosha?code=${encodeURIComponent(target)}`), {
          cache: "no-store",
          signal: AbortSignal.timeout(15000),
        }),
        data = (await res.json()) as { room?: RoomView; error?: string };
      if (epoch.current !== version) return;
      if (res.ok && data.room) return accept(data.room);
      if (res.status === 401) {
        setCode(target);
        setEntry("join");
        return;
      }
      if (res.status === 404) {
        localStorage.removeItem("sgs-room");
        setSaved("");
      }
      setError(errorText(data, t("sgs.ui.error.restore")));
    } catch {
      if (epoch.current === version) setError(t("sgs.ui.error.restore"));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function copyInvite() {
    if (!room) return;
    try {
      const u = new URL(withBase("/sanguosha"), location.href);
      u.searchParams.set("room", room.code);
      await navigator.clipboard.writeText(u.href);
      setNotice(t("sgs.ui.room.copied"));
    } catch {
      setNotice(t("sgs.ui.room.inviteManual", { code: room.code }));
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
  // The waiting seat applies its own default first; others step in a few seconds later
  // in case that seat is offline. The server checks the deadline and the room revision.
  const waitingOnMe =
    room?.phase === "selecting"
      ? room.selection?.actor
        ? room.selection.actor === room.you
        : room.offers.length > 0 && !seat?.selected
      : myAction;
  const playerName = (id?: string) =>
    room?.players.find((p) => p.id === id)?.name ?? t("sgs.ui.select.player");
  const controls = g && room ? selection(g, room.you, mode, cards, targets, lang) : null;
  const own = me ? [...(me.hand ?? []), ...Object.values(me.equipment)] : [];
  const demand = g && room ? interactionRequest(g, room.you, mode, lang) : null;
  const poolCards = p?.kind === "yijiGive" || p?.kind === "guanxingArrange" ? (p.cards ?? []) : [];
  const handStates = useMemo<Map<string, CardState>>(() => {
    if (!g || !room) return new Map<string, CardState>();
    const own = g.players.find((s) => s.id === room.you);
    return new Map(
      [...(own?.hand ?? []), ...Object.values(own?.equipment ?? {})].map((c) => [
        c.id,
        cardState(g, room.you, mode, c.id, cards, targets, lang),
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
    const state = cardState(g, room.you, mode, id, cards, targets, lang);
    setInspectId(id);
    setInspectReason(state.reason);
    if (!cards.includes(id) && !state.selectable) return;
    const next = nextCards(g, room.you, mode, cards, id);
    setCards(next);
    // Keep existing targets only while the new card/materials still allow them.
    const kept: string[] = [];
    for (const target of targets) {
      const nextControl = selection(g, room.you, mode, next, kept, lang);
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
    if (!cardState(g, room.you, nextMode, id, [], [], lang).selectable) return;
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
        setError(t("sgs.ui.error.feiyangJudging"));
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
        setError(t("sgs.ui.error.oneMaterial"));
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
        setError(t("sgs.ui.error.oneCard"));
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
  const usableModes = g && room ? availableModes(g, room.you, lang) : [];
  const handRequest =
    !!demand && ["play", "respond", "discard", "give", "target"].includes(demand.kind);
  const selectedCardName = own.find((c) => c.id === cards[0])?.name;
  const targetSteps =
    demand?.orderedTargets ??
    (selectedCardName === "collateral" ? [t("sgs.ui.step.holder"), t("sgs.ui.step.victim")] : null);
  const virtualCardId = (
    {
      wusheng: "slash",
      longdan: selectedCardName === "slash" ? "jink" : "slash",
      qingguo: "jink",
      qixi: "dismantlement",
      jijiu: "peach",
      guose: "indulgence",
      spear: "slash",
    } as Partial<Record<Mode, string>>
  )[mode];
  const virtualCard = virtualCardId && cardName(virtualCardId);
  const confirmText =
    mode === "normal" && demand?.kind === "play" && selectedCardName
      ? t("sgs.ui.useCard", { name: cardName(selectedCardName) })
      : demand?.confirmLabel || t("sgs.ui.confirm");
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
      .join(t("sgs.ui.orderSep")) || t("sgs.ui.none");
  const role = me?.role ?? seat?.role ?? null;
  const myTeam = room?.selection?.teams[room.you] ?? null;
  const ownModeLabel =
    room && room.mode !== "identity"
      ? teamLabel(
          room.mode,
          myTeam,
          Object.values(room.selection?.leaders ?? {}).includes(room.you),
          lang,
        )
      : roleName(role);
  if (!initialized)
    return (
      <main className="sgs-shell sg-online">
        <p role="status">{t("sgs.ui.opening")}</p>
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
                lang,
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
          myAction
            ? controls?.targetReason(s.id) || t("sgs.ui.targetHint")
            : t("sgs.ui.viewGeneral")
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
        aria-label={t("sgs.ui.actionAria")}
        tabIndex={-1}
      >
        <div className="sg-request-heading">
          <h2 aria-live="polite">
            {g.status === "finished"
              ? t("sgs.ui.gameOverWinner", {
                  winner:
                    g.winner === "lord"
                      ? t("sgs.ui.winner.lordSide")
                      : g.winner === "warm" || g.winner === "cool"
                        ? teamLabel(room.mode, g.winner, false, lang)
                        : g.winner === "landlord"
                          ? t("sgs.ui.winner.landlord")
                          : g.winner === "farmers"
                            ? t("sgs.ui.winner.farmers")
                            : g.winner === "rebel" || g.winner === "renegade"
                              ? t(`sgs.ui.winner.${g.winner}`)
                              : roleName(g.winner),
                })
              : demand?.title || promptText(g, playerName, t, n)}
          </h2>
          <p>
            {offline ? t("sgs.ui.offlineWait") : busy ? t("sgs.ui.busyWait") : demand?.instruction}
          </p>
        </div>
        {g.status === "finished" ? (
          room.host === room.you ? (
            <button disabled={busy} onClick={() => act({ type: "rematch" })}>
              {t("sgs.ui.rematch")}
            </button>
          ) : (
            <p>{t("sgs.ui.waitHost")}</p>
          )
        ) : myAction ? (
          <>
            {p?.kind === "teamTurn" && (
              <div className="sg-buttons" aria-label={t("sgs.ui.teamTurnAria")}>
                <p>{t("sgs.ui.teamTurnHelp")}</p>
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
                  {t("sgs.ui.teamTurnConfirm")}
                </button>
              </div>
            )}
            {p?.kind === "gongku" && (
              <div className="sg-buttons" aria-label={t("sgs.ui.gongkuAria")}>
                <button
                  disabled={busy || offline || me.hp >= me.maxHp}
                  onClick={() => perform({ type: "mode-choice", choice: "heal" })}
                >
                  {t("sgs.ui.gongkuHeal")}
                </button>
                <button
                  disabled={busy || offline}
                  onClick={() => perform({ type: "mode-choice", choice: "draw" })}
                >
                  {t("sgs.ui.gongkuDraw")}
                </button>
              </div>
            )}
            {p?.kind === "feiyang" && (
              <div className="sg-mode-options" aria-label={t("sgs.ui.feiyangAria")}>
                <p>{t("sgs.ui.feiyangHelp")}</p>
                {me.judging.map((c) => (
                  <button
                    key={c.id}
                    disabled={busy || offline}
                    aria-pressed={zoneChoice?.card === c.id}
                    onClick={() => setZoneChoice({ zone: "judging", card: c.id })}
                  >
                    {t("sgs.ui.discardCard", { name: cardName(c.name) })}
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
                  {t("sgs.ui.aoeDirection")}
                  <select
                    aria-label={t("sgs.ui.aoeDirectionAria")}
                    disabled={busy || offline}
                    value={aoeDirection}
                    onChange={(e) => setAoeDirection(e.target.value as typeof aoeDirection)}
                  >
                    <option value="clockwise">{t("sgs.ui.clockwise")}</option>
                    <option value="counterclockwise">{t("sgs.ui.counterclockwise")}</option>
                  </select>
                </label>
              )}
            {handRequest && (
              <div className="sg-request-tools">
                {usableModes.length > 1 && (
                  <div className="sg-mode-options" aria-label={t("sgs.ui.modesAria")}>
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
                        {t("sgs.ui.selectedCount", {
                          count: cards.length,
                          required: demand.requiredCards > 1 ? `/${demand.requiredCards}` : "",
                        })}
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
                          .join(t("sgs.ui.listSep"))
                      : t("sgs.ui.chooseMaterials")}
                    {cards.length > 0 && virtualCard && (
                      <strong>
                        {" "}
                        · {usableModes.find(([m]) => m === mode)?.[1]}
                        {t("sgs.ui.asVirtual", { card: virtualCard })}
                      </strong>
                    )}
                    {targetSteps ? (
                      <span>
                        {" "}
                        ·{" "}
                        {targetSteps
                          .map((step, i) =>
                            t("sgs.ui.stepEntry", {
                              n: i + 1,
                              step,
                              name: targets[i] ? playerName(targets[i]) : t("sgs.ui.toChoose"),
                            }),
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
                <div className="sg-buttons" aria-label={t("sgs.ui.suitAria")}>
                  {(
                    [
                      ["spade", t("sgs.ui.suit.spade")],
                      ["club", t("sgs.ui.suit.club")],
                      ["heart", t("sgs.ui.suit.heart")],
                      ["diamond", t("sgs.ui.suit.diamond")],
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
                      {t("sgs.ui.randomHand", { count: chooseTarget.handCount })}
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
                        {t("sgs.ui.equipCard", { name: cardName(c.name) })}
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
                        {t("sgs.ui.judgingCard", { name: cardName(c.name) })}
                      </button>
                    ))}
                </div>
              )}
              {p?.kind === "guanxingArrange" && (
                <section aria-label={t("sgs.ui.guanxingAria")}>
                  <p>{t("sgs.ui.guanxingHelp")}</p>
                  <p>{t("sgs.ui.guanxingTop", { order: orderText(topOrder) })}</p>
                  <p>{t("sgs.ui.guanxingBottom", { order: orderText(bottomOrder) })}</p>
                  <div className="sg-hand">
                    {(guanxingCards ?? []).map((c) => (
                      <div key={c.id} className="sg-arrange-card">
                        <Art card={c} />
                        <p>
                          {topOrder.includes(c.id)
                            ? t("sgs.ui.topN", { n: topOrder.indexOf(c.id) + 1 })
                            : bottomOrder.includes(c.id)
                              ? t("sgs.ui.bottomN", { n: bottomOrder.indexOf(c.id) + 1 })
                              : t("sgs.ui.unassigned")}
                        </p>
                        <div className="sg-arrange-actions">
                          <button
                            disabled={busy || offline}
                            onClick={() => arrangeCard(c.id, "top")}
                          >
                            {t("sgs.ui.toTop")}
                          </button>
                          <button
                            disabled={busy || offline}
                            onClick={() => arrangeCard(c.id, "bottom")}
                          >
                            {t("sgs.ui.toBottom")}
                          </button>
                          <button
                            disabled={busy || offline || !orderedIds.includes(c.id)}
                            onClick={() => arrangeCard(c.id, null)}
                          >
                            {t("sgs.ui.unassign")}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
              {p?.kind === "yijiGive" && (
                <div className="sg-hand" aria-label={t("sgs.ui.yijiAria")}>
                  {(p.cards ?? []).map((c) => (
                    <button
                      key={c.id}
                      disabled={busy || offline}
                      aria-label={t("sgs.ui.giveCard", {
                        name: cardName(c.name),
                        suit: c.suit,
                        rank: c.rank,
                      })}
                      aria-pressed={cards.includes(c.id)}
                      onClick={() => toggleCard(c.id)}
                    >
                      <Art card={c} />
                      {cards.includes(c.id) && (
                        <span className="sg-picked">{t("sgs.ui.picked")}</span>
                      )}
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
                      aria-label={t("sgs.ui.takeCardAria", { name: cardName(c.name) })}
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
                  {busy ? t("sgs.ui.submitting") : confirmText}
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
                    ? t("sgs.ui.confirmChoice", {
                        name:
                          zoneChoice.zone === "hand"
                            ? t("sgs.ui.randomHandCard")
                            : cardName(
                                (chooseTarget?.equipment &&
                                  Object.values(chooseTarget.equipment).find(
                                    (c) => c.id === zoneChoice.card,
                                  )?.name) ||
                                  chooseTarget?.judging.find((c) => c.id === zoneChoice.card)
                                    ?.name ||
                                  t("sgs.ui.card"),
                              ),
                      })
                    : t("sgs.ui.pickFirst")}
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
                    ? t("sgs.ui.takeCard", {
                        name: cardName(
                          g.market.find((c) => c.id === cards[0])?.name ?? t("sgs.ui.card"),
                        ),
                      })
                    : t("sgs.ui.takeFirst")}
                </button>
              )}
              {p?.kind === "fanjian" && (
                <button
                  className="sg-primary"
                  data-confirm-action
                  disabled={busy || offline || !suitChoice}
                  onClick={() => suitChoice && perform({ type: "suit", suit: suitChoice })}
                >
                  {t("sgs.ui.confirmSuit")}
                </button>
              )}
              {p?.kind === "guanxingArrange" && (
                <button
                  className="sg-primary"
                  data-confirm-action
                  disabled={busy || offline || !arrangementReady}
                  onClick={() => perform({ type: "arrange", top: topOrder, bottom: bottomOrder })}
                >
                  {t("sgs.ui.confirmGuanxing")}
                </button>
              )}
              {(cards.length > 0 ||
                targets.length > 0 ||
                mode !== "normal" ||
                zoneChoice ||
                suitChoice) &&
                demand?.kind !== "arrange" && (
                  <button onClick={clearSelection} disabled={busy}>
                    {t("sgs.ui.clearSelection")}
                  </button>
                )}

              {canPass && (
                <button disabled={busy || offline} onClick={() => perform({ type: "pass" })}>
                  {demand?.passLabel || t("sgs.ui.passResponse")}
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
                  {t("sgs.ui.invoke", {
                    name:
                      p.kind === "lossSkill"
                        ? n.skill(p.skill === "lianying" ? "lianying" : "xiaoji")
                        : p.kind === "drawSkill"
                          ? n.skill(p.skill === "yingzi" ? "yingzi" : "luoyi")
                          : p.kind === "weapon"
                            ? cardName(p.weapon!)
                            : n.skill(p.kind),
                  })}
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
                    {hasSkill(me, "jijiang") ? t("sgs.ui.rouse") : t("sgs.ui.guard")}
                  </button>
                )}
              {p?.armorAllowed && (
                <button disabled={busy || offline} onClick={() => perform({ type: "armor" })}>
                  {t("sgs.ui.eightDiagram")}
                </button>
              )}
              {!p && g.phase === "play" && (
                <>
                  <button disabled={busy || offline} onClick={() => perform({ type: "end" })}>
                    {t("sgs.ui.endPlay")}
                  </button>
                  {hasSkill(me, "kurou") && (
                    <button
                      disabled={busy || offline}
                      onClick={() => perform({ type: "skill", skill: "kurou" })}
                    >
                      {t("sgs.ui.kurou")}
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          <p>{me.alive ? t("sgs.ui.waitOthers") : t("sgs.ui.youDied")}</p>
        )}
      </section>
    ) : null;
  return (
    <main
      data-room-revision={room?.revision}
      className={`sgs-shell sg-online${g && me && room?.phase !== "selecting" ? " sg-at-table sg-playing" : ""}${!room || room.phase === "lobby" ? " ui-page" : ""}`}
    >
      <TopBar
        brand={
          <Brand
            icon={<Swords size={27} />}
            name={t("sgs.ui.title")}
            note={room ? modeLabel(room.mode, room.playerCount, lang) : t("sgs.ui.classicModes")}
            label={t("sgs.ui.homeAria")}
            onClick={home}
          />
        }
      >
        <TopLink
          icon={<BookOpen size={17} />}
          label={t("sgs.ui.rulesShort")}
          onClick={() => setHelp(true)}
        />
        <TopLink icon={<ArrowLeft size={16} />} label={t("sgs.ui.hall")} href={withBase("/")} />
        <LanguageToggle />
      </TopBar>
      <div className="sg-feedback" aria-live="polite">
        {error && !entry && <p role="alert">{error}</p>}
        {notice && <p>{notice}</p>}
        {offline && <p role="status">{t("sgs.ui.reconnecting")}</p>}
      </div>
      {!room ? (
        <>
          <EntryHero
            kicker={t("sgs.ui.home.eyebrow")}
            title={t("sgs.ui.title")}
            intro={t("sgs.ui.home.intro", { count: ENABLED_GENERALS.length })}
            note={t("sgs.ui.home.note")}
            art={
              <div className="sg-entry-portraits" aria-hidden="true">
                {["guanyu", "sunquan", "lvbu"].map((id) => (
                  <img key={id} src={general(id)!.image} alt="" />
                ))}
              </div>
            }
          >
            <UiButton
              kind="primary"
              size="prominent"
              onClick={() => {
                setError("");
                setEntry("create");
              }}
            >
              <Users size={19} />
              {t("sgs.ui.home.createRoom")}
            </UiButton>
            <UiButton
              size="prominent"
              onClick={() => {
                setError("");
                setEntry("join");
              }}
            >
              {t("sgs.ui.home.joinWithCode")}
            </UiButton>
            {saved && (
              <UiButton
                kind="quiet"
                data-entry="resume"
                disabled={busy}
                onClick={() => void reopen(saved)}
              >
                <RotateCcw size={15} />
                {t("sgs.ui.home.resume", { code: saved })}
              </UiButton>
            )}
            <div className="ui-entry-links">
              <EntryLink
                icon={<BookOpen size={20} />}
                title={t("sgs.ui.home.gallery")}
                note={t("sgs.ui.home.galleryNote", { count: ENABLED_GENERALS.length })}
                href={withBase("/sanguosha-preview")}
              />
            </div>
          </EntryHero>
          <Modal
            open={!!entry}
            onClose={() => {
              setEntry("");
              setError("");
            }}
            locked={busy}
            title={entry === "join" ? t("sgs.ui.home.join") : t("sgs.ui.home.createRoom")}
            description={entry === "join" ? t("sgs.ui.home.joinNote") : undefined}
          >
            <form
              className="ui-form"
              onSubmit={(e) => {
                e.preventDefault();
                void send(
                  entry === "join"
                    ? { operation: "join", code, name }
                    : { operation: "create", name, ...newSettings },
                );
              }}
            >
              <TextField
                label={t("sgs.ui.home.nickname")}
                autoFocus
                value={name}
                maxLength={16}
                disabled={busy}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("sgs.ui.home.nicknamePlaceholder")}
              />
              {entry === "join" ? (
                <TextField
                  label={t("sgs.ui.home.code")}
                  code
                  value={code}
                  maxLength={12}
                  disabled={busy}
                  onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s|-/g, ""))}
                  placeholder={t("sgs.ui.home.codePlaceholder")}
                />
              ) : (
                <ModeSettings
                  value={newSettings}
                  disabled={busy}
                  onChange={(s) => setNewSettings((v) => ({ ...v, ...s }))}
                />
              )}
              {error && <FormNotice>{error}</FormNotice>}
              <FormFooter>
                <UiButton
                  type="submit"
                  kind="primary"
                  size="prominent"
                  block
                  disabled={
                    busy || !name.trim() || (entry === "join" && !/^S[A-HJ-NP-Z2-9]{8}$/.test(code))
                  }
                >
                  {entry === "join"
                    ? t("sgs.ui.home.join")
                    : t("sgs.ui.home.create", { count: newSettings.playerCount })}
                </UiButton>
              </FormFooter>
            </form>
          </Modal>
          <PageFooter>
            <span>{t("sgs.ui.home.invite")}</span>
            <span>{t("sgs.ui.home.unofficial")}</span>
          </PageFooter>
        </>
      ) : room.phase === "lobby" ? (
        <LobbyPage
          lead={
            <>
              {modeText(room.mode, lang).name} ·{" "}
              {room.mode === "three-v-three"
                ? t("sgs.ui.room.noLightning")
                : room.includeEx
                  ? t("sgs.ui.room.withEx")
                  : t("sgs.ui.room.standard")}
              {room.turnSeconds ? t("sgs.ui.room.timeLimit", { count: room.turnSeconds }) : ""}
            </>
          }
          code={room.code}
          onCopy={() => void copyInvite()}
          onLeave={() => setLeave(true)}
          busy={busy}
          note={
            <>
              {t("sgs.ui.room.allReady", { count: room.playerCount })}
              {room.mode === "two-v-two" || room.mode === "three-v-three"
                ? t("sgs.ui.room.pickTeams")
                : t("sgs.ui.room.randomSeats")}
            </>
          }
          actions={
            <>
              <ReadyButton
                ready={!!seat?.ready}
                disabled={busy}
                onClick={() => act({ type: "ready", ready: !seat?.ready })}
              />
              {room.host === room.you && (
                <StartButton
                  label={t("sgs.ui.room.start")}
                  disabled={
                    busy ||
                    room.players.length !== room.playerCount ||
                    room.players.some((s) => !s.ready)
                  }
                  onClick={() => act({ type: "start" })}
                />
              )}
            </>
          }
          side={
            <LobbyBlock title={tc("lobby.settings")}>
              {room.host === room.you ? (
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
                  <SelectField
                    label={t("sgs.ui.room.timeLimitLabel")}
                    value={room.turnSeconds}
                    disabled={busy}
                    onChange={(e) => act({ type: "settings", turnSeconds: Number(e.target.value) })}
                  >
                    <option value={0}>{t("sgs.ui.room.noLimit")}</option>
                    {[30, 60, 90].map((sec) => (
                      <option key={sec} value={sec}>
                        {t("sgs.ui.room.seconds", { count: sec })}
                      </option>
                    ))}
                  </SelectField>
                  <CheckField
                    label={t("sgs.ui.room.ex")}
                    checked={room.includeEx}
                    disabled={busy}
                    onChange={(e) => act({ type: "settings", includeEx: e.target.checked })}
                  />
                </>
              ) : (
                <p>
                  {modeText(room.mode, lang).edition} · {modeText(room.mode, lang).summary}
                </p>
              )}
              <p>
                {room.turnSeconds
                  ? t("sgs.ui.room.timed", { count: room.turnSeconds })
                  : t("sgs.ui.room.untimed")}
              </p>
            </LobbyBlock>
          }
        >
          <SeatList taken={room.players.length} total={room.playerCount}>
            {Array.from({ length: room.playerCount }, (_, i) => {
              const s = room.players[i];
              return s ? (
                <Seat
                  key={s.id}
                  mark={i + 1}
                  name={s.name}
                  you={s.id === room.you}
                  host={s.id === room.host}
                  ready={s.ready}
                  state={s.team ? teamLabel(room.mode, s.team, false, lang) : undefined}
                />
              ) : (
                <Seat key={i} mark={i + 1} />
              );
            })}
          </SeatList>
          {(room.mode === "two-v-two" || room.mode === "three-v-three") && (
            <SelectField
              label={t("sgs.ui.room.myTeam")}
              value={seat?.team ?? "warm"}
              disabled={busy}
              onChange={(e) => act({ type: "team", team: e.target.value as "warm" | "cool" })}
            >
              <option value="warm">{t("sgs.ui.room.warm")}</option>
              <option value="cool">{t("sgs.ui.room.cool")}</option>
            </SelectField>
          )}
        </LobbyPage>
      ) : (
        <>
          <div className="sg-roombar">
            <strong>{t("sgs.ui.room.title", { code: room.code })}</strong>
            <span>
              {t("sgs.ui.room.players", { count: room.players.length, total: room.playerCount })} ·{" "}
              {modeText(room.mode, lang).name} ·{" "}
              {room.mode === "three-v-three"
                ? t("sgs.ui.room.noLightning")
                : room.includeEx
                  ? t("sgs.ui.room.withEx")
                  : t("sgs.ui.room.standard")}
              {room.turnSeconds ? t("sgs.ui.room.timeLimit", { count: room.turnSeconds }) : ""}
            </span>
            <button onClick={() => void copyInvite()}>{t("sgs.ui.room.copy")}</button>
            <button disabled={busy} onClick={home}>
              {t("sgs.ui.room.homeKeepSeat")}
            </button>
          </div>
          <div className="sg-statusbar">
            <label className="sg-motion-setting">
              {t("sgs.ui.table.motion")}
              <select
                aria-label={t("sgs.ui.table.motionAria")}
                value={motionSpeed}
                onChange={(event) => {
                  const value = event.target.value as PresentationSpeed;
                  setMotionSpeed(value);
                  localStorage.setItem("sgs-motion", value);
                }}
              >
                <option value="normal">{t("sgs.ui.table.motionNormal")}</option>
                <option value="fast">{t("sgs.ui.table.motionFast")}</option>
                <option value="off">{t("sgs.ui.table.motionOff")}</option>
              </select>
            </label>
            <button onClick={() => setShowIdentity((v) => !v)}>
              {showIdentity ? t("sgs.ui.table.hideRole") : t("sgs.ui.table.showRole")}
            </button>

            {room.mode === "identity" ? (
              <span>
                {t("sgs.ui.table.lord")}
                {playerName(room.players.find((s) => s.role === "lord")?.id)}
              </span>
            ) : (
              <span>{ownModeLabel}</span>
            )}
            {room.mode === "two-v-two" && g?.teamHand && (
              <button onClick={() => setTeamDetails(true)}>{t("sgs.ui.table.teamHands")}</button>
            )}
            {room.mode === "duel" && g?.modeState && (
              <span>
                {t("sgs.ui.table.reserves")}
                {Object.entries(g.modeState.remaining ?? {})
                  .map(([id, count]) =>
                    t("sgs.ui.table.reserveCount", { name: playerName(id), count }),
                  )
                  .join(" · ")}
                {g.modeState.reserves?.[room.you]?.length
                  ? t("sgs.ui.table.myReserves", {
                      names: g.modeState.reserves[room.you]
                        .map((id) => n.generalOr(id))
                        .join(" → "),
                    })
                  : ""}
              </span>
            )}
            <RoomTimer
              code={room.code}
              revision={room.revision}
              deadline={room.deadline ?? null}
              clockOffset={clockOffset}
              waitingOnMe={waitingOnMe}
              label={
                waitingOnMe
                  ? t("sgs.ui.table.yourTime")
                  : room.phase === "selecting"
                    ? t("sgs.ui.table.waitingSelect")
                    : t("sgs.ui.table.waitingFor", { name: playerName(p?.actor ?? g?.turn) })
              }
              busy={busy}
              timeoutHistoryRef={timedOut}
              onTimeout={() => act({ type: "timeout" }, true)}
            />
          </div>
          {room.phase === "selecting" ? (
            <ModeSelection room={room} act={act} busy={busy || offline} descriptions={skillText} />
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
                handLayoutKey={JSON.stringify([
                  cards,
                  targets,
                  mode,
                  inspectId,
                  inspectReason,
                  showIdentity,
                  error,
                  notice,
                ])}
                speed={motionSpeed}
                connected={!offline}
              />
              <section className="sg-opponents" aria-label={t("sgs.ui.table.seatsAria")}>
                {g.players.filter((s) => s.id !== room.you).map(renderPlayer)}
              </section>
              <p className="sg-seat-scroll-hint">{t("sgs.ui.table.scrollHint")}</p>
              <TableCenter
                game={g}
                actorName={playerName(p?.actor ?? g.turn)}
                contextCard={contextCard}
                summary={
                  g.presentation?.events?.length ? <PresentationSummary room={room} /> : undefined
                }
                onInspect={(card) => {
                  setInspectId(card.id);
                  setInspectReason("");
                  setCardDetails(true);
                }}
              />
              <section className="sg-personal-mat" aria-label={t("sgs.ui.table.matAria")}>
                {renderPlayer(me)}
                <section
                  className="sg-hand-panel"
                  aria-label={t("sgs.ui.table.handAria")}
                  tabIndex={-1}
                >
                  <div className="sg-hand-heading">
                    <h2>
                      {t("sgs.ui.table.hand")}{" "}
                      <span>{t("sgs.ui.table.handCount", { count: me.handCount })}</span>
                    </h2>
                    <small>{t("sgs.ui.table.handTip")}</small>
                  </div>
                  <div className="sg-card-readout" role="status">
                    {inspectedCard ? (
                      <>
                        <strong>{cardName(inspectedCard.name)}</strong>
                        <span>
                          {inspectReason ||
                            (cardById(inspectedCard.name) && n.cardText(inspectedCard.name))}
                        </span>
                        <button onClick={() => setCardDetails(true)}>
                          {t("sgs.ui.table.viewCard")}
                        </button>
                      </>
                    ) : (
                      <span>
                        {myAction ? t("sgs.ui.table.litCards") : t("sgs.ui.table.waitView")}
                      </span>
                    )}
                    {inspectedCard &&
                      inspectedState?.alternatives?.map((alt) => (
                        <button
                          key={alt.mode}
                          onClick={() => chooseAlternative(alt.mode, inspectedCard.id)}
                        >
                          {t("sgs.ui.table.useAs", { name: alt.label })}
                        </button>
                      ))}
                  </div>
                  <div className="sg-hand sg-hand-fan">
                    {me.handCount === 0 && (
                      <span className="sg-empty-hand">{t("sgs.ui.table.noHand")}</span>
                    )}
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
                        title={
                          handStates.get(c.id)?.reason || (cardById(c.name) && n.cardText(c.name))
                        }
                        onFocus={() => {
                          setInspectId(c.id);
                          setInspectReason(handStates.get(c.id)?.reason || "");
                        }}
                        onPointerEnter={() => {
                          setInspectId(c.id);
                          setInspectReason(handStates.get(c.id)?.reason || "");
                        }}
                        aria-label={t("sgs.ui.table.cardAria", {
                          name: cardName(c.name),
                          suit: c.suit,
                          rank: c.rank,
                          reason: handStates.get(c.id)?.reason || t("sgs.ui.table.viewThis"),
                        })}
                        aria-pressed={cards.includes(c.id)}
                        onClick={() => {
                          if (myAction && demand?.cardZone !== "pool") toggleCard(c.id);
                          else {
                            setInspectId(c.id);
                            setInspectReason(
                              myAction
                                ? t("sgs.ui.table.poolOnly")
                                : t("sgs.ui.table.waitOthersView"),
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
                        {cards.includes(c.id) && (
                          <span className="sg-picked">{t("sgs.ui.picked")}</span>
                        )}
                        {!cards.includes(c.id) && !handStates.get(c.id)?.selectable && (
                          <span className="sg-card-state">
                            {handStates.get(c.id)?.alternatives?.length
                              ? t("sgs.ui.table.forSkill")
                              : t("sgs.ui.table.unavailable")}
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
                  {t("sgs.ui.table.log", { deck: g.deckCount, discard: g.discard.length })}
                </summary>
                <ol>
                  {eventLines(g, lang)
                    .slice(-20)
                    .map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                </ol>
                <p>
                  {t("sgs.ui.table.resolving")}
                  {g.processing.map((c) => cardName(c.name)).join(t("sgs.ui.listSep")) ||
                    t("sgs.ui.none")}
                </p>
              </details>
            </div>
          ) : null}
        </>
      )}
      <Dialog
        open={teamDetails && room?.mode === "two-v-two" && !!g?.teamHand}
        onOpenChange={setTeamDetails}
      >
        <DialogContent className="sg-team-hand">
          <DialogHeader>
            <DialogTitle>{t("sgs.ui.dialog.teamHands")}</DialogTitle>
            <DialogDescription>{t("sgs.ui.dialog.teamHandsNote")}</DialogDescription>
          </DialogHeader>
          {Object.entries(g?.teamHand ?? {}).map(([id, hand]) => (
            <section key={id}>
              <h2>{t("sgs.ui.dialog.handCount", { name: playerName(id), count: hand.length })}</h2>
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
            <DialogTitle>{t("sgs.ui.dialog.myRole")}</DialogTitle>
            <DialogDescription>{t("sgs.ui.dialog.myRoleNote")}</DialogDescription>
          </DialogHeader>
          <div className="sg-role">
            {room?.mode === "identity" && (
              <svg
                viewBox={`${ROLES.find((r) => r.id === role)?.x ?? 0} 0 133 195`}
                role="img"
                aria-label={t("sgs.ui.dialog.roleCard", { name: roleName(role) })}
              >
                <image href={withBase("/sanguosha/roles.webp")} width="891" height="329" />
                <RoleArtLabel x={ROLES.find((r) => r.id === role)?.x ?? 0} name={roleName(role)} />
              </svg>
            )}
            <p>
              <strong>{t("sgs.ui.dialog.youAre", { role: ownModeLabel })}</strong>
              <br />
              {room?.mode === "identity"
                ? ROLES.some((r) => r.id === role) && n.goal(role!)
                : room
                  ? modeText(room.mode, lang).summary
                  : ""}
            </p>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={cardDetails && !!inspectedCard} onOpenChange={setCardDetails}>
        <DialogContent className="sg-card-inspector">
          <DialogHeader>
            <DialogTitle>
              {inspectedCard ? cardName(inspectedCard.name) : t("sgs.ui.dialog.card")}
            </DialogTitle>
            <DialogDescription>{t("sgs.ui.dialog.cardNote")}</DialogDescription>
          </DialogHeader>
          {inspectedCard && (
            <>
              <div className="sg-inspector-art">
                <Art card={inspectedCard} />
              </div>
              <p>{cardById(inspectedCard.name) && n.cardText(inspectedCard.name)}</p>
              <p>{inspectReason}</p>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={!!playerDetails} onOpenChange={(open) => !open && setPlayerDetails(null)}>
        <DialogContent className="sg-hero-inspector">
          <DialogHeader>
            <DialogTitle>
              {(() => {
                const id = g?.players.find((s) => s.id === playerDetails)?.general ?? null;
                return general(id) ? n.general(id!) : t("sgs.ui.seat.general");
              })()}
            </DialogTitle>
            <DialogDescription>{t("sgs.ui.dialog.generalNote")}</DialogDescription>
          </DialogHeader>
          {g &&
            (() => {
              const player = g.players.find((s) => s.id === playerDetails);
              if (!player) return null;
              const hero = general(player.general);
              return (
                <>
                  {hero && <img src={hero.image} alt={n.general(hero.id)} />}
                  <p>
                    {t("sgs.ui.dialog.playerLine", {
                      name: player.name,
                      hp: player.hp,
                      maxHp: player.maxHp,
                      hand: player.handCount,
                    })}
                  </p>
                  <p>{skillText[player.general!]}</p>
                  {myAction && (controls?.maxTargets ?? 0) > 0 && (
                    <p>
                      {targets.includes(player.id)
                        ? t("sgs.ui.dialog.targetN", { n: targets.indexOf(player.id) + 1 })
                        : controls?.targetReason(player.id) || t("sgs.ui.dialog.canTarget")}
                    </p>
                  )}
                  <p>
                    {t("sgs.ui.dialog.equipment")}
                    {Object.values(player.equipment)
                      .map((c) => cardName(c.name))
                      .join(t("sgs.ui.listSep")) || t("sgs.ui.none")}
                  </p>
                  <p>
                    {t("sgs.ui.dialog.judging", {
                      cards:
                        player.judging.map((c) => cardName(c.name)).join(t("sgs.ui.listSep")) ||
                        t("sgs.ui.none"),
                    })}
                  </p>
                </>
              );
            })()}
        </DialogContent>
      </Dialog>
      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent className="sg-help">
          <DialogHeader>
            <DialogTitle>
              {t("sgs.ui.help.title", {
                mode: room ? modeText(room.mode, lang).name : modeText(newSettings.mode, lang).name,
              })}
            </DialogTitle>
            <DialogDescription>
              {room?.mode === "three-v-three" ? t("sgs.ui.help.deck3v3") : t("sgs.ui.help.deck")}
              {t("sgs.ui.help.generals", { count: ENABLED_GENERALS.length })}
            </DialogDescription>
          </DialogHeader>
          <p>
            {modeText(room?.mode ?? newSettings.mode, lang).edition} ·{" "}
            {modeText(room?.mode ?? newSettings.mode, lang).summary}
          </p>
          {(room?.mode ?? newSettings.mode) === "identity" ? (
            <p>{t("sgs.ui.help.identity")}</p>
          ) : (
            <p>
              {(room?.mode ?? newSettings.mode) === "duel"
                ? t("sgs.ui.help.duel")
                : (room?.mode ?? newSettings.mode) === "landlord"
                  ? t("sgs.ui.help.landlord")
                  : (room?.mode ?? newSettings.mode) === "three-v-three"
                    ? t("sgs.ui.help.threeVThree")
                    : t("sgs.ui.help.twoVTwo")}
            </p>
          )}
          <p>{t("sgs.ui.help.turns")}</p>
          <p>{t("sgs.ui.help.responses")}</p>
          <p>{t("sgs.ui.help.controls")}</p>
          <p>{t("sgs.ui.help.seats")}</p>
          <p>{t("sgs.ui.help.editions")}</p>
          <a href={withBase("/sanguosha-preview")} target="_blank" rel="noreferrer">
            {t("sgs.ui.help.gallery")}
          </a>
        </DialogContent>
      </Dialog>
      <Dialog open={leave} onOpenChange={setLeave}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("sgs.ui.leave.title")}</DialogTitle>
            <DialogDescription>{t("sgs.ui.leave.note")}</DialogDescription>
          </DialogHeader>
          <button disabled={busy} onClick={() => act({ type: "leave" })}>
            {t("sgs.ui.leave.confirm")}
          </button>
          <button onClick={() => setLeave(false)}>{t("sgs.ui.leave.stay")}</button>
        </DialogContent>
      </Dialog>
    </main>
  );
}
