"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { cardById } from "@/lib/sanguosha/catalog";
import type { RoomView } from "@/lib/sanguosha/room";
import type { PublicCardCue } from "@/lib/sanguosha/presentation";
import {
  describePublicCue,
  latestPublicCue,
  planPresentation,
  presentationTiming,
  type PlaybackCursor,
  type PresentationSpeed,
} from "@/lib/sanguosha/presentation-playback";
import { CardFace } from "./table-presentation";
import { useLang, useT } from "@/lib/i18n/react";
import { useNames } from "./use-names";
import { sgsUi } from "@/lib/sanguosha/ui";

export type { PresentationSpeed } from "@/lib/sanguosha/presentation-playback";

type Point = { x: number; y: number };
type Rect = { left: number; top: number; width: number; height: number };
type Motion = {
  cue: PublicCardCue;
  from: Point;
  center: Point;
  destination: Point;
  targets: Point[];
  width: number;
  speed: "normal" | "fast";
};
const center = (rect: Rect): Point => ({
  x: rect.left + rect.width / 2,
  y: rect.top + rect.height / 2,
});
const onScreen = (rect: Rect) =>
  rect.left < innerWidth &&
  rect.left + rect.width > 0 &&
  rect.top < innerHeight &&
  rect.top + rect.height > 0;
const cardName = (name: string) => cardById(name)?.name ?? name;

/** Only the latest already-public action, including on first restore. It makes no outcome claim. */
export function PresentationSummary({ room }: { room: RoomView | null }) {
  const cue = latestPublicCue(room?.game?.presentation);
  const t = useT(sgsUi),
    n = useNames(),
    { lang } = useLang();
  if (!cue || !room?.game) return null;
  const playerName = (id: string) =>
    room.game?.players.find((p) => p.id === id)?.name ?? t("sgs.ui.select.player");
  return (
    <p
      className="sg-last-event sg-presentation-summary"
      data-public-action-sequence={cue.sequence}
      role="status"
    >
      <small>{t("sgs.ui.cue.latest")}</small>
      <span>{describePublicCue(cue, playerName, n.card, lang)}</span>
    </p>
  );
}

function Flight({ motion, done }: { motion: Motion; done: (sequence: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState("flight");
  const t = useT(sgsUi);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element?.animate) {
      done(motion.cue.sequence);
      return;
    }
    const timing = presentationTiming(motion.speed, motion.cue.kind === "equip");
    const translate = (point: Point) =>
      `${point.x - motion.center.x}px ${point.y - motion.center.y}px`;
    const frames: Keyframe[] = [
      { translate: translate(motion.from), scale: 0.72, opacity: 0.65, offset: 0 },
      { translate: "0 0", scale: 1.04, opacity: 1, offset: timing.flightEnd },
      { translate: "0 0", scale: 1, opacity: 1, offset: timing.flightEnd + 0.08 },
      { translate: "0 0", scale: 1, opacity: 1, offset: timing.holdEnd },
    ];
    if (motion.cue.kind === "equip") {
      frames.push({
        translate: translate(motion.destination),
        scale: 0.65,
        opacity: 1,
        offset: 0.9,
      });
      frames.push({ translate: translate(motion.destination), scale: 0.65, opacity: 0, offset: 1 });
    } else frames.push({ translate: "0 0", scale: 1, opacity: 0, offset: 1 });
    const animation = element.animate(frames, {
      duration: timing.duration,
      easing: "cubic-bezier(.2,.75,.25,1)",
      fill: "both",
    });
    const timers = [
      setTimeout(() => setPhase("hold"), timing.duration * timing.flightEnd),
      ...(motion.cue.kind === "equip"
        ? [setTimeout(() => setPhase("equip"), timing.duration * timing.holdEnd)]
        : []),
    ];
    void animation.finished.then(
      () => done(motion.cue.sequence),
      () => undefined,
    );
    return () => {
      timers.forEach(clearTimeout);
      animation.cancel();
    };
  }, [motion, done]);
  const label = t(
    motion.cue.kind === "equip"
      ? "sgs.ui.cue.equip"
      : motion.cue.kind === "respond"
        ? "sgs.ui.cue.respond"
        : "sgs.ui.cue.play",
  );
  return (
    <div
      ref={ref}
      className="sg-presentation-flight"
      data-card-flight="true"
      data-presentation-sequence={motion.cue.sequence}
      data-presentation-phase={phase}
      data-presentation-kind={motion.cue.kind}
      style={{
        left: motion.center.x - motion.width / 2,
        top: motion.center.y - motion.width * 0.7,
        width: motion.width,
      }}
    >
      <CardFace card={motion.cue.card} />
      <b className="sg-presentation-card-label">{label}</b>
    </div>
  );
}

/** A disposable display layer. Never blocks input, submits actions or mutates authoritative state. */
export function PresentationLayer({
  room,
  tableRef,
  handLayoutKey = "",
  speed = "normal",
  connected = true,
}: {
  room: RoomView | null;
  tableRef: RefObject<HTMLDivElement | null>;
  handLayoutKey?: string;
  speed?: PresentationSpeed;
  connected?: boolean;
}) {
  const cursor = useRef<PlaybackCursor | null>(null);
  const handRects = useRef(new Map<string, Rect>());
  const previousSpeed = useRef(speed);
  const [lifecycle, setLifecycle] = useState(0);
  const [motions, setMotions] = useState<Motion[]>([]);
  const done = useCallback((sequence: number) => {
    setMotions((items) => items.filter((item) => item.cue.sequence !== sequence));
  }, []);

  useEffect(() => {
    const invalidate = () => {
      cursor.current = null;
      handRects.current.clear();
      setMotions([]);
      setLifecycle((value) => value + 1);
    };
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const measureHand = () => {
      const table = tableRef.current;
      if (table)
        handRects.current = new Map(
          [...table.querySelectorAll<HTMLElement>("[data-hand-card]")].map((el) => [
            el.dataset.handCard!,
            el.getBoundingClientRect(),
          ]),
        );
    };
    const transitioned = (event: TransitionEvent) => {
      if (
        event.propertyName === "transform" &&
        event.target instanceof HTMLElement &&
        event.target.matches("[data-hand-card]") &&
        tableRef.current?.contains(event.target)
      )
        handRects.current.set(event.target.dataset.handCard!, event.target.getBoundingClientRect());
    };
    const scroll = (event: Event) => {
      if (event.target instanceof HTMLElement && event.target.closest(".sg-hand-fan")) {
        measureHand();
      } else invalidate();
    };
    window.addEventListener("resize", invalidate);
    window.addEventListener("pagehide", invalidate);
    document.addEventListener("visibilitychange", invalidate);
    document.addEventListener("scroll", scroll, true);
    document.addEventListener("transitionend", transitioned);
    preference.addEventListener("change", invalidate);
    return () => {
      window.removeEventListener("resize", invalidate);
      window.removeEventListener("pagehide", invalidate);
      document.removeEventListener("visibilitychange", invalidate);
      document.removeEventListener("scroll", scroll, true);
      document.removeEventListener("transitionend", transitioned);
      preference.removeEventListener("change", invalidate);
    };
  }, [tableRef]);

  // Child layout effects can run before the parent's table ref is attached.
  // Initialize after the complete commit, without replaying any existing cue.
  useEffect(() => {
    const table = tableRef.current;
    const game = room?.game;
    if (cursor.current || !table || !room || !game) return;
    cursor.current = planPresentation(null, {
      code: room.code,
      roomRevision: room.revision,
      revision: game.revision,
      presentation: game.presentation,
      connected,
      visible: document.visibilityState === "visible",
      enabled: speed !== "off" && !matchMedia("(prefers-reduced-motion: reduce)").matches,
    }).cursor;
    handRects.current = new Map(
      [...table.querySelectorAll<HTMLElement>("[data-hand-card]")].map((el) => [
        el.dataset.handCard!,
        el.getBoundingClientRect(),
      ]),
    );
  });

  useLayoutEffect(() => {
    const table = tableRef.current;
    const game = room?.game;
    if (!table || !room || !game) {
      cursor.current = null;
      handRects.current.clear();
      setMotions([]);
      return;
    }
    const changedSpeed = previousSpeed.current !== speed;
    previousSpeed.current = speed;
    const plan = planPresentation(changedSpeed ? null : cursor.current, {
      code: room.code,
      roomRevision: room.revision,
      revision: game.revision,
      presentation: game.presentation,
      connected,
      visible: document.visibilityState === "visible",
      enabled: speed !== "off" && !matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
    cursor.current = plan.cursor;
    const oldHand = handRects.current;
    handRects.current = new Map(
      [...table.querySelectorAll<HTMLElement>("[data-hand-card]")].map((el) => [
        el.dataset.handCard!,
        el.getBoundingClientRect(),
      ]),
    );
    if (["baseline", "disabled", "gap", "backlog"].includes(plan.reason)) {
      setMotions([]);
      return;
    }
    if (!plan.events.length || speed === "off") return;
    const anchor = table.querySelector<HTMLElement>(".sg-played-cards")?.getBoundingClientRect();
    // A long flight towards an off-screen table does not help a scrolled phone view.
    if (!anchor || !onScreen(anchor)) {
      setMotions([]);
      return;
    }
    const seats = new Map(
      [...table.querySelectorAll<HTMLElement>("[data-seat-id]")].map((el) => [
        el.dataset.seatId!,
        el,
      ]),
    );
    const width = innerWidth < 700 ? 72 : 88;
    const middle = center(anchor);
    const next = plan.events.map((cue, index): Motion => {
      const seat = seats.get(cue.actor);
      const actorRect = seat?.getBoundingClientRect();
      const ownRect = cue.actor === room.you ? oldHand.get(cue.card.id) : undefined;
      const from =
        ownRect && onScreen(ownRect)
          ? center(ownRect)
          : actorRect && onScreen(actorRect)
            ? center(actorRect)
            : { x: middle.x, y: middle.y - 20 };
      const targetRect = seat
        ?.querySelector<HTMLElement>(".sg-card-zones")
        ?.getBoundingClientRect();
      return {
        cue,
        from,
        center: {
          x: Math.max(
            width,
            Math.min(
              innerWidth - width,
              middle.x + (index - (plan.events.length - 1) / 2) * (width + 8),
            ),
          ),
          y: middle.y,
        },
        destination: targetRect && onScreen(targetRect) ? center(targetRect) : middle,
        targets: cue.targets.flatMap((id) => {
          const rect = seats.get(id)?.getBoundingClientRect();
          return id !== cue.actor && rect && onScreen(rect) ? [center(rect)] : [];
        }),
        width,
        speed,
      };
    });
    // At most three new cues; a newer revision replaces decoration instead of growing a queue.
    setMotions(next);
  }, [room, tableRef, speed, connected, lifecycle]);

  // Local selection/hover can move a card without a room revision. The caller's
  // stable layout key excludes countdown ticks; settled transforms are measured above.
  // Run after the cue planner so a newly removed card keeps its last known origin.
  useLayoutEffect(() => {
    const table = tableRef.current;
    if (table)
      handRects.current = new Map(
        [...table.querySelectorAll<HTMLElement>("[data-hand-card]")].map((el) => [
          el.dataset.handCard!,
          el.getBoundingClientRect(),
        ]),
      );
  }, [room, tableRef, handLayoutKey]);

  return (
    <div
      className="sg-presentation-layer"
      aria-hidden="true"
      data-presentation-sequence={room?.game?.presentation?.sequence ?? 0}
      data-presentation-state={motions.length ? "playing" : "idle"}
    >
      {motions.length > 0 && (
        <svg className="sg-presentation-links">
          {motions.flatMap((motion) =>
            motion.targets.map((target, index) => (
              <g key={`${motion.cue.sequence}:${index}`}>
                <line x1={motion.from.x} y1={motion.from.y} x2={target.x} y2={target.y} />
                <circle cx={target.x} cy={target.y} r="10" />
              </g>
            )),
          )}
        </svg>
      )}
      {motions.map((motion) => (
        <Flight key={motion.cue.sequence} motion={motion} done={done} />
      ))}
    </div>
  );
}
