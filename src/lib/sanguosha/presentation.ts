import type { Suit } from "./deck";

/** A copy of an already revealed card; never includes virtual-card materials. */
export interface PublicPresentationCard {
  id: string;
  name: string;
  suit: Suit | "none";
  rank: number;
}

export interface PublicCardCue {
  sequence: number;
  revision: number;
  kind: "play" | "respond" | "equip";
  actor: string;
  targets: string[];
  card: PublicPresentationCard;
}

export interface PresentationState {
  sequence: number;
  events: PublicCardCue[];
}

export const PRESENTATION_LIMIT = 16;

const revealedCard = (card: PublicPresentationCard): PublicPresentationCard => ({
  id: card.id,
  name: card.name,
  suit: card.suit,
  rank: card.rank,
});

/** Called only by validated public-use paths in the cloned authoritative state. */
export function recordPublicCard(
  state: { revision: number; presentation?: PresentationState },
  kind: PublicCardCue["kind"],
  actor: string,
  targets: string[],
  card: PublicPresentationCard,
) {
  const previous = state.presentation ?? { sequence: 0, events: [] };
  const sequence = previous.sequence + 1;
  state.presentation = {
    sequence,
    events: [
      ...previous.events,
      {
        sequence,
        revision: state.revision + 1,
        kind,
        actor,
        targets: [...targets],
        card: revealedCard(card),
      },
    ].slice(-PRESENTATION_LIMIT),
  };
}

/** Explicit output allowlist, including when loading an older saved state. */
export function projectPresentation(state?: PresentationState): PresentationState {
  return {
    sequence: state?.sequence ?? 0,
    events: (state?.events ?? []).slice(-PRESENTATION_LIMIT).map((event) => ({
      sequence: event.sequence,
      revision: event.revision,
      kind: event.kind,
      actor: event.actor,
      targets: [...event.targets],
      card: revealedCard(event.card),
    })),
  };
}
