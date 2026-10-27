"use client";
import { TradeSummary } from "./table-upgrades";
import { shortageText } from "@/lib/table-insights";
import { useState } from "react";
import {
  ArrowRightLeft,
  BookOpen,
  Castle,
  Check,
  House,
  Route,
  Shield,
  Star,
  Minus,
  Plus,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { RESOURCES, LABEL, COLOR, blankHand, type Hand, type Resource } from "@/lib/board";
import {
  DEV_LABEL,
  COST,
  tradeRate,
  handCount,
  canAfford,
  type Action,
  type GameView,
} from "@/lib/game";
import { ResourceIcon } from "./board";
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide = false,
  locked = false,
  className = "",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  wide?: boolean;
  locked?: boolean;
  className?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && !locked && onClose()}>
      <DialogContent
        className={`isle-dialog ${wide ? "wide-dialog" : ""} ${className}`}
        showCloseButton={!locked}
        onEscapeKeyDown={(e) => locked && e.preventDefault()}
        onInteractOutside={(e) => locked && e.preventDefault()}
      >
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className={description ? undefined : "sr-only"}>
          {description || title}
        </DialogDescription>
        {children}
      </DialogContent>
    </Dialog>
  );
}
export function ResourceSelect({
  value,
  onChange,
  label,
  guided = false,
}: {
  value: Resource;
  onChange: (r: Resource) => void;
  label: string;
  guided?: boolean;
}) {
  return (
    <Select value={value} onValueChange={(r) => onChange(r as Resource)}>
      <SelectTrigger
        aria-label={label}
        className={`resource-select${guided ? " guide-emphasis" : ""}`}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {RESOURCES.map((r) => (
          <SelectItem key={r} value={r}>
            <span className="inline-resource" style={{ color: COLOR[r] }}>
              <ResourceIcon type={r} />
              {LABEL[r]}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
export function Counter({
  label,
  value,
  max = 19,
  onChange,
}: {
  label: string;
  value: number;
  max?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="counter">
      <button aria-label={`减少${label}`} disabled={value <= 0} onClick={() => onChange(value - 1)}>
        <Minus size={14} />
      </button>
      <output aria-label={label}>{value}</output>
      <button
        aria-label={`增加${label}`}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
export function ResourceGrid({
  value,
  onChange,
  max,
  label,
  guidedResource,
}: {
  value: Hand;
  onChange: (h: Hand) => void;
  max?: Hand;
  label: string;
  guidedResource?: Resource;
}) {
  return (
    <div className="resource-picker">
      {RESOURCES.map((r) => (
        <div key={r} className={guidedResource === r ? "guide-emphasis" : ""}>
          <span className="resource-symbol" style={{ color: COLOR[r] }}>
            <ResourceIcon type={r} size={24} />
          </span>
          <span>{LABEL[r]}</span>
          <Counter
            label={`${label}${LABEL[r]}`}
            value={value[r]}
            max={max?.[r] ?? 24}
            onChange={(n) => onChange({ ...value, [r]: n })}
          />
        </div>
      ))}
    </div>
  );
}
export function ResourceChips({ hand }: { hand: Partial<Hand> }) {
  return (
    <span className="resource-chips">
      {RESOURCES.filter((r) => hand[r]).map((r) => (
        <span key={r} title={LABEL[r]} style={{ color: COLOR[r] }}>
          <ResourceIcon type={r} size={14} />
          {hand[r]}
        </span>
      ))}
    </span>
  );
}
export { Cost } from "./cost-display";
export function TradePanel({
  g,
  send,
  busy,
  onClose,
  guide,
}: {
  g: GameView;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
  onClose: () => void;
  guide?: Action;
}) {
  const [mode, setMode] = useState(
      g.current === g.self || g.paired?.stage === 2 ? "bank" : "players",
    ),
    [give, setGive] = useState(blankHand),
    [want, setWant] = useState(blankHand),
    [pay, setPay] = useState<Resource>("wood"),
    [receive, setReceive] = useState<Resource>("brick"),
    [amount, setAmount] = useState(1),
    [to, setTo] = useState("all");
  const me = g.players[g.self],
    rate = tradeRate(g, g.self, pay),
    myTurn = g.current === g.self;
  const giveTarget =
      guide?.type === "offer"
        ? RESOURCES.find((r) => give[r] !== (guide.give?.[r] ?? 0))
        : undefined,
    wantTarget =
      guide?.type === "offer" && !giveTarget
        ? RESOURCES.find((r) => want[r] !== (guide.want?.[r] ?? 0))
        : undefined;
  const payTarget = guide?.type === "bank" ? RESOURCES.find((r) => guide.give?.[r]) : undefined,
    receiveTarget = guide?.type === "bank" ? RESOURCES.find((r) => guide.want?.[r]) : undefined;
  const bankReason =
    pay === receive
      ? "请选择两种不同的资源。"
      : me.hand![pay] < rate * amount
        ? "你还缺 " + shortageText(me.hand!, { [pay]: rate * amount })
        : g.bank[receive] < amount
          ? "银行的" + LABEL[receive] + "只剩 " + g.bank[receive] + " 张。"
          : "";
  const offerReason =
    !handCount(give) || !handCount(want)
      ? "请在两边各选择至少 1 张资源。"
      : RESOURCES.some((r) => give[r] > 0 && want[r] > 0)
        ? "同一种资源不能同时出现在两边。"
        : !canAfford(me.hand!, give)
          ? "你还缺 " + shortageText(me.hand!, give)
          : "";
  const bankAction = async () => {
    if (await send({ type: "bank", give: { [pay]: rate * amount }, want: { [receive]: amount } }))
      onClose();
  };
  return (
    <Tabs value={g.paired?.stage === 2 ? "bank" : mode} onValueChange={setMode}>
      <TabsList className="trade-tabs">
        <TabsTrigger
          value="bank"
          disabled={!myTurn}
          className={guide?.type === "bank" && mode !== "bank" ? "guide-emphasis" : ""}
        >
          银行与港口
        </TabsTrigger>
        <TabsTrigger
          value="players"
          disabled={g.paired?.stage === 2}
          className={guide?.type === "offer" && mode !== "players" ? "guide-emphasis" : ""}
        >
          与朋友交易
        </TabsTrigger>
      </TabsList>
      <TabsContent value="bank">
        {g.paired?.stage === 2 && (
          <p className="paired-trade-note">额外行动不能与朋友交易。银行和已有港口照常可用。</p>
        )}
        <div className="bank-trade">
          <div>
            <label>付出</label>
            <ResourceSelect
              value={pay}
              onChange={setPay}
              label="付出资源"
              guided={!!payTarget && pay !== payTarget}
            />
            <strong>{rate * amount} 张</strong>
          </div>
          <ArrowRightLeft className="trade-arrow" size={24} />
          <div>
            <label>获得</label>
            <ResourceSelect
              value={receive}
              onChange={setReceive}
              label="获得资源"
              guided={!!receiveTarget && pay === payTarget && receive !== receiveTarget}
            />
            <strong>{amount} 张</strong>
          </div>
        </div>
        <div className="split-row">
          <span>兑换组数 · 当前比例 {rate}:1</span>
          <Counter
            label="兑换组数"
            value={amount}
            max={Math.min(Math.floor(me.hand![pay] / rate), g.bank[receive])}
            onChange={(n) => setAmount(Math.max(1, n))}
          />
        </div>
        <TradeSummary
          give={{ [pay]: rate * amount }}
          want={{ [receive]: amount }}
          counterpart={
            rate === 4 ? "银行 · 4:1" : rate === 3 ? "通用港口 · 3:1" : LABEL[pay] + "港口 · 2:1"
          }
        />
        {bankReason && (
          <p className="isle-trade-error" role="status">
            {bankReason}
          </p>
        )}
        <p className="small-note">在港口的任一端建村庄，即可使用对应优惠。</p>
        <button
          className="primary"
          disabled={
            busy ||
            pay === receive ||
            me.hand![pay] < rate * amount ||
            g.bank[receive] < amount ||
            g.phase !== "main"
          }
          onClick={bankAction}
        >
          确认兑换 <ArrowRightLeft size={18} />
        </button>
      </TabsContent>
      <TabsContent value="players">
        <div className="trade-heading">我付出</div>
        <ResourceGrid
          value={give}
          onChange={setGive}
          max={me.hand!}
          label="付出"
          guidedResource={giveTarget}
        />
        <div className="trade-heading">我想要</div>
        <ResourceGrid value={want} onChange={setWant} label="想要" guidedResource={wantTarget} />
        {myTurn ? (
          <Select value={to} onValueChange={setTo}>
            <SelectTrigger aria-label="交易对象">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">向所有朋友报价</SelectItem>
              {g.players.map(
                (p, i) =>
                  i !== g.self && (
                    <SelectItem value={String(i)} key={p.id}>
                      {p.name}
                    </SelectItem>
                  ),
              )}
            </SelectContent>
          </Select>
        ) : (
          <p className="small-note">这笔报价会发给当前回合的 {g.players[g.current].name}。</p>
        )}
        <TradeSummary
          give={give}
          want={want}
          counterpart={
            !myTurn
              ? g.players[g.current].name
              : to === "all"
                ? "所有朋友"
                : g.players[+to]?.name || "朋友"
          }
        />
        {offerReason && (
          <p className="isle-trade-error" role="status">
            {offerReason}
          </p>
        )}
        <p className="small-note">
          双方都要提供资源，同一种资源不能出现在两边。对方接受后才会交换。
        </p>
        <button
          className="primary"
          disabled={busy || !!offerReason || g.phase !== "main"}
          onClick={async () => {
            if (await send({ type: "offer", give, want, to: to === "all" ? null : +to })) onClose();
          }}
        >
          发送报价 <ArrowRightLeft size={18} />
        </button>
      </TabsContent>
    </Tabs>
  );
}
export function DiscardPanel({
  g,
  send,
  busy,
}: {
  g: GameView;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
}) {
  const [cards, setCards] = useState(blankHand),
    hand = g.players[g.self].hand!,
    target = g.pendingDiscards[g.self] || 0,
    total = handCount(hand),
    selected = handCount(cards);
  return (
    <div className="isle-discard-panel">
      <div className="isle-discard-totals">
        <span>
          当前手牌<strong>{total}</strong>
        </span>
        <span>
          需要弃掉<strong>{target}</strong>
        </span>
        <span>
          弃牌后保留<strong>{total - target}</strong>
        </span>
      </div>
      <p className="small-note">下面是你现在持有的全部资源。选择要归还银行的牌；发展卡不计入。</p>
      <div className="isle-discard-cards">
        {RESOURCES.map((r) => (
          <div
            key={r}
            className={hand[r] ? "" : "empty"}
            style={{ "--resource-color": COLOR[r] } as React.CSSProperties}
          >
            <div className="isle-discard-resource">
              <ResourceIcon type={r} size={27} />
              <strong>{LABEL[r]}</strong>
              <span>
                持有 <b>{hand[r]}</b> 张
              </span>
            </div>
            <Counter
              label={"弃掉" + LABEL[r]}
              value={cards[r]}
              max={Math.min(hand[r], cards[r] + target - selected)}
              onChange={(n) => setCards({ ...cards, [r]: n })}
            />
            <div className="isle-discard-remaining">
              弃掉 <b>{cards[r]}</b>
              <span>
                保留 <b>{hand[r] - cards[r]}</b>
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="isle-discard-progress" role="status">
        已选{" "}
        <strong>
          {selected} / {target}
        </strong>
        {selected === target
          ? " · 数量正确，可以提交"
          : " · 还需选择 " + (target - selected) + " 张"}
      </div>
      <button
        className="primary"
        disabled={busy || selected !== target || !canAfford(hand, cards)}
        onClick={() => send({ type: "discard", cards })}
      >
        确认弃牌 · {selected} / {target}
        <Check size={18} />
      </button>
    </div>
  );
}
export { default as DevPanel } from "./development-panel";
export { default as Rules } from "./rulebook";
