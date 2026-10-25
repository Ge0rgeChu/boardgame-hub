import type { Event } from "./game";
export function eventMs(e: Event, reduced = false) {
  if (reduced) return 120;
  return e.type === "roll"
    ? 2400
    : e.type === "move"
      ? Math.max(400, (e.path?.length ?? 1) * 140 + 300)
      : e.type === "money"
        ? 1000
        : e.type === "card"
          ? 900
          : e.type === "jail"
            ? 600
            : 350;
}
export const presentationMs = (events: Event[], reduced = false) =>
  events.reduce((n, e) => n + eventMs(e, reduced), 0) + 250;
