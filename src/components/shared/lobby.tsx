"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { Check, Copy, LogOut } from "lucide-react";
import { common } from "@/lib/i18n/common";
import { useT } from "@/lib/i18n/react";
import { Modal } from "./modal";
import { UiButton } from "./ui-button";

/**
 * The waiting page every game shows before play: the room code with its invite button, the
 * seats, the settings for this game, and a bottom bar with leave, ready and start.
 */
export function LobbyPage({
  lead,
  code,
  codeText = code,
  onCopy,
  children,
  side,
  note,
  actions,
  onLeave,
  busy = false,
}: {
  /** One line under the title: which table this is. */
  lead?: ReactNode;
  code: string;
  /** The code as shown, when a game spaces it for reading aloud. */
  codeText?: string;
  onCopy: () => void;
  /** The seats and the choices each player makes for themselves. */
  children: ReactNode;
  /** The settings of this game: editable for the host, a summary for everyone else. */
  side?: ReactNode;
  /** What the room is still waiting for. */
  note?: ReactNode;
  /** Ready and start. */
  actions: ReactNode;
  /** Gives up the seat. The page asks the player to confirm before calling it. */
  onLeave: () => void;
  busy?: boolean;
}) {
  const t = useT(common);
  const [confirming, setConfirming] = useState(false);
  return (
    <section className="ui-lobby">
      <header className="ui-lobby-head">
        <div>
          <h1>{t("lobby.title")}</h1>
          {lead && <p>{lead}</p>}
        </div>
        <div className="ui-room-code">
          <span>{t("lobby.code")}</span>
          <strong data-room-code={code}>{codeText}</strong>
          <UiButton onClick={onCopy}>
            <Copy size={17} />
            {t("lobby.copy")}
          </UiButton>
        </div>
      </header>
      <div className="ui-lobby-body">
        <div className="ui-lobby-main">{children}</div>
        {side && <aside className="ui-lobby-side">{side}</aside>}
      </div>
      <footer className="ui-lobby-dock">
        <UiButton
          kind="quiet"
          data-lobby="leave"
          disabled={busy}
          onClick={() => setConfirming(true)}
        >
          <LogOut size={17} />
          {t("lobby.leave")}
        </UiButton>
        <p role="status">{note}</p>
        <div className="ui-lobby-actions">{actions}</div>
      </footer>
      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        locked={busy}
        title={t("lobby.leaveTitle")}
        description={t("lobby.leaveText")}
      >
        <div className="ui-dialog-actions">
          <UiButton disabled={busy} onClick={() => setConfirming(false)}>
            {t("lobby.stay")}
          </UiButton>
          <UiButton
            kind="danger"
            data-lobby="confirm-leave"
            disabled={busy}
            onClick={() => {
              setConfirming(false);
              onLeave();
            }}
          >
            {t("lobby.leave")}
          </UiButton>
        </div>
      </Modal>
    </section>
  );
}

/** A titled part of the waiting page. */
export function LobbyBlock({
  title,
  children,
  className,
}: {
  title: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={"ui-lobby-block" + (className ? " " + className : "")}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** The seats of a room, taken and open. */
export function SeatList({
  taken,
  total,
  children,
}: {
  taken: number;
  total: number;
  children: ReactNode;
}) {
  const t = useT(common);
  return (
    <LobbyBlock title={t("lobby.seats", { count: taken, total })}>
      <ol className="ui-seats">{children}</ol>
    </LobbyBlock>
  );
}

/** One seat: a mark, the name, whether the player is ready, and any control for that seat. */
export function Seat({
  mark,
  markStyle,
  name,
  you = false,
  host = false,
  ready,
  state,
  children,
}: {
  /** A number, a piece or an initial. */
  mark: ReactNode;
  markStyle?: CSSProperties;
  /** Leave out for an open seat. */
  name?: string;
  you?: boolean;
  host?: boolean;
  /** Leave out when this seat has no ready state, such as a host who starts the game. */
  ready?: boolean;
  /** Replaces or follows the ready state: a team, or what kind of player this is. */
  state?: ReactNode;
  children?: ReactNode;
}) {
  const t = useT(common),
    tags = [you && t("lobby.you"), host && t("lobby.host")].filter(Boolean).join(" · ");
  return (
    <li
      className="ui-seat"
      data-empty={name === undefined || undefined}
      data-ready={ready || undefined}
    >
      <span className="ui-seat-mark" style={markStyle} aria-hidden="true">
        {mark}
      </span>
      <span className="ui-seat-name">
        <strong>{name ?? t("lobby.open")}</strong>
        {tags && <small>{tags}</small>}
      </span>
      {(ready !== undefined || state) && (
        <span className="ui-seat-state">
          {ready && <Check size={15} />}
          {ready !== undefined && t(ready ? "lobby.ready" : "lobby.notReady")}
          {ready !== undefined && state ? " · " : ""}
          {state}
        </span>
      )}
      {children}
    </li>
  );
}

/** The button with which a player says they are ready, or takes it back. */
export function ReadyButton({
  ready,
  disabled,
  onClick,
}: {
  ready: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  const t = useT(common);
  return (
    <UiButton
      kind={ready ? "secondary" : "primary"}
      size="prominent"
      data-lobby="ready"
      aria-pressed={ready}
      disabled={disabled}
      onClick={onClick}
    >
      {!ready && <Check size={18} />}
      {t(ready ? "lobby.unready" : "lobby.imReady")}
    </UiButton>
  );
}

/** The host's button that begins the game. */
export function StartButton({
  label,
  disabled,
  onClick,
}: {
  /** Only when starting leads somewhere other than the first turn. */
  label?: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  const t = useT(common);
  return (
    <UiButton
      kind="primary"
      size="prominent"
      data-lobby="start"
      disabled={disabled}
      onClick={onClick}
    >
      {label ?? t("lobby.start")}
    </UiButton>
  );
}
