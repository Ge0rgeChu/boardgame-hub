import { RESOURCES, isResource, type Resource } from "../../board";
import type { Action, Offer } from "../../game";
import {
  COSTS,
  PIPS,
  ZERO,
  affordable,
  bankAction,
  bankPlan,
  bankVec,
  best,
  discardKeeping,
  legalCities,
  legalRoads,
  legalSettlements,
  longestExtension,
  missing,
  myHand,
  offersToAnswer,
  others,
  piecesLeft,
  playableCards,
  ratesOf,
  ratesWith,
  reachableSpots,
  rivalRoad,
  robberChoices,
  robberOnMe,
  rollTable,
  seatPips,
  sum,
  toHand,
  vec,
  vertexPips,
  vertexPort,
  victimsOn,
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
import { roadToward } from "./medium";
import type { AiContext, AiView } from "./types";

/** Tunable constants. Self-play results for these values are in docs/ISLE_AI.md. */
export const HARD = {
  /** Value kept per own turn of waiting. */
  gamma: 0.88,
  /** Dice sequences sampled per decision; every plan is judged on the same ones. */
  runs: 16,
  /** Own turns looked ahead. */
  turns: 5,
  /** Dice rolls simulated per decision before sampling is cut to `minRuns`. */
  work: 60000,
  minRuns: 4,
  /** Cards that buy one victory point over a game, including 7s and 4:1 trades. */
  cardsPerPoint: 12,
  second: 0.25,
  prepay: 0.1,
  tradeMargin: 0.08,
  /** Two players: a trade helps the only opponent too, so it must be worth much more. */
  duoTradeMargin: 0.3,
  /** Two players: what a forced trade must gain to be worth one token, and two. */
  forcedGain: [0.15, 0.3],
  /** Two players: blocked pips that justify paying one token, or two, to send the robber home. */
  robberHome: [2, 4],
  /** Two players: roads ahead counted when judging where a neutral piece hurts or helps. */
  neutralDepth: 3,
  /** Two players: weight of this seat's own room to grow, and of the opponent's. */
  neutralWeights: [1, 1],
  /** Two players: knights still missing for Largest Army before played ones are traded in. */
  sellKnight: 2,
  /**
   * Values used in place of the ones above at a two-player table, fitted by two-player
   * self-play (docs/ISLE_AI.md). Roads are worth paying for early there: each one also
   * places a neutral road, and the race for corners is head to head.
   */
  duo: { prepay: 0.35, cardsPerPoint: 16 },
  /** Points a card is worth when weighing the chance of losing half a hand to a 7. */
  cardRisk: 0.4,
  /** Weight of the sampled build speed in the second opening settlement. */
  openingLookahead: true,
  dev: 1,
};

type Plan = {
  kind: "city" | "settlement" | "development" | "longest";
  /** Whole remaining cost, roads included. */
  cost: Vec;
  gain: number;
  /** Victory points on completion. */
  points: number;
  vertex?: number;
  /** Roads still to build before the plan's piece. */
  path: number[];
};

class Model {
  readonly me: number;
  readonly n: number;
  /** Dice rolls from one own turn to the next: two per turn in the two-player variant. */
  readonly per: number;
  readonly hand: Vec;
  readonly rates: Vec;
  readonly bank: Vec;
  readonly table: Vec[];
  readonly weights: Vec;
  readonly pipValue: number;
  readonly points: number[];
  /** The constants for this table size. */
  readonly k: Omit<typeof HARD, "duo">;
  private runs: number[][] | undefined;
  private work = HARD.work;
  constructor(
    readonly view: AiView,
    readonly ctx: AiContext,
  ) {
    this.me = view.self;
    this.n = view.players.length;
    this.per = view.duo ? this.n * 2 : this.n;
    this.k = view.duo ? { ...HARD, ...HARD.duo } : HARD;
    this.hand = myHand(view);
    this.rates = ratesOf(view, this.me);
    this.bank = bankVec(view);
    this.table = rollTable(view, this.me);
    this.points = view.players.map((p) => p.points);
    // Scarce resources on this island are worth more than plentiful ones.
    const totals = [0, 0, 0, 0, 0];
    for (const t of view.board.tiles)
      if (isResource(t.resource)) totals[RESOURCES.indexOf(t.resource)] += PIPS[t.number] ?? 0;
    const mean = sum(totals) / 5;
    this.weights = totals.map((t) => Math.min(1.35, Math.max(0.8, Math.sqrt(mean / (t || 1)))));
    // A pip is worth the cards it should still produce before someone reaches ten points.
    const turnsLeft = Math.min(16, Math.max(3, 2.2 * (10 - Math.max(...this.points))));
    this.pipValue = (this.per * turnsLeft) / 36 / this.k.cardsPerPoint;
  }
  /** Dice rolls before this seat can next build: 0 during its own build phase. */
  get wait() {
    const v = this.view,
      ahead = (this.me - v.current + this.n) % this.n;
    if (v.duo) {
      // Whoever's turn it is still has 2, 1 or 0 rolls to make; the opponent's turn adds two more.
      const left = v.rolled ? 0 : 2 - v.duo.rolls;
      return ahead === 0 ? left : left + 2;
    }
    if (ahead === 0) return v.phase === "roll" ? 1 : 0;
    return ahead + (v.phase === "roll" ? 1 : 0);
  }
  private dice() {
    if (!this.runs) {
      const length = this.per * (HARD.turns + 2) + 2,
        random = this.ctx.random;
      this.runs = Array.from({ length: HARD.runs }, () =>
        Array.from({ length }, () => 2 + Math.floor(random() * 6) + Math.floor(random() * 6)),
      );
    }
    return this.runs;
  }
  /**
   * Expected gamma^t over sampled dice, where t is the number of own turns until
   * `cost` is affordable (bank trades included). A 7 halves a hand above seven cards.
   */
  discounted(hand: Vec, cost: Vec, rates: Vec, table: Vec[], first: number): number {
    if (first === 0 && affordable(hand, cost, rates)) return 1;
    const all = this.dice(),
      runs = this.work > 0 ? all.length : HARD.minRuns,
      h = [0, 0, 0, 0, 0];
    let total = 0;
    for (let r = 0; r < runs; r++) {
      const run = all[r];
      for (let i = 0; i < 5; i++) h[i] = hand[i];
      let value = 1,
        next = first;
      for (let k = 0, t = 0; t <= HARD.turns; k++) {
        if (k === next) {
          if (affordable(h, cost, rates)) {
            total += value;
            break;
          }
          t++;
          value *= HARD.gamma;
          next += this.per;
        }
        const roll = run[k];
        if (roll === 7) {
          let count = h[0] + h[1] + h[2] + h[3] + h[4];
          if (count > 7)
            for (count >>= 1; count > 0; count--) {
              let drop = 0,
                spare = -Infinity;
              for (let i = 0; i < 5; i++)
                if (h[i] > 0 && h[i] - cost[i] > spare) {
                  spare = h[i] - cost[i];
                  drop = i;
                }
              h[drop]--;
            }
        } else {
          const gained = table[roll];
          for (let i = 0; i < 5; i++) h[i] += gained[i];
        }
        this.work--;
      }
    }
    return total / runs;
  }
  /** Expected loss from holding more than seven cards until this seat's next turn. */
  risk(hand: Vec): number {
    const count = sum(hand);
    return count > 7 ? (1 - (5 / 6) ** this.per) * (count >> 1) * HARD.cardRisk : 0;
  }
  /** What the best plans are worth from a hand: the best, plus part of the runner-up. */
  future(hand: Vec, plans: Plan[], rates: Vec, table: Vec[], first: number): number {
    let top = 0,
      second = 0;
    for (const p of plans) {
      const v = p.gain * this.discounted(hand, p.cost, rates, table, first);
      if (v > top) {
        second = top;
        top = v;
      } else if (v > second) second = v;
    }
    return top + HARD.second * second;
  }
  spotGain(vertex: number, owned: Vec): number {
    const pips = vertexPips(this.view, vertex),
      port = vertexPort(this.view, vertex);
    let gain = 0;
    for (let i = 0; i < 5; i++) {
      gain += pips[i] * this.weights[i] * this.pipValue;
      if (pips[i] && !owned[i]) gain += 0.15;
    }
    if (port === "any") gain += Math.max(...this.rates) > 3 ? 0.25 : 0;
    else if (port) {
      const i = RESOURCES.indexOf(port);
      if (this.rates[i] > 2) gain += Math.min(0.5, 0.08 + 0.035 * (pips[i] + owned[i]));
    }
    return gain;
  }
  /** Odds of each kind for the next development card, from what this seat can count. */
  cardOdds() {
    const v = this.view,
      mine = v.players[this.me].dev ?? [],
      knights =
        14 -
        v.players.reduce((n, p) => n + p.knights, 0) -
        mine.filter((c) => c.kind === "knight").length,
      vp = 5 - mine.filter((c) => c.kind === "vp").length,
      progress = 6 - mine.filter((c) => !["knight", "vp"].includes(c.kind)).length,
      unseen = Math.max(1, knights + vp + progress);
    return { knight: Math.max(0, knights) / unseen, vp: vp / unseen, progress: progress / unseen };
  }
  /** Knights this seat still has to play to take Largest Army; 0 when it holds it. */
  armyNeed() {
    const v = this.view;
    if (v.army === this.me) return 0;
    const rival = Math.max(0, ...others(v).map((i) => v.players[i].knights));
    return Math.max(3, rival + 1) - v.players[this.me].knights;
  }
  plans(): Plan[] {
    const v = this.view,
      me = this.me,
      left = piecesLeft(v, me),
      owned = seatPips(v, me),
      mine = this.points[me],
      plans: Plan[] = [],
      wins = (points: number) => (mine + points >= 10 ? 100 : 0);
    if (left.city) {
      const cities = legalCities(v, me)
        .map((vertex) => ({
          vertex,
          gain: vertexPips(v, vertex).reduce((n, p, i) => n + p * this.weights[i], 0),
        }))
        .sort((a, b) => b.gain - a.gain);
      for (const c of cities.slice(0, 2))
        plans.push({
          kind: "city",
          cost: COSTS.city,
          gain: 1 + c.gain * this.pipValue + wins(1),
          points: 1,
          vertex: c.vertex,
          path: [],
        });
    }
    if (left.settlement) {
      const spots = reachableSpots(v, me, Math.min(3, left.road))
        .map((s) => ({ ...s, gain: 1 + this.spotGain(s.vertex, owned) + wins(1) }))
        .sort(
          (a, b) => b.gain * HARD.gamma ** b.path.length - a.gain * HARD.gamma ** a.path.length,
        );
      let now = 0,
        later = 0;
      for (const s of spots) {
        if (s.path.length ? later++ >= 2 : now++ >= 2) continue;
        plans.push({
          kind: "settlement",
          cost: COSTS.settlement.map((c, i) => c + COSTS.road[i] * s.path.length),
          gain: s.gain,
          points: 1,
          vertex: s.vertex,
          path: s.path,
        });
      }
    }
    if (v.deckCount) {
      const odds = this.cardOdds(),
        need = this.armyNeed(),
        held = (v.players[me].dev ?? []).filter((c) => c.kind === "knight").length,
        short = need - held,
        army =
          need === 0 ? 0.05 : short > 3 ? 0 : (2 * 0.9 ** Math.max(1, short)) / Math.max(1, short);
      plans.push({
        kind: "development",
        cost: COSTS.development,
        gain:
          HARD.dev * (odds.vp + odds.knight * (0.25 + army) + odds.progress * 0.45) +
          odds.vp * wins(1),
        points: 0,
        path: [],
      });
    }
    if (left.road && v.longest !== me) {
      const longer = longestExtension(v, me),
        rival = rivalRoad(v),
        need = Math.max(5, rival + 1) - longer.now;
      if (longer.edge >= 0 && need >= 1 && need <= Math.min(mine >= 6 ? 3 : 2, left.road))
        plans.push({
          kind: "longest",
          cost: COSTS.road.map((c) => c * need),
          gain: 2 * 0.8 + wins(2),
          points: 2,
          path: Array(need).fill(longer.edge),
        });
    } else if (left.road && v.longest === me) {
      // Holding Longest Road with a rival one road behind: one more road keeps it safe.
      const longer = longestExtension(v, me),
        rival = rivalRoad(v);
      if (longer.edge >= 0 && rival >= longer.now)
        plans.push({
          kind: "longest",
          cost: COSTS.road,
          gain: 2 * 0.5,
          points: 0,
          path: [longer.edge],
        });
    }
    return plans;
  }
  /** Each opponent's likely hand: recent public harvests, the rest by what they produce. */
  beliefs(): Vec[] {
    const v = this.view;
    return v.players.map((p, seat) => {
      if (seat === this.me) return [...this.hand];
      const known = [0, 0, 0, 0, 0];
      for (const e of v.events) {
        if (e.type === "roll") {
          for (const h of e.harvest)
            if (h.player === seat) known[RESOURCES.indexOf(h.resource)] += h.amount;
        } else if (e.player === seat && ["build", "purchase", "trade"].includes(e.type))
          known.fill(0);
      }
      const seen = sum(known),
        scale = seen > p.handCount ? p.handCount / seen : 1,
        rest = Math.max(0, p.handCount - seen * scale),
        prior = seatPips(v, seat).map((x) => x + 1),
        priorSum = sum(prior);
      return known.map((k, i) => k * scale + (rest * prior[i]) / priorSum);
    });
  }
  /** How dangerous an opponent is: ahead of the table, and above all close to ten. */
  threat(seat: number) {
    const rest = others(this.view),
      mean = rest.reduce((n, i) => n + this.points[i], 0) / rest.length,
      hidden = this.view.players[seat].devCount * 0.2;
    const p = this.points[seat] + hidden;
    return Math.max(0.3, 1 + 0.35 * (p - mean) + (p >= 8 ? 1.5 : 0));
  }
  /** The opponent everyone should stop trading with. */
  leader() {
    const top = best(others(this.view), (i) => this.points[i])!;
    return this.points[top] >= 7 ||
      (this.points[top] >= 5 && this.points[top] >= this.points[this.me] + 2)
      ? top
      : -1;
  }
}

/**
 * Opening weights fitted by logistic regression on 4,000 four-seat hard-level games
 * with varied openings (see docs/ISLE_AI.md): the log-odds of winning per pip of each
 * resource, per resource type covered, and for the two pairings that pay for builds.
 */
const OPENING = {
  pip: [0.136, 0.144, 0.156, 0.192, 0.189],
  kind: 0.297,
  number: 0.066,
  anyPort: 0.358,
  portPip: 0.074,
  woodBrick: 0.107,
  grainOre: 0.081,
};
/** Regression score of a set of settlements as one opening. */
function openingValue(view: AiView, corners: number[]): number {
  const pips = [0, 0, 0, 0, 0],
    numbers = new Set<number>(),
    ports: (Resource | "any")[] = [];
  for (const corner of corners) {
    for (const t of view.board.vertices[corner].tiles) {
      const tile = view.board.tiles[t];
      if (!isResource(tile.resource)) continue;
      pips[RESOURCES.indexOf(tile.resource)] += PIPS[tile.number] ?? 0;
      numbers.add(tile.number);
    }
    const port = vertexPort(view, corner);
    if (port) ports.push(port);
  }
  let score = numbers.size * OPENING.number;
  for (let i = 0; i < 5; i++) score += pips[i] * OPENING.pip[i] + (pips[i] ? OPENING.kind : 0);
  score += Math.min(pips[0], pips[1]) * OPENING.woodBrick;
  score += Math.min(pips[3], pips[4]) * OPENING.grainOre;
  if (ports.includes("any")) score += OPENING.anyPort;
  score +=
    OPENING.portPip *
    Math.max(0, ...ports.map((p) => (p === "any" ? 0 : pips[RESOURCES.indexOf(p)])));
  return score;
}
function openingChoice(m: Model): number {
  const v = m.view,
    me = m.me,
    legal = legalSettlements(v, me, true),
    mine = Object.keys(v.buildings)
      .map(Number)
      .filter((corner) => v.buildings[corner].owner === me);
  if (mine.length || !HARD.openingLookahead)
    return best(legal, (corner) => openingValue(v, [...mine, corner]))!;
  // First settlement: judge each corner by the pair it can still make. Every placement
  // made before this seat's second turn is assumed to cost it one of its best partners.
  const between = 2 * (m.n - 1 - v.setupStep);
  return best(legal, (corner) => {
    const near = new Set([corner, ...v.board.vertices[corner].neighbors]),
      pairs = legal
        .filter((other) => !near.has(other))
        .map((other) => openingValue(v, [corner, other]))
        .sort((a, b) => b - a);
    return pairs[Math.min(between, pairs.length - 1)] ?? openingValue(v, [corner]);
  })!;
}

function robberScore(m: Model, tile: number, beliefs: Vec[], need: Vec) {
  const v = m.view,
    t = v.board.tiles[tile];
  let score = 0;
  for (const corner of t.vertices) {
    const b = v.buildings[corner];
    // Seats only: a neutral settlement of the two-player variant produces nothing.
    if (b && b.owner !== m.me && v.players[b.owner] && isResource(t.resource))
      score +=
        (PIPS[t.number] ?? 0) *
        b.level *
        m.threat(b.owner) *
        m.weights[RESOURCES.indexOf(t.resource)];
  }
  const victim = best(victimsOn(v, tile), (o) => stealScore(m, o, beliefs, need));
  return score + (victim === undefined ? 0 : 2 * stealScore(m, victim, beliefs, need));
}
function stealScore(m: Model, victim: number, beliefs: Vec[], need: Vec) {
  const count = m.view.players[victim].handCount;
  if (!count) return 0;
  const useful = beliefs[victim].reduce((n, c, i) => n + (c / count) * (need[i] ? 1 : 0.35), 0);
  return useful + 0.3 * m.threat(victim);
}

function answer(m: Model, offer: Offer, plans: Plan[]): Action {
  const reject: Action = { type: "reject", offerId: offer.id },
    give = vec(offer.want),
    get = vec(offer.give),
    after = m.hand.map((n, i) => n - give[i] + get[i]);
  if (m.ctx.hurry || after.some((n) => n < 0)) return reject;
  // Never help the leader, or anyone two points from winning.
  if (offer.from === m.leader() || m.points[offer.from] >= 8) return reject;
  const first = m.wait,
    before = m.future(m.hand, plans, m.rates, m.table, first),
    value = m.future(after, plans, m.rates, m.table, first);
  const margin = m.view.duo ? HARD.duoTradeMargin : HARD.tradeMargin;
  return value - before > margin ? { type: "accept", offerId: offer.id } : reject;
}

/** One card for one card, toward a plan that is a single card short. */
function proposal(m: Model, plans: Plan[], beliefs: Vec[]): Action | null {
  const v = m.view,
    ranked = [...plans].sort((a, b) => b.gain - a.gain);
  // Two players: no offers to an opponent who is ahead, and only for a build worth a point.
  if (v.duo && m.points[1 - m.me] > m.points[m.me]) return null;
  for (const p of ranked) {
    if (p.gain < (v.duo ? 1 : 0.6) || missing(m.hand, p.cost) !== 1) continue;
    const want = p.cost.findIndex((c, i) => c > m.hand[i]),
      give = best([0, 1, 2, 3, 4], (i) =>
        i !== want && m.hand[i] > p.cost[i] ? m.hand[i] - p.cost[i] : -Infinity,
      );
    if (give === undefined) continue;
    const leader = m.leader(),
      partners = others(v).filter((o) => o !== leader && beliefs[o][want] >= 0.5);
    if (!partners.length) continue;
    const g = [...ZERO],
      w = [...ZERO];
    g[give] = 1;
    w[want] = 1;
    return {
      type: "offer",
      give: toHand(g),
      want: toHand(w),
      // An open offer unless that would let the leader take it.
      to: leader < 0 ? null : best(partners, (o) => beliefs[o][want])!,
    };
  }
  return null;
}

function playCard(m: Model, plans: Plan[], beliefs: Vec[]): Action | null {
  const v = m.view,
    me = m.me,
    cards = playableCards(v);
  if (!cards.length) return null;
  const knight = cards.find((c) => c.kind === "knight"),
    armyWins = m.armyNeed() === 1 && m.points[me] + 2 >= 10;
  if (knight && (robberOnMe(v) || armyWins)) return { type: "play-dev", cardId: knight.id };
  if (v.phase !== "main") return null;
  const ranked = [...plans].sort((a, b) => b.gain - a.gain),
    monopoly = cards.find((c) => c.kind === "monopoly"),
    plenty = cards.find((c) => c.kind === "plenty"),
    roads = cards.find((c) => c.kind === "roads");
  if (monopoly) {
    // Take the resource the table most likely holds, if it is worth a card.
    const takes = [0, 1, 2, 3, 4].map((i) => others(v).reduce((n, o) => n + beliefs[o][i], 0)),
      base = m.future(m.hand, plans, m.rates, m.table, 0),
      choice = best([0, 1, 2, 3, 4], (i) => {
        const after = m.hand.map((n, j) => n + (j === i ? Math.round(takes[i]) : 0));
        return m.future(after, plans, m.rates, m.table, 0) - base + takes[i] * 0.12;
      })!,
      after = m.hand.map((n, j) => n + (j === choice ? Math.round(takes[choice]) : 0)),
      unlocks = ranked.some(
        (p) =>
          p.gain >= 1 && !affordable(m.hand, p.cost, m.rates) && affordable(after, p.cost, m.rates),
      );
    if (takes[choice] >= 3 || (unlocks && takes[choice] >= 1.5))
      return { type: "play-dev", cardId: monopoly.id, resource: RESOURCES[choice] };
  }
  if (plenty && sum(m.bank) >= 2) {
    // Two free cards are best spent finishing a real build this turn.
    for (const p of ranked) {
      if (p.gain < 0.9 || affordable(m.hand, p.cost, m.rates)) continue;
      const short = p.cost.map((c, i) => Math.max(0, c - m.hand[i])),
        resources: Resource[] = [];
      if (sum(short) > 2 && m.points[me] < 7) continue;
      for (let n = 0; n < 2; n++) {
        const i = best([0, 1, 2, 3, 4], (r) =>
          m.bank[r] - resources.filter((x) => x === RESOURCES[r]).length > 0
            ? short[r] * 10 + p.cost[r] - m.hand[r] * 0.1
            : -Infinity,
        )!;
        short[i] = Math.max(0, short[i] - 1);
        resources.push(RESOURCES[i]);
      }
      const after = [...m.hand];
      for (const r of resources) after[RESOURCES.indexOf(r)]++;
      if (affordable(after, p.cost, m.rates) || m.points[me] >= 7)
        return { type: "play-dev", cardId: plenty.id, resources };
    }
  }
  if (roads && piecesLeft(v, me).road && legalRoads(v, me).length) {
    if (plans.some((p) => p.path.length) || m.points[me] >= 7)
      return { type: "play-dev", cardId: roads.id };
  }
  // A knight is worth more played than held: a card stolen and a step toward the army.
  if (knight) return { type: "play-dev", cardId: knight.id };
  return null;
}

function freeRoad(m: Model, plans: Plan[]): number {
  const v = m.view,
    withPath = plans
      .filter((p) => p.path.length)
      .sort((a, b) => b.gain / b.path.length - a.gain / a.path.length)[0],
    legal = legalRoads(v, m.me);
  if (withPath && legal.includes(withPath.path[0])) return withPath.path[0];
  const longer = longestExtension(v, m.me);
  if (longer.edge >= 0) return longer.edge;
  const owned = seatPips(v, m.me);
  return roadToward(v, legal, (corner) => m.spotGain(corner, owned));
}

/** Cards worth holding for the first two of `plans` (best first), leaving `room` cards. */
function keepFor(hand: Vec, plans: Plan[], room: number): Vec {
  const keep = [0, 0, 0, 0, 0];
  for (const p of plans.slice(0, 2)) {
    const held = p.cost.map((c, i) => Math.max(0, Math.min(c, hand[i] - keep[i])));
    if (sum(held) > room) continue;
    for (let i = 0; i < 5; i++) keep[i] += held[i];
    room -= sum(held);
  }
  return keep;
}
/** Two-player variant: what a forced trade is expected to add to this seat's plans. */
function forcedGain(m: Model, plans: Plan[], beliefs: Vec[]): number {
  const v = m.view,
    foe = 1 - m.me,
    take = Math.min(2, v.players[foe].handCount),
    first = v.phase === "main" ? 0 : m.wait,
    base = m.future(m.hand, plans, m.rates, m.table, first),
    ranked = [...plans].sort((a, b) => b.gain - a.gain),
    samples = 6;
  let total = 0;
  for (let k = 0; k < samples; k++) {
    // Draw from the opponent's likely hand, then give back the two cards least needed.
    const pool = [...beliefs[foe]],
      hand = [...m.hand];
    for (let t = 0; t < take; t++) {
      let r = m.ctx.random() * sum(pool),
        i = 0;
      while (i < 4 && r >= pool[i]) r -= pool[i++];
      hand[i]++;
      pool[i] = Math.max(0, pool[i] - 1);
    }
    const keep = keepFor(hand, ranked, sum(hand) - 2);
    for (let n = 0; n < 2; n++) {
      const i = best([0, 1, 2, 3, 4], (r) => (hand[r] > 0 ? hand[r] - keep[r] : -Infinity))!;
      hand[i]--;
    }
    total += m.future(hand, plans, m.rates, m.table, first);
  }
  return total / samples - base;
}
/** Two-player variant: a trade-token action or a knight to cash in, when it pays. */
function tokenMove(m: Model, plans: Plan[], beliefs: Vec[]): Action | null {
  const v = m.view,
    me = m.me;
  if (!duoWindow(v) || m.ctx.hurry || m.ctx.plain) return null;
  const cost = v.duo!.cost,
    knights = (v.players[me].dev ?? []).filter((c) => c.kind === "knight").length,
    tile = v.board.tiles[v.robber];
  if (robberOnMe(v) && canRobberHome(v) && !playableCards(v).some((c) => c.kind === "knight")) {
    const blocked = tile.vertices.reduce(
      (n, corner) =>
        n + (v.buildings[corner]?.owner === me ? v.buildings[corner].level * PIPS[tile.number] : 0),
      0,
    );
    if (blocked >= HARD.robberHome[cost - 1]) return { type: "duo-robber-home" };
  }
  if (canForce(v) && v.players[1 - me].handCount >= 2) {
    // The last token is kept for the robber unless the trade is clearly worth it.
    const reserve = duoTokens(v) - cost < 1 ? 0.1 : 0;
    if (forcedGain(m, plans, beliefs) > HARD.forcedGain[cost - 1] + reserve)
      return { type: "duo-forced-trade" };
  }
  // Played knights are only worth keeping while Largest Army is within reach.
  if (
    canSellKnight(v) &&
    v.army !== me &&
    duoTokens(v) <= 2 &&
    m.armyNeed() - knights >= HARD.sellKnight
  )
    return { type: "duo-sell-knight" };
  return null;
}

function mainTurn(m: Model): Action {
  const v = m.view,
    me = m.me,
    plans = m.plans(),
    beliefs = m.beliefs();
  const own = v.offers.find((o) => o.from === me);
  if (own) return { type: "cancel-offer", offerId: own.id };
  if (m.ctx.hurry) return { type: "end" };
  const card = playCard(m, plans, beliefs);
  if (card) return card;
  const spend = tokenMove(m, plans, beliefs);
  if (spend) return spend;
  // Value of ending the turn now: every plan waits at least until the next own turn.
  let top = m.future(m.hand, plans, m.rates, m.table, m.per) - m.risk(m.hand),
    action: Action = { type: "end" },
    waiting = true;
  const strongest = [...plans].sort((a, b) => b.gain - a.gain);
  for (const p of plans) {
    const step = p.path.length > 0,
      pay = step ? COSTS.road : p.cost,
      keep = strongest.find((x) => x !== p)?.cost ?? ZERO,
      trade = bankPlan(m.hand, pay, m.rates, m.bank, keep);
    if (!trade) continue;
    const after = m.hand.map((n, i) => n - trade.give[i] + trade.want[i] - pay[i]),
      grows = !step && p.vertex !== undefined && p.kind !== "development",
      table = grows ? rollTable(v, me, { [p.vertex!]: 1 }) : m.table,
      rates = grows && p.kind === "settlement" ? ratesWith(v, me, p.vertex!) : m.rates,
      rest = plans.filter((x) => x !== p);
    let now = p.gain;
    if (step) {
      // Paying for a road early keeps the cards safe from a 7 and the corner from rivals.
      now = p.path.length === 1 && p.kind === "longest" ? p.gain : m.k.prepay;
      if (p.path.length > 1 || p.kind === "settlement")
        rest.push({
          ...p,
          path: p.path.slice(1),
          cost: p.cost.map((c, i) => c - COSTS.road[i]),
        });
    }
    const value = now + m.future(after, rest, rates, table, 0) - m.risk(after);
    if (value > top) {
      top = value;
      waiting = false;
      action = sum(trade.give)
        ? bankAction(trade)
        : step
          ? { type: "road", at: p.path[0] }
          : p.kind === "development"
            ? { type: "development" }
            : { type: p.kind as "city" | "settlement", at: p.vertex };
    }
  }
  if (waiting && !m.ctx.offered) {
    const offer = proposal(m, plans, beliefs);
    if (offer) return offer;
  }
  if (waiting && sum(m.hand) > 7) {
    // Nothing worth building and too many cards for a 7: swap a spare pile for a needed card.
    const goal = strongest[0]?.cost ?? COSTS.city;
    for (let want = 0; want < 5; want++) {
      if (goal[want] <= m.hand[want] || m.bank[want] < 1) continue;
      for (let give = 0; give < 5; give++) {
        if (give === want || m.hand[give] - goal[give] < m.rates[give]) continue;
        const after = [...m.hand];
        after[give] -= m.rates[give];
        after[want]++;
        const value = m.future(after, plans, m.rates, m.table, m.per) - m.risk(after);
        if (value > top) {
          top = value;
          const g = [...ZERO],
            w = [...ZERO];
          g[give] = m.rates[give];
          w[want] = 1;
          action = { type: "bank", give: toHand(g), want: toHand(w) };
        }
      }
    }
  }
  return action;
}

/**
 * Hard: plans a few turns ahead. Every candidate build is scored by its value now plus
 * what the remaining plans are worth after it, where "how soon" comes from sampled
 * dice rolls (bank trades and 7s included). It estimates opponents' hands from public
 * events, times development cards, contests Longest Road and Largest Army, and does
 * not trade with the leader.
 */
export function decideHard(view: AiView, ctx: AiContext): Action | null {
  const m = new Model(view, ctx),
    me = m.me,
    owed = view.pendingDiscards[me];
  if (view.phase === "discard" && owed > 0) {
    const first = m.wait,
      ranked = m
        .plans()
        .map((p) => ({ p, value: p.gain * m.discounted(m.hand, p.cost, m.rates, m.table, first) }))
        .sort((a, b) => b.value - a.value),
      keep = [0, 0, 0, 0, 0];
    let room = sum(m.hand) - owed;
    for (const { p } of ranked.slice(0, 2)) {
      const held = p.cost.map((c, i) => Math.min(c, m.hand[i] - keep[i]));
      if (sum(held) > room) continue;
      for (let i = 0; i < 5; i++) keep[i] += Math.max(0, held[i]);
      room -= sum(held);
    }
    return discardKeeping(m.hand, owed, keep);
  }
  const offer = offersToAnswer(view)[0];
  if (offer) return answer(m, offer, m.plans());
  if (view.current !== me) return null;
  if (view.phase === "setup-settlement") {
    return { type: "settlement", at: openingChoice(m) };
  }
  if (view.phase === "setup-road") {
    const owned = seatPips(view, me);
    return {
      type: "road",
      at: roadToward(
        view,
        legalRoads(view, me, view.setupVertex),
        (corner) => 1 + m.spotGain(corner, owned),
      ),
    };
  }
  if (view.phase === "free-roads") return { type: "road", at: freeRoad(m, m.plans()) };
  if (view.phase === "neutral-build") {
    const owned = seatPips(view, me);
    return ctx.plain
      ? randomNeutral(view, ctx.random)
      : bestNeutral(
          view,
          HARD.neutralDepth,
          (corner) => 1 + m.spotGain(corner, owned),
          HARD.neutralWeights,
        );
  }
  if (view.phase === "forced-return") {
    // Keep what the plans closest to paying off need; of the rest, give what the
    // opponent already produces.
    const ranked = m
        .plans()
        .map((p) => ({ p, value: p.gain * m.discounted(m.hand, p.cost, m.rates, m.table, 0) }))
        .sort((a, b) => b.value - a.value)
        .map((x) => x.p),
      keep = keepFor(m.hand, ranked, sum(m.hand) - 2);
    return returnKeeping(m.hand, keep, seatPips(view, 1 - me));
  }
  if (view.phase === "robber" || view.phase === "steal") {
    const beliefs = m.beliefs(),
      goal = m.plans().sort((a, b) => b.gain - a.gain)[0],
      need = (goal?.cost ?? COSTS.city).map((c, i) => Math.max(0, c - m.hand[i]));
    if (view.phase === "robber")
      return {
        type: "robber",
        at: best(robberChoices(view), (t) => robberScore(m, t, beliefs, need)),
      };
    return {
      type: "steal",
      victim: best(view.victims, (o) => stealScore(m, o, beliefs, need) + 0.001),
    };
  }
  if (view.phase === "roll") {
    const plans = m.plans(),
      beliefs = m.beliefs();
    return playCard(m, plans, beliefs) ?? tokenMove(m, plans, beliefs) ?? { type: "roll" };
  }
  if (view.phase === "main") return mainTurn(m);
  return null;
}
