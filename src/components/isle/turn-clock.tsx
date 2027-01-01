"use client";
import { useEffect, useRef, useState } from "react";
import { UiButton } from "../shared/ui-button";
import { Check, Clock3, LoaderCircle, Timer } from "lucide-react";
import { Switch } from "../ui/switch";
import { Progress } from "../ui/progress";
import type { Action, GameView } from "@/lib/isle/game";
import { validClockSettings } from "@/lib/isle/clock-settings";
import { useIsleText } from "./isle-text";

export function ClockFields({
  turn,
  step,
  onTurn,
  onStep,
  disabled = false,
}: {
  turn: number;
  step: number;
  onTurn: (n: number) => void;
  onStep: (n: number) => void;
  disabled?: boolean;
}) {
  const { t } = useIsleText();
  return (
    <div className="isle-clock-settings">
      <label className="isle-clock-toggle">
        <span>
          <Timer size={18} />
          {t("isle.ui.clock.title")}
        </span>
        <Switch
          aria-label={t("isle.ui.clock.title")}
          checked={turn !== 0}
          disabled={disabled}
          onCheckedChange={(on) => onTurn(on ? 120 : 0)}
        />
      </label>
      {turn !== 0 ? (
        <>
          <div className="isle-time-inputs">
            <label>
              {t("isle.ui.clock.turn")}
              <input
                aria-label={t("isle.ui.clock.turnAria")}
                type="number"
                min={30}
                max={900}
                step={1}
                value={turn > 0 ? turn : ""}
                disabled={disabled}
                onChange={(e) => onTurn(Number(e.target.value) || -1)}
              />
              <span>{t("isle.ui.clock.range", { min: 30, max: 900 })}</span>
            </label>
            <label>
              {t("isle.ui.clock.step")}
              <input
                aria-label={t("isle.ui.clock.stepAria")}
                type="number"
                min={30}
                max={180}
                step={1}
                value={step || ""}
                disabled={disabled}
                onChange={(e) => onStep(Number(e.target.value))}
              />
              <span>{t("isle.ui.clock.range", { min: 30, max: 180 })}</span>
            </label>
          </div>
          <p>{t("isle.ui.clock.note")}</p>
        </>
      ) : (
        <p>{t("isle.ui.clock.off")}</p>
      )}
    </div>
  );
}
export function useLobbyClock(g: GameView, send: (a: Action) => Promise<boolean>, busy: boolean) {
  const host = g.players[g.self].id === g.host;
  const [draft, setDraft] = useState<{ turn: number; step: number } | null>(null),
    [saving, setSaving] = useState(false),
    [failed, setFailed] = useState(false);
  const sendRef = useRef(send);
  sendRef.current = send;
  const turn = host && draft ? draft.turn : g.turnSeconds,
    step = host && draft ? draft.step : g.stepSeconds;
  const changed = turn !== g.turnSeconds || step !== g.stepSeconds,
    valid = validClockSettings(turn, step);
  useEffect(() => {
    setDraft(null);
    setFailed(false);
  }, [g.code, g.host]);
  useEffect(() => {
    if (draft && !changed) {
      setDraft(null);
      setFailed(false);
    }
  }, [draft, changed]);
  useEffect(() => {
    if (!host || !changed || !valid || busy || saving || failed) return;
    // Keep incomplete typing local; only confirmed server values count as saved.
    const timer = setTimeout(async () => {
      setSaving(true);
      try {
        if (
          !(await sendRef.current({
            type: "configure-clock",
            turnSeconds: turn,
            stepSeconds: step,
          }))
        )
          setFailed(true);
      } catch {
        setFailed(true);
      } finally {
        setSaving(false);
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [host, changed, valid, busy, saving, failed, turn, step]);
  function edit(next: { turn: number; step: number }) {
    setDraft(next);
    setFailed(false);
  }
  return {
    host,
    turn,
    step,
    valid,
    saving,
    failed,
    pending: host && (changed || saving),
    onTurn: (n: number) => edit({ turn: n, step }),
    onStep: (n: number) => edit({ turn, step: n }),
    retry: () => setFailed(false),
    reset: () => {
      setDraft(null);
      setFailed(false);
    },
  };
}
export function LobbyClock({
  g,
  state,
  busy,
}: {
  g: GameView;
  state: ReturnType<typeof useLobbyClock>;
  busy: boolean;
}) {
  const { host, turn, step, valid, saving, failed, pending, onTurn, onStep, retry, reset } = state;
  const { t } = useIsleText();
  return (
    <section className="isle-lobby-clock" aria-label={t("isle.ui.clock.roomAria")}>
      <div className="isle-clock-summary" aria-live="polite">
        <strong>{t("isle.ui.clock.room")}</strong>
        <span>
          {g.turnSeconds
            ? t("isle.ui.clock.summary", { turn: g.turnSeconds, step: g.stepSeconds })
            : t("isle.ui.clock.none")}
        </span>
      </div>
      {host ? (
        <>
          <ClockFields
            turn={turn}
            step={step}
            onTurn={onTurn}
            onStep={onStep}
            disabled={busy || saving}
          />
          <div className={"isle-clock-save-state" + (pending ? " pending" : "")} role="status">
            {pending ? (
              <>
                <span>
                  {!valid ? (
                    t("isle.ui.clock.invalid")
                  ) : failed ? (
                    t("isle.ui.clock.failed")
                  ) : (
                    <>
                      <LoaderCircle size={16} className="spinner" />
                      {t("isle.ui.clock.saving")}
                    </>
                  )}
                </span>
                {failed && valid && (
                  <UiButton size="compact" disabled={busy || saving} onClick={retry}>
                    {t("isle.ui.clock.retry")}
                  </UiButton>
                )}
                <UiButton kind="quiet" size="compact" disabled={busy || saving} onClick={reset}>
                  {t("isle.ui.clock.undo")}
                </UiButton>
              </>
            ) : (
              <span>
                <Check size={16} />
                {t("isle.ui.clock.saved")}
              </span>
            )}
          </div>
          <small>{t("isle.ui.clock.hostNote")}</small>
        </>
      ) : (
        <small>{t("isle.ui.clock.guestNote")}</small>
      )}
    </section>
  );
}
export function TurnClock({ g }: { g: GameView }) {
  const { t } = useIsleText();
  const [now, setNow] = useState(g.serverNow),
    base = useRef({ server: g.serverNow, local: 0 });
  const active = !!(g.turnSeconds && g.clock),
    deadline = g.clock?.deadline ?? 0;
  useEffect(() => {
    if (!active) return;
    base.current = { server: g.serverNow, local: performance.now() };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      clearTimeout(timer);
      if (document.hidden) return;
      const next = base.current.server + performance.now() - base.current.local;
      setNow(next);
      if (next < deadline) timer = setTimeout(tick, 200);
    };
    tick();
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [g.serverNow, active, deadline]);
  if (!g.turnSeconds || !g.clock) return null;
  const c = g.clock,
    left = Math.max(0, Math.ceil((c.deadline - Math.max(now, c.startedAt)) / 1000)),
    waiting = now < c.startedAt,
    urgent = left <= 10 && !waiting;
  const label =
    c.key === "discard"
      ? t("isle.ui.clock.label.discard")
      : c.key === "robber"
        ? t("isle.ui.clock.label.robber")
        : c.key === "free-roads"
          ? t("isle.ui.clock.label.freeRoads")
          : c.key === "neutral-build"
            ? t("isle.ui.clock.label.neutral")
            : c.key === "forced-return"
              ? t("isle.ui.clock.label.forced")
              : c.key.startsWith("setup")
                ? t("isle.ui.clock.label.setup")
                : g.paired?.stage === 2
                  ? t("isle.ui.clock.label.extra")
                  : t("isle.ui.clock.label.turn");
  const text = waiting
    ? t("isle.ui.clock.paused")
    : left === 0
      ? t("isle.ui.clock.timeUp")
      : c.ending
        ? t("isle.ui.clock.overtime")
        : c.key === "discard"
          ? t("isle.ui.clock.discarders")
          : g.current === g.self
            ? t("isle.ui.clock.yourTurn")
            : t("isle.ui.clock.waiting", { name: g.players[g.current].name });
  return (
    <section
      className={"isle-turn-clock" + (urgent ? " urgent" : "")}
      aria-label={t("isle.ui.clock.countdown")}
    >
      <div>
        <span>
          <Clock3 size={17} />
          {label}
        </span>
        <strong aria-label={t("isle.ui.clock.left", { count: left })}>
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </strong>
      </div>
      <Progress
        value={
          waiting
            ? 100
            : Math.min(100, Math.max(0, ((c.deadline - now) / Math.max(1, c.durationMs)) * 100))
        }
        aria-label={label}
      />
      <p>{text}</p>
    </section>
  );
}
