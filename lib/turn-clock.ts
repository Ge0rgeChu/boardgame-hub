import { legalPortEdges, legalRobberTiles, advanced } from "./seafarers-advanced";
import { legalShips, goldPlayer, land } from "./seafarers";
import {
  applyAction,
  addLog,
  duoNeutralSpots,
  handCount,
  legalRoads,
  legalSettlements,
  secureRandom,
  type Game,
  type Action,
} from "./game";
import { blankHand, RESOURCES } from "./board";
import { randomIndex } from "./random";
import { rollPresentationMs, harvestStartMs } from "./harvest-motion";

import type { GameClock } from "./clock-settings";
import { isleError } from "./isle/messages";
export function clockGroup(g: Pick<Game, "phase" | "setupStep">) {
  return g.phase.startsWith("setup")
    ? "setup-" + g.setupStep
    : ["robber", "steal"].includes(g.phase)
      ? "robber"
      : ["roll", "main"].includes(g.phase)
        ? "turn"
        : g.phase;
}

export function syncClock(before: Game, next: Game, now: number, action?: Action): Game {
  if (!next.turnSeconds || ["lobby", "finished"].includes(next.phase)) {
    delete next.clock;
    return next;
  }
  const key = clockGroup(next),
    old = before.clock,
    newTurn =
      !old ||
      before.turn !== next.turn ||
      before.current !== next.current ||
      (key.startsWith("setup") && key !== old.key);
  const special = key !== "turn" && !key.startsWith("setup");
  let remaining = old?.remainingMs ?? next.turnSeconds * 1000,
    ending = old?.ending ?? false;
  if (newTurn) {
    remaining = next.turnSeconds * 1000;
    ending = false;
  } else if (old.key === "turn" && special) remaining = Math.max(0, old.deadline - now);
  let clock: GameClock;
  if (!newTurn && old.key === key) clock = { ...old };
  else {
    const duration = special
      ? (next.stepSeconds ?? 60) * 1000
      : key === "turn"
        ? remaining
        : next.turnSeconds * 1000;
    clock = {
      key,
      startedAt: now,
      deadline: now + duration,
      durationMs: duration,
      remainingMs: remaining,
      ending,
    };
  }
  if (action?.type === "roll") {
    const event = next.events?.findLast((e) => e.type === "roll");
    const pause = rollPresentationMs(event?.type === "roll" ? event.harvest : []);
    const left = Math.max(0, clock.deadline - now);
    clock = { ...clock, startedAt: now + pause, deadline: now + pause + left, durationMs: left };
  }
  if (action?.type === "gold-choice") {
    const event = next.events?.at(-1);
    if (event?.type === "sea-harvest") {
      const pause = rollPresentationMs(event.harvest) - harvestStartMs();
      clock = {
        ...clock,
        startedAt: Math.max(now, clock.startedAt) + pause,
        deadline: clock.deadline + pause,
      };
    }
  }
  next.clock = clock;
  return next;
}
export function applyTimedAction(
  g: Game,
  actor: string,
  action: Action,
  now = Date.now(),
  random = secureRandom,
) {
  if (g.clock?.ending && g.phase === "main" && action.type !== "chat")
    throw isleError("isle.err.timeUp");
  return syncClock(g, applyAction(g, actor, action, random), now, action);
}

// Process one expired phase per request. CAS in the API makes concurrent observers safe.
// No clock state or chosen action from a client is trusted.
export function advanceExpiredGame(original: Game, now = Date.now(), random = secureRandom): Game {
  if (!original.turnSeconds || ["lobby", "finished"].includes(original.phase)) return original;
  if (!original.clock) return syncClock(original, structuredClone(original), now);
  if (now < original.clock.deadline) return original;
  let g = structuredClone(original);
  const group = clockGroup(g),
    owner = g.players[g.current].name;
  const perform = (action: Action, player = g.current) => {
    g = syncClock(g, applyAction(g, g.players[player].id, action, random), now, action);
  };
  const pick = (items: number[]) => items[randomIndex(items.length, random)];
  if (g.phase === "setup-port" || g.phase === "place-port") {
    perform({
      type: "place-port",
      at: pick(legalPortEdges(g, g.phase === "setup-port" ? undefined : g.current)),
      from: 0,
    });
    addLog(g, "isle.log.portTimeout");
  } else if (group.startsWith("setup")) {
    if (g.phase === "setup-settlement")
      perform({ type: "settlement", at: pick(legalSettlements(g, g.current, true)) });
    if (g.phase === "setup-road") {
      const roads = legalRoads(g, g.current, g.setupVertex);
      perform(
        roads.length
          ? { type: "road", at: pick(roads) }
          : { type: "ship", at: pick(legalShips(g, g.current, g.setupVertex)) },
      );
    }
    addLog(g, "isle.log.setupTimeout", { name: owner });
  } else if (group === "gold-choice") {
    for (let i = 0; i < g.players.length && g.phase === "gold-choice"; i++) {
      const p = goldPlayer(g),
        cards = blankHand();
      let need = Math.min(g.sea!.pendingGold[p], handCount(g.bank));
      while (need-- > 0) {
        const choices = RESOURCES.filter((r) => g.bank[r] > cards[r]),
          r = choices[randomIndex(choices.length, random)];
        cards[r]++;
      }
      perform({ type: "gold-choice", cards }, p);
    }
    addLog(g, "isle.log.goldTimeout");
  } else if (group === "discard") {
    for (const player of Object.keys(g.pendingDiscards).map(Number)) {
      const hand = { ...g.players[player].hand },
        cards = blankHand(),
        count = g.pendingDiscards[player];
      for (let i = 0; i < count; i++) {
        let n = randomIndex(handCount(hand), random);
        for (const r of RESOURCES) {
          if (n < hand[r]) {
            hand[r]--;
            cards[r]++;
            break;
          }
          n -= hand[r];
        }
      }
      perform({ type: "discard", cards }, player);
    }
    addLog(g, "isle.log.discardTimeout");
  } else if (group === "robber") {
    if (g.phase === "robber") perform({ type: "robber", at: pick(legalRobberTiles(g)) });
    if (g.phase === "steal") perform({ type: "steal", victim: pick(g.victims) });
    addLog(g, "isle.log.robberTimeout", { name: owner });
  } else if (group === "free-roads") {
    for (let i = 0; i < 2 && g.phase === "free-roads"; i++) {
      const roads = legalRoads(g, g.current);
      perform(
        roads.length
          ? { type: "road", at: pick(roads) }
          : { type: "ship", at: pick(legalShips(g, g.current)) },
      );
    }
    addLog(g, "isle.log.roadsTimeout", { name: owner });
  } else if (group === "neutral-build") {
    // Two-player variant: place the owed neutral piece on a random legal spot.
    const spots = duoNeutralSpots(g, g.duo!.pending!.kind),
      spot = spots[randomIndex(spots.length, random)];
    perform({ type: "neutral-build", at: spot.at, neutral: spot.owner });
    addLog(g, "isle.log.neutralTimeout", { name: owner });
  } else if (group === "forced-return") {
    // Two-player variant: give back two random cards to finish the forced trade.
    const hand = { ...g.players[g.current].hand },
      cards = blankHand();
    for (let i = 0; i < 2; i++) {
      let n = randomIndex(handCount(hand), random);
      for (const r of RESOURCES) {
        if (n < hand[r]) {
          hand[r]--;
          cards[r]++;
          break;
        }
        n -= hand[r];
      }
    }
    perform({ type: "duo-return", cards });
    addLog(g, "isle.log.duoReturnTimeout", { name: owner });
  } else if (g.phase === "roll") {
    perform({ type: "roll" });
    if (g.clock) {
      g.clock.ending = true;
      g.clock.remainingMs = 0;
      if ((g as Game).phase === "main") g.clock.deadline = g.clock.startedAt;
    }
    addLog(g, "isle.log.turnRolled", { name: owner });
  } else if (g.phase === "main") {
    perform({ type: "end" });
    addLog(g, "isle.log.turnEnded", { name: owner });
  }
  return g;
}
