"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { RoomView } from "@/lib/sanguosha/room";

type Snapshot = {
  code: string;
  revision: number;
  gameRevision: number;
  deckCount: number;
  hand: Map<string, DOMRect>;
  publicCards: Set<string>;
  hp: Map<string, number>;
  generals: Map<string, string | null>;
  actor: string;
  scrollX: number;
  scrollY: number;
};
const visible = (r: DOMRect) =>
  r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;

/** Animate only acknowledged, projected changes; never delay or submit an action. */
export function useTableMotion(room: RoomView | null, enabled = true, rate = 1) {
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef<Snapshot | null>(null);
  const animations = useRef(new Set<Animation>());
  const badges = useRef(new Set<HTMLElement>());
  const enabledBefore = useRef(enabled);

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => {
      animations.current.forEach((a) => a.cancel());
      animations.current.clear();
      badges.current.forEach((b) => b.remove());
      badges.current.clear();
    };
    preference.addEventListener("change", stop);
    const measureHand = () => {
      const snapshot = previous.current;
      if (snapshot && root.current) {
        snapshot.hand = new Map(
          [...root.current.querySelectorAll<HTMLElement>("[data-hand-card]")].map((el) => [
            el.dataset.handCard!,
            el.getBoundingClientRect(),
          ]),
        );
        snapshot.scrollX = scrollX;
        snapshot.scrollY = scrollY;
      }
    };
    const resized = () => {
      stop();
      measureHand();
    };
    const handScrolled = (event: Event) => {
      const hand = root.current?.querySelector(".sg-hand-fan");
      if (!hand || event.target !== hand) return;
      // A user scroll or a clamped scrollLeft changes viewport coordinates without
      // advancing the room revision. Keep public-card/HP feedback running.
      animations.current.forEach((a) => {
        const target = (a.effect as KeyframeEffect | null)?.target;
        if (target && hand.contains(target)) {
          a.cancel();
          animations.current.delete(a);
        }
      });
      measureHand();
    };
    window.addEventListener("resize", resized);
    document.addEventListener("scroll", handScrolled, true);
    document.addEventListener("visibilitychange", stop);
    return () => {
      preference.removeEventListener("change", stop);
      window.removeEventListener("resize", resized);
      document.removeEventListener("scroll", handScrolled, true);
      document.removeEventListener("visibilitychange", stop);
      stop();
    };
  }, [enabled, rate]);

  useLayoutEffect(() => {
    const resumed = enabled && !enabledBefore.current;
    enabledBefore.current = enabled;
    const table = root.current,
      game = room?.game;
    if (!table || !room || !game) {
      previous.current = null;
      animations.current.forEach((a) => a.cancel());
      animations.current.clear();
      badges.current.forEach((b) => b.remove());
      badges.current.clear();
      return;
    }
    const before = previous.current;
    // Timer ticks and repeated polls must not replay a move.
    if (before?.code === room.code && before.revision === room.revision) return;
    animations.current.forEach((a) => a.cancel());
    animations.current.clear();
    badges.current.forEach((b) => b.remove());
    badges.current.clear();
    const hand = [...table.querySelectorAll<HTMLElement>("[data-hand-card]")];
    const publicCards = [...table.querySelectorAll<HTMLElement>("[data-public-card]")];
    const seats = new Map(
      [...table.querySelectorAll<HTMLElement>("[data-seat-id]")].map((el) => [
        el.dataset.seatId!,
        el,
      ]),
    );
    const actor = game.pending?.actor ?? game.turn;
    const next: Snapshot = {
      code: room.code,
      revision: room.revision,
      gameRevision: game.revision,
      deckCount: game.deckCount,
      hand: new Map(hand.map((el) => [el.dataset.handCard!, el.getBoundingClientRect()])),
      publicCards: new Set(publicCards.map((el) => el.dataset.publicCard!)),
      hp: new Map(game.players.map((p) => [p.id, p.hp])),
      generals: new Map(game.players.map((p) => [p.id, p.general])),
      actor,
      scrollX,
      scrollY,
    };
    previous.current = next;
    // Restore/rematch/old revisions establish a baseline, not a replay of history.
    if (
      !before ||
      !enabled ||
      resumed ||
      before.code !== next.code ||
      next.gameRevision <= before.gameRevision ||
      document.visibilityState !== "visible" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;

    const animate = (
      el: HTMLElement | null | undefined,
      frames: Keyframe[],
      duration = 360,
      delay = 0,
    ) => {
      if (!el?.animate || !visible(el.getBoundingClientRect())) return;
      const a = el.animate(frames, {
        duration: duration * rate,
        delay: delay * rate,
        easing: "cubic-bezier(.2,.75,.25,1)",
      });
      animations.current.add(a);
      const done = () => {
        animations.current.delete(a);
      };
      void a.finished.then(done, done);
      return a;
    };
    const deck = table.querySelector<HTMLElement>(".sg-card-back");
    const oldRect = (r: DOMRect | undefined) =>
      r &&
      new DOMRect(
        r.left + before.scrollX - scrollX,
        r.top + before.scrollY - scrollY,
        r.width,
        r.height,
      );
    let dealt = 0;
    for (const el of hand) {
      const id = el.dataset.handCard!,
        to = next.hand.get(id)!,
        from = oldRect(before.hand.get(id));
      if (from) {
        const dx = from.left - to.left,
          dy = from.top - to.top;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2)
          animate(el, [{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], 260);
      } else {
        // Long off-screen flights are confusing on a vertically scrolling phone.
        // A net deck difference cannot distinguish drawing, giving and stealing.
        // Until an authorized transfer cue exists, use a neutral local entry.
        const dx = 18;
        const dy = 18;
        animate(
          el,
          [
            { translate: `${dx}px ${dy}px`, scale: 0.82, opacity: 0.25 },
            { translate: "0 0", scale: 1, opacity: 1 },
          ],
          420,
          Math.min(dealt++ * 45, 180),
        );
      }
    }
    if (next.deckCount < before.deckCount)
      animate(
        deck,
        [{ rotate: "0deg" }, { rotate: "4deg", offset: 0.35 }, { rotate: "0deg" }],
        320,
      );
    for (const el of publicCards) {
      if (game.presentation?.events?.some((cue) => cue.revision > before.gameRevision)) continue;
      const id = el.dataset.publicCard!;
      if (before.publicCards.has(id)) continue;
      const to = el.getBoundingClientRect(),
        from = oldRect(before.hand.get(id));
      // Only trace a known own card. Other players' hidden card origins stay unknown.
      const dx = from && visible(from) ? from.left - to.left : 0;
      const dy = from && visible(from) ? from.top - to.top : -28;
      animate(
        el,
        [
          { translate: `${dx}px ${dy}px`, scale: 0.86, opacity: 0.35 },
          { translate: "0 0", scale: 1.04, opacity: 1, offset: 0.8 },
          { translate: "0 0", scale: 1, opacity: 1 },
        ],
        400,
      );
    }
    for (const p of game.players) {
      const hp = before.hp.get(p.id),
        seat = seats.get(p.id);
      // Original duel keeps the seat but replaces its general at full health.
      // That new character's HP is a baseline, not healing of the defeated one.
      if (
        before.generals.get(p.id) !== p.general ||
        hp === undefined ||
        hp === p.hp ||
        !seat ||
        !visible(seat.getBoundingClientRect())
      )
        continue;
      const delta = p.hp - hp,
        zone = seat.querySelector<HTMLElement>(".sg-health-fx");
      const badge = document.createElement("span");
      badge.className = `sg-hp-change ${delta > 0 ? "heal" : "damage"}`;
      badge.textContent = `${delta > 0 ? "+" : ""}${delta}`;
      zone?.appendChild(badge);
      badges.current.add(badge);
      const a = animate(
        badge,
        [
          { translate: "0 5px", opacity: 0, scale: 0.8 },
          { translate: "0 -8px", opacity: 1, scale: 1, offset: 0.25 },
          { translate: "0 -28px", opacity: 0, scale: 1 },
        ],
        850,
      );
      const remove = () => {
        badge.remove();
        badges.current.delete(badge);
      };
      if (a) void a.finished.then(remove, remove);
      else remove();
      animate(
        seat.querySelector<HTMLElement>(".sg-hp"),
        [{ background: delta > 0 ? "#6d825b55" : "#b54c3b66" }, { background: "transparent" }],
        650,
      );
    }
    if (actor !== before.actor) {
      const seat = seats.get(actor);
      animate(
        seat?.querySelector<HTMLElement>(".sg-seat-state"),
        [
          { translate: "0 -5px", opacity: 0.25 },
          { translate: "0 0", opacity: 1 },
        ],
        300,
      );
    }
  }, [room?.code, room?.revision, room?.game, enabled, rate]);
  return root;
}
