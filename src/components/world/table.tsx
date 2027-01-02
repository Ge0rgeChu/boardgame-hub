"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowRightLeft, Mail, Sparkles, Wallet, BookOpen } from "lucide-react";
import { SPACES, GROUPS, money, cardById } from "@/lib/world/data";
import {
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
import WorldBoard, { SpaceIcon } from "./board";
import JailTable from "./jail-table";
import WorldBoardViewport from "./board-viewport";
import {
  BankStock,
  Payment,
  PlayerList,
  PlayersTitle,
  TableChat,
  TableLog,
  TurnPerson,
} from "./table-parts";
import { UiButton } from "../shared/ui-button";
import { ResultPanel } from "../shared/result";

import { Modal } from "../shared/modal";
export type Guide = { action: Action | null; waiting: boolean };
type Props = {
  g: View;
  send: (a: Action) => Promise<boolean> | boolean;
  busy: boolean;
  guide?: Guide;
  /** Copies the invite link; absent in the tutorial, which has no room. */
  onInvite?: () => void;
  /** Back to the entry page, keeping the seat; absent in the tutorial. */
  onHome?: () => void;
};
export default function WorldTable(props: Props) {
  return props.g.j ? <JailTable {...props} /> : <ClassicTable {...props} />;
}
function ClassicTable({ g, send, busy, guide, onInvite, onHome }: Props) {
  const t = useT(worldUi),
    w = useWorldText();
  const [selected, setSelected] = useState(g.players[g.self].position),
    [trade, setTrade] = useState(false),
    [bid, setBid] = useState("10");
  const deedRef = useRef<HTMLElement>(null),
    mapRef = useRef<HTMLElement>(null);
  function revealPanel(panel: HTMLElement | null) {
    if (!panel) return;
    const wide = matchMedia("(min-width:1000px)").matches;
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({
      block: wide ? "nearest" : "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }
  function selectDeed(id: number) {
    setSelected(id);
    if (matchMedia("(max-width:820px)").matches)
      requestAnimationFrame(() => revealPanel(deedRef.current));
    else requestAnimationFrame(() => deedRef.current?.scrollIntoView({ block: "nearest" }));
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
    main = false,
  ) {
    return (
      <UiButton
        kind={secondary ? "secondary" : "primary"}
        size={main ? "prominent" : "standard"}
        className={emphasis(type, extra.tile).trim() || undefined}
        disabled={blocked || disabled}
        onClick={() => void send({ type, ...extra })}
      >
        {label}
        <ArrowRight size={15} />
      </UiButton>
    );
  }
  // What the current phase asks for is answered in the dock, at the bottom of the window.
  const asked: {
    type: string;
    label: string;
    extra: Partial<Action>;
    disabled: boolean;
    secondary: boolean;
  }[] = [];
  function act(
    type: string,
    label: string,
    extra: Partial<Action> = {},
    disabled = false,
    secondary = false,
  ) {
    asked.push({ type, label, extra, disabled, secondary });
    return null;
  }
  // If none of them is the main one, the last is.
  const dockButtons = () => {
    const lead = asked.some((b) => !b.secondary) ? -1 : asked.length - 1;
    return asked.map((b, i) => (
      <Fragment key={i}>
        {button(
          b.type,
          b.label,
          b.extra,
          b.disabled,
          b.secondary && i !== lead,
          !b.secondary || i === lead,
        )}
      </Fragment>
    ));
  };
  const phaseText = t(`world.ui.phase.${g.phase}` as WorldUiKey);
  // Rendering the panel first collects this phase's buttons in `asked`.
  const panel =
    g.phase === "finished" ? null : (
      <section className="world-action-panel">
        <div className="world-panel-label">
          <span>{t("world.ui.table.currentAction")}</span>
          <small>{phaseText}</small>
        </div>
        {me.out ? (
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
                {act(
                  "bid",
                  t("world.ui.table.confirmBid"),
                  { bid: +bid },
                  !Number.isSafeInteger(+bid) || +bid <= g.auction.bid || +bid > me.cash,
                )}
                {act("pass", t("world.ui.table.passAuction"), {}, false, true)}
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
                {act("pay", t("world.ui.table.payDebt"), {}, me.cash < g.debts[0].amount)}
                {liquidValue(g, g.self) < g.debts[0].amount &&
                  act("bankrupt", t("world.ui.table.declareBankrupt"), {}, false, true)}
              </>
            )}
          </>
        ) : g.phase === "mortgage" && g.mortgages ? (
          <>
            <h3>{t("world.ui.table.receiveTitle", { name: w.space(g.mortgages.tiles[0]) })}</h3>
            <p>{t("world.ui.table.receiveNote")}</p>
            {g.mortgages.player === g.self ? (
              <>
                {act(
                  "transfer-mortgage",
                  t("world.ui.table.redeemNow", { cost: mortgageCost(g.mortgages.tiles[0]) }),
                  { redeem: true },
                )}
                {act(
                  "transfer-mortgage",
                  t("world.ui.table.keepMortgage", {
                    cost: mortgageCost(g.mortgages.tiles[0], false),
                  }),
                  { redeem: false },
                  false,
                  true,
                )}
                {act("mortgage-debt", t("world.ui.table.raiseForInterest"), {}, false, true)}
              </>
            ) : (
              <p>{t("world.ui.table.waitFor", { name: g.players[g.mortgages.player].name })}</p>
            )}
          </>
        ) : mine && g.phase === "roll" ? (
          <>
            <h3>{me.jail ? t("world.ui.table.chooseRelease") : t("world.ui.table.rollMove")}</h3>
            <p>
              {me.jail ? t("world.ui.table.jailTry", { n: me.jail }) : t("world.ui.table.rollHelp")}
            </p>
            {act("roll", me.jail ? t("world.ui.table.tryDoubles") : t("world.ui.table.rollDice"))}
            {me.jail > 0 && (
              <>
                {act("bail", t("world.ui.table.bail50"), {}, me.cash < 50, true)}
                {act("jail-card", t("world.ui.table.useJailCard"), {}, !me.cards.length, true)}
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
            {act("buy", t("world.ui.table.buyIt"), {}, me.cash < SPACES[me.position].price!)}
            {act("auction", t("world.ui.table.toAuction"), {}, false, true)}
          </>
        ) : mine && g.phase === "card" ? (
          <>
            <div className="world-card-back">
              {g.draw === "chance" ? <Sparkles size={36} /> : <Mail size={36} />}
              <span>{w.space(g.draw === "chance" ? 7 : 2)}</span>
            </div>
            {act("draw", t("world.ui.table.drawEvent"))}
          </>
        ) : mine && g.phase === "manage" ? (
          <>
            <h3>{g.extra ? t("world.ui.table.doubles") : t("world.ui.table.manageOrEnd")}</h3>
            <p>{t("world.ui.table.manageHelp")}</p>
            {act("end", g.extra ? t("world.ui.table.rollAgain") : t("world.ui.table.endTurn"))}
          </>
        ) : (
          <>
            <h3>{t("world.ui.table.waitOthers")}</h3>
            <p>{t("world.ui.table.waitingFor", { name: current.name })}</p>
          </>
        )}
      </section>
    );
  return (
    <div
      className="ui-table world-table"
      data-fit={(!guide && g.phase !== "finished") || undefined}
    >
      {g.phase === "finished" && (
        <ResultPanel
          title={t("world.ui.table.winner", { name: g.players[g.winner!].name })}
          reason={t("world.ui.table.othersBankrupt")}
          onHome={onHome}
        />
      )}
      <header className="ui-table-status world-status">
        <TurnPerson g={g} line={t("world.ui.table.turnLine", { turn: g.turn, phase: phaseText })} />
        <div className="world-hint" role="status">
          {cashEvent && <Payment g={g} event={cashEvent} key={cashEvent.id} />}
          <span className="breathing-dot" />
          {presenting
            ? notice
            : g.phase === "auction"
              ? t("world.ui.table.auctionNotice")
              : notice || t("world.ui.table.tapDeed")}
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
        <BankStock g={g} />
      </header>
      <div className="ui-table-stage">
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
              onSelect={selectDeed}
              positions={positions}
              moving={moving}
              dice={shownDice}
              rolling={rolling}
              drawReady={mine && g.phase === "card" && !blocked}
              onDraw={() => void send({ type: "draw" })}
              guideDraw={guide?.action?.type === "draw"}
            />
          </WorldBoardViewport>
        </section>
      </div>
      <div className="ui-table-bottom">
        <div className="ui-table-context">
          {panel}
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
        </div>
        <section className="ui-table-dock world-dock" aria-label={t("world.ui.assets.mine")}>
          <p className="world-dock-purse">
            <Wallet size={17} />
            {t("world.ui.assets.cash", { cash: money(me.cash) })}
            <span>{t("world.ui.assets.netWorth", { amount: money(netWorth(g, g.self)) })}</span>
          </p>
          <div className="world-dock-group world-dock-deeds">
            <div className="world-dock-label">
              <h2>{t("world.ui.assets.mine")}</h2>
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
          </div>
          <div className="world-dock-turn">
            {!me.out && g.phase !== "finished" && (
              <UiButton
                className={`world-dock-trade${emphasis("offer")}`}
                disabled={blocked || ["auction", "mortgage"].includes(g.phase)}
                onClick={() => setTrade(true)}
              >
                <ArrowRightLeft size={16} />
                <span>{t("world.ui.table.tradeOpen")}</span>
              </UiButton>
            )}
            {dockButtons()}
          </div>
        </section>
      </div>
      <aside className="ui-table-side world-side">
        <PlayersTitle code={g.code} onInvite={onInvite} />
        <PlayerList
          g={g}
          cashEvent={cashEvent}
          locked={(i) => g.players[i].jail > 0 && !g.players[i].out}
        />
        {shownCard && (
          <section key={shownCard} className="world-event-card">
            <span>{w.space(cardById(shownCard).deck === "chance" ? 7 : 2)}</span>
            <Sparkles size={20} />
            <h3>{w.cardTitle(shownCard, true)}</h3>
            <p>{w.cardBody(shownCard, true)}</p>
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
              <dl>
                <div>
                  <dt>{t("world.ui.deed.price")}</dt>
                  <dd>$ {s.price}</dd>
                </div>
                {s.rent ? (
                  s.rent.map((r, i) => (
                    <div
                      key={i}
                      className={d.owner !== null && !d.mortgaged && d.level === i ? "current" : ""}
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
        <TableLog g={g} limit={8} />
        <TableChat g={g} busy={busy} send={send} />
      </aside>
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
