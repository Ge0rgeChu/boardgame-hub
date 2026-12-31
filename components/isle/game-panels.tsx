"use client";
import { TradeSummary } from "./table-upgrades";
import { shortageText } from "@/lib/isle/table-insights";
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
import { RESOURCES, COLOR, blankHand, type Hand, type Resource } from "@/lib/isle/board";
import {
  DEV_LABEL,
  COST,
  tradeRate,
  handCount,
  canAfford,
  type Action,
  type GameView,
} from "@/lib/isle/game";
import { ResourceIcon } from "./board";
import { useIsleText } from "./isle-text";
import { rich } from "@/lib/i18n/react";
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
  const { res } = useIsleText();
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
              {res(r)}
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
  const { t } = useIsleText();
  return (
    <div className="counter">
      <button
        aria-label={t("isle.ui.counter.less", { label })}
        disabled={value <= 0}
        onClick={() => onChange(value - 1)}
      >
        <Minus size={14} />
      </button>
      <output aria-label={label}>{value}</output>
      <button
        aria-label={t("isle.ui.counter.more", { label })}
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
  const { t, res } = useIsleText();
  return (
    <div className="resource-picker">
      {RESOURCES.map((r) => (
        <div key={r} className={guidedResource === r ? "guide-emphasis" : ""}>
          <span className="resource-symbol" style={{ color: COLOR[r] }}>
            <ResourceIcon type={r} size={24} />
          </span>
          <span>{res(r)}</span>
          <Counter
            label={t("isle.ui.grid.label", { action: label, resource: res(r) })}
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
  const { res } = useIsleText();
  return (
    <span className="resource-chips">
      {RESOURCES.filter((r) => hand[r]).map((r) => (
        <span key={r} title={res(r)} style={{ color: COLOR[r] }}>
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
  const { t, lang, res } = useIsleText();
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
      ? t("isle.ui.bank.same")
      : me.hand![pay] < rate * amount
        ? t("isle.ui.trade.short", {
            missing: shortageText(me.hand!, { [pay]: rate * amount }, lang),
          })
        : g.bank[receive] < amount
          ? t("isle.ui.bank.bankShort", { resource: res(receive), count: g.bank[receive] })
          : "";
  const offerReason =
    !handCount(give) || !handCount(want)
      ? t("isle.ui.offer.bothSides")
      : RESOURCES.some((r) => give[r] > 0 && want[r] > 0)
        ? t("isle.ui.offer.same")
        : !canAfford(me.hand!, give)
          ? t("isle.ui.trade.short", { missing: shortageText(me.hand!, give, lang) })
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
          {t("isle.ui.tab.bank")}
        </TabsTrigger>
        <TabsTrigger
          value="players"
          disabled={g.paired?.stage === 2}
          className={guide?.type === "offer" && mode !== "players" ? "guide-emphasis" : ""}
        >
          {t("isle.ui.tab.players")}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="bank">
        {g.paired?.stage === 2 && <p className="paired-trade-note">{t("isle.ui.bank.paired")}</p>}
        <div className="bank-trade">
          <div>
            <label>{t("isle.ui.give")}</label>
            <ResourceSelect
              value={pay}
              onChange={setPay}
              label={t("isle.ui.giveRes")}
              guided={!!payTarget && pay !== payTarget}
            />
            <strong>{t("isle.ui.cards", { count: rate * amount })}</strong>
          </div>
          <ArrowRightLeft className="trade-arrow" size={24} />
          <div>
            <label>{t("isle.ui.get")}</label>
            <ResourceSelect
              value={receive}
              onChange={setReceive}
              label={t("isle.ui.getRes")}
              guided={!!receiveTarget && pay === payTarget && receive !== receiveTarget}
            />
            <strong>{t("isle.ui.cards", { count: amount })}</strong>
          </div>
        </div>
        <div className="split-row">
          <span>{t("isle.ui.bank.sets", { rate })}</span>
          <Counter
            label={t("isle.ui.bank.setsLabel")}
            value={amount}
            max={Math.min(Math.floor(me.hand![pay] / rate), g.bank[receive])}
            onChange={(n) => setAmount(Math.max(1, n))}
          />
        </div>
        <TradeSummary
          give={{ [pay]: rate * amount }}
          want={{ [receive]: amount }}
          counterpart={
            rate === 4
              ? t("isle.ui.bank.rate4")
              : rate === 3
                ? t("isle.ui.bank.rate3")
                : t("isle.ui.bank.rate2", { resource: res(pay) })
          }
        />
        {bankReason && (
          <p className="isle-trade-error" role="status">
            {bankReason}
          </p>
        )}
        <p className="small-note">{t("isle.ui.bank.portNote")}</p>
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
          {t("isle.ui.bank.confirm")} <ArrowRightLeft size={18} />
        </button>
      </TabsContent>
      <TabsContent value="players">
        <div className="trade-heading">{t("isle.ui.players.give")}</div>
        <ResourceGrid
          value={give}
          onChange={setGive}
          max={me.hand!}
          label={t("isle.ui.give")}
          guidedResource={giveTarget}
        />
        <div className="trade-heading">{t("isle.ui.players.want")}</div>
        <ResourceGrid
          value={want}
          onChange={setWant}
          label={t("isle.ui.want")}
          guidedResource={wantTarget}
        />
        {myTurn ? (
          <Select value={to} onValueChange={setTo}>
            <SelectTrigger aria-label={t("isle.ui.players.to")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("isle.ui.players.all")}</SelectItem>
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
          <p className="small-note">
            {t("isle.ui.players.toCurrent", { name: g.players[g.current].name })}
          </p>
        )}
        <TradeSummary
          give={give}
          want={want}
          counterpart={
            !myTurn
              ? g.players[g.current].name
              : to === "all"
                ? t("isle.ui.offers.everyone")
                : g.players[+to]?.name || t("isle.ui.players.friend")
          }
        />
        {offerReason && (
          <p className="isle-trade-error" role="status">
            {offerReason}
          </p>
        )}
        <p className="small-note">{t("isle.ui.players.note")}</p>
        <button
          className="primary"
          disabled={busy || !!offerReason || g.phase !== "main"}
          onClick={async () => {
            if (await send({ type: "offer", give, want, to: to === "all" ? null : +to })) onClose();
          }}
        >
          {t("isle.ui.players.send")} <ArrowRightLeft size={18} />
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
  const { t, res } = useIsleText();
  const [cards, setCards] = useState(blankHand),
    hand = g.players[g.self].hand!,
    target = g.pendingDiscards[g.self] || 0,
    total = handCount(hand),
    selected = handCount(cards);
  return (
    <div className="isle-discard-panel">
      <div className="isle-discard-totals">
        <span>
          {t("isle.ui.discard.hand")}
          <strong>{total}</strong>
        </span>
        <span>
          {t("isle.ui.discard.need")}
          <strong>{target}</strong>
        </span>
        <span>
          {t("isle.ui.discard.keep")}
          <strong>{total - target}</strong>
        </span>
      </div>
      <p className="small-note">{t("isle.ui.discard.note")}</p>
      <div className="isle-discard-cards">
        {RESOURCES.map((r) => (
          <div
            key={r}
            className={hand[r] ? "" : "empty"}
            style={{ "--resource-color": COLOR[r] } as React.CSSProperties}
          >
            <div className="isle-discard-resource">
              <ResourceIcon type={r} size={27} />
              <strong>{res(r)}</strong>
              <span>{rich(t("isle.ui.discard.held", { count: hand[r] }))}</span>
            </div>
            <Counter
              label={t("isle.ui.discard.counter", { resource: res(r) })}
              value={cards[r]}
              max={Math.min(hand[r], cards[r] + target - selected)}
              onChange={(n) => setCards({ ...cards, [r]: n })}
            />
            <div className="isle-discard-remaining">
              {rich(t("isle.ui.discard.out", { count: cards[r] }))}
              <span>{rich(t("isle.ui.discard.left", { count: hand[r] - cards[r] }))}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="isle-discard-progress" role="status">
        {t("isle.ui.discard.selected")}{" "}
        <strong>
          {selected} / {target}
        </strong>
        {selected === target
          ? t("isle.ui.discard.ready")
          : t("isle.ui.discard.more", { count: target - selected })}
      </div>
      <button
        className="primary"
        disabled={busy || selected !== target || !canAfford(hand, cards)}
        onClick={() => send({ type: "discard", cards })}
      >
        {t("isle.ui.discard.confirm", { selected, target })}
        <Check size={18} />
      </button>
    </div>
  );
}
export { default as DevPanel } from "./development-panel";
export { default as Rules } from "./rulebook";
