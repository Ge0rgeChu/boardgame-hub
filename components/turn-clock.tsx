"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Clock3, LoaderCircle, Timer } from "lucide-react";
import { Switch } from "./ui/switch";
import { Progress } from "./ui/progress";
import type { Action, GameView } from "@/lib/game";
import { validClockSettings } from "@/lib/clock-settings";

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
  return (
    <div className="isle-clock-settings">
      <label className="isle-clock-toggle">
        <span>
          <Timer size={18} />
          回合计时
        </span>
        <Switch
          aria-label="回合计时"
          checked={turn !== 0}
          disabled={disabled}
          onCheckedChange={(on) => onTurn(on ? 120 : 0)}
        />
      </label>
      {turn !== 0 ? (
        <>
          <div className="isle-time-inputs">
            <label>
              每回合
              <input
                aria-label="每回合秒数"
                type="number"
                min={30}
                max={900}
                step={1}
                value={turn > 0 ? turn : ""}
                disabled={disabled}
                onChange={(e) => onTurn(Number(e.target.value) || -1)}
              />
              <span>秒 · 30–900</span>
            </label>
            <label>
              特殊操作
              <input
                aria-label="特殊操作秒数"
                type="number"
                min={30}
                max={180}
                step={1}
                value={step || ""}
                disabled={disabled}
                onChange={(e) => onStep(Number(e.target.value))}
              />
              <span>秒 · 30–180</span>
            </label>
          </div>
          <p>
            弃牌、强盗与免费道路单独计时；掷骰动画不占用操作时间。超时自动完成必要操作。开局每组村庄和道路使用一回合时长。
          </p>
        </>
      ) : (
        <p>不限时，由玩家主动结束回合。</p>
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
  return (
    <section className="isle-lobby-clock" aria-label="房间计时设置">
      <div className="isle-clock-summary" aria-live="polite">
        <strong>本房间计时</strong>
        <span>
          {g.turnSeconds ? `每回合 ${g.turnSeconds} 秒 · 特殊操作 ${g.stepSeconds} 秒` : "不限时"}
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
                    "请输入有效时间，尚未保存。"
                  ) : failed ? (
                    "保存失败，朋友仍使用上方的房间计时。"
                  ) : (
                    <>
                      <LoaderCircle size={16} className="spinner" />
                      正在保存到房间…
                    </>
                  )}
                </span>
                {failed && valid && (
                  <button className="secondary compact" disabled={busy || saving} onClick={retry}>
                    重试保存
                  </button>
                )}
                <button className="text-button" disabled={busy || saving} onClick={reset}>
                  撤销修改
                </button>
              </>
            ) : (
              <span>
                <Check size={16} />
                已保存到房间
              </span>
            )}
          </div>
          <small>修改后自动保存并同步给所有玩家，朋友需要重新准备。</small>
        </>
      ) : (
        <small>房主修改后会自动同步。计时变更后，请重新准备。</small>
      )}
    </section>
  );
}
export function TurnClock({ g }: { g: GameView }) {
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
      ? "弃牌时间"
      : c.key === "robber"
        ? "移动强盗与偷取"
        : c.key === "free-roads"
          ? "免费修路时间"
          : c.key.startsWith("setup")
            ? "开局落子时间"
            : g.paired?.stage === 2
              ? "额外行动剩余"
              : "回合剩余";
  const text = waiting
    ? "正在结算 · 计时暂停"
    : left === 0
      ? "时间到 · 正在同步自动操作"
      : c.ending
        ? "本回合已超时，完成必要步骤后结束"
        : c.key === "discard"
          ? "只为仍需弃牌的玩家计时"
          : g.current === g.self
            ? "轮到你行动"
            : `等待 ${g.players[g.current].name}`;
  return (
    <section className={"isle-turn-clock" + (urgent ? " urgent" : "")} aria-label="回合倒计时">
      <div>
        <span>
          <Clock3 size={17} />
          {label}
        </span>
        <strong aria-label={`剩余 ${left} 秒`}>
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
