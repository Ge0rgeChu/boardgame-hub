"use client";

import { useEffect, useState, type RefObject } from "react";
import { useT } from "@/lib/i18n/react";
import { sgsUi } from "@/lib/sanguosha/ui";

/** A ticking clock should not rerender the hands, seats or public-card effects. */
export function RoomTimer({
  code,
  revision,
  deadline,
  clockOffset,
  waitingOnMe,
  label,
  busy,
  timeoutHistoryRef,
  onTimeout,
}: {
  code: string;
  revision: number;
  deadline: number | null;
  clockOffset: number;
  waitingOnMe: boolean;
  label: string;
  busy: boolean;
  timeoutHistoryRef: RefObject<{ key: string; at: number }>;
  onTimeout: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const t = useT(sgsUi);

  useEffect(() => {
    if (deadline === null) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [deadline]);

  useEffect(() => {
    if (deadline === null || busy) return;
    const key = `${code}:${revision}`;
    if (timeoutHistoryRef.current.key === key && now - timeoutHistoryRef.current.at < 4000) return;
    // Preserve the waiting seat's first attempt and the other seats' fallback.
    // The server still decides whether the deadline and revision are valid.
    if (now + clockOffset >= deadline + (waitingOnMe ? 500 : 3000)) {
      timeoutHistoryRef.current = { key, at: now };
      onTimeout();
    }
  }, [now, code, revision, deadline, clockOffset, waitingOnMe, busy, timeoutHistoryRef, onTimeout]);

  if (deadline === null) return null;
  const remaining = Math.max(0, Math.ceil((deadline - now - clockOffset) / 1000));
  return (
    <span
      className={`sg-timer${remaining <= 10 ? " urgent" : ""}`}
      role="timer"
      aria-label={t("sgs.ui.timer.aria", { count: remaining })}
    >
      {t("sgs.ui.timer.label", { label, count: remaining })}
    </span>
  );
}
