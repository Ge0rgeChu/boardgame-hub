import { RESOURCES, type Resource } from "../../board";
import type { Action } from "../../game";
import {
  COSTS,
  affordable,
  bankVec,
  legalCities,
  legalRoads,
  legalSettlements,
  myHand,
  offersToAnswer,
  pick,
  piecesLeft,
  playableCards,
  randomDiscard,
  ratesOf,
  robberChoices,
  robberOnMe,
  sum,
  toHand,
  vec,
  vertexPips,
  ZERO,
} from "./analysis";
import {
  canForce,
  canRobberHome,
  canSellKnight,
  duoWindow,
  randomNeutral,
  randomReturn,
} from "./duo";
import type { AiContext, AiView } from "./types";

/**
 * Easy: legal moves with a little common sense. It builds what it can afford,
 * places openings on average corners, moves the robber anywhere that is not its
 * own hex and only uses the bank when its hand is large enough to lose to a 7.
 */
export function decideEasy(view: AiView, ctx: AiContext): Action | null {
  const me = view.self,
    random = ctx.random,
    hand = myHand(view),
    owed = view.pendingDiscards[me];
  if (view.phase === "discard" && owed > 0) return randomDiscard(hand, owed, random);
  const offer = offersToAnswer(view)[0];
  if (offer) {
    // Accepts a like-for-like swap of cards it holds two or more of; nothing cleverer.
    const give = vec(offer.want),
      get = vec(offer.give),
      fair =
        !ctx.hurry &&
        // With a single opponent every trade also helps them, so it wants more than it gives.
        (view.duo ? sum(get) > sum(give) : sum(get) >= sum(give)) &&
        give.every((n, i) => !n || hand[i] - n >= 1) &&
        view.players[offer.from].points < 8;
    return { type: fair ? "accept" : "reject", offerId: offer.id };
  }
  if (view.current !== me) return null;
  if (view.phase === "setup-settlement") {
    const ranked = legalSettlements(view, me, true)
      .map((v) => ({ v, pips: sum(vertexPips(view, v)) }))
      .sort((a, b) => b.pips - a.pips);
    // Any corner from the better half of what is left.
    return {
      type: "settlement",
      at: pick(ranked.slice(0, Math.max(3, ranked.length >> 1)), random).v,
    };
  }
  if (view.phase === "setup-road")
    return { type: "road", at: pick(legalRoads(view, me, view.setupVertex), random) };
  if (view.phase === "free-roads") return { type: "road", at: pick(legalRoads(view, me), random) };
  // Two-player steps: any legal neutral spot, any two cards back.
  if (view.phase === "neutral-build") return randomNeutral(view, random);
  if (view.phase === "forced-return") return randomReturn(hand, random);
  if (view.phase === "robber") return { type: "robber", at: pick(robberChoices(view), random) };
  if (view.phase === "steal") {
    const withCards = view.victims.filter((v) => view.players[v].handCount > 0);
    return { type: "steal", victim: pick(withCards.length ? withCards : view.victims, random) };
  }
  const cards = playableCards(view),
    knight = cards.find((c) => c.kind === "knight");
  if (view.phase === "roll") {
    if (knight && robberOnMe(view)) return { type: "play-dev", cardId: knight.id };
    if (duoWindow(view) && !ctx.hurry && !ctx.plain) {
      // Trade tokens on a whim: free its own hex, sometimes swap cards or cash in a knight.
      if (robberOnMe(view) && canRobberHome(view) && random() < 0.6)
        return { type: "duo-robber-home" };
      if (canForce(view) && view.players[1 - me].handCount >= 2 && random() < 0.15)
        return { type: "duo-forced-trade" };
      if (canSellKnight(view) && view.army !== me && random() < 0.2)
        return { type: "duo-sell-knight" };
    }
    return { type: "roll" };
  }
  if (view.phase !== "main") return null;
  const own = view.offers.find((o) => o.from === me);
  if (own) return { type: "cancel-offer", offerId: own.id };
  if (ctx.hurry) return { type: "end" };
  for (const card of cards) {
    if (card.kind === "knight" && robberOnMe(view)) return { type: "play-dev", cardId: card.id };
    if (card.kind === "roads" && legalRoads(view, me).length)
      return { type: "play-dev", cardId: card.id };
    if (card.kind === "monopoly")
      return { type: "play-dev", cardId: card.id, resource: pick([...RESOURCES], random) };
    if (card.kind === "plenty") {
      const stock = RESOURCES.flatMap(
          (r) => Array(Math.min(2, view.bank[r])).fill(r) as Resource[],
        ),
        first = pick(stock, random),
        rest = [...stock];
      rest.splice(rest.indexOf(first), 1);
      const resources = stock.length > 1 ? [first, pick(rest, random)] : stock;
      if (resources.length === Math.min(2, sum(bankVec(view))))
        return { type: "play-dev", cardId: card.id, resources };
    }
  }
  const left = piecesLeft(view, me),
    can = (cost: number[]) => affordable(hand, cost, [99, 99, 99, 99, 99]),
    cities = left.city ? legalCities(view, me) : [],
    spots = left.settlement ? legalSettlements(view, me) : [],
    roads = left.road ? legalRoads(view, me) : [];
  if (cities.length && can(COSTS.city)) return { type: "city", at: pick(cities, random) };
  if (spots.length && can(COSTS.settlement)) return { type: "settlement", at: pick(spots, random) };
  const options: Action[] = [];
  if (view.deckCount && can(COSTS.development)) options.push({ type: "development" });
  // Roads are tempting: it always wants one when it has nowhere to settle, sometimes otherwise.
  if (roads.length && can(COSTS.road) && (!spots.length || random() < 0.35))
    options.push({ type: "road", at: pick(roads, random) });
  if (options.length) return pick(options, random);
  if (sum(hand) > 7) {
    // Too many cards to sit through a 7: turn the biggest pile into the scarcest card.
    const rates = ratesOf(view, me),
      give = [0, 1, 2, 3, 4]
        .filter((i) => hand[i] >= rates[i])
        .sort((a, b) => hand[b] - hand[a])[0],
      want = [0, 1, 2, 3, 4]
        .filter((i) => i !== give && view.bank[RESOURCES[i]] > 0)
        .sort((a, b) => hand[a] - hand[b])[0];
    if (give !== undefined && want !== undefined) {
      const g = [...ZERO],
        w = [...ZERO];
      g[give] = rates[give];
      w[want] = 1;
      return { type: "bank", give: toHand(g), want: toHand(w) };
    }
  }
  return { type: "end" };
}
