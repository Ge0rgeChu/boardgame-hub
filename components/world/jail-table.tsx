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
import { jailCard, timingLabel, type JailCard } from "@/lib/world/jail-cards";
import { balancedEvent } from "@/lib/world/balanced-cards";
import { EventFace } from "./event-face";
import { eventMs } from "@/lib/world/motion";
import type { Game } from "@/lib/world/game";
import type { Guide } from "./table";
import WorldBoard, { SpaceIcon, TokenIcon } from "./board";
import WorldBoardViewport from "./board-viewport";
import { Modal } from "../game-panels";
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
  const c = jailCard(id);
  return (
    <article className={`jail-card ${c.deck}`}>
      <header>
        <span>
          {c.timing === "free" ? "保留卡" : c.deck === "normal" ? "普通道具" : "超级道具"}
        </span>
        <small>{timingLabel[c.timing]}</small>
      </header>
      <div className="jail-card-art">
        <CardArt card={c} />
      </div>
      <h3>{c.title}</h3>
      <p>{c.body}</p>
      {footer && <footer>{footer}</footer>}
    </article>
  );
}

export default function JailTable({ g, send, busy, guide }: Props) {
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
    [discard, setDiscard] = useState<string[]>([]),
    [now, setNow] = useState(Date.now());
  const [positions, setPositions] = useState(g.players.map((p) => p.position)),
    [moving, setMoving] = useState<number | null>(null),
    [rolling, setRolling] = useState(false),
    [presenting, setPresenting] = useState(false),
    [notice, setNotice] = useState(""),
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
          setNotice(e.text);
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
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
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
    target = guide?.action;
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
      ? "须在本回合踩中这块已持有的地产。"
      : deed.mortgaged
        ? "先赎回抵押。"
        : deed.level === 5
          ? "已达到酒店等级。"
          : (deed.level === 4 ? bank.hotels < 1 : bank.houses < 1)
            ? "银行建筑已用完，等待其他玩家售回。"
            : me.cash < GROUPS[space.group!].cost
              ? "现金不足以支付本次升级。"
              : "";
  }
  const phase = {
    lobby: "准备",
    roll: "掷骰或使用移动牌",
    manage: "建设与行动",
    buy: "购买地产",
    card: v2 ? "翻开事件牌" : "投掷事件骰",
    auction: "全桌竞拍",
    debt: "筹款",
    mortgage: "接收抵押",
    finished: "资产结算",
    response: "回应窗口",
    choice: "等待选择",
    discard: "整理手牌",
  }[g.phase];
  const promptText = top
    ? `${g.players[top.actor].name} 打出「${jailCard(top.card).title}」`
    : prompt?.kind === "rent"
      ? `${g.players[prompt.reversed ? prompt.owner : prompt.player].name} 将向${g.players[prompt.reversed ? prompt.player : prompt.owner].name} 支付 ${prompt.cancelled ? 0 : prompt.amount} 租金`
      : prompt?.kind === "jail"
        ? `${g.players[prompt.player].name} 即将进入${prompt.prison === "super" ? "超级" : "普通"}监狱`
        : prompt?.kind === "purchase"
          ? `${g.players[prompt.player].name} 刚买下${SPACES[prompt.tile].name}`
          : prompt?.kind === "release"
            ? `${g.players[prompt.player].name} 正在办理出狱`
            : "等待回应";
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
              {g.phase === "finished" ? "本局已结束" : mine ? "轮到你了" : `${current.name} 的回合`}
            </strong>
            <small>
              第 {x.round} 轮 · {phase}
            </small>
          </div>
        </div>
        <div className="jail-edition">
          <ShieldAlert size={15} />
          {v2 ? "机会与命运 · 踩地建设" : "踩地建设 · 旧道具版"}
        </div>
        <div className="world-bank-stock">
          <House size={15} />
          {bank.houses}
          <Hotel size={15} />
          {bank.hotels}
          <small>银行剩余</small>
        </div>
      </div>
      {x.finalRound !== null && g.phase !== "finished" && (
        <div className="jail-final-round">
          <Clock size={15} />
          地产已全部售出 · 第 {x.finalRound} 轮结束结算（当前第 {x.round} 轮）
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
                {i === g.self && p.name !== "你" && <small>你</small>}
              </strong>
              <span>{p.out ? "已破产" : `$ ${money(p.cash)}`}</span>
              <small>
                {x.prison[i]
                  ? `${x.prison[i].kind === "super" ? "超级监狱" : "普通监狱"} · ${v2 ? "出狱尝试" : "留狱"} ${x.prison[i].stays}/${v2 ? 3 : 2}`
                  : `手牌 ${x.handCounts[i] ?? p.cards.length} 张`}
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
        <section ref={mapRef} tabIndex={-1} aria-label="棋盘区域" className="world-map-area">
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
                  {cashEvent.from === undefined ? "银行" : g.players[cashEvent.from].name}
                </span>
                <Coins size={16} />
                <strong>{cashEvent.amount}</strong>
                <ArrowRight size={15} />
                <span>{cashEvent.to === undefined ? "银行" : g.players[cashEvent.to].name}</span>
              </div>
            )}
            <span>{notice || "点选地产可查看当前租金和完整地契。"}</span>
          </div>
          {x.eventDie && (
            <div className="jail-event-die" key={`${g.turn}-${x.eventDie.kind}-${x.eventDie.face}`}>
              <Dices />
              <div>
                <small>
                  {x.eventDie.kind === "escape" ? "逃脱骰" : "抢劫骰"} · 第 {x.eventDie.face} 面
                </small>
                <strong>{x.eventDie.label}</strong>
              </div>
            </div>
          )}
        </section>
        <aside className="world-sidebar">
          {lastEvent && (
            <div className="world-last-event" key={g.lastCard}>
              <EventFace card={lastEvent} />
            </div>
          )}
          <section className="world-action-panel">
            <div className="world-panel-label">
              <span>当前行动</span>
              <small>{phase}</small>
            </div>
            {g.phase === "finished" ? (
              <div className="world-win">
                <Trophy size={36} />
                <h2>{x.winners.map((i) => g.players[i].name).join("、")} 获胜</h2>
                <p>{x.finishReason}</p>
                {g.host === me.id && button("再开一局", { type: "rematch" })}
              </div>
            ) : g.phase === "response" ? (
              <div className="jail-response">
                <ShieldAlert size={25} />
                <h3>{promptText}</h3>
                {top && (
                  <div className="jail-declared-card">
                    <CardArt card={jailCard(top.card)} size={28} />
                    <p>{jailCard(top.card).body}</p>
                    {declaredTargets(g, top.action) && (
                      <strong>目标：{declaredTargets(g, top.action)}</strong>
                    )}
                  </div>
                )}
                <p>
                  可使用下方适用的响应牌，或确认继续。
                  {!guide &&
                    `剩余 ${Math.max(0, Math.ceil((x.deadline - now) / 1000))} 秒，超时自动放弃响应。`}
                </p>
                {top && (
                  <div className="jail-stack">
                    {x.stack.map((f, i) => (
                      <span key={f.card}>
                        {i + 1}. {g.players[f.actor].name} · {jailCard(f.card).title}
                      </span>
                    ))}
                    <small>后出的牌先结算</small>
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
                      {jailCard(id).title}
                    </button>
                  ))}
                </div>
                {button(
                  x.passed.includes(g.self) ? "已确认，等待朋友" : "不出牌，继续结算",
                  { type: "respond-pass" },
                  x.passed.includes(g.self),
                  true,
                )}
                <small>
                  尚未确认：
                  {g.players
                    .filter((_, i) => !x.passed.includes(i))
                    .map((p) => p.name)
                    .join("、") || "无"}
                </small>
              </div>
            ) : g.phase === "choice" && prompt ? (
              <>
                <h3>{g.players[prompt.player].name} 需要选择</h3>
                {prompt.kind === "itinerary" ? (
                  <>
                    <p>临时行程：领取 25，或前进 1–3 格。移动后照常买地、付租或触发事件。</p>
                    {prompt.player === g.self && (
                      <>
                        {button("领取补贴 25", { type: "choose", choice: "cash" })}
                        {[1, 2, 3].map((n) => (
                          <div key={n}>
                            {button(
                              `前进 ${n} 格 · ${jailSpaceName((me.position + n) % 40, 2)}`,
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
                    <p>付给{g.players[prompt.sender].name} 100，或进入其超级监狱。</p>
                    {prompt.player === g.self && (
                      <>
                        {button("支付 100", { type: "choose", choice: "pay" }, me.cash < 100)}
                        {button("进入超级监狱", { type: "choose", choice: "jail" }, false, true)}
                      </>
                    )}
                  </>
                ) : prompt.kind === "mortgage" ? (
                  <>
                    <p>接收{SPACES[prompt.tile].name}：可直接赎回，也可付利息保留抵押。</p>
                    {prompt.player === g.self && (
                      <>
                        {button(
                          `赎回 · ${mortgageCost(prompt.tile)}`,
                          { type: "choose", choice: "redeem" },
                          me.cash < mortgageCost(prompt.tile),
                        )}
                        {button(
                          `保留抵押 · 利息 ${mortgageCost(prompt.tile, false)}`,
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
                <h3>回合结束，保留六张牌</h3>
                <p>
                  {mine
                    ? `在下方勾选 ${me.cards.length - 6} 张弃牌。`
                    : `等待${current.name} 整理手牌。`}
                </p>
                {mine &&
                  button(
                    `弃掉所选 ${discard.length} 张`,
                    { type: "discard", cards: discard },
                    discard.length !== me.cards.length - 6,
                  )}
              </>
            ) : g.phase === "debt" ? (
              <>
                <h3>{g.players[g.debts[0].from].name} 需要筹款</h3>
                <div className="world-price">
                  <small>{g.debts[0].reason}</small>
                  <strong>$ {g.debts[0].amount}</strong>
                  <span>
                    收款方：{g.debts[0].to === null ? "银行" : g.players[g.debts[0].to!].name}
                  </span>
                </div>
                {g.debts[0].from === g.self && (
                  <>
                    <p>
                      现金 {me.cash} ·{" "}
                      {me.cash >= g.debts[0].amount
                        ? "已足够支付欠款。"
                        : `还差 ${g.debts[0].amount - me.cash}。可卖房、抵押、交易或使用收款牌筹款。`}
                    </p>
                    {button("支付欠款", { type: "pay" }, me.cash < g.debts[0].amount)}
                    {liquidValue(g, g.self) < g.debts[0].amount &&
                      button("确认破产并结算本局", { type: "bankrupt" }, false, true)}
                  </>
                )}
              </>
            ) : g.phase === "auction" && g.auction ? (
              <>
                <h3>竞拍 · {SPACES[g.auction.tile].name}</h3>
                <div className="world-price">
                  <small>当前最高价</small>
                  <strong>$ {g.auction.bid}</strong>
                  <span>
                    {g.auction.leader === null
                      ? "尚无人出价"
                      : `${g.players[g.auction.leader].name} 领先`}
                  </span>
                </div>
                {g.auction.passed.includes(g.self) ? (
                  <p>你已退出本次拍卖。</p>
                ) : g.auction.leader === g.self ? (
                  <p>你暂时领先，等候其他玩家。</p>
                ) : (
                  <>
                    <label className="world-field">
                      你的出价
                      <input
                        aria-label="竞拍出价"
                        type="number"
                        min={g.auction.bid + 1}
                        max={me.cash}
                        value={bid}
                        onChange={(e) => setBid(e.target.value)}
                      />
                    </label>
                    {button(
                      "确认出价",
                      { type: "bid", bid: +bid },
                      !Number.isSafeInteger(+bid) || +bid <= g.auction.bid || +bid > me.cash,
                    )}
                    {button("退出本次拍卖", { type: "pass" }, false, true)}
                  </>
                )}
              </>
            ) : presenting ? (
              <>
                <h3>{rolling ? "骰子正在落定…" : "棋桌正在结算"}</h3>
                <p>{notice}</p>
              </>
            ) : mine && g.phase === "roll" ? (
              prison ? (
                v2 ? (
                  <>
                    <div className="jail-prison-stamp">
                      <LockKeyhole size={30} />
                      <strong>监狱</strong>
                    </div>
                    <p>
                      已尝试 {prison.stays}/3 次。掷出对子后按点数前进，不再加掷；第三次失败先付
                      50，再按点数前进。
                    </p>
                    {button("尝试掷对子", { type: "roll" })}
                    {button("支付 50 出狱", { type: "bail" }, false, true)}
                    {me.cards
                      .filter((id) => balancedEvent(id)?.effect === "free")
                      .map((id) => (
                        <div key={id}>
                          {button("使用免费出狱卡", { type: "jail-card", card: id }, false, true)}
                        </div>
                      ))}
                  </>
                ) : (
                  <>
                    <div className="jail-prison-stamp">
                      <LockKeyhole size={30} />
                      <strong>{prison.kind === "super" ? "超级监狱" : "普通监狱"}</strong>
                    </div>
                    <p>
                      已经留狱 {prison.stays} 次。
                      {prison.stays < 2 ? "可再留狱拿牌，也可现在出狱。" : "本回合必须出狱。"}
                    </p>
                    {prison.stays < 2 && button("留狱，领取一张牌", { type: "stay" })}
                    {button(
                      `支付 ${prison.kind === "super" ? 300 : 100} 出狱`,
                      { type: "bail" },
                      false,
                      true,
                    )}
                    {prison.kind === "super" &&
                      button(
                        "交出本次关押所得全部牌",
                        { type: "bail-cards" },
                        !!prison.broken ||
                          !prison.collected.length ||
                          !prison.collected.every((id) => me.cards.includes(id)),
                        true,
                      )}
                    {prison.broken && <small>本次关押得到的牌已有转出或使用，只能付费出狱。</small>}
                  </>
                )
              ) : (
                <>
                  <h3>掷骰，前往下一格</h3>
                  <p>
                    {x.initialRoll
                      ? "也可使用一张已可用的移动牌替代本次掷骰。"
                      : "这是双骰加掷，不能再用移动牌代替。"}
                  </p>
                  {button("掷骰子", { type: "roll" })}
                </>
              )
            ) : mine && g.phase === "buy" ? (
              <>
                <h3>{SPACES[me.position].name}</h3>
                <div className="world-price">
                  <small>印刷地价</small>
                  <strong>$ {SPACES[me.position].price}</strong>
                </div>
                <p>刚买下的地产本次不能普通升级。</p>
                {button("买下这块地产", { type: "buy" }, me.cash < SPACES[me.position].price!)}
                {button("交给银行拍卖", { type: "auction" }, false, true)}
              </>
            ) : mine && g.phase === "card" ? (
              v2 ? (
                <>
                  <BookOpen size={32} />
                  <h3>{g.draw === "chance" ? "机会" : "命运"}</h3>
                  <p>翻开顶牌并执行。普通事件回到牌堆底，免费出狱卡留在手中。</p>
                  {button("翻开这张牌", { type: "draw" })}
                </>
              ) : (
                <>
                  <Dices size={32} />
                  <h3>{g.draw === "chance" ? "逃脱骰" : "抢劫骰"}</h3>
                  <p>
                    {g.draw === "chance"
                      ? "三个面获得普通牌，三个面入狱。"
                      : "四个面获得现金，两个面入狱。"}
                  </p>
                  {button("投掷事件骰", { type: "event-roll" })}
                </>
              )
            ) : mine && g.phase === "manage" ? (
              <>
                <h3>{x.build ? "这次可以付费升级" : "本次落点已处理"}</h3>
                {x.build ? (
                  <>
                    <p>{SPACES[x.build.tile].name} · 仅此落点可升一级。</p>
                    {button(
                      `升级一次 · ${GROUPS[SPACES[x.build.tile].group!].cost}`,
                      { type: "build", tile: x.build.tile },
                      !!buildReason(x.build.tile),
                    )}
                    {buildReason(x.build.tile) && (
                      <p className="jail-card-reason">{buildReason(x.build.tile)}</p>
                    )}
                  </>
                ) : (
                  <p>可以使用已可用的主动牌，或处理资产和交易。</p>
                )}
                {button(
                  g.extra && !prison ? "继续双骰加掷" : "结束回合",
                  { type: "end" },
                  false,
                  true,
                )}
              </>
            ) : (
              <>
                <h3>等候{current.name}</h3>
                <p>你可以查看地契、参与交易；出现响应窗口时可出相应手牌。</p>
              </>
            )}
            {g.phase !== "finished" && (
              <button
                className={`world-trade-open${emphasize({ type: "offer" })}`}
                disabled={blocked || !allowedManage || !!g.offer}
                onClick={() => setTrade(true)}
              >
                <ArrowRightLeft size={16} />
                与玩家交易
                <ArrowRight size={14} />
              </button>
            )}
          </section>
          {g.offer && (
            <section className="world-offer">
              <h3>{g.players[g.offer.from].name} 的报价</h3>
              <p>给出：{offerText(g.offer.give, g.offer.cashGive, g.offer.cardGive)}</p>
              <p>希望得到：{offerText(g.offer.want, g.offer.cashWant, g.offer.cardWant)}</p>
              <small>交易对象：{g.players[g.offer.to].name} · 建筑随地转移</small>
              {g.offer.to === g.self &&
                button("接受交易", { type: "accept", id: g.offer.id }, !allowedManage)}
              {[g.offer.from, g.offer.to].includes(g.self) &&
                button(
                  g.offer.from === g.self ? "撤回报价" : "拒绝报价",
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
            aria-label="所选地块详情"
            style={
              {
                "--district": s.group === undefined ? "#9eb8b1" : GROUPS[s.group].color,
              } as React.CSSProperties
            }
          >
            <button className="world-back-board" onClick={() => reveal(mapRef.current)}>
              返回棋盘
            </button>
            <div className="world-deed-top">
              <span>{s.group === undefined ? "地块说明" : GROUPS[s.group].name}</span>
              <SpaceIcon id={selected} jail={!v2} />
              <h3>
                {v2
                  ? jailSpaceName(selected, 2)
                  : [4, 38].includes(selected)
                    ? "前往普通监狱"
                    : selected === 30
                      ? "入狱格 / 超级监狱"
                      : s.kind === "chance"
                        ? "逃脱骰"
                        : s.kind === "chest"
                          ? "抢劫骰"
                          : s.name}
              </h3>
            </div>
            {d ? (
              <>
                <div className="world-deed-owner">
                  {d.owner === null ? "银行持有" : `${g.players[d.owner].name} 的地产`}
                  {d.mortgaged ? " · 已抵押" : ""}
                </div>
                <div className="world-current-rent">
                  <span>当前租金</span>
                  <strong>
                    {d.owner === null
                      ? "尚未售出"
                      : d.mortgaged
                        ? "不收租"
                        : s.kind === "utility"
                          ? `骰点 × ${rent(g, selected, 1)}`
                          : `$ ${rent(g, selected)}`}
                  </strong>
                  <small>已计入建筑与整组加成，翻倍效果不相乘</small>
                </div>
                <dl>
                  <div>
                    <dt>购买价 / 抵押值</dt>
                    <dd>
                      {s.price} / {s.price! / 2}
                    </dd>
                  </div>
                  {s.rent ? (
                    s.rent.map((r, i) => (
                      <div key={i} className={i === d.level ? "current" : ""}>
                        <dt>{["空地", "一房", "两房", "三房", "四房", "酒店"][i]}印刷租金</dt>
                        <dd>{r}</dd>
                      </div>
                    ))
                  ) : (
                    <div>
                      <dt>{s.kind === "rail" ? "车站数量决定租金" : "按本次移动骰点计租"}</dt>
                      <dd>{s.kind === "rail" ? "25 / 50 / 100 / 200" : "×4 / ×10"}</dd>
                    </div>
                  )}
                  {s.group !== undefined && (
                    <div>
                      <dt>每次升级费用</dt>
                      <dd>{GROUPS[s.group].cost}</dd>
                    </div>
                  )}
                </dl>
                {s.kind === "street" && (
                  <p className="world-deed-note">
                    普通升级须踩中本地，每次付费升一级；不需整组、不需均匀。
                    {v2 ? "完整同色组仅空地租金 ×2；有建筑按地契金额。" : "整组让所有等级租金 ×2。"}
                  </p>
                )}
                {own && g.phase !== "finished" && (
                  <div className="world-deed-actions">
                    {s.kind === "street" && (
                      <>
                        {button(
                          d.level === 4 ? "升级酒店" : "付费升级",
                          { type: "build", tile: selected },
                          animationBlocked || !!buildReason(selected),
                        )}
                        {button(
                          "售回一层",
                          { type: "sell", tile: selected },
                          !canManageAssets || d.level === 0 || (d.level === 5 && bank.houses < 4),
                          false,
                        )}
                        {d.level > 0 &&
                          button(
                            "售回本地全部建筑",
                            { type: "sell-all", tile: selected },
                            !canManageAssets,
                            true,
                          )}
                      </>
                    )}
                    {button(
                      d.mortgaged ? `赎回 · ${mortgageCost(selected)}` : `抵押 · +${s.price! / 2}`,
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
                    ? "正向经过或到达领 200；入狱瞬移不领。"
                    : selected === 20
                      ? "免费休息，不领额外奖金。"
                      : selected === 10
                        ? "普通经过或落点只算探访，不发牌；关押后可付 50、用出狱卡或尝试对子。"
                        : selected === 30
                          ? "直接前往 10 号监狱，本回合不再移动，不发牌。"
                          : s.kind === "tax"
                            ? `向银行缴纳 ${s.amount}。`
                            : s.kind === "chance"
                              ? "翻开一张机会并立即执行；24 张中有 4 张道具奖励。"
                              : "翻开一张命运并立即执行；24 张中有 4 张道具奖励。"
                  : selected === 0
                    ? "正向经过或到达领 200；入狱瞬移不领。"
                    : selected === 20
                      ? "休息，无费用、无奖金。"
                      : selected === 10
                        ? "普通路过或停留抽一张普通牌。入狱则按关押规则抽牌，不重复领取。"
                        : [4, 30, 38].includes(selected)
                          ? "落点会送你进普通监狱。超级监狱位于 30 号角，只有道具牌能送入；从这里出狱不会再次触发入狱。"
                          : s.kind === "chance"
                            ? "逃脱骰六面：1 牌、1 牌、2 牌、入狱、入狱、入狱。"
                            : "抢劫骰六面：100、200、50、50、入狱、入狱。"}
              </p>
            )}
          </section>
        </aside>
      </div>
      <section className="jail-hand">
        <div className="world-section-heading">
          <div>
            <h2>
              你的道具牌 <small>{me.cards.length} / 6</small>
            </h2>
          </div>
          <p>
            {v2
              ? `主动道具 ${x.activeUsed ? 1 : 0}/1 · 新道具下个正常回合可用 · 保留卡可用于出狱`
              : "新牌等下个正常回合 · 回合结束弃超额牌"}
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
              aria-label={`${mine && g.phase === "discard" ? (discard.includes(id) ? "取消弃牌" : "选择弃牌") : "查看道具"} ${jailCard(id).title}`}
            >
              <CardFace
                id={id}
                footer={
                  mine && g.phase === "discard" ? (
                    discard.includes(id) ? (
                      <>
                        <Check size={14} />
                        将弃掉
                      </>
                    ) : (
                      "点击选择弃牌"
                    )
                  ) : mature(g, g.self, id) ? (
                    <>
                      <Sparkles size={14} />
                      {timingLabel[jailCard(id).timing]}
                    </>
                  ) : (
                    <>
                      <Clock size={14} />
                      下一正常回合可用
                    </>
                  )
                }
              />
            </button>
          ))}
          {!me.cards.length && (
            <p className="world-empty">
              {v2
                ? "开局没有道具。机会、命运中的随行锦囊会给一张普通道具。"
                : "暂时没有道具牌。路过监狱、投掷逃脱骰或留狱可获得。"}
            </p>
          )}
        </div>
        <details className="jail-wallet">
          <summary>我的纸钞面额（仅自己可见）</summary>
          <div>
            {[500, 100, 50, 20, 10, 5, 1].map((v) => (
              <span key={v}>
                ${v}
                <b>×{(x.notes[g.self] ?? []).filter((n) => n === v).length}</b>
              </span>
            ))}
          </div>
          <small>
            {v2
              ? "纸钞由银行自动找零；摸走纸钞最多向一人收取 50。"
              : "付款使用现有纸钞并由银行找零；“摸走纸钞”抽取其中随机一张。"}
          </small>
        </details>
      </section>
      <section className="world-assets">
        <div className="world-section-heading">
          <h2>你的地产</h2>
          <p>
            现金 {money(me.cash)} · 当前资产分 {money(score(g, g.self))}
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
              <strong>{s.name}</strong>
              <small>
                {g.deeds[s.id].mortgaged
                  ? "抵押"
                  : g.deeds[s.id].level === 5
                    ? "酒店"
                    : `${g.deeds[s.id].level} 房`}
              </small>
            </button>
          ))}
        </div>
      </section>
      {g.phase === "finished" && (
        <section className="jail-results">
          <h2>最终资产清单</h2>
          <p>
            现金 + 地价（抵押计一半）+ 建筑原价 −
            待付出狱费。并列依次比现金、未抵押地价，仍相同共同获胜。
          </p>
          <table>
            <thead>
              <tr>
                <th>玩家</th>
                <th>现金</th>
                <th>地产与建筑</th>
                <th>监狱扣分</th>
                <th>资产分</th>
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
                        获胜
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
                  <td>{p.out ? "破产" : score(g, i)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <div className="world-bottom">
        <section>
          <h3>对局记录</h3>
          <ol>
            {g.log
              .slice(-12)
              .reverse()
              .map((l, i) => (
                <li key={`${g.log.length}-${i}`}>{l}</li>
              ))}
          </ol>
        </section>
        <section>
          <h3>桌边聊天</h3>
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
              aria-label="聊天消息"
              value={chat}
              maxLength={180}
              onChange={(e) => setChat(e.target.value)}
              placeholder="说点什么…"
            />
            <button aria-label="发送聊天" disabled={busy || chatPending || !chat.trim()}>
              <Send size={17} />
            </button>
          </form>
        </section>
      </div>
      <Modal
        open={!!card}
        onClose={() => setCard(null)}
        title={card ? jailCard(card).title : "道具牌"}
        description="只有满足卡面上的使用时机，才能打出这张牌。"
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
        title="提出交易"
        description="现金、地产、已可用的道具均可协商交换；建筑随地转移。"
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

function offerText(tiles: number[], cash: number, cards: string[]) {
  return (
    [
      ...tiles.map((t) => SPACES[t].name),
      ...(cash ? [`现金 ${cash}`] : []),
      ...cards.map((c) => jailCard(c).title),
    ].join("、") || "无"
  );
}
function declaredTargets(g: View, a: Action) {
  const c = jailCard(a.card!),
    parts: string[] = [];
  if (["player", "swap", "swap2"].includes(c.target))
    parts.push(
      c.id === "blackmail" && a.choice === "all" ? "全体其他玩家" : (g.players[a.to!]?.name ?? ""),
    );
  if (
    ["own", "other", "unowned", "space", "group", "bank-swap"].includes(c.target) &&
    c.id !== "robbery" &&
    SPACES[a.tile!]
  )
    parts.push(jailSpaceName(a.tile!));
  if (a.give?.length) parts.push(`交出 ${a.give.map((t) => SPACES[t].name).join("、")}`);
  if (a.want?.length) parts.push(`取得 ${a.want.map((t) => SPACES[t].name).join("、")}`);
  if (c.id === "zoning") parts.push(`${a.count} 栋房屋`);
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
        throw Error("在自己回合开始、仍在监狱时使用。");
    } else validateCard(g as unknown as Game, g.self, action);
  } catch (e) {
    error = e instanceof Error ? e.message : "当前不可用";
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
            收取方式
            <select value={choice} onChange={(e) => setChoice(e.target.value)}>
              <option value="one">指定一人付 150</option>
              <option value="all">其余每人付 50</option>
            </select>
          </label>
        )}
        {needsPlayer && !(c.id === "blackmail" && choice === "all") && (
          <label className="world-field">
            目标玩家
            <select
              aria-label="目标玩家"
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
              目标地点
              <select aria-label="目标地点" value={tile} onChange={(e) => setTile(+e.target.value)}>
                <option value={-1}>请选择地块</option>
                {tiles.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id}. {jailSpaceName(s.id, g.j!.version)}
                    {s.price ? ` · ${s.price}` : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
        {["swap", "swap2", "bank-swap"].includes(c.target) && (
          <div className="jail-tile-choices">
            <h4>你交出的地产</h4>
            {SPACES.filter((s) => g.deeds[s.id]?.owner === g.self).map((s) => (
              <label key={s.id} className="world-check">
                <input
                  type="checkbox"
                  checked={give.includes(s.id)}
                  onChange={() => toggle(give, s.id, setGive)}
                />
                {s.name}
              </label>
            ))}
          </div>
        )}
        {["swap", "swap2"].includes(c.target) && (
          <div className="jail-tile-choices">
            <h4>对方交出的地产</h4>
            {SPACES.filter((s) => g.deeds[s.id]?.owner === to).map((s) => (
              <label key={s.id} className="world-check">
                <input
                  type="checkbox"
                  checked={want.includes(s.id)}
                  onChange={() => toggle(want, s.id, setWant)}
                />
                {s.name}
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
                  从{p.name}取得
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
                    <option value={-1}>选择一块地产</option>
                    {SPACES.filter((s) => g.deeds[s.id]?.owner === i).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
              ),
          )}
        {c.id === "zoning" && (
          <label className="world-field">
            免费建造数量
            <select
              aria-label="免费建造数量"
              value={count}
              onChange={(e) => setCount(+e.target.value)}
            >
              <option value={1}>一栋房屋</option>
              <option value={2}>两栋房屋</option>
            </select>
          </label>
        )}
        <p className={error ? "jail-card-reason" : "jail-card-valid"} role="status">
          {error ||
            (c.timing === "free"
              ? "使用后回到原牌堆底，并可正常掷骰。"
              : "可以使用。提交后进入全桌响应窗口。")}
        </p>
        <button
          className={`primary ${preset ? "guide-emphasis" : ""}`}
          disabled={disabled || sending || !!error}
        >
          打出这张牌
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
        交易对象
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
            <h3>{other ? "你希望得到" : "你愿意给出"}</h3>
            <label className="world-field">
              现金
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
                {s.name} · {g.deeds[s.id].mortgaged ? "抵押" : `${g.deeds[s.id].level} 级`}
              </label>
            ))}
          </section>
        ))}
      </div>
      <h4>你愿意转让的已可用的道具</h4>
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
            {jailCard(id).title}
          </label>
        ))}
      <p className="small-note">
        对手手牌保密；想换取某张牌时，可让持牌方发起包含它的报价。接收抵押地另选付息保留或赎回；获得的牌下一正常回合可用。
      </p>
      <button
        className={`primary ${preset ? "guide-emphasis" : ""}`}
        disabled={disabled || sending || !!g.offer}
      >
        发出交易提议
        <ArrowRight size={16} />
      </button>
    </form>
  );
}
