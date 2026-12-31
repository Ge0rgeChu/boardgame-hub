"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowRightLeft,
  Coins,
  House,
  Hotel,
  LockKeyhole,
  ShieldAlert,
  Sparkles,
  Send,
  Trophy,
  BookOpen,
  Dices,
  Check,
  Clock,
  TrainFront,
  KeyRound,
  Wallet,
} from "lucide-react";
import {
  BadgePercent,
  Receipt,
  HousePlus,
  DoorClosed,
  UserRoundX,
  CopyCheck,
  ReceiptText,
  TicketPercent,
  Route,
  FileX2,
  Banknote,
  TrendingUp,
  Undo2,
  Replace,
  LandPlot,
  Landmark,
  HandCoins,
  Megaphone,
  Calculator,
  FilePenLine,
  CircleDollarSign,
  Building2,
  Ban,
  CopyMinus,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { SPACES, GROUPS, PLAYER_COLORS, money } from "@/lib/world/data";
import {
  stock,
  rent,
  mortgageCost,
  liquidValue,
  type View,
  type Action,
  type Event,
} from "@/lib/world/game";
import { mature, score, validateCard } from "@/lib/world/jail";
import { jailSpaceName } from "@/lib/world/jail-spaces";
import { jailCard, type JailCard } from "@/lib/world/jail-cards";
import { balancedEvent } from "@/lib/world/balanced-cards";
import { EventFace } from "./event-face";
import { eventMs } from "@/lib/world/motion";
import type { Game } from "@/lib/world/game";
import type { Guide } from "./table";
import WorldBoard, { SpaceIcon, TokenIcon } from "./board";
import WorldBoardViewport from "./board-viewport";
import { Modal } from "../isle/game-panels";
import { CountdownSeconds } from "../countdown-seconds";
import { useErrorText, useT } from "@/lib/i18n/react";
import type { Bundle } from "@/lib/i18n/core";
import { world, dieFaces } from "@/lib/world/messages";
import { worldUi, type WorldUiKey } from "@/lib/world/ui";
import { useWorldText } from "@/lib/world/view-text";
type T = (key: WorldUiKey, params?: Record<string, string | number>) => string;
type W = ReturnType<typeof useWorldText>;
const ERRORS: readonly Bundle[] = [world, worldUi];
type Props = {
  g: View;
  send: (a: Action) => Promise<boolean> | boolean;
  busy: boolean;
  guide?: Guide;
};
// A stable, meaningful symbol per effect, shared by hands, choices and the manual.
const CARD_SYMBOLS: Record<string, LucideIcon> = {
  bait: ArrowRightLeft,
  fraud: BadgePercent,
  bribe: Receipt,
  arrest: ShieldAlert,
  zoning: HousePlus,
  evict: DoorClosed,
  framed: UserRoundX,
  insider: CopyCheck,
  loan: ReceiptText,
  launder: TicketPercent,
  lam: Route,
  petty: FileX2,
  pocket: Banknote,
  hike: TrendingUp,
  snitch: LockKeyhole,
  stick: Undo2,
  swindle: Replace,
  train: TrainFront,
  trespass: LandPlot,
  auction: Landmark,
  blackmail: HandCoins,
  caper: Megaphone,
  cook: Calculator,
  forgery: FilePenLine,
  scam: CircleDollarSign,
  greasy: Building2,
  identity: Wallet,
  long: Hotel,
  obstruct: Ban,
  robbery: KeyRound,
  shoplift: CopyMinus,
};
export function CardArt({ card, size = 36 }: { card: JailCard; size?: number }) {
  const Icon = CARD_SYMBOLS[card.id.replace("b-", "")] ?? BookOpen;
  return <Icon size={size} strokeWidth={1.65} aria-hidden="true" />;
}
export function CardFace({ id, footer }: { id: string; footer?: React.ReactNode }) {
  const c = jailCard(id),
    t = useT(worldUi),
    w = useWorldText();
  return (
    <article className={`jail-card ${c.deck}`}>
      <header>
        <span>
          {c.timing === "free"
            ? t("world.ui.jail.keepCard")
            : c.deck === "normal"
              ? t("world.ui.jail.regularItem")
              : t("world.ui.jail.superItem")}
        </span>
        <small>{w.card(`world.timing.${c.timing}`)}</small>
      </header>
      <div className="jail-card-art">
        <CardArt card={c} />
      </div>
      <h3>{w.cardTitle(id)}</h3>
      <p>{w.cardBody(id)}</p>
      {footer && <footer>{footer}</footer>}
    </article>
  );
}

export default function JailTable({ g, send, busy, guide }: Props) {
  const t = useT(worldUi),
    w = useWorldText();
  const x = g.j!,
    v2 = x.version === 2,
    lastEvent = v2 && g.lastCard ? balancedEvent(g.lastCard) : undefined,
    me = g.players[g.self],
    mine = g.current === g.self,
    current = g.players[g.current];
  const [selected, setSelected] = useState(me.position),
    [card, setCard] = useState<string | null>(null),
    [trade, setTrade] = useState(false),
    [chat, setChat] = useState(""),
    [chatPending, setChatPending] = useState(false),
    [bid, setBid] = useState("10"),
    [discard, setDiscard] = useState<string[]>([]);
  const [positions, setPositions] = useState(g.players.map((p) => p.position)),
    [moving, setMoving] = useState<number | null>(null),
    [rolling, setRolling] = useState(false),
    [presenting, setPresenting] = useState(false),
    [noticeEvent, setNoticeEvent] = useState<Event | null>(null),
    [shownDice, setShownDice] = useState(g.dice),
    [cashEvent, setCashEvent] = useState<Event | null>(null);
  const seen = useRef(g.eventSeq),
    latest = useRef(g),
    timeline = useRef(0),
    timers = useRef<ReturnType<typeof setTimeout>[]>([]),
    completion = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    mapRef = useRef<HTMLElement>(null),
    deedRef = useRef<HTMLElement>(null);
  latest.current = g;
  useEffect(() => {
    const fresh = g.events.filter((e) => e.id > seen.current);
    seen.current = g.eventSeq;
    if (!fresh.length) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let at = Math.max(0, timeline.current - Date.now());
    setPresenting(true);
    clearTimeout(completion.current);
    for (const e of fresh) {
      timers.current.push(
        setTimeout(() => {
          setNoticeEvent(e);
          setCashEvent(e.type === "money" ? e : null);
          setRolling(e.type === "roll" && !reduced);
          setMoving(e.type === "move" || e.type === "jail" ? e.player : null);
          if (e.dice) setShownDice(e.dice);
          if (e.type === "roll" && !reduced)
            timers.current.push(setTimeout(() => setRolling(false), 1400));
          if (e.type === "move") {
            const path = reduced ? [e.to!] : (e.path ?? [e.to!]);
            path.forEach((pos, i) =>
              timers.current.push(
                setTimeout(
                  () => setPositions((v) => v.map((value, p) => (p === e.player ? pos : value))),
                  i * (reduced ? 0 : 140),
                ),
              ),
            );
            setSelected(e.to!);
          }
          if (e.type === "jail")
            setPositions((v) => v.map((value, p) => (p === e.player ? e.to! : value)));
        }, at),
      );
      at += eventMs(e, reduced);
    }
    timeline.current = Date.now() + at;
    completion.current = setTimeout(() => {
      setPresenting(false);
      setRolling(false);
      setMoving(null);
      setCashEvent(null);
      setPositions(latest.current.players.map((p) => p.position));
      timers.current = [];
    }, at);
  }, [g.eventSeq]);
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      clearTimeout(completion.current);
    },
    [],
  );
  useEffect(() => {
    if (g.auction) setBid(String(g.auction.bid + 10));
  }, [g.auction?.bid, g.auction?.tile]);
  useEffect(() => {
    if (card && !me.cards.includes(card)) setCard(null);
    setDiscard((v) => v.filter((c) => me.cards.includes(c)));
  }, [me.cards.join("|")]);
  const blocked = busy || !!guide?.waiting,
    animationBlocked = blocked || presenting,
    s = SPACES[selected],
    d = g.deeds[selected],
    own = d?.owner === g.self,
    bank = stock(g),
    prison = x.prison[g.self],
    prompt = x.prompt,
    top = x.stack.at(-1),
    allowedManage = ["roll", "manage", "buy", "card", "debt"].includes(g.phase),
    target = guide?.action,
    notice = noticeEvent
      ? w.stored(noticeEvent.text, noticeEvent.k ? { k: noticeEvent.k, p: noticeEvent.p } : null)
      : "",
    list = (names: string[]) => names.join(w.lang === "zh" ? "、" : ", ");
  const emphasize = (a: Action) =>
    target?.type === a.type &&
    (!target.tile || target.tile === a.tile) &&
    (!target.choice || target.choice === a.choice)
      ? " guide-emphasis"
      : "";
  function button(label: string, a: Action, disabled = false, secondary = false) {
    return (
      <button
        className={`${secondary ? "secondary" : "primary"} compact${emphasize(a)}`}
        disabled={blocked || disabled}
        onClick={() => void send(a)}
      >
        {label}
        <ArrowRight size={15} />
      </button>
    );
  }
  function reveal(panel: HTMLElement | null) {
    panel?.focus({ preventScroll: true });
    panel?.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }
  function select(id: number) {
    setSelected(id);
    if (matchMedia("(max-width:820px)").matches)
      requestAnimationFrame(() => reveal(deedRef.current));
  }
  async function sendChat() {
    const draft = chat;
    if (chatPending || !draft.trim()) return;
    setChatPending(true);
    try {
      if (await send({ type: "chat", text: draft })) setChat((v) => (v === draft ? "" : v));
    } finally {
      setChatPending(false);
    }
  }
  const responseCards =
    g.phase === "response"
      ? me.cards.filter((card) =>
          g.players.some((_, to) => {
            try {
              validateCard(g as unknown as Game, g.self, { type: "play", card, to });
              return true;
            } catch {
              return false;
            }
          }),
        )
      : [];
  const canManageAssets = allowedManage && (g.phase !== "debt" || g.debts[0]?.from === g.self);
  function buildReason(tile: number) {
    const deed = g.deeds[tile],
      space = SPACES[tile];
    return !mine || g.phase !== "manage" || x.build?.tile !== tile
      ? t("world.ui.jail.build.landFirst")
      : deed.mortgaged
        ? t("world.ui.jail.build.redeemFirst")
        : deed.level === 5
          ? t("world.ui.jail.build.maxed")
          : (deed.level === 4 ? bank.hotels < 1 : bank.houses < 1)
            ? t("world.ui.jail.build.noStock")
            : me.cash < GROUPS[space.group!].cost
              ? t("world.ui.jail.build.noCash")
              : "";
  }
  const phase = {
    lobby: t("world.ui.jphase.lobby"),
    roll: t("world.ui.jphase.roll"),
    manage: t("world.ui.jphase.manage"),
    buy: t("world.ui.phase.buy"),
    card: v2 ? t("world.ui.jphase.cardDraw") : t("world.ui.jphase.cardRoll"),
    auction: t("world.ui.jphase.auction"),
    debt: t("world.ui.jphase.debt"),
    mortgage: t("world.ui.jphase.mortgage"),
    finished: t("world.ui.jphase.finished"),
    response: t("world.ui.jphase.response"),
    choice: t("world.ui.jphase.choice"),
    discard: t("world.ui.phase.discard"),
  }[g.phase];
  const promptText = top
    ? t("world.ui.jail.prompt.played", {
        name: g.players[top.actor].name,
        card: w.cardTitle(top.card),
      })
    : prompt?.kind === "rent"
      ? t("world.ui.jail.prompt.rent", {
          payer: g.players[prompt.reversed ? prompt.owner : prompt.player].name,
          owner: g.players[prompt.reversed ? prompt.player : prompt.owner].name,
          amount: prompt.cancelled ? 0 : prompt.amount,
        })
      : prompt?.kind === "jail"
        ? t(
            prompt.prison === "super"
              ? "world.ui.jail.prompt.superJail"
              : "world.ui.jail.prompt.regularJail",
            { name: g.players[prompt.player].name },
          )
        : prompt?.kind === "purchase"
          ? t("world.ui.jail.prompt.purchase", {
              name: g.players[prompt.player].name,
              space: w.space(prompt.tile),
            })
          : prompt?.kind === "release"
            ? t("world.ui.jail.prompt.release", { name: g.players[prompt.player].name })
            : t("world.ui.jail.prompt.waiting");
  return (
    <div className="world-table jail-table">
      <div className="world-turnbar">
        <div
          className="world-turn-person"
          style={{ "--piece": PLAYER_COLORS[current.color] } as React.CSSProperties}
        >
          <TokenIcon token={current.token} />
          <div>
            <strong>
              {g.phase === "finished"
                ? t("world.ui.table.gameOver")
                : mine
                  ? t("world.ui.table.yourTurn")
                  : t("world.ui.table.whoseTurn", { name: current.name })}
            </strong>
            <small>{t("world.ui.jail.roundLine", { round: x.round, phase })}</small>
          </div>
        </div>
        <div className="jail-edition">
          <ShieldAlert size={15} />
          {v2 ? t("world.ui.jail.editionV2") : t("world.ui.jail.editionV1")}
        </div>
        <div className="world-bank-stock">
          <House size={15} />
          {bank.houses}
          <Hotel size={15} />
          {bank.hotels}
          <small>{t("world.ui.table.bankStock")}</small>
        </div>
      </div>
      {x.finalRound !== null && g.phase !== "finished" && (
        <div className="jail-final-round">
          <Clock size={15} />
          {t("world.ui.jail.finalRound", { final: x.finalRound, round: x.round })}
        </div>
      )}
      <div className="world-player-strip">
        {g.players.map((p, i) => (
          <div
            key={p.id}
            className={`world-player ${g.current === i ? "active" : ""} ${p.out ? "out" : ""}`}
            style={{ "--piece": PLAYER_COLORS[p.color] } as React.CSSProperties}
          >
            <TokenIcon token={p.token} />
            <div>
              <strong>
                {p.name}
                {i === g.self && p.name !== t("world.ui.table.you") && (
                  <small>{t("world.ui.table.you")}</small>
                )}
              </strong>
              <span>{p.out ? t("world.ui.table.bankrupt") : `$ ${money(p.cash)}`}</span>
              <small>
                {x.prison[i]
                  ? t("world.ui.jail.strip.prison", {
                      prison: t(
                        x.prison[i].kind === "super"
                          ? "world.ui.jail.superJail"
                          : "world.ui.jail.regularJail",
                      ),
                      what: t(v2 ? "world.ui.jail.strip.tries" : "world.ui.jail.strip.stays"),
                      stays: x.prison[i].stays,
                      max: v2 ? 3 : 2,
                    })
                  : t("world.ui.jail.strip.hand", { count: x.handCounts[i] ?? p.cards.length })}
              </small>
            </div>
            {x.prison[i] && <LockKeyhole size={17} />}
            <span
              className={`world-cash-change ${cashEvent?.from === i ? "debit" : ""}`}
              key={cashEvent?.id ?? "idle"}
            >
              {cashEvent && (cashEvent.from === i || cashEvent.to === i)
                ? `${cashEvent.from === i ? "−" : "+"}${money(cashEvent.amount!)}`
                : ""}
            </span>
          </div>
        ))}
      </div>
      <div className="world-play-grid">
        <section
          ref={mapRef}
          tabIndex={-1}
          aria-label={t("world.ui.table.mapArea")}
          className="world-map-area"
        >
          <WorldBoardViewport position={positions[g.self] ?? me.position} moving={moving}>
            <WorldBoard
              g={g}
              selected={selected}
              onSelect={select}
              positions={positions}
              moving={moving}
              dice={shownDice}
              rolling={rolling}
              onDraw={() => void send({ type: v2 ? "draw" : "event-roll" })}
              drawReady={mine && g.phase === "card" && !animationBlocked}
              guideDraw={target?.type === (v2 ? "draw" : "event-roll")}
            />
          </WorldBoardViewport>
          <div className="world-notice" role="status">
            {cashEvent && (
              <div className="world-payment">
                <span>
                  {cashEvent.from === undefined
                    ? t("world.ui.table.bank")
                    : g.players[cashEvent.from].name}
                </span>
                <Coins size={16} />
                <strong>{cashEvent.amount}</strong>
                <ArrowRight size={15} />
                <span>
                  {cashEvent.to === undefined
                    ? t("world.ui.table.bank")
                    : g.players[cashEvent.to].name}
                </span>
              </div>
            )}
            <span>{notice || t("world.ui.jail.tapDeed")}</span>
          </div>
          {x.eventDie && (
            <div className="jail-event-die" key={`${g.turn}-${x.eventDie.kind}-${x.eventDie.face}`}>
              <Dices />
              <div>
                <small>
                  {t("world.ui.jail.dieFace", {
                    die: w.card(
                      x.eventDie.kind === "escape"
                        ? "world.jailSpace.escape"
                        : "world.jailSpace.heist",
                    ),
                    face: x.eventDie.face,
                  })}
                </small>
                <strong>
                  {w.stored(x.eventDie.label, {
                    k: dieFaces(x.eventDie.kind === "escape")[x.eventDie.face - 1],
                  })}
                </strong>
              </div>
            </div>
          )}
        </section>
        <aside className="world-sidebar">
          <section className="world-action-panel">
            <div className="world-panel-label">
              <span>{t("world.ui.jail.currentAction")}</span>
              <small>{phase}</small>
            </div>
            {g.phase === "finished" ? (
              <div className="world-win">
                <Trophy size={36} />
                <h2>
                  {t("world.ui.jail.winners", {
                    names: list(x.winners.map((i) => g.players[i].name)),
                  })}
                </h2>
                <p>{x.finishReason && w.stored(x.finishReason, x.finishRef)}</p>
                {g.host === me.id && button(t("world.ui.jail.rematch"), { type: "rematch" })}
              </div>
            ) : g.phase === "response" ? (
              <div className="jail-response">
                <ShieldAlert size={25} />
                <h3>{promptText}</h3>
                {top && (
                  <div className="jail-declared-card">
                    <CardArt card={jailCard(top.card)} size={28} />
                    <p>{w.cardBody(top.card)}</p>
                    {declaredTargets(g, top.action, w, t) && (
                      <strong>
                        {t("world.ui.jail.targets", {
                          targets: declaredTargets(g, top.action, w, t),
                        })}
                      </strong>
                    )}
                  </div>
                )}
                <p>
                  {t("world.ui.jail.respondHelp")}
                  {!guide && (
                    <>
                      {t("world.ui.jail.countBefore")}
                      <CountdownSeconds key={x.deadline} deadline={x.deadline} />{" "}
                      {t("world.ui.jail.countAfter")}
                    </>
                  )}
                </p>
                {top && (
                  <div className="jail-stack">
                    {x.stack.map((f, i) => (
                      <span key={f.card}>
                        {i + 1}. {g.players[f.actor].name} · {w.cardTitle(f.card)}
                      </span>
                    ))}
                    <small>{t("world.ui.jail.lastFirst")}</small>
                  </div>
                )}
                <div className="jail-quick-response">
                  {responseCards.map((id) => (
                    <button
                      key={id}
                      className={`secondary compact ${target?.card === id ? "guide-emphasis" : ""}`}
                      disabled={blocked}
                      onClick={() => setCard(id)}
                    >
                      <CardArt card={jailCard(id)} size={18} />
                      {w.cardTitle(id)}
                    </button>
                  ))}
                </div>
                {button(
                  x.passed.includes(g.self)
                    ? t("world.ui.jail.confirmed")
                    : t("world.ui.jail.passResolve"),
                  { type: "respond-pass" },
                  x.passed.includes(g.self),
                  true,
                )}
                <small>
                  {t("world.ui.jail.unconfirmed")}
                  {list(g.players.filter((_, i) => !x.passed.includes(i)).map((p) => p.name)) ||
                    t("world.ui.trade.nothing")}
                </small>
              </div>
            ) : g.phase === "choice" && prompt ? (
              <>
                <h3>{t("world.ui.jail.mustChoose", { name: g.players[prompt.player].name })}</h3>
                {prompt.kind === "itinerary" ? (
                  <>
                    <p>{t("world.ui.jail.itinerary")}</p>
                    {prompt.player === g.self && (
                      <>
                        {button(t("world.ui.jail.take25"), { type: "choose", choice: "cash" })}
                        {[1, 2, 3].map((n) => (
                          <div key={n}>
                            {button(
                              t("world.ui.jail.moveN", {
                                count: n,
                                space: jailSpaceName((me.position + n) % 40, 2, w.lang),
                              }),
                              { type: "choose", choice: String(n) },
                              false,
                              true,
                            )}
                          </div>
                        ))}
                      </>
                    )}
                  </>
                ) : prompt.kind === "caper" ? (
                  <>
                    <p>{t("world.ui.jail.caper", { name: g.players[prompt.sender].name })}</p>
                    {prompt.player === g.self && (
                      <>
                        {button(
                          t("world.ui.jail.pay100"),
                          { type: "choose", choice: "pay" },
                          me.cash < 100,
                        )}
                        {button(
                          t("world.ui.jail.goSuper"),
                          { type: "choose", choice: "jail" },
                          false,
                          true,
                        )}
                      </>
                    )}
                  </>
                ) : prompt.kind === "mortgage" ? (
                  <>
                    <p>{t("world.ui.jail.receive", { space: w.space(prompt.tile) })}</p>
                    {prompt.player === g.self && (
                      <>
                        {button(
                          t("world.ui.deed.redeemFor", { cost: mortgageCost(prompt.tile) }),
                          { type: "choose", choice: "redeem" },
                          me.cash < mortgageCost(prompt.tile),
                        )}
                        {button(
                          t("world.ui.jail.keepInterest", {
                            cost: mortgageCost(prompt.tile, false),
                          }),
                          { type: "choose", choice: "keep" },
                          false,
                          true,
                        )}
                      </>
                    )}
                  </>
                ) : null}
              </>
            ) : g.phase === "discard" ? (
              <>
                <h3>{t("world.ui.jail.keepSix")}</h3>
                <p>
                  {mine
                    ? t("world.ui.jail.pickDiscard", { count: me.cards.length - 6 })
                    : t("world.ui.jail.waitDiscard", { name: current.name })}
                </p>
                {mine &&
                  button(
                    t("world.ui.jail.discardN", { count: discard.length }),
                    { type: "discard", cards: discard },
                    discard.length !== me.cards.length - 6,
                  )}
              </>
            ) : g.phase === "debt" ? (
              <>
                <h3>{t("world.ui.table.mustRaise", { name: g.players[g.debts[0].from].name })}</h3>
                <div className="world-price">
                  <small>{w.stored(g.debts[0].reason, g.debts[0].reasonRef)}</small>
                  <strong>$ {g.debts[0].amount}</strong>
                  <span>
                    {t("world.ui.jail.payee", {
                      name:
                        g.debts[0].to === null
                          ? t("world.ui.table.bank")
                          : g.players[g.debts[0].to!].name,
                    })}
                  </span>
                </div>
                {g.debts[0].from === g.self && (
                  <>
                    <p>
                      {t("world.ui.jail.debtCash", {
                        cash: me.cash,
                        status:
                          me.cash >= g.debts[0].amount
                            ? t("world.ui.jail.enough")
                            : t("world.ui.jail.short", { amount: g.debts[0].amount - me.cash }),
                      })}
                    </p>
                    {button(
                      t("world.ui.table.payDebt"),
                      { type: "pay" },
                      me.cash < g.debts[0].amount,
                    )}
                    {liquidValue(g, g.self) < g.debts[0].amount &&
                      button(t("world.ui.jail.bankruptEnd"), { type: "bankrupt" }, false, true)}
                  </>
                )}
              </>
            ) : g.phase === "auction" && g.auction ? (
              <>
                <h3>{t("world.ui.table.auctionTitle", { name: w.space(g.auction.tile) })}</h3>
                <div className="world-price">
                  <small>{t("world.ui.table.topBid")}</small>
                  <strong>$ {g.auction.bid}</strong>
                  <span>
                    {g.auction.leader === null
                      ? t("world.ui.table.noBids")
                      : t("world.ui.table.leading", { name: g.players[g.auction.leader].name })}
                  </span>
                </div>
                {g.auction.passed.includes(g.self) ? (
                  <p>{t("world.ui.jail.youPassed")}</p>
                ) : g.auction.leader === g.self ? (
                  <p>{t("world.ui.jail.youLead")}</p>
                ) : (
                  <>
                    <label className="world-field">
                      {t("world.ui.table.yourBid")}
                      <input
                        aria-label={t("world.ui.table.bidAria")}
                        type="number"
                        min={g.auction.bid + 1}
                        max={me.cash}
                        value={bid}
                        onChange={(e) => setBid(e.target.value)}
                      />
                    </label>
                    {button(
                      t("world.ui.table.confirmBid"),
                      { type: "bid", bid: +bid },
                      !Number.isSafeInteger(+bid) || +bid <= g.auction.bid || +bid > me.cash,
                    )}
                    {button(t("world.ui.table.passAuction"), { type: "pass" }, false, true)}
                  </>
                )}
              </>
            ) : presenting ? (
              <>
                <h3>{rolling ? t("world.ui.board.rolling") : t("world.ui.jail.resolving")}</h3>
                <p>{notice}</p>
              </>
            ) : mine && g.phase === "roll" ? (
              prison ? (
                v2 ? (
                  <>
                    <div className="jail-prison-stamp">
                      <LockKeyhole size={30} />
                      <strong>{t("world.ui.jail.jail")}</strong>
                    </div>
                    <p>{t("world.ui.jail.v2tries", { stays: prison.stays })}</p>
                    {button(t("world.ui.jail.tryDoubles"), { type: "roll" })}
                    {button(t("world.ui.jail.bail50"), { type: "bail" }, false, true)}
                    {me.cards
                      .filter((id) => balancedEvent(id)?.effect === "free")
                      .map((id) => (
                        <div key={id}>
                          {button(
                            t("world.ui.table.useJailCard"),
                            { type: "jail-card", card: id },
                            false,
                            true,
                          )}
                        </div>
                      ))}
                  </>
                ) : (
                  <>
                    <div className="jail-prison-stamp">
                      <LockKeyhole size={30} />
                      <strong>
                        {prison.kind === "super"
                          ? t("world.ui.jail.superJail")
                          : t("world.ui.jail.regularJail")}
                      </strong>
                    </div>
                    <p>
                      {t("world.ui.jail.stayed", { stays: prison.stays })}
                      {prison.stays < 2
                        ? t("world.ui.jail.stayOrLeave")
                        : t("world.ui.jail.mustLeave")}
                    </p>
                    {prison.stays < 2 && button(t("world.ui.jail.stayTake"), { type: "stay" })}
                    {button(
                      t("world.ui.jail.payOut", { amount: prison.kind === "super" ? 300 : 100 }),
                      { type: "bail" },
                      false,
                      true,
                    )}
                    {prison.kind === "super" &&
                      button(
                        t("world.ui.jail.giveCards"),
                        { type: "bail-cards" },
                        !!prison.broken ||
                          !prison.collected.length ||
                          !prison.collected.every((id) => me.cards.includes(id)),
                        true,
                      )}
                    {prison.broken && <small>{t("world.ui.jail.broken")}</small>}
                  </>
                )
              ) : (
                <>
                  <h3>{t("world.ui.jail.rollNext")}</h3>
                  <p>
                    {x.initialRoll ? t("world.ui.jail.orMoveCard") : t("world.ui.jail.bonusRoll")}
                  </p>
                  {button(t("world.ui.table.rollDice"), { type: "roll" })}
                </>
              )
            ) : mine && g.phase === "buy" ? (
              <>
                <h3>{w.space(me.position)}</h3>
                <div className="world-price">
                  <small>{t("world.ui.jail.printedPrice")}</small>
                  <strong>$ {SPACES[me.position].price}</strong>
                </div>
                <p>{t("world.ui.jail.noUpgradeYet")}</p>
                {button(
                  t("world.ui.table.buyIt"),
                  { type: "buy" },
                  me.cash < SPACES[me.position].price!,
                )}
                {button(t("world.ui.table.toAuction"), { type: "auction" }, false, true)}
              </>
            ) : mine && g.phase === "card" ? (
              v2 ? (
                <>
                  <BookOpen size={32} />
                  <h3>
                    {w.card(
                      g.draw === "chance" ? "world.jailSpace.chance" : "world.jailSpace.chest",
                    )}
                  </h3>
                  <p>{t("world.ui.jail.drawHelp")}</p>
                  {button(t("world.ui.jail.drawThis"), { type: "draw" })}
                </>
              ) : (
                <>
                  <Dices size={32} />
                  <h3>
                    {w.card(
                      g.draw === "chance" ? "world.jailSpace.escape" : "world.jailSpace.heist",
                    )}
                  </h3>
                  <p>
                    {g.draw === "chance"
                      ? t("world.ui.jail.escapeFaces")
                      : t("world.ui.jail.heistFaces")}
                  </p>
                  {button(t("world.ui.jphase.cardRoll"), { type: "event-roll" })}
                </>
              )
            ) : mine && g.phase === "manage" ? (
              <>
                <h3>{x.build ? t("world.ui.jail.canUpgrade") : t("world.ui.jail.landingDone")}</h3>
                {x.build ? (
                  <>
                    <p>{t("world.ui.jail.upgradeOnly", { space: w.space(x.build.tile) })}</p>
                    {button(
                      t("world.ui.jail.upgradeOnce", {
                        cost: GROUPS[SPACES[x.build.tile].group!].cost,
                      }),
                      { type: "build", tile: x.build.tile },
                      !!buildReason(x.build.tile),
                    )}
                    {buildReason(x.build.tile) && (
                      <p className="jail-card-reason">{buildReason(x.build.tile)}</p>
                    )}
                  </>
                ) : (
                  <p>{t("world.ui.jail.manageHelp")}</p>
                )}
                {button(
                  g.extra && !prison
                    ? t("world.ui.jail.bonusRollBtn")
                    : t("world.ui.table.endTurn"),
                  { type: "end" },
                  false,
                  true,
                )}
              </>
            ) : (
              <>
                <h3>{t("world.ui.jail.waitFor", { name: current.name })}</h3>
                <p>{t("world.ui.jail.waitHelp")}</p>
              </>
            )}
            {g.phase !== "finished" && (
              <button
                className={`world-trade-open${emphasize({ type: "offer" })}`}
                disabled={blocked || !allowedManage || !!g.offer}
                onClick={() => setTrade(true)}
              >
                <ArrowRightLeft size={16} />
                {t("world.ui.table.tradeOpen")}
                <ArrowRight size={14} />
              </button>
            )}
          </section>
          {lastEvent && (
            <div className="world-last-event" key={g.lastCard}>
              <EventFace card={lastEvent} />
            </div>
          )}
          {g.offer && (
            <section className="world-offer">
              <h3>{t("world.ui.jail.offerFrom", { name: g.players[g.offer.from].name })}</h3>
              <p>
                {t("world.ui.table.offerGive", {
                  items: offerText(t, w, g.offer.give, g.offer.cashGive, g.offer.cardGive),
                })}
              </p>
              <p>
                {t("world.ui.jail.offerWant", {
                  items: offerText(t, w, g.offer.want, g.offer.cashWant, g.offer.cardWant),
                })}
              </p>
              <small>{t("world.ui.jail.offerTo", { name: g.players[g.offer.to].name })}</small>
              {g.offer.to === g.self &&
                button(
                  t("world.ui.table.acceptTrade"),
                  { type: "accept", id: g.offer.id },
                  !allowedManage,
                )}
              {[g.offer.from, g.offer.to].includes(g.self) &&
                button(
                  g.offer.from === g.self
                    ? t("world.ui.table.withdrawOffer")
                    : t("world.ui.table.rejectOffer"),
                  { type: "reject", id: g.offer.id },
                  !allowedManage,
                  true,
                )}
            </section>
          )}
          <section
            className="world-deed"
            ref={deedRef}
            tabIndex={-1}
            aria-label={t("world.ui.deed.aria")}
            style={
              {
                "--district": s.group === undefined ? "#9eb8b1" : GROUPS[s.group].color,
              } as React.CSSProperties
            }
          >
            <button className="world-back-board" onClick={() => reveal(mapRef.current)}>
              {t("world.ui.deed.backToBoard")}
            </button>
            <div className="world-deed-top">
              <span>{s.group === undefined ? t("world.ui.deed.spaceInfo") : w.group(s.group)}</span>
              <SpaceIcon id={selected} jail={!v2} />
              <h3>
                {v2
                  ? jailSpaceName(selected, 2, w.lang)
                  : [4, 38].includes(selected)
                    ? w.card("world.jailSpace.normalJail")
                    : selected === 30
                      ? w.card("world.jailSpace.superJail")
                      : s.kind === "chance"
                        ? w.card("world.jailSpace.escape")
                        : s.kind === "chest"
                          ? w.card("world.jailSpace.heist")
                          : w.space(s.id)}
              </h3>
            </div>
            {d ? (
              <>
                <div className="world-deed-owner">
                  {d.owner === null
                    ? t("world.ui.deed.bankOwned")
                    : t("world.ui.deed.ownedBy", { name: g.players[d.owner].name })}
                  {d.mortgaged ? t("world.ui.deed.mortgagedSuffix") : ""}
                </div>
                <div className="world-current-rent">
                  <span>{t("world.ui.jail.currentRent")}</span>
                  <strong>
                    {d.owner === null
                      ? t("world.ui.deed.unsold")
                      : d.mortgaged
                        ? t("world.ui.deed.noRent")
                        : s.kind === "utility"
                          ? t("world.ui.deed.diceTimes", { n: rent(g, selected, 1) })
                          : `$ ${rent(g, selected)}`}
                  </strong>
                  <small>{t("world.ui.jail.rentIncludes")}</small>
                </div>
                <dl>
                  <div>
                    <dt>{t("world.ui.jail.priceMortgage")}</dt>
                    <dd>
                      {s.price} / {s.price! / 2}
                    </dd>
                  </div>
                  {s.rent ? (
                    s.rent.map((r, i) => (
                      <div key={i} className={i === d.level ? "current" : ""}>
                        <dt>{t(`world.ui.jail.rentRow.${i}` as WorldUiKey)}</dt>
                        <dd>{r}</dd>
                      </div>
                    ))
                  ) : (
                    <div>
                      <dt>
                        {s.kind === "rail"
                          ? t("world.ui.jail.railRent")
                          : t("world.ui.jail.utilityRent")}
                      </dt>
                      <dd>{s.kind === "rail" ? "25 / 50 / 100 / 200" : "×4 / ×10"}</dd>
                    </div>
                  )}
                  {s.group !== undefined && (
                    <div>
                      <dt>{t("world.ui.jail.upgradeCost")}</dt>
                      <dd>{GROUPS[s.group].cost}</dd>
                    </div>
                  )}
                </dl>
                {s.kind === "street" && (
                  <p className="world-deed-note">
                    {t("world.ui.jail.streetNote")}
                    {v2 ? t("world.ui.jail.streetV2") : t("world.ui.jail.streetV1")}
                  </p>
                )}
                {own && g.phase !== "finished" && (
                  <div className="world-deed-actions">
                    {s.kind === "street" && (
                      <>
                        {button(
                          d.level === 4
                            ? t("world.ui.deed.upgradeHotel")
                            : t("world.ui.jail.paidUpgrade"),
                          { type: "build", tile: selected },
                          animationBlocked || !!buildReason(selected),
                        )}
                        {button(
                          t("world.ui.jail.sellOne"),
                          { type: "sell", tile: selected },
                          !canManageAssets || d.level === 0 || (d.level === 5 && bank.houses < 4),
                          false,
                        )}
                        {d.level > 0 &&
                          button(
                            t("world.ui.jail.sellAll"),
                            { type: "sell-all", tile: selected },
                            !canManageAssets,
                            true,
                          )}
                      </>
                    )}
                    {button(
                      d.mortgaged
                        ? t("world.ui.deed.redeemFor", { cost: mortgageCost(selected) })
                        : t("world.ui.jail.mortgagePlus", { amount: s.price! / 2 }),
                      { type: d.mortgaged ? "redeem" : "mortgage", tile: selected },
                      !canManageAssets ||
                        d.level > 0 ||
                        (d.mortgaged && me.cash < mortgageCost(selected)),
                      true,
                    )}
                  </div>
                )}
              </>
            ) : (
              <p className="world-deed-note">
                {v2
                  ? selected === 0
                    ? t("world.ui.jail.note.start")
                    : selected === 20
                      ? t("world.ui.jail.note.parkingV2")
                      : selected === 10
                        ? t("world.ui.jail.note.jailV2")
                        : selected === 30
                          ? t("world.ui.jail.note.goJailV2")
                          : s.kind === "tax"
                            ? t("world.ui.jail.note.taxV2", { amount: s.amount ?? 0 })
                            : s.kind === "chance"
                              ? t("world.ui.jail.note.chanceV2")
                              : t("world.ui.jail.note.chestV2")
                  : selected === 0
                    ? t("world.ui.jail.note.start")
                    : selected === 20
                      ? t("world.ui.jail.note.parkingV1")
                      : selected === 10
                        ? t("world.ui.jail.note.jailV1")
                        : [4, 30, 38].includes(selected)
                          ? t("world.ui.jail.note.goJailV1")
                          : s.kind === "chance"
                            ? t("world.ui.jail.note.escape")
                            : t("world.ui.jail.note.heist")}
              </p>
            )}
          </section>
        </aside>
      </div>
      <section className="jail-hand">
        <div className="world-section-heading">
          <div>
            <h2>
              {t("world.ui.jail.yourCards")} <small>{me.cards.length} / 6</small>
            </h2>
          </div>
          <p>
            {v2
              ? t("world.ui.jail.handV2", { used: x.activeUsed ? 1 : 0 })
              : t("world.ui.jail.handV1")}
          </p>
        </div>
        <div className="jail-hand-cards">
          {me.cards.map((id) => (
            <button
              key={id}
              className={`jail-hand-card ${jailCard(id).deck} ${!mature(g, g.self, id) ? "waiting" : ""} ${target?.card === id || target?.cards?.includes(id) ? "guide-emphasis" : ""} ${discard.includes(id) ? "discard-selected" : ""}`}
              onClick={() =>
                mine && g.phase === "discard"
                  ? setDiscard((v) => (v.includes(id) ? v.filter((c) => c !== id) : [...v, id]))
                  : setCard(id)
              }
              aria-pressed={mine && g.phase === "discard" ? discard.includes(id) : undefined}
              aria-label={`${mine && g.phase === "discard" ? (discard.includes(id) ? t("world.ui.jail.unDiscard") : t("world.ui.jail.pickOne")) : t("world.ui.jail.viewItem")} ${w.cardTitle(id)}`}
            >
              <CardFace
                id={id}
                footer={
                  mine && g.phase === "discard" ? (
                    discard.includes(id) ? (
                      <>
                        <Check size={14} />
                        {t("world.ui.jail.willDiscard")}
                      </>
                    ) : (
                      t("world.ui.jail.clickDiscard")
                    )
                  ) : mature(g, g.self, id) ? (
                    <>
                      <Sparkles size={14} />
                      {w.card(`world.timing.${jailCard(id).timing}`)}
                    </>
                  ) : (
                    <>
                      <Clock size={14} />
                      {t("world.ui.jail.nextTurn")}
                    </>
                  )
                }
              />
            </button>
          ))}
          {!me.cards.length && (
            <p className="world-empty">
              {v2 ? t("world.ui.jail.noCardsV2") : t("world.ui.jail.noCardsV1")}
            </p>
          )}
        </div>
        <details className="jail-wallet">
          <summary>{t("world.ui.jail.wallet")}</summary>
          <div>
            {[500, 100, 50, 20, 10, 5, 1].map((v) => (
              <span key={v}>
                ${v}
                <b>×{(x.notes[g.self] ?? []).filter((n) => n === v).length}</b>
              </span>
            ))}
          </div>
          <small>{v2 ? t("world.ui.jail.walletV2") : t("world.ui.jail.walletV1")}</small>
        </details>
      </section>
      <section className="world-assets">
        <div className="world-section-heading">
          <h2>{t("world.ui.jail.yourProperty")}</h2>
          <p>
            {t("world.ui.jail.cashScore", { cash: money(me.cash), score: money(score(g, g.self)) })}
          </p>
        </div>
        <div className="world-asset-list">
          {SPACES.filter((s) => g.deeds[s.id]?.owner === g.self).map((s) => (
            <button
              key={s.id}
              className={`${selected === s.id ? "selected" : ""} ${target?.tile === s.id ? "guide-emphasis" : ""}`}
              style={
                {
                  "--district": s.group === undefined ? "#9eb8b1" : GROUPS[s.group].color,
                } as React.CSSProperties
              }
              onClick={() => {
                setSelected(s.id);
                requestAnimationFrame(() => reveal(deedRef.current));
              }}
            >
              <SpaceIcon id={s.id} />
              <strong>{w.space(s.id)}</strong>
              <small>
                {g.deeds[s.id].mortgaged
                  ? t("world.ui.board.mortgaged")
                  : g.deeds[s.id].level === 5
                    ? t("world.ui.assets.hotel")
                    : t("world.ui.jail.levelHouses", { count: g.deeds[s.id].level })}
              </small>
            </button>
          ))}
        </div>
      </section>
      {g.phase === "finished" && (
        <section className="jail-results">
          <h2>{t("world.ui.jail.results")}</h2>
          <p>{t("world.ui.jail.resultsNote")}</p>
          <table>
            <thead>
              <tr>
                <th>{t("world.ui.jail.player")}</th>
                <th>{t("world.ui.trade.cash")}</th>
                <th>{t("world.ui.jail.landBuildings")}</th>
                <th>{t("world.ui.jail.jailPenalty")}</th>
                <th>{t("world.ui.jail.score")}</th>
              </tr>
            </thead>
            <tbody>
              {g.players.map((p, i) => (
                <tr key={p.id}>
                  <th>
                    {p.name}
                    {x.winners.includes(i) && (
                      <span className="result-winner-mark">
                        <Trophy size={14} aria-hidden="true" />
                        {t("world.ui.jail.won")}
                      </span>
                    )}
                  </th>
                  <td>{p.cash}</td>
                  <td>
                    {score(g, i) -
                      p.cash +
                      (x.prison[i] ? (v2 ? 50 : x.prison[i].kind === "super" ? 300 : 100) : 0)}
                  </td>
                  <td>{x.prison[i] ? (v2 ? 50 : x.prison[i].kind === "super" ? 300 : 100) : 0}</td>
                  <td>{p.out ? t("world.ui.jail.broke") : score(g, i)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <div className="world-bottom">
        <section>
          <h3>{t("world.ui.log.title")}</h3>
          <ol>
            {w
              .log(g)
              .slice(-12)
              .reverse()
              .map((l, i) => (
                <li key={`${g.log.length}-${i}`}>{l}</li>
              ))}
          </ol>
        </section>
        <section>
          <h3>{t("world.ui.chat.title")}</h3>
          <div className="world-chat">
            {g.chat.slice(-8).map((c, i) => (
              <p key={i}>
                <b>{c.name}</b>
                {c.text}
              </p>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendChat();
            }}
          >
            <input
              aria-label={t("world.ui.chat.aria")}
              value={chat}
              maxLength={180}
              onChange={(e) => setChat(e.target.value)}
              placeholder={t("world.ui.chat.placeholder")}
            />
            <button
              aria-label={t("world.ui.chat.send")}
              disabled={busy || chatPending || !chat.trim()}
            >
              <Send size={17} />
            </button>
          </form>
        </section>
      </div>
      <Modal
        open={!!card}
        onClose={() => setCard(null)}
        title={card ? w.cardTitle(card) : t("world.ui.jail.itemCard")}
        description={t("world.ui.jail.cardModalNote")}
        wide
      >
        {card && (
          <CardForm
            key={card}
            id={card}
            g={g}
            guide={guide}
            disabled={blocked}
            onPlay={async (a) => {
              if (await send(a)) setCard(null);
            }}
          />
        )}
      </Modal>
      <Modal
        open={trade}
        onClose={() => setTrade(false)}
        title={t("world.ui.jail.tradeTitle")}
        description={t("world.ui.jail.tradeNote")}
        wide
      >
        <JailTrade
          g={g}
          guide={guide}
          disabled={blocked || !allowedManage}
          onSubmit={async (a) => {
            if (await send(a)) setTrade(false);
          }}
        />
      </Modal>
    </div>
  );
}

function offerText(t: T, w: W, tiles: number[], cash: number, cards: string[]) {
  return (
    [
      ...tiles.map((id) => w.space(id)),
      ...(cash ? [t("world.ui.assets.cash", { cash })] : []),
      ...cards.map((c) => w.cardTitle(c)),
    ].join(w.lang === "zh" ? "、" : ", ") || t("world.ui.trade.nothing")
  );
}
function declaredTargets(g: View, a: Action, w: W, t: T) {
  const join = (tiles: number[]) =>
    tiles.map((id) => w.space(id)).join(w.lang === "zh" ? "、" : ", ");
  const c = jailCard(a.card!),
    parts: string[] = [];
  if (["player", "swap", "swap2"].includes(c.target))
    parts.push(
      c.id === "blackmail" && a.choice === "all"
        ? t("world.ui.jail.allOthers")
        : (g.players[a.to!]?.name ?? ""),
    );
  if (
    ["own", "other", "unowned", "space", "group", "bank-swap"].includes(c.target) &&
    c.id !== "robbery" &&
    SPACES[a.tile!]
  )
    parts.push(jailSpaceName(a.tile!, 1, w.lang));
  if (a.give?.length) parts.push(t("world.ui.jail.give", { spaces: join(a.give) }));
  if (a.want?.length) parts.push(t("world.ui.jail.take", { spaces: join(a.want) }));
  if (c.id === "zoning") parts.push(t("world.ui.assets.houses", { count: a.count ?? 0 }));
  return parts.filter(Boolean).join(" · ");
}
function CardForm({
  id,
  g,
  guide,
  disabled,
  onPlay,
}: {
  id: string;
  g: View;
  guide?: Guide;
  disabled: boolean;
  onPlay: (a: Action) => Promise<void>;
}) {
  const t = useT(worldUi),
    w = useWorldText(),
    errorText = useErrorText(ERRORS);
  const v2 = g.j!.version === 2,
    c = jailCard(id),
    preset = guide?.action?.card === id ? guide.action : null,
    [to, setTo] = useState(preset?.to ?? g.players.findIndex((_, i) => i !== g.self)),
    [tile, setTile] = useState(preset?.tile ?? -1),
    [give, setGive] = useState<number[]>(preset?.give ?? []),
    [want, setWant] = useState<number[]>(preset?.want ?? []),
    [count, setCount] = useState(preset?.count ?? 2),
    [choice, setChoice] = useState(preset?.choice ?? "one"),
    [sending, setSending] = useState(false);
  const action: Action = {
    type: c.timing === "free" ? "jail-card" : "play",
    card: id,
    to,
    tile,
    give,
    want,
    count,
    choice,
  };
  let error = "";
  try {
    if (c.timing === "free") {
      if (g.current !== g.self || g.phase !== "roll" || !g.j!.prison[g.self])
        throw Error(t("world.ui.jail.freeTiming"));
    } else validateCard(g as unknown as Game, g.self, action);
  } catch (e) {
    error = errorText(e, t("world.ui.jail.unavailable"));
  }
  const needsPlayer = ["player", "swap", "swap2"].includes(c.target),
    toggle = (arr: number[], v: number, set: (a: number[]) => void) =>
      set(arr.includes(v) ? arr.filter((t) => t !== v) : [...arr, v]);
  const tiles = SPACES.filter(
    (s) =>
      (c.target === "space" &&
        (!v2 ||
          ((s.id - g.players[g.self].position + 40) % 40 >= 1 &&
            (s.id - g.players[g.self].position + 40) % 40 <= 6))) ||
      (g.deeds[s.id] &&
        (c.target === "own"
          ? g.deeds[s.id].owner === g.self
          : c.target === "unowned" || c.target === "bank-swap"
            ? g.deeds[s.id].owner === null
            : g.deeds[s.id].owner !== null && g.deeds[s.id].owner !== g.self)),
  );
  return (
    <div className="jail-card-editor">
      <CardFace id={id} />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (disabled || sending || error) return;
          setSending(true);
          try {
            await onPlay(action);
          } finally {
            setSending(false);
          }
        }}
      >
        {c.id === "blackmail" && (
          <label className="world-field">
            {t("world.ui.jail.collectHow")}
            <select value={choice} onChange={(e) => setChoice(e.target.value)}>
              <option value="one">{t("world.ui.jail.oneOf150")}</option>
              <option value="all">{t("world.ui.jail.allPay50")}</option>
            </select>
          </label>
        )}
        {needsPlayer && !(c.id === "blackmail" && choice === "all") && (
          <label className="world-field">
            {t("world.ui.jail.targetPlayer")}
            <select
              aria-label={t("world.ui.jail.targetPlayer")}
              value={to}
              onChange={(e) => {
                setTo(+e.target.value);
                setWant([]);
              }}
            >
              {g.players.map(
                (p, i) =>
                  i !== g.self && (
                    <option key={p.id} value={i}>
                      {p.name}
                    </option>
                  ),
              )}
            </select>
          </label>
        )}
        {["own", "other", "unowned", "bank-swap", "space", "group"].includes(c.target) &&
          c.id !== "robbery" && (
            <label className="world-field">
              {t("world.ui.jail.targetSpace")}
              <select
                aria-label={t("world.ui.jail.targetSpace")}
                value={tile}
                onChange={(e) => setTile(+e.target.value)}
              >
                <option value={-1}>{t("world.ui.jail.pickSpace")}</option>
                {tiles.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id}. {jailSpaceName(s.id, g.j!.version, w.lang)}
                    {s.price ? ` · ${s.price}` : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
        {["swap", "swap2", "bank-swap"].includes(c.target) && (
          <div className="jail-tile-choices">
            <h4>{t("world.ui.jail.yourLand")}</h4>
            {SPACES.filter((s) => g.deeds[s.id]?.owner === g.self).map((s) => (
              <label key={s.id} className="world-check">
                <input
                  type="checkbox"
                  checked={give.includes(s.id)}
                  onChange={() => toggle(give, s.id, setGive)}
                />
                {w.space(s.id)}
              </label>
            ))}
          </div>
        )}
        {["swap", "swap2"].includes(c.target) && (
          <div className="jail-tile-choices">
            <h4>{t("world.ui.jail.theirLand")}</h4>
            {SPACES.filter((s) => g.deeds[s.id]?.owner === to).map((s) => (
              <label key={s.id} className="world-check">
                <input
                  type="checkbox"
                  checked={want.includes(s.id)}
                  onChange={() => toggle(want, s.id, setWant)}
                />
                {w.space(s.id)}
              </label>
            ))}
          </div>
        )}
        {c.id === "robbery" &&
          g.players.map(
            (p, i) =>
              i !== g.self &&
              g.j!.prison[i] &&
              Object.values(g.deeds).some((d) => d.owner === i) && (
                <label key={p.id} className="world-field">
                  {t("world.ui.jail.takeFrom", { name: p.name })}
                  <select
                    value={want.find((t) => g.deeds[t]?.owner === i) ?? -1}
                    onChange={(e) => {
                      const tile = +e.target.value;
                      setWant((v) => [
                        ...v.filter((t) => g.deeds[t]?.owner !== i),
                        ...(tile < 0 ? [] : [tile]),
                      ]);
                    }}
                  >
                    <option value={-1}>{t("world.ui.jail.pickProperty")}</option>
                    {SPACES.filter((s) => g.deeds[s.id]?.owner === i).map((s) => (
                      <option key={s.id} value={s.id}>
                        {w.space(s.id)}
                      </option>
                    ))}
                  </select>
                </label>
              ),
          )}
        {c.id === "zoning" && (
          <label className="world-field">
            {t("world.ui.jail.freeBuild")}
            <select
              aria-label={t("world.ui.jail.freeBuild")}
              value={count}
              onChange={(e) => setCount(+e.target.value)}
            >
              <option value={1}>{t("world.ui.jail.oneHouse")}</option>
              <option value={2}>{t("world.ui.jail.twoHouses")}</option>
            </select>
          </label>
        )}
        <p className={error ? "jail-card-reason" : "jail-card-valid"} role="status">
          {error ||
            (c.timing === "free" ? t("world.ui.jail.freeAfter") : t("world.ui.jail.canPlay"))}
        </p>
        <button
          className={`primary ${preset ? "guide-emphasis" : ""}`}
          disabled={disabled || sending || !!error}
        >
          {t("world.ui.jail.playThis")}
          <ArrowRight size={16} />
        </button>
      </form>
    </div>
  );
}
function JailTrade({
  g,
  guide,
  disabled,
  onSubmit,
}: {
  g: View;
  guide?: Guide;
  disabled: boolean;
  onSubmit: (a: Action) => Promise<void>;
}) {
  const t = useT(worldUi),
    w = useWorldText();
  const preset = guide?.action?.type === "offer" ? guide.action : null,
    [to, setTo] = useState(preset?.to ?? g.players.findIndex((_, i) => i !== g.self)),
    [give, setGive] = useState<number[]>(preset?.give ?? []),
    [want, setWant] = useState<number[]>(preset?.want ?? []),
    [cashGive, setCashGive] = useState(preset?.cashGive ?? 0),
    [cashWant, setCashWant] = useState(preset?.cashWant ?? 0),
    [cards, setCards] = useState<string[]>(preset?.cardGive ?? []),
    [sending, setSending] = useState(false);
  const toggle = (a: number[], t: number, set: (v: number[]) => void) =>
    set(a.includes(t) ? a.filter((v) => v !== t) : [...a, t]);
  return (
    <form
      className="world-trade-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (disabled || sending) return;
        setSending(true);
        try {
          await onSubmit({
            type: "offer",
            to,
            give,
            want,
            cashGive,
            cashWant,
            cardGive: cards,
            cardWant: [],
          });
        } finally {
          setSending(false);
        }
      }}
    >
      <label className="world-field">
        {t("world.ui.trade.with")}
        <select
          value={to}
          onChange={(e) => {
            setTo(+e.target.value);
            setWant([]);
          }}
        >
          {g.players.map(
            (p, i) =>
              i !== g.self && (
                <option key={p.id} value={i}>
                  {p.name}
                </option>
              ),
          )}
        </select>
      </label>
      <div className="world-trade-columns">
        {[false, true].map((other) => (
          <section key={String(other)}>
            <h3>{other ? t("world.ui.jail.youWant") : t("world.ui.trade.give")}</h3>
            <label className="world-field">
              {t("world.ui.trade.cash")}
              <input
                type="number"
                min={0}
                max={g.players[other ? to : g.self].cash}
                value={other ? cashWant : cashGive}
                onChange={(e) => (other ? setCashWant : setCashGive)(+e.target.value)}
              />
            </label>
            {SPACES.filter((s) => g.deeds[s.id]?.owner === (other ? to : g.self)).map((s) => (
              <label className="world-check" key={s.id}>
                <input
                  type="checkbox"
                  checked={(other ? want : give).includes(s.id)}
                  onChange={() => toggle(other ? want : give, s.id, other ? setWant : setGive)}
                />
                {w.space(s.id)} ·{" "}
                {g.deeds[s.id].mortgaged
                  ? t("world.ui.board.mortgaged")
                  : t("world.ui.jail.levelTag", { level: g.deeds[s.id].level })}
              </label>
            ))}
          </section>
        ))}
      </div>
      <h4>{t("world.ui.jail.tradeItems")}</h4>
      {g.players[g.self].cards
        .filter((id) => mature(g, g.self, id))
        .map((id) => (
          <label className="world-check" key={id}>
            <input
              type="checkbox"
              checked={cards.includes(id)}
              onChange={() =>
                setCards((v) => (v.includes(id) ? v.filter((c) => c !== id) : [...v, id]))
              }
            />
            {w.cardTitle(id)}
          </label>
        ))}
      <p className="small-note">{t("world.ui.jail.tradeHelp")}</p>
      <button
        className={`primary ${preset ? "guide-emphasis" : ""}`}
        disabled={disabled || sending || !!g.offer}
      >
        {t("world.ui.trade.send")}
        <ArrowRight size={16} />
      </button>
    </form>
  );
}
