"use client";
import type { ReactNode } from "react";
import { Trophy } from "lucide-react";
import { common } from "@/lib/i18n/common";
import { useT } from "@/lib/i18n/react";
import { UiButton } from "./ui-button";

/**
 * The end of a game, above the table: who won and why, then play again and go home. The
 * host gets the play-again button; `guest` shows everyone else that the host decides.
 */
export function ResultPanel({
  kicker,
  title,
  reason,
  onAgain,
  guest = false,
  busy = false,
  onHome,
  homeLabel,
  note,
  children,
  ...section
}: {
  kicker?: ReactNode;
  title: ReactNode;
  reason?: ReactNode;
  onAgain?: () => void;
  guest?: boolean;
  busy?: boolean;
  onHome?: () => void;
  homeLabel?: string;
  /** One line under the heading about what playing again keeps. */
  note?: ReactNode;
  /** The scores, when the game has them. */
  children?: ReactNode;
  id?: string;
  "aria-label"?: string;
}) {
  const t = useT(common);
  return (
    <section className="ui-result" {...section}>
      <div className="ui-result-head">
        <Trophy size={32} aria-hidden="true" />
        <div>
          {kicker && <small>{kicker}</small>}
          <h2>{title}</h2>
          {reason && <p>{reason}</p>}
        </div>
        <div className="ui-result-actions">
          {guest ? (
            <p>{t("result.waitHost")}</p>
          ) : (
            onAgain && (
              <UiButton kind="primary" size="prominent" disabled={busy} onClick={onAgain}>
                {t("result.again")}
              </UiButton>
            )
          )}
          {onHome && (
            <UiButton size="prominent" disabled={busy} onClick={onHome}>
              {homeLabel ?? t("result.home")}
            </UiButton>
          )}
        </div>
      </div>
      {note && <p className="ui-result-note">{note}</p>}
      {children}
    </section>
  );
}
