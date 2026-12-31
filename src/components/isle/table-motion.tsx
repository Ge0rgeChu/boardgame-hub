"use client";
import { useEffect, useMemo, useRef, useState, type RefObject, type CSSProperties } from "react";
import { COLOR, PLAYERS } from "@/lib/isle/board";
import type { GameView } from "@/lib/isle/game";
import type { Harvest, TableEvent } from "@/lib/isle/table-events";
import {
  harvestBatches,
  harvestStartMs,
  rollPresentationMs,
  DICE_THROW_MS,
  RESOURCE_FLIGHT_MS,
  RECIPIENT_STAGGER_MS,
} from "@/lib/isle/harvest-motion";
import { ResourceIcon } from "./board";
import { useIsleText } from "./isle-text";
import type { IsleTextKey } from "@/lib/isle/text";

const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};
const FACE_ROTATION = [
  "",
  "rotateY(0deg)",
  "rotateY(-90deg)",
  "rotateX(-90deg)",
  "rotateX(90deg)",
  "rotateY(90deg)",
  "rotateY(-180deg)",
];
export function Dice({ value, rolling = false }: { value: number; rolling?: boolean }) {
  const { t } = useIsleText();
  return (
    <span
      className={`dice-socket ${rolling ? "is-tossing" : ""}`}
      data-die-value={value}
      role="img"
      aria-label={rolling ? t("isle.ui.dice.tumbling") : t("isle.ui.dice.pips", { count: value })}
    >
      <span
        className="dice-cube"
        style={{ "--face-rotation": FACE_ROTATION[value] || FACE_ROTATION[1] } as CSSProperties}
        aria-hidden="true"
      >
        {[1, 2, 3, 4, 5, 6].map((face) => (
          <span key={face} className={`cube-face face-${face}`}>
            {Array.from({ length: 9 }, (_, i) => (
              <i key={i} className={PIPS[face].includes(i) ? "pip" : ""} />
            ))}
          </span>
        ))}
      </span>
      <span className="dice-shadow" aria-hidden="true" />
    </span>
  );
}
export function DicePair({
  values,
  rolling = false,
  labels = false,
}: {
  values: number[];
  rolling?: boolean;
  labels?: boolean;
}) {
  const { t } = useIsleText();
  return (
    <div className={`dice-pair ${rolling ? "rolling-pair" : ""}`}>
      {[0, 1].map((i) => (
        <div className={`dice-piece die-${i + 1}`} key={i}>
          <Dice value={values[i] || 1} rolling={rolling} />
          {labels && (
            <span className="die-caption">
              {i === 0 ? t("isle.ui.dice.white") : t("isle.ui.dice.gold")}
              <b>{rolling ? "…" : t("isle.ui.dice.pips", { count: values[i] })}</b>
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
export function DiceReadout({
  values,
  rolling = false,
  previous = false,
}: {
  values: number[];
  rolling?: boolean;
  previous?: boolean;
}) {
  const { t } = useIsleText();
  return (
    <div
      className="dice-readout"
      aria-label={
        rolling
          ? t("isle.ui.dice.rolling")
          : t(previous ? "isle.ui.dice.readoutLast" : "isle.ui.dice.readoutThis", {
              white: values[0],
              gold: values[1],
              total: values[0] + values[1],
            })
      }
    >
      <small>
        {rolling
          ? t("isle.ui.dice.rolling")
          : previous
            ? t("isle.ui.dice.last")
            : t("isle.ui.dice.this")}
      </small>
      <span>
        {rolling ? (
          t("isle.ui.dice.settling")
        ) : (
          <>
            <b className="ivory-result">{values[0]}</b>
            <i>+</i>
            <b className="amber-result">{values[1]}</b>
            <i>=</i>
            <strong>{values[0] + values[1]}</strong>
          </>
        )}
      </span>
    </div>
  );
}
export function DiceTheater({
  values,
  rolling,
  name,
  hasHarvest,
}: {
  values: number[];
  rolling: boolean;
  name: string;
  hasHarvest: boolean;
}) {
  const total = values[0] + values[1],
    { t } = useIsleText();
  return (
    <div
      className={`dice-theater ${rolling ? "throwing" : "settled"}`}
      data-dice-stage={rolling ? "rolling" : "settled"}
    >
      <div className="dice-theater-tray">
        <p className="dice-thrower">
          {name} · {rolling ? t("isle.ui.dice.throws") : t("isle.ui.dice.settled")}
        </p>
        <DicePair values={values} rolling={rolling} labels />
        <div className="dice-result" role="status" aria-atomic="true">
          {rolling ? (
            <>
              <strong>{t("isle.ui.dice.settling")}</strong>
              <span>{t("isle.ui.dice.bothTumbling")}</span>
            </>
          ) : (
            <>
              <strong>
                <span>
                  {values[0]} + {values[1]} ={" "}
                </span>
                {total}
              </strong>
              <span>
                {total === 7
                  ? t("isle.ui.dice.seven")
                  : hasHarvest
                    ? t("isle.ui.dice.harvestNext")
                    : t("isle.ui.dice.noHarvest")}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function useTableMotion(g: GameView) {
  const text = useIsleText(),
    textNow = useRef(text);
  // Declared before the motion effect below, so notices use the current language.
  useEffect(() => {
    textNow.current = text;
  });
  const { t, res } = text;
  const tableCode = useRef(g.code);
  const seen = useRef(new Set((g.events ?? []).map((e) => e.id)));
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [roll, setRoll] = useState<
    (Extract<TableEvent, { type: "roll" }> & { gold?: boolean }) | null
  >(null);
  const [stage, setStage] = useState<"idle" | "rolling" | "settled" | "harvest">("idle");
  const [batchIndex, setBatchIndex] = useState(0),
    [reduced, setReduced] = useState(false);
  const batches = useMemo(() => harvestBatches(roll?.harvest ?? []), [roll]);
  const [notice, setNotice] = useState("");
  // Gate forced dialogs on the first render, before the animation effect runs.
  const arrivingRoll = (g.events ?? []).some((e) => e.type === "roll" && !seen.current.has(e.id));
  useEffect(() => {
    if (tableCode.current !== g.code) {
      tableCode.current = g.code;
      seen.current = new Set((g.events ?? []).map((e) => e.id));
      timers.current.forEach(clearTimeout);
      timers.current = [];
      setRoll(null);
      setStage("idle");
      setNotice("");
      return;
    }
    const events = g.events ?? [],
      fresh = events.filter((e) => !seen.current.has(e.id));
    seen.current = new Set(events.map((e) => e.id));
    if (!fresh.length) return;
    const payout = fresh.findLast((e) => e.type === "sea-harvest");
    const rolling = fresh.findLast((e) => e.type === "roll");
    if (rolling?.type === "roll") {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      setRoll(rolling);
      const minimal = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setReduced(minimal);
      setBatchIndex(0);
      setStage(minimal ? "settled" : "rolling");
      setNotice("");
      if (!minimal) {
        timers.current.push(setTimeout(() => setStage("settled"), DICE_THROW_MS));
        harvestBatches(rolling.harvest)
          .slice(1)
          .forEach((batch, i) =>
            timers.current.push(
              setTimeout(() => setBatchIndex(i + 1), harvestStartMs() + batch.start),
            ),
          );
      }
      timers.current.push(setTimeout(() => setStage("harvest"), harvestStartMs(minimal)));
      timers.current.push(
        setTimeout(
          () => {
            setStage("idle");
            setRoll(null);
          },
          rollPresentationMs(rolling.harvest, minimal),
        ),
      );
    } else if (payout?.type === "sea-harvest") {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      setRoll({ ...payout, type: "roll", dice: [...g.dice], gold: true });
      setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      setBatchIndex(0);
      setStage("harvest");
      setNotice("");
      harvestBatches(payout.harvest)
        .slice(1)
        .forEach((b, i) => timers.current.push(setTimeout(() => setBatchIndex(i + 1), b.start)));
      timers.current.push(
        setTimeout(
          () => {
            setStage("idle");
            setRoll(null);
          },
          rollPresentationMs(payout.harvest) - harvestStartMs(),
        ),
      );
    } else {
      const event = fresh.at(-1)!;
      const { t, dev } = textNow.current;
      // A piece may belong to a neutral player of the two-player variant.
      const name =
        g.players[event.player]?.name ||
        (g.duo && event.player >= g.players.length
          ? t(`isle.neutral.${event.player}` as IsleTextKey)
          : t("isle.ui.notice.player"));
      const text =
        event.type === "build"
          ? t(`isle.ui.notice.build.${event.kind}` as IsleTextKey, { name })
          : event.type === "card"
            ? t("isle.ui.notice.card", { name, card: dev(event.kind) })
            : event.type === "purchase"
              ? t("isle.ui.notice.purchase", { name })
              : event.type === "trade"
                ? t("isle.ui.notice.trade", { name })
                : event.type === "pirate"
                  ? t("isle.ui.notice.pirate")
                  : event.type === "move-ship"
                    ? t("isle.ui.notice.moveShip")
                    : event.type === "gold-choice"
                      ? t("isle.ui.notice.gold", { name })
                      : t("isle.ui.notice.robber");
      setNotice(text);
      timers.current.push(
        setTimeout(() => setNotice((current) => (current === text ? "" : current)), 2600),
      );
    }
  }, [g.code, g.events, g.players]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const total = roll ? roll.dice[0] + roll.dice[1] : 0;
  const batch = batches[batchIndex];
  const harvest =
    stage === "harvest" ? (reduced ? (roll?.harvest ?? []) : (batch?.harvest ?? [])) : [];
  const producingTiles = harvest.length ? Array.from(new Set(harvest.map((h) => h.tile))) : [];
  const summary = roll
    ? roll.gold
      ? t("isle.ui.motion.gold", { name: g.players[roll.player].name })
      : total === 7
        ? t("isle.ui.motion.seven")
        : batch
          ? reduced
            ? t("isle.ui.motion.paid", { total })
            : t("isle.ui.motion.batch", {
                total,
                terrain: res(batch.harvest[0].resource),
                index: batchIndex + 1,
                count: batches.length,
              })
          : t("isle.ui.motion.none", { total })
    : "";
  return { roll, stage, notice, summary, harvest, producingTiles, batchIndex, arrivingRoll };
}

type Flight = Harvest & {
  x: number;
  y: number;
  dx: number;
  dy: number;
  name: string;
  color: string;
  delay: number;
};
export function ResourceFlights({
  harvest,
  root,
  g,
}: {
  harvest: Harvest[];
  root: RefObject<HTMLElement | null>;
  g: { self: number; players: { name: string; color: number }[] };
}) {
  const [flights, setFlights] = useState<Flight[]>([]),
    { res } = useIsleText();
  const players = useRef(g.players);
  players.current = g.players;
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    function visibleTarget(selector: string) {
      return Array.from(root.current?.querySelectorAll(selector) ?? []).find((e) => {
        const b = e.getBoundingClientRect();
        return b.width > 0 && b.top >= 0 && b.bottom <= innerHeight;
      });
    }
    const frame = requestAnimationFrame(() =>
      setFlights(
        harvest.flatMap((h, i) => {
          const source = root.current?.querySelector(`[data-tile-id="${h.tile}"]`);
          const target =
            (h.player === g.self
              ? visibleTarget(`[data-resource-target="${h.resource}"]`)
              : null) || visibleTarget(`[data-player-target="${h.player}"]`);
          if (!source || !target) return [];
          const a = source.getBoundingClientRect(),
            b = target.getBoundingClientRect();
          return [
            {
              ...h,
              x: a.x + a.width / 2,
              y: a.y + a.height / 2,
              dx: b.x + b.width / 2 - a.x - a.width / 2,
              dy: b.y + b.height / 2 - a.y - a.height / 2,
              name: players.current[h.player].name,
              color: PLAYERS[players.current[h.player].color],
              delay: i * RECIPIENT_STAGGER_MS,
            },
          ];
        }),
      ),
    );
    const clear = () => setFlights([]);
    window.addEventListener("resize", clear);
    window.addEventListener("scroll", clear, { passive: true, capture: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", clear);
      window.removeEventListener("scroll", clear, true);
    };
  }, [harvest, root, g.self]);
  return (
    <div className="resource-flight-layer" aria-hidden="true">
      {flights.map((f, i) => (
        <div
          key={i}
          className="resource-flight"
          data-flight-tile={f.tile}
          data-flight-player={f.player}
          style={
            {
              left: f.x,
              top: f.y,
              "--flight-x": `${f.dx}px`,
              "--flight-y": `${f.dy}px`,
              "--resource-color": COLOR[f.resource],
              "--flight-player": f.color,
              "--flight-duration": `${RESOURCE_FLIGHT_MS}ms`,
              animationDelay: `${f.delay}ms`,
            } as CSSProperties
          }
        >
          <ResourceIcon type={f.resource} size={22} />
          <b>+{f.amount}</b>
          <span>
            {f.name} · {res(f.resource)}
          </span>
        </div>
      ))}
    </div>
  );
}

export function OceanBackdrop() {
  return (
    <div className="ocean-backdrop" aria-hidden="true">
      <div className="ocean-light" />
      <svg className="ocean-waves" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="ocean-wave-pattern" width="220" height="110" patternUnits="userSpaceOnUse">
            <path
              d="M-30 40 Q25 12 80 40 T190 40 T300 40 M-50 88 Q5 62 60 88 T170 88 T280 88"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
            <path
              d="M35 41q22-10 45 0M145 87q15-6 30 0"
              stroke="currentColor"
              opacity=".6"
              fill="none"
              strokeWidth="2"
            />
          </pattern>
        </defs>
        <rect width="1800" height="1200" fill="url(#ocean-wave-pattern)" />
      </svg>
      <div className="ocean-vignette" />
    </div>
  );
}
