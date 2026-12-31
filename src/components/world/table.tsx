"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowRightLeft,
  Check,
  Coins,
  Dices,
  House,
  Hotel,
  Landmark,
  LockKeyhole,
  Mail,
  Send,
  Sparkles,
  TrainFront,
  Trophy,
  Wallet,
  BookOpen,
} from "lucide-react";
import { toast } from "sonner";
import { SPACES, GROUPS, PLAYER_COLORS, money, cardById } from "@/lib/world/data";
import {
  stock,
  mortgageCost,
  netWorth,
  liquidValue,
  rent,
  type View,
  type Action,
  type Event,
} from "@/lib/world/game";
import { eventMs } from "@/lib/world/motion";
import { useT } from "@/lib/i18n/react";
import { worldUi, type WorldUiKey } from "@/lib/world/ui";
import { useWorldText } from "@/lib/world/view-text";
import WorldBoard, { TokenIcon, SpaceIcon } from "./board";
import JailTable from "./jail-table";

import { Modal } from "../isle/game-panels";
export type Guide = { action: Action | null; waiting: boolean };
type Props = {
  g: View;
  send: (a: Action) => Promise<boolean> | boolean;
  busy: boolean;
  guide?: Guide;
};
export default function WorldTable(props: Props) {
  return props.g.j ? <JailTable {...props} /> : <ClassicTable {...props} />;
}
function ClassicTable({ g, send, busy, guide }: Props) {
  const t = useT(worldUi),
    w = useWorldText();
  const [selected, setSelected] = useState(g.players[g.self].position),
    [trade, setTrade] = useState(false),
    [chat, setChat] = useState(""),
    [bid, setBid] = useState("10"),
    [zoom, setZoom] = useState(false),
    [chatSending, setChatSending] = useState(false);
  const deedRef = useRef<HTMLElement>(null),
    mapRef = useRef<HTMLElement>(null),
    chatPending = useRef(false);
  function revealPanel(panel: HTMLElement | null) {
    if (!panel) return;
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }
  function selectDeed(id: number) {
    setSelected(id);
    if (matchMedia("(max-width:820px)").matches)
      requestAnimationFrame(() => revealPanel(deedRef.current));
  }
  async function sendChat() {
    const draft = chat;
    if (chatPending.current || busy || !draft.trim()) return;
    chatPending.current = true;
    setChatSending(true);
    try {
      if (await send({ type: "chat", text: draft }))
        setChat((current) => (current === draft ? "" : current));
    } catch {
      toast.error(t("world.ui.table.chatFailed"));
    } finally {
      chatPending.current = false;
      setChatSending(false);
    }
  }
  const [positions, setPositions] = useState(g.players.map((p) => p.position)),
    [moving, setMoving] = useState<number | null>(null),
    [rolling, setRolling] = useState(false),
    [presenting, setPresenting] = useState(false),
    [noticeEvent, setNoticeEvent] = useState<Event | null>(null),
    [shownDice, setShownDice] = useState(g.dice),
    [cashEvent, setCashEvent] = useState<Event | null>(null),
    [shownCard, setShownCard] = useState(g.lastCard);
  const seen = useRef(g.eventSeq),
    latest = useRef(g);
  latest.current = g;
  const timeline = useRef(0),
    animationTimers = useRef<ReturnType<typeof setTimeout>[]>([]),
    completion = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    const fresh = g.events.filter((e) => e.id > seen.current);
    seen.current = g.eventSeq;
    if (!fresh.length) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches,
      timers = animationTimers.current;
    let at = Math.max(0, timeline.current - Date.now());
    setPresenting(true);
    clearTimeout(completion.current);
    for (const e of fresh) {
      timers.push(
        setTimeout(() => {
          setNoticeEvent(e);
          setCashEvent(e.type === "money" ? e : null);
          if (e.type === "card") setShownCard(e.card!);
          if (e.type === "roll") {
            setShownCard(null);
            if (!reduced) timers.push(setTimeout(() => setRolling(false), 1400));
          }
          setMoving(e.type === "move" || e.type === "jail" ? e.player : null);
          setRolling(e.type === "roll" && !reduced);
          if (e.dice) setShownDice(e.dice);
          if (e.type === "move") {
            const path = reduced ? [e.to!] : (e.path ?? [e.to!]);
            path.forEach((pos, i) =>
              timers.push(
                setTimeout(
                  () => setPositions((v) => v.map((x, j) => (j === e.player ? pos : x))),
                  i * (reduced ? 0 : 140),
                ),
              ),
            );
          }
          if (e.type === "jail") setPositions((v) => v.map((x, j) => (j === e.player ? 10 : x)));
          if (e.to !== undefined && e.type === "move") setSelected(e.to);
        }, at),
      );
      at += eventMs(e, reduced);
    }
    timeline.current = Date.now() + at;
    completion.current = setTimeout(() => {
      setPresenting(false);
      setRolling(false);
      setCashEvent(null);
      setMoving(null);
      setPositions(latest.current.players.map((p) => p.position));
      animationTimers.current = [];
    }, at);
  }, [g.eventSeq]);
  useEffect(
    () => () => {
      animationTimers.current.forEach(clearTimeout);
      clearTimeout(completion.current);
    },
    [],
  );
  useEffect(() => {
    if (g.auction) setBid(String(g.auction.bid + 10));
  }, [g.auction?.bid, g.auction?.tile]);
  const me = g.players[g.self],
    current = g.players[g.current],
    mine = g.current === g.self,
    blocked = busy || presenting || !!guide?.waiting,
    d = g.deeds[selected],
    s = SPACES[selected],
    own = d?.owner === g.self,
    bank = stock(g),
    notice = noticeEvent
      ? w.stored(noticeEvent.text, noticeEvent.k ? { k: noticeEvent.k, p: noticeEvent.p } : null)
      : "";
  const emphasis = (type: string, tile?: number) =>
    guide?.action?.type === type && (tile === undefined || guide.action.tile === tile)
      ? " guide-emphasis"
      : "";
  function button(
    type: string,
    label: string,
    extra: Partial<Action> = {},
    disabled = false,
    secondary = false,
  ) {
    return (
      <button
        className={`${secondary ? "secondary" : "primary"} compact${emphasis(type, extra.tile)}`}
        disabled={blocked || disabled}
        onClick={() => void send({ type, ...extra })}
      >
        {label}
        <ArrowRight size={15} />
      </button>
    );
  }
  const phaseText = t(`world.ui.phase.${g.phase}` as WorldUiKey);
  return (
    <div className="world-table">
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
            <small>{t("world.ui.table.turnLine", { turn: g.turn, phase: phaseText })}</small>
          </div>
        </div>
        <div className="world-dice">
          <span>
            {rolling
              ? t("world.ui.table.diceRolling")
              : shownDice.length
                ? `${shownDice[0]} + ${shownDice[1]} = ${shownDice[0] + shownDice[1]}`
                : t("world.ui.table.diceReady")}
          </span>
        </div>
        <div className="world-bank-stock">
          <House size={15} />
          {bank.houses}
          <Hotel size={15} />
          {bank.hotels}
          <small>{t("world.ui.table.bankStock")}</small>
        </div>
      </div>
      <div className="world-player-strip">
        {g.players.map((p, i) => (
          <div
            className={`world-player ${g.current === i ? "active" : ""} ${p.out ? "out" : ""}`}
            key={p.id}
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
            </div>
            {p.jail > 0 && !p.out && <LockKeyhole size={14} />}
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
          <div className="world-map-tools">
            <span>{t("world.ui.table.mapTitle")}</span>
            <button onClick={() => setZoom((v) => !v)}>
              {zoom ? t("world.ui.table.fitWindow") : t("world.ui.view.zoomIn")}
            </button>
          </div>
          <div className={`world-board-scroll ${zoom ? "zoom" : ""}`}>
            <WorldBoard
              g={g}
              selected={selected}
              onSelect={selectDeed}
              positions={positions}
              moving={moving}
              dice={shownDice}
              rolling={rolling}
              drawReady={mine && g.phase === "card" && !blocked}
              onDraw={() => void send({ type: "draw" })}
              guideDraw={guide?.action?.type === "draw"}
            />
          </div>
          <div className="world-notice" role="status">
            {cashEvent ? (
              <div className="world-payment" key={cashEvent.id}>
                <span>
                  {cashEvent.from === undefined
                    ? t("world.ui.table.bank")
                    : g.players[cashEvent.from].name}
                </span>
                <Coins size={17} />
                <strong>{money(cashEvent.amount!)}</strong>
                <ArrowRight size={16} />
                <span>
                  {cashEvent.to === undefined
                    ? t("world.ui.table.bank")
                    : g.players[cashEvent.to].name}
                </span>
              </div>
            ) : null}
            <span className="breathing-dot" />
            {presenting
              ? notice
              : g.phase === "auction"
                ? t("world.ui.table.auctionNotice")
                : notice || t("world.ui.table.tapDeed")}
          </div>
        </section>
        <aside className="world-sidebar">
          <section className="world-action-panel">
            <div className="world-panel-label">
              <span>{t("world.ui.table.currentAction")}</span>
              <small>{phaseText}</small>
            </div>
            {g.phase === "finished" ? (
              <div className="world-win">
                <Trophy size={38} />
                <h2>{t("world.ui.table.winner", { name: g.players[g.winner!].name })}</h2>
                <p>{t("world.ui.table.othersBankrupt")}</p>
              </div>
            ) : me.out ? (
              <>
                <h3>{t("world.ui.table.youBankrupt")}</h3>
                <p>{t("world.ui.table.youBankruptNote")}</p>
              </>
            ) : presenting ? (
              <>
                <h3>{rolling ? t("world.ui.board.rolling") : t("world.ui.table.resolving")}</h3>
                <p>{notice}</p>
              </>
            ) : g.phase === "auction" && g.auction ? (
              <>
                <h3>{t("world.ui.table.auctionTitle", { name: w.space(g.auction.tile) })}</h3>
                <div className="world-price">
                  <small>{t("world.ui.table.topBid")}</small>
                  <strong>$ {money(g.auction.bid)}</strong>
                  <span>
                    {g.auction.leader === null
                      ? t("world.ui.table.noBids")
                      : t("world.ui.table.leading", { name: g.players[g.auction.leader].name })}
                  </span>
                </div>
                {g.auction.passed.includes(g.self) ? (
                  <p>{t("world.ui.table.youPassed")}</p>
                ) : g.auction.leader === g.self ? (
                  <p>{t("world.ui.table.youLead")}</p>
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
                      "bid",
                      t("world.ui.table.confirmBid"),
                      { bid: +bid },
                      !Number.isSafeInteger(+bid) || +bid <= g.auction.bid || +bid > me.cash,
                    )}
                    {button("pass", t("world.ui.table.passAuction"), {}, false, true)}
                  </>
                )}
              </>
            ) : g.phase === "debt" ? (
              <>
                <h3>{t("world.ui.table.mustRaise", { name: g.players[g.debts[0].from].name })}</h3>
                <div className="world-price">
                  <small>{w.stored(g.debts[0].reason, g.debts[0].reasonRef)}</small>
                  <strong>$ {money(g.debts[0].amount)}</strong>
                  <span>
                    {t("world.ui.table.payTo", {
                      name:
                        g.debts[0].to === null
                          ? t("world.ui.table.bank")
                          : g.players[g.debts[0].to].name,
                    })}
                  </span>
                </div>
                {g.debts[0].from === g.self && (
                  <>
                    <div className="world-cash-gap">
                      <span>
                        {t("world.ui.table.cashAvailable")} <b>$ {money(me.cash)}</b>
                      </span>
                      <span>
                        {me.cash < g.debts[0].amount ? (
                          <>
                            <span>{t("world.ui.table.stillNeed")}</span>
                            <b>$ {money(g.debts[0].amount - me.cash)}</b>
                          </>
                        ) : (
                          <b>{t("world.ui.table.cashEnough")}</b>
                        )}
                      </span>
                    </div>
                    <p>{t("world.ui.table.debtHelp")}</p>
                    {button("pay", t("world.ui.table.payDebt"), {}, me.cash < g.debts[0].amount)}
                    {liquidValue(g, g.self) < g.debts[0].amount &&
                      button("bankrupt", t("world.ui.table.declareBankrupt"), {}, false, true)}
                  </>
                )}
              </>
            ) : g.phase === "mortgage" && g.mortgages ? (
              <>
                <h3>{t("world.ui.table.receiveTitle", { name: w.space(g.mortgages.tiles[0]) })}</h3>
                <p>{t("world.ui.table.receiveNote")}</p>
                {g.mortgages.player === g.self ? (
                  <>
                    {button(
                      "transfer-mortgage",
                      t("world.ui.table.redeemNow", { cost: mortgageCost(g.mortgages.tiles[0]) }),
                      { redeem: true },
                    )}
                    {button(
                      "transfer-mortgage",
                      t("world.ui.table.keepMortgage", {
                        cost: mortgageCost(g.mortgages.tiles[0], false),
                      }),
                      { redeem: false },
                      false,
                      true,
                    )}
                    {button("mortgage-debt", t("world.ui.table.raiseForInterest"), {}, false, true)}
                  </>
                ) : (
                  <p>{t("world.ui.table.waitFor", { name: g.players[g.mortgages.player].name })}</p>
                )}
              </>
            ) : mine && g.phase === "roll" ? (
              <>
                <h3>
                  {me.jail ? t("world.ui.table.chooseRelease") : t("world.ui.table.rollMove")}
                </h3>
                <p>
                  {me.jail
                    ? t("world.ui.table.jailTry", { n: me.jail })
                    : t("world.ui.table.rollHelp")}
                </p>
                {button(
                  "roll",
                  me.jail ? t("world.ui.table.tryDoubles") : t("world.ui.table.rollDice"),
                )}
                {me.jail > 0 && (
                  <>
                    {button("bail", t("world.ui.table.bail50"), {}, me.cash < 50, true)}
                    {button(
                      "jail-card",
                      t("world.ui.table.useJailCard"),
                      {},
                      !me.cards.length,
                      true,
                    )}
                  </>
                )}
              </>
            ) : mine && g.phase === "buy" ? (
              <>
                <h3>{w.space(me.position)}</h3>
                <p>{t("world.ui.table.unowned")}</p>
                <div className="world-price">
                  <small>{t("world.ui.table.buyPrice")}</small>
                  <strong>$ {SPACES[me.position].price}</strong>
                </div>
                {button("buy", t("world.ui.table.buyIt"), {}, me.cash < SPACES[me.position].price!)}
                {button("auction", t("world.ui.table.toAuction"), {}, false, true)}
              </>
            ) : mine && g.phase === "card" ? (
              <>
                <div className="world-card-back">
                  {g.draw === "chance" ? <Sparkles size={36} /> : <Mail size={36} />}
                  <span>{w.space(g.draw === "chance" ? 7 : 2)}</span>
                </div>
                {button("draw", t("world.ui.table.drawEvent"))}
              </>
            ) : mine && g.phase === "manage" ? (
              <>
                <h3>{g.extra ? t("world.ui.table.doubles") : t("world.ui.table.manageOrEnd")}</h3>
                <p>{t("world.ui.table.manageHelp")}</p>
                {button(
                  "end",
                  g.extra ? t("world.ui.table.rollAgain") : t("world.ui.table.endTurn"),
                )}
              </>
            ) : (
              <>
                <h3>{t("world.ui.table.waitOthers")}</h3>
                <p>{t("world.ui.table.waitingFor", { name: current.name })}</p>
              </>
            )}
            {!me.out && g.phase !== "finished" && (
              <button
                className={`world-trade-open${emphasis("offer")}`}
                disabled={blocked || ["auction", "mortgage"].includes(g.phase)}
                onClick={() => setTrade(true)}
              >
                <ArrowRightLeft size={16} />
                {t("world.ui.table.tradeOpen")}
                <ArrowRight size={14} />
              </button>
            )}
          </section>
          {shownCard && (
            <section key={shownCard} className="world-event-card">
              <span>{w.space(cardById(shownCard).deck === "chance" ? 7 : 2)}</span>
              <Sparkles size={20} />
              <h3>{w.cardTitle(shownCard, true)}</h3>
              <p>{w.cardBody(shownCard, true)}</p>
            </section>
          )}
          {g.offer && (
            <section className="world-offer">
              <h3>{t("world.ui.table.offerFrom", { name: g.players[g.offer.from].name })}</h3>
              <p>
                {t("world.ui.table.offerGive", {
                  items: offerText(t, w, g.offer.give, g.offer.cashGive, g.offer.cardGive),
                })}
              </p>
              <p>
                {t("world.ui.table.offerWant", {
                  items: offerText(t, w, g.offer.want, g.offer.cashWant, g.offer.cardWant),
                })}
              </p>
              <small>{t("world.ui.table.offerTo", { name: g.players[g.offer.to].name })}</small>
              {g.offer.to === g.self &&
                button("accept", t("world.ui.table.acceptTrade"), { id: g.offer.id })}
              {[g.offer.from, g.offer.to].includes(g.self) &&
                button(
                  "reject",
                  g.offer.from === g.self
                    ? t("world.ui.table.withdrawOffer")
                    : t("world.ui.table.rejectOffer"),
                  { id: g.offer.id },
                  false,
                  true,
                )}
            </section>
          )}
          <section
            ref={deedRef}
            tabIndex={-1}
            aria-label={t("world.ui.deed.aria")}
            className="world-deed"
            style={
              {
                "--district": s.group === undefined ? "#9eb8b1" : GROUPS[s.group].color,
              } as React.CSSProperties
            }
          >
            <button className="world-back-board" onClick={() => revealPanel(mapRef.current)}>
              {t("world.ui.deed.backToBoard")}
            </button>
            <div className="world-deed-top">
              <span>{s.group !== undefined ? w.group(s.group) : t("world.ui.deed.spaceInfo")}</span>
              <SpaceIcon id={selected} />
              <h3>{w.space(s.id)}</h3>
              {w.lang === "zh" && <small>{s.en}</small>}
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
                  <span>{t("world.ui.deed.currentRent")}</span>
                  <strong>
                    {d.owner === null
                      ? t("world.ui.deed.unsold")
                      : d.mortgaged
                        ? t("world.ui.deed.noRent")
                        : s.kind === "utility"
                          ? t("world.ui.deed.diceTimes", { n: rent(g, selected, 1) })
                          : `$ ${money(rent(g, selected))}`}
                  </strong>
                  <small>
                    {d.mortgaged
                      ? t("world.ui.deed.rentAfterRedeem")
                      : d.owner === null
                        ? t("world.ui.deed.rentAfterBuy")
                        : s.kind === "utility" || s.kind === "rail"
                          ? t("world.ui.deed.cardMultiplier")
                          : t("world.ui.deed.rentIncludes")}
                  </small>
                </div>
                <dl>
                  <div>
                    <dt>{t("world.ui.deed.price")}</dt>
                    <dd>$ {s.price}</dd>
                  </div>
                  {s.rent ? (
                    s.rent.map((r, i) => (
                      <div
                        key={i}
                        className={
                          d.owner !== null && !d.mortgaged && d.level === i ? "current" : ""
                        }
                      >
                        <dt>
                          {
                            [
                              t("world.ui.deed.rent.0"),
                              t("world.ui.deed.rent.1"),
                              t("world.ui.deed.rent.2"),
                              t("world.ui.deed.rent.3"),
                              t("world.ui.deed.rent.4"),
                              t("world.ui.deed.rent.5"),
                            ][i]
                          }
                        </dt>
                        <dd>$ {r}</dd>
                      </div>
                    ))
                  ) : s.kind === "rail" ? (
                    [25, 50, 100, 200].map((r, i) => (
                      <div key={i}>
                        <dt>{t("world.ui.deed.stations", { count: i + 1 })}</dt>
                        <dd>$ {r}</dd>
                      </div>
                    ))
                  ) : (
                    <>
                      <div>
                        <dt>{t("world.ui.deed.ownOne")}</dt>
                        <dd>{t("world.ui.deed.diceTimes", { n: 4 })}</dd>
                      </div>
                      <div>
                        <dt>{t("world.ui.deed.ownTwo")}</dt>
                        <dd>{t("world.ui.deed.diceTimes", { n: 10 })}</dd>
                      </div>
                    </>
                  )}
                  <div>
                    <dt>{t("world.ui.deed.mortgageValue")}</dt>
                    <dd>$ {s.price! / 2}</dd>
                  </div>
                  {s.group !== undefined && (
                    <div>
                      <dt>{t("world.ui.deed.buildCost")}</dt>
                      <dd>$ {GROUPS[s.group].cost}</dd>
                    </div>
                  )}
                </dl>
                {s.kind === "street" && (
                  <p className="world-deed-note">{t("world.ui.deed.streetNote")}</p>
                )}
                {own && !me.out && g.phase !== "finished" && (
                  <div className="world-deed-actions">
                    {s.kind === "street" && (
                      <>
                        {button(
                          "build",
                          d.level === 4
                            ? t("world.ui.deed.upgradeHotel")
                            : t("world.ui.deed.buildHouse"),
                          { tile: selected },
                          d.level === 5,
                        )}
                        {button(
                          "sell",
                          t("world.ui.deed.sellOne"),
                          { tile: selected },
                          !d.level,
                          true,
                        )}
                        {d.level > 0 &&
                          button(
                            "sell-group",
                            t("world.ui.deed.sellGroup"),
                            { tile: selected },
                            false,
                            true,
                          )}
                      </>
                    )}
                    {button(
                      d.mortgaged ? "redeem" : "mortgage",
                      d.mortgaged
                        ? t("world.ui.deed.redeemFor", { cost: mortgageCost(s.id) })
                        : t("world.ui.deed.mortgageFor", { amount: s.price! / 2 }),
                      { tile: selected },
                      false,
                      true,
                    )}
                  </div>
                )}
              </>
            ) : (
              <p className="world-deed-note">
                {s.kind === "start"
                  ? t("world.ui.deed.note.start")
                  : s.kind === "parking"
                    ? t("world.ui.deed.note.parking")
                    : s.kind === "jail"
                      ? t("world.ui.deed.note.jail")
                      : s.kind === "go-jail"
                        ? t("world.ui.deed.note.goJail")
                        : s.kind === "tax"
                          ? t("world.ui.deed.note.tax", { amount: s.amount ?? 0 })
                          : t("world.ui.deed.note.card")}
              </p>
            )}
          </section>
        </aside>
      </div>
      <section className="world-assets">
        <div className="world-section-heading">
          <div>
            <span>{t("world.ui.assets.mine")}</span>
            <h2>{t("world.ui.assets.mine")}</h2>
          </div>
          <p>
            <Wallet size={17} />
            {t("world.ui.assets.cash", { cash: money(me.cash) })}
            <span>{t("world.ui.assets.netWorth", { amount: money(netWorth(g, g.self)) })}</span>
          </p>
        </div>
        <div className="world-asset-list">
          {SPACES.filter((s) => g.deeds[s.id]?.owner === g.self).map((s) => (
            <button
              key={s.id}
              className={`${selected === s.id ? "selected" : ""}${guide?.action?.tile === s.id ? " guide-emphasis" : ""}`}
              style={
                {
                  "--district": s.group === undefined ? "#9eb8b1" : GROUPS[s.group].color,
                } as React.CSSProperties
              }
              onClick={() => {
                setSelected(s.id);
                requestAnimationFrame(() => revealPanel(deedRef.current));
              }}
            >
              <SpaceIcon id={s.id} />
              <strong>{w.space(s.id)}</strong>
              <small>
                {g.deeds[s.id].mortgaged
                  ? t("world.ui.assets.mortgaged")
                  : g.deeds[s.id].level === 5
                    ? t("world.ui.assets.hotel")
                    : g.deeds[s.id].level
                      ? t("world.ui.assets.houses", { count: g.deeds[s.id].level })
                      : t("world.ui.assets.unbuilt")}
              </small>
            </button>
          ))}
          {!SPACES.some((s) => g.deeds[s.id]?.owner === g.self) && (
            <p className="world-empty">{t("world.ui.assets.none")}</p>
          )}
          {me.cards.map((c) => (
            <div key={c} className="world-jail-pass">
              <BookOpen size={18} />
              <strong>{t("world.ui.assets.jailFree")}</strong>
              <small>{w.space(cardById(c).deck === "chance" ? 7 : 2)}</small>
            </div>
          ))}
        </div>
      </section>
      <div className="world-bottom">
        <section>
          <h3>{t("world.ui.log.title")}</h3>
          <ol>
            {w
              .log(g)
              .slice(-8)
              .reverse()
              .map((l, i) => (
                <li key={`${g.log.length}-${i}`}>{l}</li>
              ))}
          </ol>
        </section>
        <section>
          <h3>{t("world.ui.chat.title")}</h3>
          <div className="world-chat">
            {g.chat.length ? (
              g.chat.slice(-8).map((c, i) => (
                <p key={i}>
                  <b>{c.name}</b>
                  {c.text}
                </p>
              ))
            ) : (
              <p className="world-empty">{t("world.ui.chat.empty")}</p>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendChat();
            }}
          >
            <input
              aria-label={t("world.ui.chat.aria")}
              placeholder={t("world.ui.chat.placeholder")}
              maxLength={180}
              value={chat}
              onChange={(e) => setChat(e.target.value)}
            />
            <button
              aria-label={chatSending ? t("world.ui.chat.sending") : t("world.ui.chat.send")}
              disabled={busy || chatSending || !chat.trim()}
            >
              <Send size={17} />
            </button>
          </form>
        </section>
      </div>
      <Modal
        open={trade}
        onClose={() => setTrade(false)}
        title={t("world.ui.trade.title")}
        description={t("world.ui.trade.note")}
        wide
      >
        <TradeForm
          g={g}
          guide={guide}
          onSubmit={async (a) => {
            if (await send(a)) setTrade(false);
          }}
        />
      </Modal>
    </div>
  );
}
function offerText(
  t: (key: WorldUiKey, params?: Record<string, string | number>) => string,
  w: ReturnType<typeof useWorldText>,
  tiles: number[],
  cash: number,
  cards: string[],
) {
  return (
    [
      ...tiles.map((id) => w.space(id)),
      ...(cash ? [t("world.ui.assets.cash", { cash })] : []),
      ...(cards.length ? [t("world.ui.trade.jailCards", { count: cards.length })] : []),
    ].join(w.lang === "zh" ? "、" : ", ") || t("world.ui.trade.nothing")
  );
}
function TradeForm({
  g,
  onSubmit,
  guide,
}: {
  g: View;
  onSubmit: (a: Action) => Promise<void>;
  guide?: Guide;
}) {
  const t = useT(worldUi),
    w = useWorldText();
  const preset = guide?.action?.type === "offer" ? guide.action : null,
    [to, setTo] = useState(preset?.to ?? g.players.findIndex((p, i) => i !== g.self && !p.out)),
    [give, setGive] = useState<number[]>(preset?.give ?? []),
    [want, setWant] = useState<number[]>(preset?.want ?? []),
    [cashGive, setCashGive] = useState(preset?.cashGive ?? 0),
    [cashWant, setCashWant] = useState(preset?.cashWant ?? 0),
    [cardGive, setCardGive] = useState<string[]>([]),
    [cardWant, setCardWant] = useState<string[]>([]),
    [pending, setPending] = useState(false);
  const toggle = (set: React.Dispatch<React.SetStateAction<number[]>>, id: number) =>
    set((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));
  return (
    <form
      className="world-trade-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (pending) return;
        setPending(true);
        try {
          await onSubmit({ type: "offer", to, give, want, cashGive, cashWant, cardGive, cardWant });
        } finally {
          setPending(false);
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
            setCardWant([]);
          }}
        >
          {g.players.map(
            (p, i) =>
              i !== g.self &&
              !p.out && (
                <option key={p.id} value={i}>
                  {p.name}
                </option>
              ),
          )}
        </select>
      </label>
      <div className="world-trade-columns">
        {[false, true].map((other) => {
          const p = other ? to : g.self,
            tiles = other ? want : give,
            set = other ? setWant : setGive,
            cards = other ? cardWant : cardGive;
          return (
            <section key={String(other)}>
              <h3>{other ? t("world.ui.trade.want") : t("world.ui.trade.give")}</h3>
              <label className="world-field">
                {t("world.ui.trade.cash")}
                <input
                  type="number"
                  min={0}
                  max={g.players[p].cash}
                  value={other ? cashWant : cashGive}
                  onChange={(e) => (other ? setCashWant : setCashGive)(+e.target.value)}
                />
              </label>
              {SPACES.filter((s) => g.deeds[s.id]?.owner === p).map((s) => (
                <label className="world-check" key={s.id}>
                  <input
                    type="checkbox"
                    checked={tiles.includes(s.id)}
                    onChange={() => toggle(set, s.id)}
                  />
                  {w.space(s.id)}
                  {g.deeds[s.id].mortgaged && <small>{t("world.ui.board.mortgaged")}</small>}
                </label>
              ))}
              {g.players[p].cards.map((id) => (
                <label className="world-check" key={id}>
                  <input
                    type="checkbox"
                    checked={cards.includes(id)}
                    onChange={() =>
                      (other ? setCardWant : setCardGive)((a) =>
                        a.includes(id) ? a.filter((c) => c !== id) : [...a, id],
                      )
                    }
                  />
                  {t("world.ui.assets.jailFree")}
                </label>
              ))}
            </section>
          );
        })}
      </div>
      <p className="small-note">{t("world.ui.trade.rules")}</p>
      <button
        className={`primary${preset ? " guide-emphasis" : ""}`}
        disabled={pending || !!g.offer}
      >
        {t("world.ui.trade.send")}
        <ArrowRight size={17} />
      </button>
    </form>
  );
}
