"use client";
import { AdvancedPanel } from "./seafarers-advanced";
import {
  advanced,
  legalPortEdges,
  legalRobberTiles,
  canMovePirate,
} from "@/lib/isle/seafarers-advanced";
import { SeaStatus, GoldChoice } from "./seafarers";
import {
  seaTarget,
  seaGoalRef,
  legalShips,
  movableShips,
  shipDestinations,
  goldPlayer,
  land,
} from "@/lib/isle/seafarers";
import { useState, useEffect, useRef } from "react";
import {
  DicePair,
  DiceReadout,
  DiceTheater,
  ResourceFlights,
  useTableMotion,
} from "./table-motion";
import {
  BuildPreview,
  HarvestReceipt,
  TableOffers,
  GameResult,
  ScoreCards,
  BotTag,
  type BuildChoice,
} from "./table-upgrades";
import { waitingText } from "@/lib/isle/table-insights";
import { LobbyClock, TurnClock, useLobbyClock } from "./turn-clock";
import DevelopmentCard from "./development-card";
import { missingCost } from "./cost-display";
import type { DevKind } from "@/lib/isle/game";
import { resolveRef } from "@/lib/i18n/core";
import { isle } from "@/lib/isle/messages";
import type { IsleTextKey } from "@/lib/isle/text";
import {
  ArrowRight,
  ArrowRightLeft,
  BookOpen,
  Bot,
  Castle,
  Copy,
  Check,
  ChevronLeft,
  Crown,
  Dices,
  Sailboat,
  Skull,
  House,
  Route,
  Send,
  Shield,
  Star,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useIsleText } from "./isle-text";
import { isleText } from "@/lib/isle/text";
import { useLang } from "@/lib/i18n/react";
import { RESOURCES, COLOR, PLAYERS } from "@/lib/isle/board";
import { BOT_LEVELS, type BotLevel } from "@/lib/isle/ai/types";
import {
  legalSettlements,
  legalRoads,
  legalCities,
  canAfford,
  COST,
  pieceCount,
  duoNeutralSpots,
  type Action,
  type GameView,
} from "@/lib/isle/game";
import BoardViewport from "./board-viewport";
import Board, { ResourceIcon } from "./board";
import { TradePanel, DevPanel, DiscardPanel, Cost, ResourceChips } from "./game-panels";
import { Modal } from "../shared/modal";
import {
  DuoIntro,
  DuoLegend,
  DuoTokens,
  DuoTurn,
  ForcedReturnPanel,
  NeutralChoice,
  NEUTRAL_COLORS,
  NEUTRAL_MARKS,
} from "./isle-duo";
import { DUO_NEUTRALS } from "@/lib/isle/duo";
export { Dice } from "./table-motion";
export async function copyInvite(code: string, lang: "zh" | "en" = "zh") {
  const { t } = isleText(lang);
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("room", code);
  try {
    await navigator.clipboard.writeText(url.href);
    toast.success(t("isle.ui.invite.copied"));
  } catch {
    toast.error(t("isle.ui.invite.failed"));
  }
}
export function Lobby({
  g,
  send,
  busy,
  onHome,
}: {
  g: GameView;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
  onHome: () => void;
}) {
  const host = g.players[g.self].id === g.host,
    clock = useLobbyClock(g, send, busy),
    { t, lang } = useIsleText(),
    [level, setLevel] = useState<BotLevel>("medium"),
    duo = g.capacity === 2,
    // AI players cover the base game for 2–4 players only.
    canAddBot = host && g.capacity <= 4 && !g.sea,
    botTag = (bot: BotLevel) => t("isle.ui.bot.tag", { level: t(`isle.bot.${bot}`) });
  return (
    <section className="room-lobby">
      <div className="lobby-panel">
        <button className="text-button back-button" onClick={onHome}>
          <ChevronLeft size={16} />
          {t("isle.ui.backHome")}
        </button>
        <h1>{t("isle.ui.lobby.title")}</h1>
        <div className="invite-card">
          <span>{t("isle.ui.lobby.code")}</span>
          <button onClick={() => copyInvite(g.code, lang)} aria-label={t("isle.ui.invite.copy")}>
            {g.code.slice(0, 4)} {g.code.slice(4)}
            <Copy size={18} />
          </button>
          <p>{t("isle.ui.lobby.inviteNote")}</p>
        </div>
        {g.previousResult && (
          <details className="isle-previous-result">
            <summary>{t("isle.ui.lobby.previous", { count: g.previousResult.turns })}</summary>
            <ScoreCards rows={g.previousResult.players} />
          </details>
        )}
        <p className="lobby-mode-label">
          {g.capacity > 4
            ? t("isle.ui.lobby.mode.paired")
            : g.sea
              ? t("isle.ui.lobby.mode.sea")
              : duo
                ? t("isle.ui.lobby.mode.duo")
                : t("isle.ui.lobby.mode.base")}
        </p>
        <SeaStatus g={g} />
        <LobbyClock g={g} state={clock} busy={busy} />
        <div className="seats">
          {Array.from({ length: g.capacity }, (_, i) => {
            const p = g.players[i];
            return (
              <div className={`seat ${!p ? "empty-seat" : ""}`} key={i}>
                {p ? (
                  <>
                    <span
                      className="avatar"
                      style={{ "--player-color": PLAYERS[p.color] } as React.CSSProperties}
                    >
                      {p.name[0]}
                    </span>
                    <div>
                      <strong>
                        {p.name}{" "}
                        {i === g.self && p.name !== "你" && p.name !== t("isle.ui.you") && (
                          <small>{t("isle.ui.you")}</small>
                        )}
                      </strong>
                      <span>
                        {p.id === g.host
                          ? t("isle.ui.lobby.host")
                          : p.bot
                            ? botTag(p.bot)
                            : p.ready
                              ? t("isle.ui.lobby.ready")
                              : t("isle.ui.lobby.notReady")}
                      </span>
                    </div>
                    {p.id === g.host ? (
                      <Crown size={18} className="gold" />
                    ) : p.bot ? (
                      <Bot size={18} className="ready-icon" />
                    ) : p.ready ? (
                      <Check size={18} className="ready-icon" />
                    ) : null}
                    {host && p.id !== g.host && (
                      <button
                        className="icon-button"
                        aria-label={t("isle.ui.lobby.kick", { name: p.name })}
                        onClick={() => send({ type: "kick", playerId: p.id })}
                        disabled={busy}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <span className="avatar vacant">
                      <Users size={20} />
                    </span>
                    <div>
                      <strong>{t("isle.ui.lobby.open")}</strong>
                      <span>{t("isle.ui.lobby.share")}</span>
                    </div>
                    {canAddBot && (
                      <div className="seat-bot">
                        <select
                          aria-label={t("isle.ui.lobby.botLevel")}
                          value={level}
                          onChange={(e) => setLevel(e.target.value as BotLevel)}
                          disabled={busy}
                        >
                          {BOT_LEVELS.map((l) => (
                            <option key={l} value={l}>
                              {t(`isle.bot.${l}`)}
                            </option>
                          ))}
                        </select>
                        <button
                          className="secondary"
                          onClick={() => send({ type: "add-bot", level })}
                          disabled={busy}
                        >
                          <Bot size={16} />
                          {t("isle.ui.lobby.addBot")}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
        {host ? (
          <button
            className="primary"
            disabled={
              busy ||
              clock.pending ||
              g.players.length < (g.capacity > 4 ? 5 : duo ? 2 : 3) ||
              !g.players.every((p) => p.id === g.host || p.ready)
            }
            onClick={() => send({ type: "start" })}
          >
            {t("isle.ui.lobby.start", { count: g.players.length })}
            <ArrowRight size={20} />
          </button>
        ) : (
          <button
            className="primary"
            disabled={busy}
            onClick={() => send({ type: "ready", ready: !g.players[g.self].ready })}
          >
            {g.players[g.self].ready ? t("isle.ui.lobby.unready") : t("isle.ui.lobby.imReady")}
            <Check size={20} />
          </button>
        )}
        <p className={"small-note" + (clock.pending ? " isle-clock-start-note" : "")}>
          {clock.pending
            ? t("isle.ui.lobby.clockPending")
            : g.capacity > 4
              ? t("isle.ui.lobby.pairedNote")
              : duo
                ? t("isle.ui.lobby.duoNote")
                : t("isle.ui.lobby.baseNote")}
          {canAddBot && g.players.length < g.capacity && t("isle.ui.lobby.botNote")}
          {t("isle.ui.lobby.seatNote")}
        </p>
        <button
          className="text-button muted"
          disabled={busy}
          onClick={async () => {
            if (await send({ type: "leave" })) onHome();
          }}
        >
          {t("isle.ui.lobby.leave")}
        </button>
      </div>
      <div className="lobby-island">
        <div className="board-kicker">
          <span>{t("isle.ui.lobby.island")}</span>
          <span>
            {g.sea ? t("isle.ui.lobby.seaMap") : t("isle.ui.lobby.randomMap")} ·{" "}
            {resolveRef([isle], lang, seaGoalRef(g))}
          </span>
        </div>
        <Board board={g.board} robber={g.robber} sea={g.sea} />
        <div className="lobby-rule-note">
          <BookOpen size={21} />
          <p>{t("isle.ui.lobby.tutorialNote")}</p>
        </div>
      </div>
    </section>
  );
}
export default function GameTable({
  g,
  send,
  busy,
  onHome,
  guide,
  onAudioState,
  onManual,
}: {
  g: GameView;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
  onHome: () => void;
  onAudioState?: (g: GameView | null, blocked?: boolean) => void;
  guide?: { action?: Action; instruction: string };
  /** Opens the manual; used by the two-player rules summary. */
  onManual?: () => void;
}) {
  const tableRef = useRef<HTMLDivElement>(null),
    motion = useTableMotion(g);
  const [pendingRoll, setPendingRoll] = useState(false),
    [revealed, setRevealed] = useState<DevKind | null>(null);
  const seenCards = useRef(new Set((g.players[g.self].dev || []).map((c) => c.id)));
  const rolling = pendingRoll || motion.arrivingRoll || motion.stage === "rolling",
    presentingDice = rolling || motion.stage === "settled",
    presenting = presentingDice || motion.stage === "harvest",
    blocked = busy || presenting || !!(g.clock?.ending && g.phase === "main");
  useEffect(() => {
    const cards = g.players[g.self].dev || [];
    const fresh = cards.find((c) => !seenCards.current.has(c.id));
    seenCards.current = new Set(cards.map((c) => c.id));
    if (fresh) setRevealed(fresh.kind);
  }, [g.players, g.self]);
  useEffect(() => {
    onAudioState?.(g, presentingDice);
  }, [g, presentingDice, onAudioState]);
  useEffect(() => () => onAudioState?.(null), [onAudioState]);
  const rollDice = async () => {
    setPendingRoll(true);
    try {
      await send({ type: "roll" });
    } finally {
      setPendingRoll(false);
    }
  };
  const harvestFor = (player: number) =>
    motion.stage === "harvest"
      ? motion.harvest.filter((h) => h.player === player).reduce((n, h) => n + h.amount, 0) || 0
      : 0;
  const [choice, setChoice] = useState<BuildChoice | null>(null);
  const [build, setBuild] = useState<string | null>(null),
    [dialog, setDialog] = useState(""),
    [chat, setChat] = useState("");
  const { t, lang, res, log } = useIsleText();
  const me = g.players[g.self],
    myTurn = g.self === g.current,
    finished = g.phase === "finished",
    current = g.players[g.current],
    extra = g.paired?.stage === 2;
  const [routeKind, setRouteKind] = useState<"road" | "ship">("road"),
    [pirate, setPirate] = useState(false),
    [moveFrom, setMoveFrom] = useState<number | null>(null),
    [moveTo, setMoveTo] = useState<number | null>(null);
  const [portAt, setPortAt] = useState<number | null>(null),
    [portIndex, setPortIndex] = useState(0);
  const portPhase = ["setup-port", "place-port"].includes(g.phase);
  // Two-player variant: the piece owed to a neutral player, and every spot it may take.
  const neutral = myTurn && g.phase === "neutral-build" ? g.duo?.pending : undefined,
    neutralSpots = neutral ? duoNeutralSpots(g, neutral.kind) : [];
  const [neutralAt, setNeutralAt] = useState<number | null>(null),
    [intro, setIntro] = useState(false);
  useEffect(() => {
    if (!g.duo || guide) return;
    try {
      if (!localStorage.getItem("isle-duo-intro")) setIntro(true);
    } catch {}
  }, [!!g.duo, !!guide]);
  const closeIntro = () => {
    setIntro(false);
    try {
      localStorage.setItem("isle-duo-intro", "1");
    } catch {}
  };
  const mode = myTurn
    ? portPhase
      ? "place-port"
      : neutral
        ? "neutral"
        : g.phase === "setup-settlement"
          ? "settlement"
          : g.phase === "setup-road" || g.phase === "free-roads"
            ? g.sea
              ? routeKind
              : "road"
            : g.phase === "main"
              ? build
              : null
    : null;
  const vertices =
    !blocked && myTurn
      ? mode === "settlement"
        ? legalSettlements(g, g.self, g.phase === "setup-settlement")
        : mode === "city"
          ? legalCities(g, g.self)
          : neutral?.kind === "settlement"
            ? [...new Set(neutralSpots.map((s) => s.at))]
            : []
      : [];
  const edges = blocked
    ? []
    : mode === "place-port"
      ? legalPortEdges(g, g.phase === "setup-port" ? undefined : g.self)
      : neutral?.kind === "road"
        ? [...new Set(neutralSpots.map((s) => s.at))]
        : mode === "road"
          ? legalRoads(g, g.self, g.phase === "setup-road" ? g.setupVertex : undefined)
          : mode === "ship"
            ? legalShips(g, g.self, g.phase === "setup-road" ? g.setupVertex : undefined)
            : mode === "move-ship"
              ? moveFrom === null
                ? movableShips(g, g.self, g.turn)
                : shipDestinations(g, g.self, moveFrom, g.turn)
              : [];
  const colors = g.players.map((p) => PLAYERS[p.color]);
  // Neutral players own board pieces under their own numbers, after the seats.
  if (g.duo) DUO_NEUTRALS.forEach((owner, i) => (colors[owner] = NEUTRAL_COLORS[i]));
  const ownerName = (owner: number) =>
    g.players[owner]?.name ?? t(`isle.neutral.${owner}` as IsleTextKey);
  const instruction = rolling
    ? t("isle.ui.instr.rolling")
    : motion.stage === "settled"
      ? t("isle.ui.instr.settled")
      : motion.stage === "harvest"
        ? motion.summary
        : finished
          ? t("isle.ui.instr.winner", { name: g.players[g.winner!].name })
          : ["discard", "gold-choice"].includes(g.phase)
            ? waitingText(g, lang)
            : !myTurn
              ? waitingText(g, lang)
              : portPhase
                ? t("isle.ui.instr.port")
                : neutral
                  ? t(
                      neutral.kind === "road"
                        ? "isle.ui.duo.instr.neutralRoad"
                        : "isle.ui.duo.instr.neutralSettlement",
                    )
                  : g.phase === "forced-return"
                    ? t("isle.ui.duo.instr.forced")
                    : g.phase === "setup-settlement"
                      ? t("isle.ui.instr.settlement")
                      : g.phase === "setup-road"
                        ? g.sea
                          ? t("isle.ui.instr.setupRouteSea")
                          : t("isle.ui.instr.setupRoad")
                        : g.phase === "robber"
                          ? pirate
                            ? t("isle.ui.instr.pirate")
                            : t("isle.ui.instr.robber")
                          : g.phase === "steal"
                            ? g.sea?.scenario === "pirates"
                              ? t("isle.ui.instr.stealAny")
                              : advanced(g)?.clothTheft
                                ? t("isle.ui.instr.stealCloth")
                                : t("isle.ui.instr.steal")
                            : g.phase === "free-roads"
                              ? t(g.sea ? "isle.ui.instr.freeRoutes" : "isle.ui.instr.freeRoads", {
                                  count: g.freeRoads,
                                })
                              : g.phase === "roll"
                                ? g.duo
                                  ? t(
                                      g.duo.rolls
                                        ? "isle.ui.duo.instr.roll2"
                                        : "isle.ui.duo.instr.roll1",
                                    )
                                  : t("isle.ui.instr.roll")
                                : build
                                  ? t("isle.ui.instr.build")
                                  : extra
                                    ? t("isle.ui.instr.extra")
                                    : t("isle.ui.instr.main");
  useEffect(() => {
    setChoice(null);
    setBuild(null);
    setMoveFrom(null);
    setMoveTo(null);
    setPirate(false);
    setPortAt(null);
    setPortIndex(0);
    setNeutralAt(null);
  }, [g.phase, g.current, g.code]);
  const candidate = choice && choice.kind === mode ? choice : null;
  const choiceValid =
    !!candidate &&
    (["road", "ship"].includes(candidate.kind) ? edges : vertices).includes(candidate.at) &&
    (g.phase !== "main" || canAfford(me.hand!, COST[candidate.kind]));
  function revealTarget(selector: string) {
    requestAnimationFrame(() => {
      const target = tableRef.current?.querySelector<HTMLElement>(selector);
      if (!target) return;
      const rect = target.getBoundingClientRect(),
        room = window.innerHeight - 48,
        visible = Math.max(
          0,
          Math.min(rect.bottom, window.innerHeight - 24) - Math.max(rect.top, 24),
        ),
        inView = rect.height <= room ? visible >= rect.height - 1 : visible >= room * 0.8;
      target.focus({ preventScroll: true });
      if (!inView)
        target.scrollIntoView({
          block: "nearest",
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        });
    });
  }
  const place = async (type: string, at: number) => {
    if (mode === "neutral") {
      // One step: the piece is built where it was clicked. Only a spot that suits both
      // neutral players needs a second choice.
      const owners = neutralSpots.filter((s) => s.at === at).map((s) => s.owner);
      if (owners.length > 1) setNeutralAt(at);
      else if (owners.length) await send({ type: "neutral-build", at, neutral: owners[0] });
      return;
    }
    if (mode === "place-port") {
      setPortAt(at);
      revealTarget(".sea-port-placement");
      return;
    }
    if (mode === "move-ship" && type !== "robber") {
      if (moveFrom === null) setMoveFrom(at);
      else {
        setMoveTo(at);
        revealTarget(".sea-move-panel");
      }
      return;
    }
    if (type === "robber") {
      type = pirate ? "pirate" : "robber";
      await send({ type, at });
      return;
    }
    setChoice({ kind: type as BuildChoice["kind"], at });
    revealTarget(".isle-action-preview");
  };
  const confirmBuild = async () => {
    if (candidate && choiceValid && (await send({ type: candidate.kind, at: candidate.at }))) {
      setChoice(null);
      setBuild(null);
    }
  };
  const emphasis = (type: string) => (guide?.action?.type === type ? " guide-emphasis" : "");
  const boardTarget =
    guide?.action &&
    ((["robber", "pirate"].includes(guide.action.type) && g.phase === "robber") ||
      guide.action.type === mode)
      ? mode === "move-ship" && moveFrom === null
        ? { ...guide.action, at: guide.action.from }
        : guide.action
      : undefined;
  // Bring the island into view when a neutral piece has to be placed on it.
  const neutralKind = neutral?.kind;
  useEffect(() => {
    if (neutralKind) revealTarget(".game-board-viewport");
  }, [neutralKind, g.revision]);
  const afford = (kind: string) =>
    g.phase === "main" && myTurn && canAfford(me.hand!, COST[kind]) && !blocked;
  return (
    <div className={`game-layout ${g.capacity > 4 ? "expanded-table" : ""}`} ref={tableRef}>
      <section className="table-main">
        <div className="turn-strip">
          <div className="turn-owner">
            <span
              className="avatar small"
              style={{ "--player-color": PLAYERS[current.color] } as React.CSSProperties}
            >
              {current.name[0]}
            </span>
            <div>
              <strong>
                {finished
                  ? t("isle.ui.turn.over")
                  : myTurn
                    ? t("isle.ui.turn.mine")
                    : t("isle.ui.turn.other", { name: current.name })}
              </strong>
              <span>
                {g.phase.startsWith("setup")
                  ? t("isle.ui.turn.setupRound", {
                      round:
                        g.setupStep < g.players.length
                          ? 1
                          : g.setupStep < g.players.length * 2
                            ? 2
                            : 3,
                    })
                  : t(
                      g.paired
                        ? extra
                          ? "isle.ui.turn.numberExtra"
                          : "isle.ui.turn.numberMain"
                        : "isle.ui.turn.number",
                      { turn: g.paired ? Math.ceil(g.turn / 2) : g.turn },
                    )}{" "}
                · {t(`isle.ui.phase.${g.phase}` as IsleTextKey)}
              </span>
            </div>
          </div>
          <div className="dice-group">
            {g.dice.length === 2 ? (
              <>
                <DicePair
                  key={motion.roll?.id || `last-${g.turn}`}
                  values={motion.roll?.dice || g.dice}
                  rolling={rolling}
                />
                <DiceReadout
                  values={motion.roll?.dice || g.dice}
                  rolling={rolling}
                  previous={g.phase === "roll" && !g.duo}
                />
              </>
            ) : (
              <span className="dice-awaiting">
                <Dices size={22} />
                {extra
                  ? t("isle.ui.dice.extra")
                  : g.rolled
                    ? t("isle.ui.dice.done")
                    : t("isle.ui.dice.waiting")}
              </span>
            )}
          </div>
          <div className="turn-action">
            {finished ? (
              <button
                className="primary compact"
                onClick={() =>
                  document.getElementById("isle-game-result")?.scrollIntoView({
                    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                      ? "instant"
                      : "smooth",
                    block: "start",
                  })
                }
              >
                {t("isle.ui.result.view")}
                <Star size={17} />
              </button>
            ) : myTurn && g.phase === "roll" ? (
              <button
                className={`primary compact${emphasis("roll")}`}
                disabled={blocked}
                onClick={rollDice}
              >
                <Dices size={18} />
                {g.duo ? t("isle.ui.duo.rollButton", { n: g.duo.rolls + 1 }) : t("isle.ui.roll")}
              </button>
            ) : myTurn && g.phase === "main" ? (
              <button
                className={`secondary compact${emphasis("end")}`}
                disabled={blocked}
                onClick={() => {
                  setBuild(null);
                  send({ type: "end" });
                }}
              >
                {extra ? t("isle.ui.endExtra") : t("isle.ui.endTurn")}
                <ArrowRight size={17} />
              </button>
            ) : (
              <span className="phase-badge">{t(`isle.ui.phase.${g.phase}` as IsleTextKey)}</span>
            )}
          </div>
        </div>
        <SeaStatus g={g} />
        <PairedTurn g={g} />
        <DuoTurn g={g} send={send} blocked={blocked} hideLast={presentingDice} />
        <TurnClock g={g} />
        {g.sea && myTurn && ["setup-road", "free-roads"].includes(g.phase) && (
          <div className="sea-action-choices" aria-label={t("isle.ui.route.choose")}>
            <button
              className={
                "secondary compact" + (routeKind === "road" ? " selected" : "") + emphasis("road")
              }
              disabled={blocked}
              onClick={() => {
                setRouteKind("road");
                setChoice(null);
              }}
            >
              <Route size={18} />
              {t("isle.ui.piece.road")}
            </button>
            <button
              className={
                "secondary compact" + (routeKind === "ship" ? " selected" : "") + emphasis("ship")
              }
              disabled={blocked}
              onClick={() => {
                setRouteKind("ship");
                setChoice(null);
              }}
            >
              <Sailboat size={18} />
              {t("isle.ui.piece.ship")}
            </button>
            <span>{t("isle.ui.route.free")}</span>
          </div>
        )}
        {g.sea && myTurn && g.phase === "robber" && (
          <div className="sea-action-choices" aria-label={t("isle.ui.robber.choose")}>
            <button
              className={"secondary compact" + (!pirate ? " selected" : "") + emphasis("robber")}
              disabled={blocked}
              onClick={() => setPirate(false)}
            >
              {t("isle.ui.robber.move")}
            </button>
            <button
              className={"secondary compact" + (pirate ? " selected" : "") + emphasis("pirate")}
              disabled={blocked || !canMovePirate(g, g.self)}
              title={!canMovePirate(g, g.self) ? t("isle.ui.pirate.unavailable") : undefined}
              onClick={() => setPirate(true)}
            >
              <Skull size={18} />
              {t("isle.ui.pirate.move")}
            </button>
            {pirate && g.sea.pirate !== -1 && (
              <button
                className="secondary compact"
                disabled={blocked}
                onClick={() => send({ type: "pirate", at: -1 })}
              >
                {t("isle.ui.pirate.offBoard")}
              </button>
            )}
          </div>
        )}
        <div className="mobile-player-rail" aria-label={t("isle.ui.rail")}>
          {g.players.map((p, i) => (
            <div
              key={p.id}
              data-player-target={i}
              style={{ "--player-color": PLAYERS[p.color] } as React.CSSProperties}
            >
              <span className="avatar small">{p.name[0]}</span>
              <span>{i === g.self ? t("isle.ui.you") : p.name}</span>
              {harvestFor(i) > 0 && <b className="rail-harvest">+{harvestFor(i)}</b>}
            </div>
          ))}
        </div>
        <BoardViewport
          expanded={g.capacity > 4}
          viewBox={g.board.viewBox}
          overlay={
            <>
              {motion.roll && presentingDice && (
                <DiceTheater
                  key={`dice-${motion.roll.id}`}
                  values={motion.roll.dice}
                  rolling={rolling}
                  name={ownerName(motion.roll.player)}
                  hasHarvest={motion.roll.harvest.length > 0}
                />
              )}
              {(motion.stage === "harvest" || motion.notice) && (
                <div
                  className="table-event-notice"
                  role="status"
                  // Not the dice theatre's key: both can be on screen when the next roll
                  // arrives during a harvest, and siblings with one key leave a stuck panel.
                  key={`notice-${motion.roll?.id || motion.notice}`}
                >
                  {motion.stage === "harvest" ? motion.summary : motion.notice}
                </div>
              )}
            </>
          }
        >
          {" "}
          <Board
            readable
            sea={g.sea}
            edgeLabel={
              mode === "place-port"
                ? t("isle.ui.edge.port")
                : mode === "neutral"
                  ? t("isle.ui.duo.edge.neutral")
                  : mode === "ship"
                    ? t("isle.ui.edge.ship")
                    : mode === "move-ship"
                      ? moveFrom === null
                        ? t("isle.ui.edge.moveShip")
                        : t("isle.ui.edge.shipTarget")
                      : t("isle.ui.edge.road")
            }
            board={g.board}
            buildings={g.buildings}
            roads={g.roads}
            colors={colors}
            marks={g.duo ? NEUTRAL_MARKS : undefined}
            robber={g.robber}
            legalVertices={vertices}
            legalEdges={edges}
            guideTarget={candidate && candidate.at === boardTarget?.at ? undefined : boardTarget}
            preview={
              portAt !== null
                ? { kind: "port", at: portAt, player: g.self }
                : moveTo !== null
                  ? { kind: "ship", at: moveTo, player: g.self }
                  : candidate
                    ? { ...candidate, player: g.self }
                    : undefined
            }
            legalTiles={
              pirate
                ? g.board.tiles
                    .filter((t) => t.resource === "sea" && t.id !== g.sea?.pirate)
                    .map((t) => t.id)
                : legalRobberTiles(g)
            }
            selectRobber={myTurn && g.phase === "robber" && !blocked}
            producingTiles={motion.producingTiles}
            onVertex={(id) => place(mode!, id)}
            onEdge={(id) => place(mode || "road", id)}
            onTile={(id) => place("robber", id)}
          />
        </BoardViewport>
        <div className="instruction-bar" role="status">
          <span className={`breathing-dot ${myTurn ? "" : "dim"}`} />
          {instruction}
          {build && <button onClick={() => setBuild(null)}>{t("isle.ui.cancel")}</button>}
        </div>
        {neutralAt !== null && neutral && (
          <NeutralChoice
            owners={neutralSpots.filter((s) => s.at === neutralAt).map((s) => s.owner)}
            busy={blocked}
            onPick={(owner) => send({ type: "neutral-build", at: neutralAt, neutral: owner })}
            onCancel={() => setNeutralAt(null)}
          />
        )}
        {g.phase === "steal" && myTurn && (
          <div className="victim-options">
            {advanced(g)?.clothTheft &&
              g.victims
                .filter((i) => (advanced(g)?.cloth?.[i] ?? 0) > 0)
                .map((i) => (
                  <button
                    key={"cloth" + i}
                    className={"secondary compact" + emphasis("steal-cloth")}
                    disabled={blocked}
                    onClick={() => send({ type: "steal-cloth", victim: i })}
                  >
                    {t("isle.ui.steal.cloth", { name: g.players[i].name })}
                  </button>
                ))}
            {g.victims.map((i) => (
              <button
                className={`secondary compact${guide?.action?.victim === i ? emphasis("steal") : ""}`}
                key={i}
                disabled={blocked}
                onClick={() => send({ type: "steal", victim: i })}
              >
                {t("isle.ui.steal.cards", {
                  name: g.players[i].name,
                  count: g.players[i].handCount,
                })}
              </button>
            ))}
          </div>
        )}
        {portPhase && myTurn && (
          <section className="sea-port-placement" tabIndex={-1}>
            <strong>
              {g.phase === "setup-port" ? t("isle.ui.port.setup") : t("isle.ui.port.move")}
            </strong>
            <div>
              {(g.phase === "setup-port"
                ? [advanced(g)!.portQueue![advanced(g)!.portIndex!]]
                : advanced(g)!.heldPorts![g.self]
              ).map((r, i) => (
                <button
                  key={i}
                  className={"secondary compact" + (i === portIndex ? " selected" : "")}
                  disabled={blocked}
                  onClick={() => setPortIndex(i)}
                >
                  {r === "any" ? t("isle.ui.port.generic") : res(r) + " 2:1"}
                </button>
              ))}
            </div>
            <p>
              {portAt === null ? t("isle.ui.port.pick") : t("isle.ui.port.picked", { at: portAt })}
            </p>
            <button
              className={
                "primary compact" + (portAt === guide?.action?.at ? emphasis("place-port") : "")
              }
              disabled={blocked || portAt === null || !edges.includes(portAt)}
              onClick={async () => {
                if (await send({ type: "place-port", at: portAt!, from: portIndex })) {
                  setPortAt(null);
                  setPortIndex(0);
                }
              }}
            >
              {t("isle.ui.port.confirm")}
            </button>
          </section>
        )}
        <AdvancedPanel g={g} send={send} busy={blocked} guide={guide?.action} />
        {mode === "move-ship" && (
          <section className="sea-move-panel" tabIndex={-1}>
            <p>
              {moveFrom === null
                ? t("isle.ui.move.pick")
                : moveTo === null
                  ? t("isle.ui.move.target")
                  : t("isle.ui.move.confirmPrompt")}
            </p>
            {moveTo !== null && (
              <button
                className={"primary compact" + emphasis("move-ship")}
                disabled={blocked}
                onClick={async () => {
                  if (await send({ type: "move-ship", from: moveFrom!, at: moveTo })) {
                    setBuild(null);
                    setMoveFrom(null);
                    setMoveTo(null);
                  }
                }}
              >
                {t("isle.ui.move.confirm")}
              </button>
            )}
            <button
              className="text-button"
              onClick={() => {
                setMoveFrom(null);
                setMoveTo(null);
                setBuild(null);
              }}
            >
              {t("isle.ui.move.cancel")}
            </button>
          </section>
        )}
        {candidate && (
          <div
            className="isle-action-preview"
            tabIndex={-1}
            aria-label={t("isle.ui.build.confirmAria")}
          >
            <BuildPreview
              g={g}
              choice={candidate}
              valid={choiceValid}
              busy={blocked}
              guided={guide?.action?.type === candidate.kind && guide.action.at === candidate.at}
              onConfirm={confirmBuild}
              onCancel={() => setChoice(null)}
            />
          </div>
        )}{" "}
        {!presenting && <HarvestReceipt g={g} />}
        <section className="hand-area">
          <div className="hand-heading">
            <span>
              {t("isle.ui.hand.title")}{" "}
              <small>
                {finished && !g.players.some((p) => p.bot)
                  ? t("isle.ui.hand.public")
                  : t("isle.ui.hand.private")}
              </small>
            </span>
            <span className="own-score">
              <Star size={15} />
              {t("isle.ui.hand.score", { points: me.points, target: seaTarget(g) })}
            </span>
          </div>
          <div className="hand-and-dev">
            <div className="hand-row">
              {RESOURCES.map((r) => (
                <div
                  className={`resource-card ${motion.stage === "harvest" && motion.harvest.some((h) => h.player === g.self && h.resource === r) ? "resource-gained" : ""}`}
                  data-resource-target={r}
                  key={r}
                  style={
                    {
                      "--resource-color": COLOR[r],
                      "--terrain-position": `${(RESOURCES.indexOf(r) % 3) * 50}% ${Math.floor(RESOURCES.indexOf(r) / 3) * 100}%`,
                    } as React.CSSProperties
                  }
                >
                  <ResourceIcon type={r} size={24} />
                  <strong key={me.hand![r]} className="resource-count">
                    {me.hand![r]}
                  </strong>
                  <span>{res(r)}</span>
                  {motion.stage === "harvest" &&
                    motion.harvest.some((h) => h.player === g.self && h.resource === r) && (
                      <em className="harvest-badge">
                        +
                        {motion.harvest
                          .filter((h) => h.player === g.self && h.resource === r)
                          .reduce((n, h) => n + h.amount, 0)}
                      </em>
                    )}
                </div>
              ))}
            </div>
            <button
              className={`development-stack${emphasis("play-dev")}`}
              onClick={() => setDialog("dev")}
            >
              <BookOpen size={24} />
              <strong>{me.devCount}</strong>
              <span>{t("isle.ui.devStack")}</span>
            </button>
          </div>
          <div className="build-toolbar">
            {[
              ...(g.sea ? [["ship", t("isle.ui.piece.ship"), Sailboat]] : []),
              ["road", t("isle.ui.piece.road"), Route],
              ["settlement", t("isle.ui.piece.settlement"), House],
              ["city", t("isle.ui.piece.city"), Castle],
              ["development", t("isle.ui.piece.development"), BookOpen],
            ].map(([kind, label, Icon]) => {
              const k = kind as string,
                I = Icon as typeof Route,
                remaining =
                  k === "development"
                    ? g.deckCount
                    : { ship: 15, road: 15, settlement: 5, city: 4 }[
                        k as "ship" | "road" | "settlement" | "city"
                      ] - pieceCount(g, g.self, k as "ship" | "road" | "settlement" | "city");
              const legal =
                k === "ship"
                  ? legalShips(g, g.self).length
                  : k === "road"
                    ? legalRoads(g, g.self).length
                    : k === "settlement"
                      ? legalSettlements(g, g.self).length
                      : k === "city"
                        ? legalCities(g, g.self).length
                        : g.deckCount;
              const missing = missingCost(k, me.hand!, lang);
              const reason = !remaining
                ? t("isle.ui.reason.soldOut")
                : missing
                  ? t("isle.ui.reason.missing", { missing })
                  : !myTurn
                    ? t("isle.ui.reason.notTurn")
                    : g.phase !== "main"
                      ? t("isle.ui.reason.finishStep")
                      : !legal
                        ? t("isle.ui.reason.noSpot")
                        : presenting
                          ? t("isle.ui.reason.resolving")
                          : blocked
                            ? t("isle.ui.reason.syncing")
                            : k === "development"
                              ? t("isle.ui.reason.canBuy")
                              : t("isle.ui.reason.canBuild");
              return (
                <button
                  key={k}
                  className={`build-button ${build === k ? "selected" : ""}${g.phase === "main" && build !== k ? emphasis(k) : ""}`}
                  disabled={!afford(k) || !remaining || !legal}
                  title={t("isle.ui.build.title", { label: label as string, reason, remaining })}
                  onClick={() => {
                    if (k === "development") void send({ type: "development" });
                    else {
                      setChoice(null);
                      setBuild(build === k ? null : k);
                      if (build !== k) revealTarget(".game-board-viewport");
                    }
                  }}
                >
                  <span>
                    <I size={18} />
                    {label as string}
                    <small>{remaining}</small>
                  </span>
                  <Cost kind={k} hand={me.hand!} />
                  <small className="build-availability">{reason}</small>
                </button>
              );
            })}
            {g.sea && (
              <button
                className={"trade-button sea-move-button" + emphasis("move-ship")}
                disabled={
                  blocked ||
                  !myTurn ||
                  g.phase !== "main" ||
                  !movableShips(g, g.self, g.turn).length
                }
                onClick={() => {
                  setChoice(null);
                  setBuild("move-ship");
                  setMoveFrom(null);
                  setMoveTo(null);
                  revealTarget(".game-board-viewport");
                }}
              >
                <Sailboat size={21} />
                <span>{t("isle.ui.edge.moveShip")}</span>
                <small>
                  {g.sea.movedTurn === g.turn ? t("isle.ui.move.done") : t("isle.ui.move.limit")}
                </small>
              </button>
            )}
            <button
              className={`trade-button${emphasis("bank")}${emphasis("offer")}`}
              disabled={blocked || g.phase !== "main" || (extra && !myTurn)}
              title={extra ? t("isle.ui.trade.extraOnly") : undefined}
              onClick={() => setDialog("trade")}
            >
              <ArrowRightLeft size={20} />
              <span>{t("isle.ui.trade")}</span>
            </button>
          </div>
        </section>
      </section>
      <aside className="table-sidebar">
        <div className="sidebar-title">
          <span>{t("isle.ui.players")}</span>
          <button
            aria-label={t("isle.ui.invite.copy")}
            className="icon-button"
            onClick={() => (guide ? toast(t("isle.ui.tutorialInvite")) : copyInvite(g.code, lang))}
          >
            <Copy size={16} />
          </button>
        </div>
        <div className="player-list">
          {g.players.map((p, i) => (
            <div
              data-player-target={i}
              className={`player-card ${harvestFor(i) ? "player-harvest" : ""} ${g.current === i ? "active" : ""} ${i === g.self ? "self" : ""}`}
              key={p.id}
              style={{ "--player-color": PLAYERS[p.color] } as React.CSSProperties}
            >
              <div className="player-main">
                <span className="avatar small">{p.name[0]}</span>
                <strong>
                  {p.name}
                  {i === g.self && p.name !== "你" && p.name !== t("isle.ui.you") && (
                    <small>{t("isle.ui.you")}</small>
                  )}
                  {p.bot && <BotTag level={p.bot} />}
                </strong>
                <span className="player-score">
                  <Star size={13} />
                  {p.points}
                </span>
              </div>
              <div className="player-meta">
                {harvestFor(i) > 0 && <b className="player-harvest-badge">+{harvestFor(i)}</b>}
                <span title={t("isle.ui.meta.resourcesTitle")}>
                  {t("isle.ui.meta.resources", { count: p.handCount })}
                </span>
                <span title={t("isle.ui.meta.cardsTitle")}>
                  {t("isle.ui.meta.cards", { count: p.devCount })}
                </span>
                <span title={t("isle.ui.meta.knights")}>
                  <Shield size={12} />
                  {p.knights}
                </span>
                <span title={t("isle.ui.meta.road")}>
                  <Route size={12} />
                  {p.roadLength}
                </span>
                <DuoTokens g={g} seat={i} />
              </div>
            </div>
          ))}
        </div>
        <DuoLegend g={g} />
        <div className="awards">
          {!["cloth", "pirates"].includes(g.sea?.scenario ?? "") && (
            <div>
              <Route size={18} />
              <span>
                {g.sea ? t("isle.ui.award.longestRoute") : t("isle.ui.award.longestRoad")}
                <small>
                  {g.longest === null ? t("isle.ui.award.roadUnclaimed") : ownerName(g.longest)}
                </small>
              </span>
              <b>+2</b>
            </div>
          )}
          {g.sea?.scenario !== "pirates" && (
            <div>
              <Shield size={18} />
              <span>
                {t("isle.ui.award.army")}
                <small>
                  {g.army === null ? t("isle.ui.award.armyUnclaimed") : g.players[g.army].name}
                </small>
              </span>
              <b>+2</b>
            </div>
          )}
        </div>
        <TableOffers g={g} busy={blocked} send={send} guide={guide?.action} />
        <details className="bank-stock">
          <summary>{t("isle.ui.bank.summary", { count: g.deckCount })}</summary>
          <div>
            {RESOURCES.map((r) => (
              <span key={r} style={{ color: COLOR[r] }}>
                <ResourceIcon type={r} size={15} />
                {g.bank[r]}
              </span>
            ))}
          </div>
        </details>
        <div className="journal">
          <h3>{t("isle.ui.journal")}</h3>
          <div className="journal-entries">
            {g.log
              .slice(-12)
              .reverse()
              .map((l, i) => (
                <p key={l.id} className={i === 0 ? "latest" : ""}>
                  {log(l)}
                </p>
              ))}
          </div>
        </div>
        <div className="chat-panel">
          <h3>{t("isle.ui.chat.title")}</h3>
          <div className="chat-messages">
            {g.chat.slice(-15).map((c, i) => (
              <p key={`${c.time}-${i}`}>
                <strong style={{ color: PLAYERS[c.color] }}>{c.name}</strong> {c.text}
              </p>
            ))}
            {!g.chat.length && <p className="muted">{t("isle.ui.chat.empty")}</p>}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (chat.trim()) send({ type: "chat", text: chat }).then((ok) => ok && setChat(""));
            }}
          >
            <input
              aria-label={t("isle.ui.chat.label")}
              placeholder={t("isle.ui.chat.placeholder")}
              maxLength={200}
              value={chat}
              onChange={(e) => setChat(e.target.value)}
            />
            <button aria-label={t("isle.ui.chat.send")} disabled={blocked || !chat.trim()}>
              <Send size={17} />
            </button>
          </form>
        </div>
      </aside>
      <Modal
        open={dialog === "trade"}
        onClose={() => setDialog("")}
        title={t("isle.ui.dialog.trade")}
        description={guide?.instruction || t("isle.ui.dialog.tradeText")}
        wide
        className={guide ? "guide-dialog" : ""}
      >
        <TradePanel
          g={g}
          send={send}
          busy={blocked}
          onClose={() => setDialog("")}
          guide={guide?.action}
        />
      </Modal>
      <Modal
        open={dialog === "dev"}
        onClose={() => setDialog("")}
        title={t("isle.ui.dialog.dev")}
        description={guide?.instruction || t("isle.ui.dialog.devText")}
        wide
        className={`cards-dialog ${guide?.action?.type === "play-dev" ? "guide-dialog" : ""}`}
      >
        <DevPanel g={g} send={send} busy={blocked} onClose={() => setDialog("")} />
      </Modal>
      <Modal
        open={!presentingDice && g.phase === "discard" && !!g.pendingDiscards[g.self]}
        onClose={() => {}}
        title={t("isle.ui.dialog.discard")}
        description={guide?.instruction || t("isle.ui.dialog.discardText")}
        wide
        locked
        className={guide ? "guide-dialog" : ""}
      >
        <TurnClock g={g} />
        <DiscardPanel
          key={`${g.turn}-${g.pendingDiscards[g.self]}`}
          g={g}
          send={send}
          busy={blocked}
        />
      </Modal>
      <Modal
        open={!presenting && g.phase === "forced-return" && myTurn}
        onClose={() => {}}
        title={t("isle.ui.duo.return.title")}
        description={t("isle.ui.duo.return.text")}
        wide
        locked
      >
        <TurnClock g={g} />
        <ForcedReturnPanel key={`${g.turn}-${g.revision}`} g={g} send={send} busy={blocked} />
      </Modal>
      <Modal
        open={intro && !!g.duo && !finished}
        onClose={closeIntro}
        title={t("isle.ui.duo.intro.title")}
        description={t("isle.ui.duo.intro.text")}
      >
        <DuoIntro
          onClose={closeIntro}
          onManual={
            onManual &&
            (() => {
              closeIntro();
              onManual();
            })
          }
        />
      </Modal>
      <Modal
        open={!presenting && g.phase === "gold-choice" && goldPlayer(g) === g.self}
        onClose={() => {}}
        title={
          advanced(g)?.pendingRoll !== undefined
            ? t("isle.ui.dialog.pirateReward")
            : t("isle.ui.dialog.gold")
        }
        description={guide?.instruction || t("isle.ui.dialog.goldText")}
        wide
        locked
        className={guide ? "guide-dialog" : ""}
      >
        <TurnClock g={g} />
        <GoldChoice
          key={`${g.turn}-${g.sea?.pendingGold[g.self]}-${g.sea?.goldResume}`}
          g={g}
          send={send}
          busy={blocked}
          guided={!!guide}
        />
      </Modal>
      <Modal
        open={revealed !== null}
        onClose={() => setRevealed(null)}
        title={t("isle.ui.dialog.drawn")}
        description={t("isle.ui.dialog.drawnText")}
        className="drawn-card-dialog"
      >
        {revealed && (
          <div className="drawn-card-reveal">
            <DevelopmentCard
              pirate={g.sea?.scenario === "pirates"}
              kind={revealed}
              status={revealed === "vp" ? t("isle.ui.drawn.vp") : t("isle.ui.drawn.action")}
            />
            <button
              className="primary"
              onClick={() => {
                setRevealed(null);
                setDialog("dev");
              }}
            >
              {t("isle.ui.drawn.view")}
              <BookOpen size={18} />
            </button>
          </div>
        )}
      </Modal>
      {motion.stage === "harvest" && motion.roll && (
        <ResourceFlights
          key={`${motion.roll.id}-${motion.batchIndex}`}
          harvest={motion.harvest}
          root={tableRef}
          g={g}
        />
      )}
      {finished && (
        <GameResult g={g} busy={blocked} send={send} onHome={onHome} tutorial={!!guide} />
      )}
    </div>
  );
}

function PairedTurn({ g }: { g: GameView }) {
  const { t } = useIsleText();
  if (!g.paired || g.phase.startsWith("setup") || g.phase === "finished") return null;
  const { primary, stage } = g.paired,
    second = (primary + 3) % g.players.length,
    next = (primary + 1) % g.players.length;
  return (
    <section className="paired-turn" aria-label={t("isle.ui.paired.aria")}>
      <div className="paired-turn-roles">
        {[
          {
            who: primary,
            role: 1,
            label: t("isle.ui.paired.main"),
            note: t("isle.ui.paired.mainNote"),
          },
          {
            who: second,
            role: 2,
            label: t("isle.ui.paired.extra"),
            note: t("isle.ui.paired.extraNote"),
          },
        ].map(({ who, role, label, note }) => (
          <div
            className={stage === role ? "current" : ""}
            key={role}
            style={{ "--player-color": PLAYERS[g.players[who].color] } as React.CSSProperties}
          >
            <b>{role === 1 ? "Ⅰ" : "Ⅱ"}</b>
            <span>
              <strong>
                {who === g.self ? t("isle.ui.you") : g.players[who].name} · {label}
              </strong>
              <small>{note}</small>
            </span>
            {stage === role && <i>{t("isle.ui.paired.active")}</i>}
          </div>
        ))}
      </div>
      <p>{t("isle.ui.paired.note", { name: g.players[next].name })}</p>
    </section>
  );
}
