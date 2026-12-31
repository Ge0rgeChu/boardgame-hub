import { RESOURCES, type Resource } from "../../board";
import type { Action } from "../../game";
import {
  COSTS,
  affordable,
  bankAction,
  bankPlan,
  bankVec,
  best,
  discardKeeping,
  leaderOf,
  longestExtension,
  legalCities,
  legalRoads,
  legalSettlements,
  missing,
  myHand,
  offersToAnswer,
  piecesLeft,
  playableCards,
  ratesOf,
  reachableSpots,
  robberChoices,
  robberOnMe,
  seatPips,
  sum,
  toHand,
  vec,
  vertexPips,
  vertexPort,
  victimsOn,
  PIPS,
  ZERO,
  type Piece,
  type Vec,
} from "./analysis";
import {
  bestNeutral,
  canForce,
  canRobberHome,
  canSellKnight,
  duoTokens,
  duoWindow,
  randomNeutral,
  returnKeeping,
} from "./duo";
import type { AiContext, AiView } from "./types";

const NO_BANK = [99, 99, 99, 99, 99];

/** Pips, plus variety, plus a port that fits what the seat produces. */
export function mediumSpotScore(view: AiView, vertex: number, owned: Vec = ZERO): number {
  const pips = vertexPips(view, vertex),
    port = vertexPort(view, vertex);
  let score = sum(pips);
  for (let i = 0; i < 5; i++) if (pips[i]) score += owned[i] ? 1 : 2;
  if (port === "any") score += 1;
  else if (port) {
    const i = RESOURCES.indexOf(port);
    score += pips[i] + owned[i] > 0 ? 2.5 : 1;
  }
  return score;
}
/** The road from `from` that heads for the best corner two steps away. */
export function roadToward(view: AiView, edges: number[], score: (vertex: number) => number) {
  const free = (v: number) =>
    !view.buildings[v] && view.board.vertices[v].neighbors.every((n) => !view.buildings[n]);
  return best(edges, (e) => {
    const edge = view.board.edges[e];
    let top = 0;
    for (const end of [edge.a, edge.b])
      for (const next of view.board.vertices[end].neighbors)
        if (next !== edge.a && next !== edge.b && free(next)) top = Math.max(top, score(next));
    return top;
  })!;
}

type Target = { kind: Piece; at?: number; cost: Vec };
/** Fixed priority: city, settlement, a road only when there is nowhere to settle, then a card. */
function targets(view: AiView): Target[] {
  const me = view.self,
    left = piecesLeft(view, me),
    owned = seatPips(view, me),
    list: Target[] = [];
  const cities = left.city ? legalCities(view, me) : [];
  if (cities.length)
    list.push({
      kind: "city",
      at: best(cities, (v) => sum(vertexPips(view, v))),
      cost: COSTS.city,
    });
  const spots = left.settlement ? legalSettlements(view, me) : [];
  if (spots.length)
    list.push({
      kind: "settlement",
      at: best(spots, (v) => mediumSpotScore(view, v, owned)),
      cost: COSTS.settlement,
    });
  else if (left.settlement && left.road) {
    const goal = best(
      reachableSpots(view, me, 3).filter((s) => s.path.length),
      (s) => mediumSpotScore(view, s.vertex, owned) - s.path.length * 2,
    );
    if (goal) list.push({ kind: "road", at: goal.path[0], cost: COSTS.road });
  }
  if (view.deckCount) list.push({ kind: "development", cost: COSTS.development });
  if (!list.some((t) => t.kind !== "development") && left.road) {
    // Nothing left to settle or upgrade: lengthen the road for a shot at Longest Road.
    const longer = longestExtension(view, me);
    if (longer.edge >= 0) list.push({ kind: "road", at: longer.edge, cost: COSTS.road });
  }
  return list;
}
const build = (t: Target): Action =>
  t.kind === "development" ? { type: "development" } : { type: t.kind, at: t.at };

function robberTile(view: AiView) {
  const leader = leaderOf(view);
  return best(robberChoices(view), (t) => {
    const tile = view.board.tiles[t];
    let score = 0;
    for (const v of tile.vertices) {
      const b = view.buildings[v];
      // Neutral settlements of the two-player variant produce nothing, so blocking them is pointless.
      if (b && b.owner !== view.self && view.players[b.owner])
        score += (PIPS[tile.number] ?? 0) * b.level * (b.owner === leader ? 3 : 1);
    }
    return score + (victimsOn(view, t).some((v) => view.players[v].handCount) ? 0.5 : 0);
  })!;
}

/** Two-player variant: a trade-token action or a knight to cash in, by simple rules. */
function tokenMove(view: AiView, hand: Vec): Action | null {
  if (!duoWindow(view)) return null;
  const me = view.self,
    foe = view.players[1 - me],
    tile = view.board.tiles[view.robber];
  if (robberOnMe(view) && canRobberHome(view)) {
    // Worth a token when the robber blocks a real share of its income.
    const blocked = tile.vertices.reduce(
      (n, v) =>
        n + (view.buildings[v]?.owner === me ? view.buildings[v].level * PIPS[tile.number] : 0),
      0,
    );
    if (blocked >= 3) return { type: "duo-robber-home" };
  }
  const goal = targets(view).find((t) => !affordable(hand, t.cost, NO_BANK));
  if (canForce(view) && goal && foe.handCount >= 2 && duoTokens(view) - view.duo!.cost >= 1) {
    // Swap two cards the next build does not need for two of the opponent's.
    const spare = hand.reduce((n, c, i) => n + Math.max(0, c - goal.cost[i]), 0);
    if (spare >= 2) return { type: "duo-forced-trade" };
  }
  if (
    canSellKnight(view) &&
    view.army !== me &&
    duoTokens(view) < 2 &&
    Math.max(3, foe.knights + 1) - view.players[me].knights >= 2
  )
    return { type: "duo-sell-knight" };
  return null;
}

/**
 * Medium: scored heuristics without planning ahead. Openings weigh pips, variety and
 * ports; builds follow a fixed priority; surplus goes through the bank or a port;
 * the robber sits on the leader; a 7 discards what the next build does not need.
 */
export function decideMedium(view: AiView, ctx: AiContext): Action | null {
  const me = view.self,
    hand = myHand(view),
    rates = ratesOf(view, me),
    bank = bankVec(view),
    owed = view.pendingDiscards[me];
  if (view.phase === "discard" && owed > 0) {
    const next = targets(view)[0];
    return discardKeeping(hand, owed, next?.cost ?? COSTS.city);
  }
  const offer = offersToAnswer(view)[0];
  if (offer) {
    // Accept only a trade that brings the next build closer, and never feed a near-winner.
    const give = vec(offer.want),
      after = hand.map((n, i) => n - give[i] + (offer.give[RESOURCES[i]] ?? 0)),
      goal = targets(view).find((t) => !affordable(hand, t.cost, NO_BANK)),
      ok =
        !ctx.hurry &&
        !!goal &&
        after.every((n) => n >= 0) &&
        view.players[offer.from].points < 8 &&
        missing(after, goal.cost) < missing(hand, goal.cost) &&
        // With a single opponent the trade must clearly favour this seat: it finishes
        // the build, or brings in more cards than it costs, and never feeds a leader.
        (!view.duo ||
          (view.players[offer.from].points <= view.players[me].points &&
            (missing(after, goal.cost) === 0 || sum(after) > sum(hand))));
    return { type: ok ? "accept" : "reject", offerId: offer.id };
  }
  if (view.current !== me) return null;
  if (view.phase === "setup-settlement") {
    const owned = seatPips(view, me);
    return {
      type: "settlement",
      at: best(legalSettlements(view, me, true), (v) => mediumSpotScore(view, v, owned)),
    };
  }
  if (view.phase === "setup-road" || view.phase === "free-roads") {
    const owned = seatPips(view, me),
      edges = legalRoads(view, me, view.phase === "setup-road" ? view.setupVertex : undefined),
      goal =
        view.phase === "free-roads"
          ? best(
              reachableSpots(view, me, 2).filter((s) => s.path.length),
              (s) => mediumSpotScore(view, s.vertex, owned) - s.path.length * 2,
            )
          : undefined;
    return {
      type: "road",
      at: goal?.path[0] ?? roadToward(view, edges, (v) => mediumSpotScore(view, v, owned)),
    };
  }
  if (view.phase === "neutral-build")
    return ctx.plain
      ? randomNeutral(view, ctx.random)
      : bestNeutral(view, 2, (v) => mediumSpotScore(view, v) / 8);
  if (view.phase === "forced-return")
    return returnKeeping(hand, targets(view)[0]?.cost ?? COSTS.city);
  if (view.phase === "robber") return { type: "robber", at: robberTile(view) };
  if (view.phase === "steal") {
    const leader = leaderOf(view);
    return {
      type: "steal",
      victim: best(
        view.victims,
        (v) =>
          (view.players[v].handCount ? 100 : 0) +
          (v === leader ? 50 : 0) +
          view.players[v].handCount,
      ),
    };
  }
  const cards = playableCards(view),
    knight = cards.find((c) => c.kind === "knight");
  if (view.phase === "roll") {
    if (knight && robberOnMe(view)) return { type: "play-dev", cardId: knight.id };
    return (ctx.hurry || ctx.plain ? null : tokenMove(view, hand)) ?? { type: "roll" };
  }
  if (view.phase !== "main") return null;
  const own = view.offers.find((o) => o.from === me);
  if (own) return { type: "cancel-offer", offerId: own.id };
  if (ctx.hurry) return { type: "end" };
  const spend = knight || ctx.plain ? null : tokenMove(view, hand);
  if (spend) return spend;
  const list = targets(view),
    goal = list.find((t) => !affordable(hand, t.cost, NO_BANK));
  // Development cards are played as soon as they are useful; no timing beyond that.
  if (knight) return { type: "play-dev", cardId: knight.id };
  for (const card of cards) {
    if (card.kind === "roads" && legalRoads(view, me).length && piecesLeft(view, me).road)
      return { type: "play-dev", cardId: card.id };
    const short = (goal?.cost ?? COSTS.city).map((c, i) => Math.max(0, c - hand[i]));
    if (card.kind === "plenty" && sum(bank) >= 2) {
      const resources: Resource[] = [],
        need = [...short];
      for (let n = 0; n < 2; n++) {
        const i = best([0, 1, 2, 3, 4], (r) =>
          bank[r] - resources.filter((x) => x === RESOURCES[r]).length > 0
            ? need[r] * 10 - hand[r]
            : -Infinity,
        )!;
        need[i] = Math.max(0, need[i] - 1);
        resources.push(RESOURCES[i]);
      }
      return { type: "play-dev", cardId: card.id, resources };
    }
    if (card.kind === "monopoly") {
      const i = best([0, 1, 2, 3, 4], (r) => short[r] * 10 - hand[r])!;
      return { type: "play-dev", cardId: card.id, resource: RESOURCES[i] };
    }
  }
  for (const t of list) {
    if (!affordable(hand, t.cost, NO_BANK)) continue;
    if (t.kind === "development" && sum(hand) <= 7) {
      // Do not spend a card on a development card when a building is almost paid for.
      const spent = hand.map((n, i) => n - t.cost[i]),
        near = list.find(
          (x) =>
            (x.kind === "city" || x.kind === "settlement") &&
            missing(hand, x.cost) <= 2 &&
            missing(spent, x.cost) > missing(hand, x.cost),
        );
      if (near) continue;
    }
    return build(t);
  }
  // One bank or port trade that completes the highest-priority build it can.
  for (const t of list) {
    const plan = bankPlan(hand, t.cost, rates, bank);
    if (plan && sum(plan.give)) return bankAction(plan);
  }
  if (sum(hand) > 7 && goal) {
    // Over the 7 limit with nothing to build: convert spare cards toward the next build.
    const want = best([0, 1, 2, 3, 4], (i) =>
        bank[i] > 0 && goal.cost[i] > hand[i] ? goal.cost[i] - hand[i] : -Infinity,
      ),
      give = best([0, 1, 2, 3, 4], (i) =>
        hand[i] - goal.cost[i] >= rates[i] ? hand[i] - goal.cost[i] - rates[i] * 2 : -Infinity,
      );
    if (want !== undefined && give !== undefined && want !== give) {
      const g = [...ZERO],
        w = [...ZERO];
      g[give] = rates[give];
      w[want] = 1;
      return { type: "bank", give: toHand(g), want: toHand(w) };
    }
  }
  return { type: "end" };
}
