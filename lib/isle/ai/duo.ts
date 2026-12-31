import { awardHolder, duoNeutralSpots, roadLength, type Action } from "../../game";
import { DUO_NEUTRALS } from "../duo";
import { pick, reachableSpots, sum, toHand, type Vec } from "./analysis";
import type { AiView } from "./types";

/**
 * Two-player variant: what every level needs to know about the extra steps.
 * Like the rest of the AI, these read only the seat's own projection.
 */

/** The seat may use trade tokens or trade in a knight now: before its first roll or in its action phase. */
export const duoWindow = (view: AiView) =>
  !!view.duo &&
  view.current === view.self &&
  (view.phase === "main" || (view.phase === "roll" && view.duo.rolls === 0));
export const duoTokens = (view: AiView) => view.duo?.tokens[view.self] ?? 0;
const canSpend = (view: AiView) =>
  duoWindow(view) && !view.duo!.spent && duoTokens(view) >= view.duo!.cost;
/** A forced trade is allowed: the opponent has a card, and two cards can go back. */
export function canForce(view: AiView) {
  if (!canSpend(view)) return false;
  const theirs = view.players[1 - view.self].handCount;
  return theirs > 0 && view.players[view.self].handCount + Math.min(2, theirs) >= 2;
}
export const canRobberHome = (view: AiView) =>
  canSpend(view) && view.board.tiles[view.robber].resource !== "desert";
export const canSellKnight = (view: AiView) =>
  duoWindow(view) &&
  !view.duo!.knightSold &&
  view.players[view.self].knights > 0 &&
  view.duo!.supply > 0;

export type NeutralSpot = { owner: number; at: number };
/** Every legal place for the neutral piece this seat owes. */
export const neutralSpots = (view: AiView): NeutralSpot[] =>
  view.duo?.pending ? duoNeutralSpots(view, view.duo.pending.kind) : [];
export const neutralAction = (spot: NeutralSpot): Action => ({
  type: "neutral-build",
  at: spot.at,
  neutral: spot.owner,
});
export const randomNeutral = (view: AiView, random: () => number): Action =>
  neutralAction(pick(neutralSpots(view), random));

export const returnAction = (cards: Vec): Action => ({ type: "duo-return", cards: toHand(cards) });
/** Two random cards from the hand, for the end of a forced trade. */
export function randomReturn(hand: Vec, random: () => number): Action {
  const left = [...hand],
    cards = [0, 0, 0, 0, 0];
  for (let n = 0; n < 2; n++) {
    let k = Math.floor(random() * sum(left));
    for (let i = 0; i < 5; i++) {
      if (k < left[i]) {
        left[i]--;
        cards[i]++;
        break;
      }
      k -= left[i];
    }
  }
  return returnAction(cards);
}
/** The two cards furthest beyond `keep`; ties go to what the opponent least needs (`spare`). */
export function returnKeeping(hand: Vec, keep: Vec, spare: Vec = [0, 0, 0, 0, 0]): Action {
  const left = [...hand],
    cards = [0, 0, 0, 0, 0];
  for (let n = 0; n < 2; n++) {
    let choice = -1,
      value = -Infinity;
    for (let i = 0; i < 5; i++) {
      if (left[i] <= 0) continue;
      const v = (left[i] - keep[i]) * 100 + spare[i];
      if (v > value) {
        value = v;
        choice = i;
      }
    }
    left[choice]--;
    cards[choice]++;
  }
  return returnAction(cards);
}

/** The table as it would be with the neutral piece on that spot. */
function withNeutral(view: AiView, spot: NeutralSpot): AiView {
  return view.duo!.pending!.kind === "road"
    ? { ...view, roads: { ...view.roads, [spot.at]: spot.owner } }
    : { ...view, buildings: { ...view.buildings, [spot.at]: { owner: spot.owner, level: 1 } } };
}
/** Who would hold Longest Road on this table: either seat or either neutral player. */
function longestHolder(view: AiView) {
  return awardHolder(
    [0, 1, ...DUO_NEUTRALS].map((owner) => roadLength(view, owner)),
    view.longest,
    5,
  );
}
/** How much room a seat still has to grow: its best corners, nearer ones counting more. */
function expansion(view: AiView, seat: number, depth: number, value: (vertex: number) => number) {
  const scores = reachableSpots(view, seat, depth)
    .map((s) => value(s.vertex) * 0.75 ** s.path.length)
    .sort((a, b) => b - a);
  return (scores[0] ?? 0) + 0.5 * (scores[1] ?? 0) + 0.25 * (scores[2] ?? 0);
}
/**
 * The neutral piece that is best for this seat: it should take room, road length or
 * the Longest Road card from the opponent, and none of those from the seat itself.
 * `value` prices a corner; `depth` is how many roads ahead growth is counted.
 */
export function bestNeutral(
  view: AiView,
  depth: number,
  value: (vertex: number) => number,
  /** How much the seat's own room and the opponent's room count. */
  weights: number[] = [1, 1],
): Action {
  const me = view.self,
    foe = 1 - me,
    spots = neutralSpots(view),
    holder = view.longest,
    base = {
      mine: expansion(view, me, depth, value),
      theirs: expansion(view, foe, depth, value),
      myRoad: roadLength(view, me),
      theirRoad: roadLength(view, foe),
    };
  let top = spots[0],
    score = -Infinity;
  for (const spot of spots) {
    const after = withNeutral(view, spot),
      next = longestHolder(after),
      card = (seat: number) => (next === seat ? 2 : 0) - (holder === seat ? 2 : 0),
      grown = roadLength(after, spot.owner) - roadLength(view, spot.owner),
      length = roadLength(after, spot.owner);
    // A neutral road closing in on the card threatens whoever holds it.
    const chase =
      holder === me && length >= base.myRoad - 2
        ? -0.3 * grown
        : holder === foe && length >= base.theirRoad - 2
          ? 0.3 * grown
          : 0;
    const s =
      weights[0] * (expansion(after, me, depth, value) - base.mine) -
      weights[1] * (expansion(after, foe, depth, value) - base.theirs) +
      // The card is two points: taking it from the opponent is as good as losing it is bad.
      card(me) -
      card(foe) +
      0.2 * (roadLength(after, me) - base.myRoad - (roadLength(after, foe) - base.theirRoad)) +
      chase +
      // A neutral player taking the unclaimed card denies it to whoever was closer.
      (holder === null && next !== null && next >= 2
        ? 0.4 * Math.sign(base.theirRoad - base.myRoad)
        : 0);
    if (s > score) {
      score = s;
      top = spot;
    }
  }
  return neutralAction(top);
}
