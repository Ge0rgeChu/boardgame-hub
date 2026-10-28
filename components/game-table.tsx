"use client";
import { AdvancedPanel } from "./seafarers-advanced";
import {
  advanced,
  legalPortEdges,
  legalRobberTiles,
  canMovePirate,
} from "@/lib/seafarers-advanced";
import { SeaStatus, GoldChoice } from "./seafarers";
import {
  seaTarget,
  seaGoal,
  legalShips,
  movableShips,
  shipDestinations,
  goldPlayer,
  land,
} from "@/lib/seafarers";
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
  type BuildChoice,
} from "./table-upgrades";
import { waitingText } from "@/lib/table-insights";
import { LobbyClock, TurnClock, useLobbyClock } from "./turn-clock";
import DevelopmentCard from "./development-card";
import { missingCost } from "./cost-display";
import type { DevKind } from "@/lib/game";
import {
  ArrowRight,
  ArrowRightLeft,
  BookOpen,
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
import { RESOURCES, LABEL, COLOR, PLAYERS } from "@/lib/board";
import {
  legalSettlements,
  legalRoads,
  legalCities,
  canAfford,
  COST,
  pieceCount,
  type Action,
  type GameView,
} from "@/lib/game";
import BoardViewport from "./board-viewport";
import Board, { ResourceIcon } from "./board";
import { Modal, TradePanel, DevPanel, DiscardPanel, Cost, ResourceChips } from "./game-panels";
const phaseLabel: Record<string, string> = {
  "setup-port": "轮流放港口",
  "place-port": "迁移港口",
  "roll-resolution": "结算海盗奖励",
  "gold-choice": "选择奖励资源",
  "setup-settlement": "放置村庄",
  "setup-road": "放置道路",
  roll: "掷骰生产",
  main: "交易与建造",
  discard: "等待弃牌",
  robber: "移动强盗",
  steal: "选择一位对手",
  "free-roads": "免费修路",
  finished: "对局结束",
};
export { Dice } from "./table-motion";
export async function copyInvite(code: string) {
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("room", code);
  try {
    await navigator.clipboard.writeText(url.href);
    toast.success("邀请链接已复制，发给朋友即可。");
  } catch {
    toast.error("无法自动复制，请复制地址栏里的链接。");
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
    clock = useLobbyClock(g, send, busy);
  return (
    <section className="room-lobby">
      <div className="lobby-panel">
        <button className="text-button back-button" onClick={onHome}>
          <ChevronLeft size={16} />
          返回首页
        </button>
        <h1>等待开局</h1>
        <div className="invite-card">
          <span>房间码</span>
          <button onClick={() => copyInvite(g.code)} aria-label="复制邀请链接">
            {g.code.slice(0, 4)} {g.code.slice(4)}
            <Copy size={18} />
          </button>
          <p>发链接或房间码，邀请朋友入座。</p>
        </div>
        {g.previousResult && (
          <details className="isle-previous-result">
            <summary>查看上一局得分 · {g.previousResult.turns} 回合</summary>
            <ScoreCards rows={g.previousResult.players} />
          </details>
        )}
        <p className="lobby-mode-label">
          {g.capacity > 4 ? "5–6 人 · 配对回合" : g.sea ? "3–4 人 · 航海家" : "3–4 人基础版"}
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
                        {p.name} {i === g.self && p.name !== "你" && <small>你</small>}
                      </strong>
                      <span>{p.id === g.host ? "房主" : p.ready ? "已准备" : "尚未准备"}</span>
                    </div>
                    {p.id === g.host ? (
                      <Crown size={18} className="gold" />
                    ) : p.ready ? (
                      <Check size={18} className="ready-icon" />
                    ) : null}
                    {host && p.id !== g.host && (
                      <button
                        className="icon-button"
                        aria-label={`移除 ${p.name}`}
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
                      <strong>等待加入</strong>
                      <span>分享邀请链接</span>
                    </div>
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
              g.players.length < (g.capacity > 4 ? 5 : 3) ||
              !g.players.every((p) => p.id === g.host || p.ready)
            }
            onClick={() => send({ type: "start" })}
          >
            开始游戏 · {g.players.length} 位玩家
            <ArrowRight size={20} />
          </button>
        ) : (
          <button
            className="primary"
            disabled={busy}
            onClick={() => send({ type: "ready", ready: !g.players[g.self].ready })}
          >
            {g.players[g.self].ready ? "取消准备" : "我准备好了"}
            <Check size={20} />
          </button>
        )}
        <p className={"small-note" + (clock.pending ? " isle-clock-start-note" : "")}>
          {clock.pending
            ? "请等待计时设置保存，或撤销修改，再开始游戏。"
            : g.capacity > 4
              ? "5–6 人扩展 · 至少 5 人 · 配对玩家回合。"
              : "基础版需要 3–4 人。"}
          进入后系统决定先手；刷新页面可回到原座位。
        </p>
        <button
          className="text-button muted"
          disabled={busy}
          onClick={async () => {
            if (await send({ type: "leave" })) onHome();
          }}
        >
          离开这个房间
        </button>
      </div>
      <div className="lobby-island">
        <div className="board-kicker">
          <span>本局岛屿</span>
          <span>
            {g.sea ? "航海家场景地图" : "随机地形"} · {seaGoal(g)}
          </span>
        </div>
        <Board board={g.board} robber={g.robber} sea={g.sea} />
        <div className="lobby-rule-note">
          <BookOpen size={21} />
          <p>第一次玩可以先到首页完成「新手教学」。对局中也能随时打开玩法手册。</p>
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
}: {
  g: GameView;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
  onHome: () => void;
  onAudioState?: (g: GameView | null, blocked?: boolean) => void;
  guide?: { action?: Action; instruction: string };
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
  const mode = myTurn
    ? portPhase
      ? "place-port"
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
          : []
      : [];
  const edges = blocked
    ? []
    : mode === "place-port"
      ? legalPortEdges(g, g.phase === "setup-port" ? undefined : g.self)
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
  const instruction = rolling
    ? "骰子正在落定…"
    : motion.stage === "settled"
      ? "两颗骰子的点数已确定，即将结算。"
      : motion.stage === "harvest"
        ? motion.summary
        : finished
          ? `${g.players[g.winner!].name} 赢得了这局比赛！`
          : ["discard", "gold-choice"].includes(g.phase)
            ? waitingText(g)
            : !myTurn
              ? waitingText(g)
              : portPhase
                ? "选择高亮海岸边，确认放置港口。相邻港口之间需留一条边。"
                : g.phase === "setup-settlement"
                  ? "选择高亮交点，预览后确认建造。"
                  : g.phase === "setup-road"
                    ? g.sea
                      ? "可以放道路或船；选择高亮边，预览并确认。"
                      : "选择虚线道路，预览后确认连接村庄。"
                    : g.phase === "robber"
                      ? pirate
                        ? "选择已知海域放海盗，或选择外海。"
                        : "选择陆地放强盗，也可以切换为海盗。"
                      : g.phase === "steal"
                        ? g.sea?.scenario === "pirates"
                          ? "选择任意一位对手，随机拿走 1 张资源。"
                          : advanced(g)?.clothTheft
                            ? "选择对手，偷取一张资源或一匹布。"
                            : "选择一位相邻对手，随机拿走 1 张资源。"
                        : g.phase === "free-roads"
                          ? `免费${g.sea ? "道路／船" : "道路"}剩余 ${g.freeRoads} 个，点击高亮边。`
                          : g.phase === "roll"
                            ? "轮到你了，掷骰开始这个回合。"
                            : build
                              ? "选择高亮位置，查看预览和费用，再确认建造。"
                              : extra
                                ? "额外行动：可建造、银行兑换、买卡和使用旧卡；不能与朋友交易。"
                                : "可以交易、建造、购买发展卡，或结束回合。";
  useEffect(() => {
    setChoice(null);
    setBuild(null);
    setMoveFrom(null);
    setMoveTo(null);
    setPirate(false);
    setPortAt(null);
    setPortIndex(0);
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
                {finished ? "本局结束" : myTurn ? "你的回合" : `${current.name} 的回合`}
              </strong>
              <span>
                {g.phase.startsWith("setup")
                  ? `开局 · 第 ${g.setupStep < g.players.length ? 1 : g.setupStep < g.players.length * 2 ? 2 : 3} 轮`
                  : `第 ${g.paired ? Math.ceil(g.turn / 2) : g.turn} 回合${g.paired ? (extra ? " · 额外行动" : " · 主行动") : ""}`}{" "}
                · {phaseLabel[g.phase]}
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
                  previous={g.phase === "roll"}
                />
              </>
            ) : (
              <span className="dice-awaiting">
                <Dices size={22} />
                {extra ? "额外行动 · 不掷骰" : g.rolled ? "本次生产已完成" : "等待掷骰"}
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
                查看得分复盘
                <Star size={17} />
              </button>
            ) : myTurn && g.phase === "roll" ? (
              <button
                className={`primary compact${emphasis("roll")}`}
                disabled={blocked}
                onClick={rollDice}
              >
                <Dices size={18} />
                掷骰子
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
                {extra ? "结束额外行动" : "结束回合"}
                <ArrowRight size={17} />
              </button>
            ) : (
              <span className="phase-badge">{phaseLabel[g.phase]}</span>
            )}
          </div>
        </div>
        <SeaStatus g={g} />
        <PairedTurn g={g} />
        <TurnClock g={g} />
        {g.sea && myTurn && ["setup-road", "free-roads"].includes(g.phase) && (
          <div className="sea-action-choices" aria-label="选择道路或船">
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
              道路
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
              <Sailboat size={18} />船
            </button>
            <span>本次免费 · 选择棋子后在棋盘上落子</span>
          </div>
        )}
        {g.sea && myTurn && g.phase === "robber" && (
          <div className="sea-action-choices" aria-label="选择强盗或海盗">
            <button
              className={"secondary compact" + (!pirate ? " selected" : "") + emphasis("robber")}
              disabled={blocked}
              onClick={() => setPirate(false)}
            >
              移动强盗
            </button>
            <button
              className={"secondary compact" + (pirate ? " selected" : "") + emphasis("pirate")}
              disabled={blocked || !canMovePirate(g, g.self)}
              title={!canMovePirate(g, g.self) ? "本场景不使用海盗，或尚未建立村落贸易" : undefined}
              onClick={() => setPirate(true)}
            >
              <Skull size={18} />
              移动海盗
            </button>
            {pirate && g.sea.pirate !== -1 && (
              <button
                className="secondary compact"
                disabled={blocked}
                onClick={() => send({ type: "pirate", at: -1 })}
              >
                移到外海 · 不偷牌
              </button>
            )}
          </div>
        )}
        <div className="mobile-player-rail" aria-label="玩家收获栏">
          {g.players.map((p, i) => (
            <div
              key={p.id}
              data-player-target={i}
              style={{ "--player-color": PLAYERS[p.color] } as React.CSSProperties}
            >
              <span className="avatar small">{p.name[0]}</span>
              <span>{i === g.self ? "你" : p.name}</span>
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
                  key={motion.roll.id}
                  values={motion.roll.dice}
                  rolling={rolling}
                  name={g.players[motion.roll.player].name}
                  hasHarvest={motion.roll.harvest.length > 0}
                />
              )}
              {(motion.stage === "harvest" || motion.notice) && (
                <div
                  className="table-event-notice"
                  role="status"
                  key={motion.roll?.id || motion.notice}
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
                ? "放置港口"
                : mode === "ship"
                  ? "造船"
                  : mode === "move-ship"
                    ? moveFrom === null
                      ? "移动旧船"
                      : "船的新位置"
                    : "建造道路"
            }
            board={g.board}
            buildings={g.buildings}
            roads={g.roads}
            colors={colors}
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
          {build && <button onClick={() => setBuild(null)}>取消</button>}
        </div>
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
                    {g.players[i].name} · 偷 1 匹布
                  </button>
                ))}
            {g.victims.map((i) => (
              <button
                className={`secondary compact${guide?.action?.victim === i ? emphasis("steal") : ""}`}
                key={i}
                disabled={blocked}
                onClick={() => send({ type: "steal", victim: i })}
              >
                {g.players[i].name} · {g.players[i].handCount} 张
              </button>
            ))}
          </div>
        )}
        {portPhase && myTurn && (
          <section className="sea-port-placement" tabIndex={-1}>
            <strong>
              {g.phase === "setup-port" ? "开局：轮流放置港口" : "将取得的港口迁移到自己的海岸"}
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
                  {r === "any" ? "通用 3:1" : LABEL[r] + " 2:1"}
                </button>
              ))}
            </div>
            <p>{portAt === null ? "在棋盘上选择高亮边。" : `已选择海岸 ${portAt}，确认后放置。`}</p>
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
              确认放置港口
            </button>
          </section>
        )}
        <AdvancedPanel g={g} send={send} busy={blocked} guide={guide?.action} />
        {mode === "move-ship" && (
          <section className="sea-move-panel" tabIndex={-1}>
            <p>
              {moveFrom === null
                ? "选择一艘高亮的旧船。"
                : moveTo === null
                  ? "现在选择这艘船的新位置。"
                  : "确认将这艘船移到预览位置？本次移动不花资源。"}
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
                确认移船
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
              取消移动
            </button>
          </section>
        )}
        {candidate && (
          <div className="isle-action-preview" tabIndex={-1} aria-label="确认本次建造">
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
              你的资源 <small>{finished ? "对局结束 · 手牌已公开" : "仅你可见"}</small>
            </span>
            <span className="own-score">
              <Star size={15} />
              {me.points} / {seaTarget(g)} 分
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
                  <span>{LABEL[r]}</span>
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
              <span>发展卡</span>
            </button>
          </div>
          <div className="build-toolbar">
            {[
              ...(g.sea ? [["ship", "船", Sailboat]] : []),
              ["road", "道路", Route],
              ["settlement", "村庄", House],
              ["city", "城市", Castle],
              ["development", "发展卡", BookOpen],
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
              const missing = missingCost(k, me.hand!);
              const reason = !remaining
                ? "供应已用完"
                : missing
                  ? "还缺 " + missing
                  : !myTurn
                    ? "等待你的回合"
                    : g.phase !== "main"
                      ? "先完成当前步骤"
                      : !legal
                        ? "暂无合法位置"
                        : presenting
                          ? "等待本轮结算"
                          : blocked
                            ? "正在同步…"
                            : k === "development"
                              ? "可以购买"
                              : "可以建造";
              return (
                <button
                  key={k}
                  className={`build-button ${build === k ? "selected" : ""}${g.phase === "main" && build !== k ? emphasis(k) : ""}`}
                  disabled={!afford(k) || !remaining || !legal}
                  title={`${label} · ${reason} · 剩余 ${remaining}`}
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
                <span>移动旧船</span>
                <small>{g.sea.movedTurn === g.turn ? "本次已移动" : "每次行动 1 艘"}</small>
              </button>
            )}
            <button
              className={`trade-button${emphasis("bank")}${emphasis("offer")}`}
              disabled={blocked || g.phase !== "main" || (extra && !myTurn)}
              title={extra ? "额外行动仅允许当前玩家与银行或港口兑换" : undefined}
              onClick={() => setDialog("trade")}
            >
              <ArrowRightLeft size={20} />
              <span>交易</span>
            </button>
          </div>
        </section>
      </section>
      <aside className="table-sidebar">
        <div className="sidebar-title">
          <span>本局玩家</span>
          <button
            aria-label="复制邀请链接"
            className="icon-button"
            onClick={() =>
              guide
                ? toast("这是独立教学棋桌。回到首页创建房间，即可邀请朋友。")
                : copyInvite(g.code)
            }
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
                  {i === g.self && p.name !== "你" && <small>你</small>}
                </strong>
                <span className="player-score">
                  <Star size={13} />
                  {p.points}
                </span>
              </div>
              <div className="player-meta">
                {harvestFor(i) > 0 && <b className="player-harvest-badge">+{harvestFor(i)}</b>}
                <span title="资源总数">资源 {p.handCount}</span>
                <span title="发展卡总数">卡牌 {p.devCount}</span>
                <span title="已打出的骑士">
                  <Shield size={12} />
                  {p.knights}
                </span>
                <span title="最长连续道路">
                  <Route size={12} />
                  {p.roadLength}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="awards">
          {!["cloth", "pirates"].includes(g.sea?.scenario ?? "") && (
            <div>
              <Route size={18} />
              <span>
                {g.sea ? "最长路线" : "最长道路"}
                <small>{g.longest === null ? "5 段起 · 未认领" : g.players[g.longest].name}</small>
              </span>
              <b>+2</b>
            </div>
          )}
          {g.sea?.scenario !== "pirates" && (
            <div>
              <Shield size={18} />
              <span>
                最大骑士军队
                <small>{g.army === null ? "3 骑士起 · 未认领" : g.players[g.army].name}</small>
              </span>
              <b>+2</b>
            </div>
          )}
        </div>
        <TableOffers g={g} busy={blocked} send={send} guide={guide?.action} />
        <details className="bank-stock">
          <summary>银行资源 · 剩余发展卡 {g.deckCount}</summary>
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
          <h3>对局记录</h3>
          <div className="journal-entries">
            {g.log
              .slice(-12)
              .reverse()
              .map((l, i) => (
                <p key={l.id} className={i === 0 ? "latest" : ""}>
                  {l.text}
                </p>
              ))}
          </div>
        </div>
        <div className="chat-panel">
          <h3>桌边聊天</h3>
          <div className="chat-messages">
            {g.chat.slice(-15).map((c, i) => (
              <p key={`${c.time}-${i}`}>
                <strong style={{ color: PLAYERS[c.color] }}>{c.name}</strong> {c.text}
              </p>
            ))}
            {!g.chat.length && <p className="muted">商量交易，或者打个招呼。</p>}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (chat.trim()) send({ type: "chat", text: chat }).then((ok) => ok && setChat(""));
            }}
          >
            <input
              aria-label="聊天消息"
              placeholder="说点什么…"
              maxLength={200}
              value={chat}
              onChange={(e) => setChat(e.target.value)}
            />
            <button aria-label="发送消息" disabled={blocked || !chat.trim()}>
              <Send size={17} />
            </button>
          </form>
        </div>
      </aside>
      <Modal
        open={dialog === "trade"}
        onClose={() => setDialog("")}
        title="资源交易"
        description={guide?.instruction || "选择要付出和获得的资源，再确认数量。"}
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
        title="你的发展卡"
        description={guide?.instruction || "查看手中的发展卡及使用条件。"}
        wide
        className={`cards-dialog ${guide?.action?.type === "play-dev" ? "guide-dialog" : ""}`}
      >
        <DevPanel g={g} send={send} busy={blocked} onClose={() => setDialog("")} />
      </Modal>
      <Modal
        open={!presentingDice && g.phase === "discard" && !!g.pendingDiscards[g.self]}
        onClose={() => {}}
        title="掷出了 7 · 选择弃牌"
        description={guide?.instruction || "把一半资源归还银行，向下取整。"}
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
        open={!presenting && g.phase === "gold-choice" && goldPlayer(g) === g.self}
        onClose={() => {}}
        title={
          advanced(g)?.pendingRoll !== undefined ? "击退海盗 · 选择奖励" : "金矿产出 · 选择资源"
        }
        description={guide?.instruction || "选择你现在最需要的资源。"}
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
        title="获得发展卡"
        description="这张卡面只有你能看见。"
        className="drawn-card-dialog"
      >
        {revealed && (
          <div className="drawn-card-reveal">
            <DevelopmentCard
              pirate={g.sea?.scenario === "pirates"}
              kind={revealed}
              status={revealed === "vp" ? "已自动计入你的隐藏分" : "新购行动卡 · 下次你的回合可用"}
            />
            <button
              className="primary"
              onClick={() => {
                setRevealed(null);
                setDialog("dev");
              }}
            >
              查看手牌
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
  if (!g.paired || g.phase.startsWith("setup") || g.phase === "finished") return null;
  const { primary, stage } = g.paired,
    second = (primary + 3) % g.players.length,
    next = (primary + 1) % g.players.length;
  return (
    <section className="paired-turn" aria-label="配对回合顺序">
      <div className="paired-turn-roles">
        {[
          { who: primary, role: 1, label: "主行动", note: "掷骰 · 自由交易 · 建造" },
          { who: second, role: 2, label: "额外行动", note: "不掷骰 · 仅海运交易" },
        ].map(({ who, role, label, note }) => (
          <div
            className={stage === role ? "current" : ""}
            key={role}
            style={{ "--player-color": PLAYERS[g.players[who].color] } as React.CSSProperties}
          >
            <b>{role === 1 ? "Ⅰ" : "Ⅱ"}</b>
            <span>
              <strong>
                {who === g.self ? "你" : g.players[who].name} · {label}
              </strong>
              <small>{note}</small>
            </span>
            {stage === role && <i>进行中</i>}
          </div>
        ))}
      </div>
      <p>
        额外行动者是主玩家顺序往后数第 3 位 · 两人完成后，{g.players[next].name} 开始下一主回合。
      </p>
    </section>
  );
}
