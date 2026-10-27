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
import WorldBoard, { TokenIcon, SpaceIcon } from "./board";
import JailTable from "./jail-table";

import { Modal } from "../game-panels";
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
      toast.error("消息未发送，内容已保留，请重试。");
    } finally {
      chatPending.current = false;
      setChatSending(false);
    }
  }
  const [positions, setPositions] = useState(g.players.map((p) => p.position)),
    [moving, setMoving] = useState<number | null>(null),
    [rolling, setRolling] = useState(false),
    [presenting, setPresenting] = useState(false),
    [notice, setNotice] = useState(""),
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
          setNotice(e.text);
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
    bank = stock(g);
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
  const phaseText = {
    response: "回应道具牌",
    choice: "作出选择",
    discard: "整理手牌",
    lobby: "准备出发",
    roll: "掷骰出发",
    manage: "管理资产",
    buy: "购买地产",
    card: "抽取事件",
    auction: "全桌拍卖",
    debt: "筹款偿债",
    mortgage: "接收抵押地产",
    finished: "对局结束",
  }[g.phase];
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
              {g.phase === "finished" ? "本局已结束" : mine ? "轮到你了" : `${current.name} 的回合`}
            </strong>
            <small>
              第 {g.turn} 回合 · {phaseText}
            </small>
          </div>
        </div>
        <div className="world-dice">
          <span>
            {rolling
              ? "掷骰中"
              : shownDice.length
                ? `${shownDice[0]} + ${shownDice[1]} = ${shownDice[0] + shownDice[1]}`
                : "准备启程"}
          </span>
        </div>
        <div className="world-bank-stock">
          <House size={15} />
          {bank.houses}
          <Hotel size={15} />
          {bank.hotels}
          <small>银行剩余</small>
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
                {i === g.self && p.name !== "你" && <small>你</small>}
              </strong>
              <span>{p.out ? "已破产" : `$ ${money(p.cash)}`}</span>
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
        <section ref={mapRef} tabIndex={-1} aria-label="棋盘区域" className="world-map-area">
          <div className="world-map-tools">
            <span>40 站 · 世界巡游</span>
            <button onClick={() => setZoom((v) => !v)}>{zoom ? "适应窗口" : "放大棋盘"}</button>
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
                  {cashEvent.from === undefined ? "银行" : g.players[cashEvent.from].name}
                </span>
                <Coins size={17} />
                <strong>{money(cashEvent.amount!)}</strong>
                <ArrowRight size={16} />
                <span>{cashEvent.to === undefined ? "银行" : g.players[cashEvent.to].name}</span>
              </div>
            ) : null}
            <span className="breathing-dot" />
            {presenting
              ? notice
              : g.phase === "auction"
                ? "拍卖中：所有人都可以出价，退出后本次不能再加入。"
                : notice || "点击地图上的地块，查看地契。"}
          </div>
        </section>
        <aside className="world-sidebar">
          <section className="world-action-panel">
            <div className="world-panel-label">
              <span>当前操作</span>
              <small>{phaseText}</small>
            </div>
            {g.phase === "finished" ? (
              <div className="world-win">
                <Trophy size={38} />
                <h2>{g.players[g.winner!].name} 获胜</h2>
                <p>其他玩家均已破产，本局结束。</p>
              </div>
            ) : me.out ? (
              <>
                <h3>你已破产</h3>
                <p>你已破产，可以继续观看朋友们的对局。</p>
              </>
            ) : presenting ? (
              <>
                <h3>{rolling ? "骰子正在落定…" : "正在移动和结算"}</h3>
                <p>{notice}</p>
              </>
            ) : g.phase === "auction" && g.auction ? (
              <>
                <h3>竞拍 · {SPACES[g.auction.tile].name}</h3>
                <div className="world-price">
                  <small>当前最高价</small>
                  <strong>$ {money(g.auction.bid)}</strong>
                  <span>
                    {g.auction.leader === null
                      ? "尚无人出价"
                      : g.players[g.auction.leader].name + " 领先"}
                  </span>
                </div>
                {g.auction.passed.includes(g.self) ? (
                  <p>你已退出这次拍卖。</p>
                ) : g.auction.leader === g.self ? (
                  <p>你暂时领先，等待其他人出价或退出。</p>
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
                      "bid",
                      "确认出价",
                      { bid: +bid },
                      !Number.isSafeInteger(+bid) || +bid <= g.auction.bid || +bid > me.cash,
                    )}
                    {button("pass", "退出本次拍卖", {}, false, true)}
                  </>
                )}
              </>
            ) : g.phase === "debt" ? (
              <>
                <h3>{g.players[g.debts[0].from].name} 需要筹款</h3>
                <div className="world-price">
                  <small>{g.debts[0].reason}</small>
                  <strong>$ {money(g.debts[0].amount)}</strong>
                  <span>
                    支付给 {g.debts[0].to === null ? "银行" : g.players[g.debts[0].to].name}
                  </span>
                </div>
                {g.debts[0].from === g.self && (
                  <>
                    <div className="world-cash-gap">
                      <span>
                        可用现金 <b>$ {money(me.cash)}</b>
                      </span>
                      <span>
                        {me.cash < g.debts[0].amount ? (
                          <>
                            <span>还需筹集</span>
                            <b>$ {money(g.debts[0].amount - me.cash)}</b>
                          </>
                        ) : (
                          <b>现金足够支付欠款</b>
                        )}
                      </span>
                    </div>
                    <p>点击下面的地产卖房或抵押，也可以与朋友交易。</p>
                    {button("pay", "支付欠款", {}, me.cash < g.debts[0].amount)}
                    {liquidValue(g, g.self) < g.debts[0].amount &&
                      button("bankrupt", "确认无力偿还，破产退出", {}, false, true)}
                  </>
                )}
              </>
            ) : g.phase === "mortgage" && g.mortgages ? (
              <>
                <h3>接收 · {SPACES[g.mortgages.tiles[0]].name}</h3>
                <p>接收抵押地产须立即付利息。现在赎回只付一次利息；保留后再赎回会另付一次。</p>
                {g.mortgages.player === g.self ? (
                  <>
                    {button(
                      "transfer-mortgage",
                      `立即赎回 · ${mortgageCost(g.mortgages.tiles[0])}`,
                      { redeem: true },
                    )}
                    {button(
                      "transfer-mortgage",
                      `保留抵押 · ${mortgageCost(g.mortgages.tiles[0], false)}`,
                      { redeem: false },
                      false,
                      true,
                    )}
                    {button("mortgage-debt", "需要筹款付利息", {}, false, true)}
                  </>
                ) : (
                  <p>等待 {g.players[g.mortgages.player].name} 处理。</p>
                )}
              </>
            ) : mine && g.phase === "roll" ? (
              <>
                <h3>{me.jail ? "选择出狱方式" : "掷骰并移动"}</h3>
                <p>
                  {me.jail
                    ? `第 ${me.jail} 次机会：双骰即可出狱；第三次失败需支付 50。`
                    : "掷出两颗骰子，沿棋盘前进。经过启程广场领取 200。"}
                </p>
                {button("roll", me.jail ? "尝试掷双骰" : "掷骰子")}
                {me.jail > 0 && (
                  <>
                    {button("bail", "支付 50 保释", {}, me.cash < 50, true)}
                    {button("jail-card", "使用免费出狱卡", {}, !me.cards.length, true)}
                  </>
                )}
              </>
            ) : mine && g.phase === "buy" ? (
              <>
                <h3>{SPACES[me.position].name}</h3>
                <p>这块地还没有主人。买下它，或者邀请全桌竞拍。</p>
                <div className="world-price">
                  <small>购入价格</small>
                  <strong>$ {SPACES[me.position].price}</strong>
                </div>
                {button("buy", "买下这块地产", {}, me.cash < SPACES[me.position].price!)}
                {button("auction", "交给银行拍卖", {}, false, true)}
              </>
            ) : mine && g.phase === "card" ? (
              <>
                <div className="world-card-back">
                  {g.draw === "chance" ? <Sparkles size={36} /> : <Mail size={36} />}
                  <span>{g.draw === "chance" ? "旅行奇遇" : "城市来信"}</span>
                </div>
                {button("draw", "翻开事件卡")}
              </>
            ) : mine && g.phase === "manage" ? (
              <>
                <h3>{g.extra ? "双骰！你可以再掷一次" : "管理地产或结束回合"}</h3>
                <p>先管理地产或发起交易，准备好后继续。</p>
                {button("end", g.extra ? "继续掷骰" : "结束回合")}
              </>
            ) : (
              <>
                <h3>等待其他玩家</h3>
                <p>等待 {current.name} 完成行动。你仍可以查看地产与管理允许的资产。</p>
              </>
            )}
            {!me.out && g.phase !== "finished" && (
              <button
                className={`world-trade-open${emphasis("offer")}`}
                disabled={blocked || ["auction", "mortgage"].includes(g.phase)}
                onClick={() => setTrade(true)}
              >
                <ArrowRightLeft size={16} />
                与玩家交易
                <ArrowRight size={14} />
              </button>
            )}
          </section>
          {shownCard && (
            <section key={shownCard} className="world-event-card">
              <span>{cardById(shownCard).deck === "chance" ? "旅行奇遇" : "城市来信"}</span>
              <Sparkles size={20} />
              <h3>{cardById(shownCard).title}</h3>
              <p>{cardById(shownCard).body}</p>
            </section>
          )}
          {g.offer && (
            <section className="world-offer">
              <h3>{g.players[g.offer.from].name} 的交易提议</h3>
              <p>给出：{offerText(g.offer.give, g.offer.cashGive, g.offer.cardGive)}</p>
              <p>换取：{offerText(g.offer.want, g.offer.cashWant, g.offer.cardWant)}</p>
              <small>对象：{g.players[g.offer.to].name} · 抵押地产按保留抵押收取利息</small>
              {g.offer.to === g.self && button("accept", "接受交易", { id: g.offer.id })}
              {[g.offer.from, g.offer.to].includes(g.self) &&
                button(
                  "reject",
                  g.offer.from === g.self ? "撤回报价" : "拒绝报价",
                  { id: g.offer.id },
                  false,
                  true,
                )}
            </section>
          )}
          <section
            ref={deedRef}
            tabIndex={-1}
            aria-label="所选地块详情"
            className="world-deed"
            style={
              {
                "--district": s.group === undefined ? "#9eb8b1" : GROUPS[s.group].color,
              } as React.CSSProperties
            }
          >
            <button className="world-back-board" onClick={() => revealPanel(mapRef.current)}>
              返回棋盘
            </button>
            <div className="world-deed-top">
              <span>{s.group !== undefined ? GROUPS[s.group].name : "地块说明"}</span>
              <SpaceIcon id={selected} />
              <h3>{s.name}</h3>
              <small>{s.en}</small>
            </div>
            {d ? (
              <>
                <div className="world-deed-owner">
                  {d.owner === null ? "银行持有" : `${g.players[d.owner].name} 的地产`}
                  {d.mortgaged ? " · 已抵押" : ""}
                </div>
                <div className="world-current-rent">
                  <span>当前常规租金</span>
                  <strong>
                    {d.owner === null
                      ? "尚未售出"
                      : d.mortgaged
                        ? "不收租"
                        : s.kind === "utility"
                          ? `骰点 × ${rent(g, selected, 1)}`
                          : `$ ${money(rent(g, selected))}`}
                  </strong>
                  <small>
                    {d.mortgaged
                      ? "赎回后恢复收租"
                      : d.owner === null
                        ? "购买后开始收租"
                        : s.kind === "utility" || s.kind === "rail"
                          ? "事件卡可能另有租金倍率"
                          : "已计入整组加成与建筑等级"}
                  </small>
                </div>
                <dl>
                  <div>
                    <dt>地产价格</dt>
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
                              "空地租金",
                              "1 栋房屋",
                              "2 栋房屋",
                              "3 栋房屋",
                              "4 栋房屋",
                              "1 座酒店",
                            ][i]
                          }
                        </dt>
                        <dd>$ {r}</dd>
                      </div>
                    ))
                  ) : s.kind === "rail" ? (
                    [25, 50, 100, 200].map((r, i) => (
                      <div key={i}>
                        <dt>拥有 {i + 1} 座车站</dt>
                        <dd>$ {r}</dd>
                      </div>
                    ))
                  ) : (
                    <>
                      <div>
                        <dt>拥有 1 家</dt>
                        <dd>骰点 × 4</dd>
                      </div>
                      <div>
                        <dt>拥有 2 家</dt>
                        <dd>骰点 × 10</dd>
                      </div>
                    </>
                  )}
                  <div>
                    <dt>抵押价值</dt>
                    <dd>$ {s.price! / 2}</dd>
                  </div>
                  {s.group !== undefined && (
                    <div>
                      <dt>每栋建筑成本</dt>
                      <dd>$ {GROUPS[s.group].cost}</dd>
                    </div>
                  )}
                </dl>
                {s.kind === "street" && (
                  <p className="world-deed-note">
                    集齐同色街区，未建房地产的基础租金翻倍。建筑必须均匀增减。
                  </p>
                )}
                {own && !me.out && g.phase !== "finished" && (
                  <div className="world-deed-actions">
                    {s.kind === "street" && (
                      <>
                        {button(
                          "build",
                          d.level === 4 ? "升级酒店" : "建造房屋",
                          { tile: selected },
                          d.level === 5,
                        )}
                        {button("sell", "售回一层建筑", { tile: selected }, !d.level, true)}
                        {d.level > 0 &&
                          button("sell-group", "整组售回建筑", { tile: selected }, false, true)}
                      </>
                    )}
                    {button(
                      d.mortgaged ? "redeem" : "mortgage",
                      d.mortgaged ? `赎回 · ${mortgageCost(s.id)}` : `抵押 · 获得 ${s.price! / 2}`,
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
                  ? "经过或停在这里领取 200。直接入狱不会领取。"
                  : s.kind === "parking"
                    ? "在此休息，无费用、无奖励。税金不会累积成免费停车奖金。"
                    : s.kind === "jail"
                      ? "普通路过是探访；被送来才算入狱。入狱仍可收租和管理地产。"
                      : s.kind === "go-jail"
                        ? "直接前往拘留所。本回合结束，不领取起点奖励。"
                        : s.kind === "tax"
                          ? `向银行支付 ${s.amount}。现金不足时可以卖房、抵押或交易。`
                          : "翻开对应牌堆的第一张，执行后放回牌堆底部。免费出狱卡保留到使用或转让。"}
              </p>
            )}
          </section>
        </aside>
      </div>
      <section className="world-assets">
        <div className="world-section-heading">
          <div>
            <span>我的地产</span>
            <h2>我的地产</h2>
          </div>
          <p>
            <Wallet size={17} />
            现金 {money(me.cash)}
            <span>总资产 {money(netWorth(g, g.self))}</span>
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
              <strong>{s.name}</strong>
              <small>
                {g.deeds[s.id].mortgaged
                  ? "已抵押"
                  : g.deeds[s.id].level === 5
                    ? "酒店"
                    : g.deeds[s.id].level
                      ? `${g.deeds[s.id].level} 栋房屋`
                      : "尚未建造"}
              </small>
            </button>
          ))}
          {!SPACES.some((s) => g.deeds[s.id]?.owner === g.self) && (
            <p className="world-empty">你还没有地产。</p>
          )}
          {me.cards.map((c) => (
            <div key={c} className="world-jail-pass">
              <BookOpen size={18} />
              <strong>免费出狱卡</strong>
              <small>{cardById(c).deck === "chance" ? "旅行奇遇" : "城市来信"}</small>
            </div>
          ))}
        </div>
      </section>
      <div className="world-bottom">
        <section>
          <h3>对局记录</h3>
          <ol>
            {g.log
              .slice(-8)
              .reverse()
              .map((l, i) => (
                <li key={`${g.log.length}-${i}`}>{l}</li>
              ))}
          </ol>
        </section>
        <section>
          <h3>桌边聊天</h3>
          <div className="world-chat">
            {g.chat.length ? (
              g.chat.slice(-8).map((c, i) => (
                <p key={i}>
                  <b>{c.name}</b>
                  {c.text}
                </p>
              ))
            ) : (
              <p className="world-empty">还没有聊天消息。</p>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendChat();
            }}
          >
            <input
              aria-label="聊天消息"
              placeholder="说点什么…"
              maxLength={180}
              value={chat}
              onChange={(e) => setChat(e.target.value)}
            />
            <button
              aria-label={chatSending ? "消息发送中" : "发送聊天"}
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
        title="玩家交易"
        description="地产、现金和免费出狱卡，可以组合交换。双方同意才成交。"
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
function offerText(tiles: number[], cash: number, cards: string[]) {
  return (
    [
      ...tiles.map((t) => SPACES[t].name),
      ...(cash ? [`现金 ${cash}`] : []),
      ...(cards.length ? [`${cards.length} 张出狱卡`] : []),
    ].join("、") || "无"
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
        交易对象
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
              <h3>{other ? "希望得到" : "你愿意给出"}</h3>
              <label className="world-field">
                现金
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
                  {s.name}
                  {g.deeds[s.id].mortgaged && <small>抵押</small>}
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
                  免费出狱卡
                </label>
              ))}
            </section>
          );
        })}
      </div>
      <p className="small-note">
        带建筑的整组街区须先售回建筑。接收抵押地产会额外支付抵押额的 10% 利息，并保持抵押状态。
      </p>
      <button
        className={`primary${preset ? " guide-emphasis" : ""}`}
        disabled={pending || !!g.offer}
      >
        发出交易提议
        <ArrowRight size={17} />
      </button>
    </form>
  );
}
