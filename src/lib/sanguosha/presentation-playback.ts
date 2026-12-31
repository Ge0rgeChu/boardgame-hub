import type { Lang, Params } from "../i18n/core";
import type { PresentationState, PublicCardCue } from "./presentation";
import { promptText, type SgsPromptKey } from "./prompts";

export type PresentationSpeed = "normal" | "fast" | "off";
export const MAX_PRESENTATION_BATCH = 3;

export interface PlaybackCursor {
  code: string;
  roomRevision: number;
  sequence: number;
  revision: number;
  ready: boolean;
}

export interface PlaybackInput {
  code: string;
  roomRevision: number;
  revision: number;
  presentation?: PresentationState;
  connected: boolean;
  visible: boolean;
  enabled: boolean;
}

export type PlaybackReason =
  "baseline" | "disabled" | "same" | "stale" | "gap" | "backlog" | "advance";

/** Presentation is disposable: missing history establishes a baseline, never a guessed replay. */
export function planPresentation(previous: PlaybackCursor | null, input: PlaybackInput) {
  const sequence = input.presentation?.sequence ?? 0;
  const ready = input.connected && input.visible && input.enabled;
  const cursor: PlaybackCursor = {
    code: input.code,
    roomRevision: input.roomRevision,
    sequence,
    revision: input.revision,
    ready,
  };
  const result = (reason: PlaybackReason, events: PublicCardCue[] = [], next = cursor) => ({
    cursor: next,
    events,
    reason,
  });
  if (previous?.code === input.code && input.roomRevision < previous.roomRevision)
    return result("stale", [], previous);
  if (!ready) return result("disabled");
  if (!previous || previous.code !== input.code || !previous.ready) return result("baseline");
  if (
    input.roomRevision === previous.roomRevision &&
    (sequence !== previous.sequence || input.revision !== previous.revision)
  )
    return result("stale", [], previous);
  // A room revision is monotonic across rematches, unlike game revision/cue sequence.
  if (
    input.roomRevision > previous.roomRevision &&
    (sequence < previous.sequence || input.revision < previous.revision)
  )
    return result("baseline");
  if (sequence < previous.sequence || input.revision < previous.revision)
    return result("stale", [], previous);
  if (sequence === previous.sequence) return result("same");
  if (input.revision - previous.revision > 8) return result("gap");
  const difference = sequence - previous.sequence;
  if (difference > MAX_PRESENTATION_BATCH) return result("backlog");
  const events = (input.presentation?.events ?? []).filter(
    (event) => event.sequence > previous.sequence && event.sequence <= sequence,
  );
  if (
    events.length !== difference ||
    events.some(
      (event, index) =>
        event.sequence !== previous.sequence + index + 1 ||
        event.revision <= previous.revision ||
        event.revision > input.revision,
    )
  )
    return result("gap");
  return result("advance", events);
}

export function latestPublicCue(presentation?: PresentationState): PublicCardCue | null {
  return (
    [...(presentation?.events ?? [])]
      .reverse()
      .find((event) => event.sequence === presentation?.sequence) ?? null
  );
}

export function describePublicCue(
  cue: PublicCardCue,
  playerName: (id: string) => string,
  cardName: (name: string) => string,
  lang: Lang = "zh",
) {
  const t = (key: SgsPromptKey, params?: Params) => promptText(lang, key, params);
  const actor = playerName(cue.actor);
  const card = cardName(cue.card.name);
  if (cue.kind === "equip") return t("sgs.cue.equip", { actor, card });
  const targets = cue.targets.map(playerName).join(lang === "zh" ? "、" : ", ");
  if (cue.kind === "respond") {
    if (cue.card.name === "peach")
      return t("sgs.cue.peach", { actor, card, targets: targets || t("sgs.cue.nearDeath") });
    if (cue.card.name === "nullification")
      return targets
        ? t("sgs.cue.nullify", { actor, card, targets })
        : t("sgs.cue.use", { actor, card });
    return targets
      ? t("sgs.cue.respond", { actor, card, targets })
      : t("sgs.cue.play", { actor, card });
  }
  return targets ? t("sgs.cue.useOn", { actor, card, targets }) : t("sgs.cue.use", { actor, card });
}

/** Initial experiment values, not rules timing; no caller may wait on these to submit. */
export function presentationTiming(speed: Exclude<PresentationSpeed, "off">, equip = false) {
  return speed === "fast"
    ? { duration: equip ? 480 : 440, flightEnd: 0.4, holdEnd: equip ? 0.56 : 0.82 }
    : { duration: equip ? 900 : 800, flightEnd: 0.4, holdEnd: equip ? 0.6 : 0.85 };
}
