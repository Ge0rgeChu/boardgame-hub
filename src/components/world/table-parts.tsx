"use client";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, Coins, Copy, Hotel, House, LockKeyhole, Send } from "lucide-react";
import { toast } from "sonner";
import { common } from "@/lib/i18n/common";
import { useT } from "@/lib/i18n/react";
import { PLAYER_COLORS, money } from "@/lib/world/data";
import { stock, type Action, type Event, type View } from "@/lib/world/game";
import { worldUi } from "@/lib/world/ui";
import { useWorldText } from "@/lib/world/view-text";
import { TokenIcon } from "./board";
import { UiButton } from "../shared/ui-button";

/** Heads the side column of both tables: who is playing, and the room code to invite with. */
export function PlayersTitle({ code, onInvite }: { code: string; onInvite?: () => void }) {
  const t = useT(worldUi),
    tc = useT(common);
  return (
    <div className="world-side-title">
      <h2>{t("world.ui.table.players")}</h2>
      {onInvite && (
        <UiButton
          kind="quiet"
          size="compact"
          aria-label={`${tc("lobby.copy")} ${code}`}
          onClick={onInvite}
        >
          <Copy size={14} />
          {code}
        </UiButton>
      )}
    </div>
  );
}

/** Opens the status strip: whose turn it is, and where the game stands. */
export function TurnPerson({ g, line }: { g: View; line: string }) {
  const t = useT(worldUi),
    current = g.players[g.current];
  return (
    <div
      className="world-turn-person"
      style={{ "--piece": PLAYER_COLORS[current.color] } as CSSProperties}
    >
      <TokenIcon token={current.token} />
      <div>
        <strong>
          {g.phase === "finished"
            ? t("world.ui.table.gameOver")
            : g.current === g.self
              ? t("world.ui.table.yourTurn")
              : t("world.ui.table.whoseTurn", { name: current.name })}
        </strong>
        <small>{line}</small>
      </div>
    </div>
  );
}

/** Money on the move, shown in the status strip while it happens. */
export function Payment({ g, event }: { g: View; event: Event }) {
  const t = useT(worldUi),
    who = (seat?: number) => (seat === undefined ? t("world.ui.table.bank") : g.players[seat].name);
  return (
    <div className="world-payment" key={event.id}>
      <span>{who(event.from)}</span>
      <Coins size={16} />
      <strong>{money(event.amount!)}</strong>
      <ArrowRight size={16} />
      <span>{who(event.to)}</span>
    </div>
  );
}

/** Houses and hotels the Bank still has. */
export function BankStock({ g }: { g: View }) {
  const t = useT(worldUi),
    bank = stock(g);
  return (
    <div className="world-bank-stock">
      <House size={15} />
      {bank.houses}
      <Hotel size={15} />
      {bank.hotels}
      <small>{t("world.ui.table.bankStock")}</small>
    </div>
  );
}

/** One row per player: token, name, cash, and the money that just moved. */
export function PlayerList({
  g,
  cashEvent,
  locked,
  note,
}: {
  g: View;
  cashEvent: Event | null;
  /** Whether this seat is in jail. */
  locked: (seat: number) => boolean;
  /** A second line under the name, for rules that have one. */
  note?: (seat: number) => ReactNode;
}) {
  const t = useT(worldUi);
  return (
    <div className="world-players">
      {g.players.map((p, i) => (
        <div
          key={p.id}
          className={`world-player ${g.current === i ? "active" : ""} ${p.out ? "out" : ""}`}
          style={{ "--piece": PLAYER_COLORS[p.color] } as CSSProperties}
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
            {note && <small>{note(i)}</small>}
          </div>
          {locked(i) && <LockKeyhole size={16} />}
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
  );
}

/** The latest lines of the game log, newest first. */
export function TableLog({ g, limit }: { g: View; limit: number }) {
  const t = useT(worldUi),
    w = useWorldText();
  return (
    <section className="world-log">
      <h3>{t("world.ui.log.title")}</h3>
      <ol>
        {w
          .log(g)
          .slice(-limit)
          .reverse()
          .map((l, i) => (
            <li key={`${g.log.length}-${i}`}>{l}</li>
          ))}
      </ol>
    </section>
  );
}

/** Table chat. It keeps its own draft, so typing does not redraw the table. */
export function TableChat({
  g,
  busy,
  send,
}: {
  g: View;
  busy: boolean;
  send: (a: Action) => Promise<boolean> | boolean;
}) {
  const t = useT(worldUi);
  const [draft, setDraft] = useState(""),
    [sending, setSending] = useState(false);
  const pending = useRef(false);
  async function submit() {
    const text = draft;
    if (pending.current || busy || !text.trim()) return;
    pending.current = true;
    setSending(true);
    try {
      if (await send({ type: "chat", text })) setDraft((now) => (now === text ? "" : now));
    } catch {
      toast.error(t("world.ui.table.chatFailed"));
    } finally {
      pending.current = false;
      setSending(false);
    }
  }
  return (
    <section className="world-talk">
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
          void submit();
        }}
      >
        <input
          aria-label={t("world.ui.chat.aria")}
          placeholder={t("world.ui.chat.placeholder")}
          maxLength={180}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button
          aria-label={sending ? t("world.ui.chat.sending") : t("world.ui.chat.send")}
          disabled={busy || sending || !draft.trim()}
        >
          <Send size={17} />
        </button>
      </form>
    </section>
  );
}
