import test from "node:test";
import assert from "node:assert/strict";
import { seeded, blankHand, RESOURCES, type Resource } from "../../src/lib/isle/board";
import {
  createGame,
  createPlayer,
  applyAction,
  projectGame,
  legalSettlements,
  legalRoads,
  roadLength,
  updateAwards,
  publicPoints,
  totalPoints,
  handCount,
  duoActionCost,
  duoNeutralSpots,
  type Game,
  type Action,
} from "../../src/lib/isle/game";
import {
  DUO_NEUTRALS,
  DUO_TOKEN_TOTAL,
  duoNeutralStarts,
  duoSupply,
  duoTokenGain,
} from "../../src/lib/isle/duo";
import { applyTimedAction, advanceExpiredGame } from "../../src/lib/isle/turn-clock";
import { MessageError } from "../../src/lib/i18n/core";
import { chooseAction } from "./simulation";

const [NA, NB] = DUO_NEUTRALS;
function lobby(seed = 3) {
  const rng = seeded(seed),
    g = createGame("DUO23456", createPlayer("a", "A"), 2, rng),
    guest = createPlayer("b", "B", 1);
  guest.ready = true;
  g.players.push(guest);
  return { g, rng };
}
function act(g: Game, a: Action, rng: () => number = seeded(125), p = g.current) {
  return applyAction(g, g.players[p].id, a, rng);
}
/** Asserts that the rules engine refuses the action with this message key. */
function refuses(g: Game, a: Action, key: string, p = g.current) {
  assert.throws(
    () => act(g, a, seeded(9), p),
    (e: unknown) => e instanceof MessageError && e.key === key,
    `${a.type} should fail with ${key}`,
  );
}
const start = (seed = 3) => {
  const { g, rng } = lobby(seed);
  return { g: act(g, { type: "start" }, rng, 0), rng };
};
/** Inland, away from the desert: a starting spot that earns no trade tokens. */
const plain = (g: Game, v: number) => duoTokenGain(g.board, v) === 0;
function setup(seed = 3) {
  let { g, rng } = start(seed);
  while (g.phase.startsWith("setup"))
    g = act(
      g,
      g.phase === "setup-settlement"
        ? {
            type: "settlement",
            at: legalSettlements(g, g.current, true).filter((v) => plain(g, v))[0],
          }
        : { type: "road", at: legalRoads(g, g.current, g.setupVertex)[0] },
      rng,
    );
  return { g, rng };
}
/** A random source that yields exactly these dice, then a fixed fallback. */
function dice(...values: number[]) {
  let i = 0;
  const fn = () => (i < values.length ? (values[i++] - 1) / 6 + 0.01 : 0.5);
  return Object.assign(fn, { used: () => i });
}
function stock(g: Game, p: number, cards: Partial<Record<Resource, number>>) {
  for (const r of RESOURCES) {
    g.bank[r] += g.players[p].hand[r];
    g.players[p].hand[r] = 0;
    const n = cards[r] || 0;
    assert.ok(g.bank[r] >= n);
    g.bank[r] -= n;
    g.players[p].hand[r] = n;
  }
}
function invariant(g: Game) {
  for (const r of RESOURCES) {
    assert.equal(g.bank[r] + g.players.reduce((n, p) => n + p.hand[r], 0), 19, r);
    assert.ok(g.bank[r] >= 0);
    for (const p of g.players) assert.ok(Number.isInteger(p.hand[r]) && p.hand[r] >= 0);
  }
  assert.equal(g.players.length, 2);
  for (const owner of [0, 1, NA, NB]) {
    assert.ok(Object.values(g.roads).filter((o) => o === owner).length <= 15);
    const mine = Object.values(g.buildings).filter((b) => b.owner === owner);
    assert.ok(mine.filter((b) => b.level === 1).length <= 5);
    assert.ok(mine.filter((b) => b.level === 2).length <= 4);
  }
  for (const b of Object.values(g.buildings)) assert.ok([0, 1, NA, NB].includes(b.owner));
  for (const o of Object.values(g.roads)) assert.ok([0, 1, NA, NB].includes(o));
  // Neutral players never upgrade and hold nothing else.
  assert.ok(Object.values(g.buildings).every((b) => b.owner < 2 || b.level === 1));
  if (g.duo) {
    assert.equal(g.duo.tokens.length, 2);
    for (const t of g.duo.tokens) assert.ok(Number.isInteger(t) && t >= 0);
    assert.ok(duoSupply(g.duo) >= 0 && duoSupply(g.duo) <= DUO_TOKEN_TOTAL);
    assert.ok(g.duo.dice.length === g.duo.rolls);
  }
}
/** Puts `count` connected roads for `owner` on free edges, starting at `from`. */
function chain(g: Game, owner: number, from: number, count: number) {
  const walk = (v: number, seen: number[], edges: number[]): number[] | null => {
    if (edges.length === count) return edges;
    for (const e of g.board.vertices[v].edges) {
      if (g.roads[e] !== undefined || edges.includes(e)) continue;
      const edge = g.board.edges[e],
        next = edge.a === v ? edge.b : edge.a;
      if (seen.includes(next) || g.buildings[next]) continue;
      const found = walk(next, [...seen, next], [...edges, e]);
      if (found) return found;
    }
    return null;
  };
  const edges = walk(from, [from], []);
  assert.ok(edges, "no room for a road chain");
  for (const e of edges) g.roads[e] = owner;
  return edges;
}
/** Extends `owner`'s roads until one settlement spot is legal for it; returns the spot. */
function reach(g: Game, owner: number) {
  if (legalSettlements(g, owner).length) return legalSettlements(g, owner)[0];
  const homes = Object.entries(g.buildings)
    .filter(([, b]) => b.owner === owner)
    .map(([v]) => +v);
  for (const home of homes)
    for (const e1 of g.board.vertices[home].edges) {
      if (g.roads[e1] !== undefined && g.roads[e1] !== owner) continue;
      const a = g.board.edges[e1],
        mid = a.a === home ? a.b : a.a;
      for (const e2 of g.board.vertices[mid].edges) {
        if (e2 === e1 || (g.roads[e2] !== undefined && g.roads[e2] !== owner)) continue;
        const trial = structuredClone(g);
        trial.roads[e1] = owner;
        trial.roads[e2] = owner;
        const spots = legalSettlements(trial, owner);
        if (spots.length) {
          g.roads[e1] = owner;
          g.roads[e2] = owner;
          return spots[0];
        }
      }
    }
  throw Error("no settlement spot reachable");
}
const toMain = (g: Game, a = [1, 2], b = [1, 3]) => {
  g = act(g, { type: "roll" }, dice(...a));
  return act(g, { type: "roll" }, dice(...b));
};

test("a two-player room needs exactly two seats filled and starts with two neutral settlements", () => {
  const alone = createGame("DUO23456", createPlayer("a", "A"), 2, seeded(3));
  refuses(alone, { type: "start" }, "isle.err.playersDuo", 0);
  const { g: waiting } = lobby();
  refuses(waiting, { type: "add-bot", level: "easy" }, "isle.err.botFull", 0);
  assert.equal(waiting.duo, undefined, "nothing two-player exists before the start");
  const { g } = start();
  assert.equal(g.players.length, 2, "neutral players are not seats");
  assert.deepEqual(g.duo, { tokens: [5, 5], rolls: 0, dice: [] });
  const [top, bottom] = duoNeutralStarts(g.board);
  assert.deepEqual(g.buildings[top], { owner: NA, level: 1 });
  assert.deepEqual(g.buildings[bottom], { owner: NB, level: 1 });
  assert.equal(Object.keys(g.buildings).length, 2);
  assert.equal(Object.keys(g.roads).length, 0, "neutral settlements come without a road");
  // The rulebook's spots: under the middle hex of the top row, and the mirror image.
  const rows = [-2, -1, 1, 2].map((r) => g.board.tiles.filter((t) => t.r === r));
  assert.deepEqual(
    [...g.board.vertices[top].tiles].sort((a, b) => a - b),
    [rows[0][1].id, rows[1][1].id, rows[1][2].id],
  );
  assert.deepEqual(
    [...g.board.vertices[bottom].tiles].sort((a, b) => a - b),
    [rows[2][1].id, rows[2][2].id, rows[3][1].id],
  );
  assert.equal(Math.round(g.board.vertices[top].x), 0);
  assert.equal(Math.round(g.board.vertices[bottom].x), 0);
  assert.equal(Math.round(g.board.vertices[top].y), -Math.round(g.board.vertices[bottom].y));
  assert.equal(g.phase, "setup-settlement");
});

test("setup is the usual snake for two, builds nothing for the neutrals, and pays setup trade tokens", () => {
  let { g, rng } = start(11);
  const order: number[] = [];
  const coast = legalSettlements(g, g.current, true).find((v) => duoTokenGain(g.board, v) === 1)!,
    first = g.current;
  g = act(g, { type: "settlement", at: coast }, rng);
  order.push(first);
  assert.equal(g.duo!.tokens[first], 6, "a coastal starting settlement earns 1 token");
  g = act(g, { type: "road", at: legalRoads(g, g.current, g.setupVertex)[0] }, rng);
  while (g.phase.startsWith("setup")) {
    if (g.phase === "setup-settlement") {
      order.push(g.current);
      const desert = legalSettlements(g, g.current, true).find(
        (v) => duoTokenGain(g.board, v) === 2,
      );
      const before = g.duo!.tokens[g.current],
        who = g.current,
        at = desert ?? legalSettlements(g, g.current, true).find((v) => plain(g, v))!;
      g = act(g, { type: "settlement", at }, rng);
      assert.equal(g.duo!.tokens[who], before + (desert === undefined ? 0 : 2));
    } else g = act(g, { type: "road", at: legalRoads(g, g.current, g.setupVertex)[0] }, rng);
    assert.notEqual(g.phase, "neutral-build");
  }
  assert.deepEqual(order, [0, 1, 1, 0]);
  assert.equal(g.phase, "roll");
  assert.equal(Object.values(g.roads).filter((o) => o >= 2).length, 0);
  assert.equal(Object.values(g.buildings).filter((b) => b.owner >= 2).length, 2);
  assert.equal(Object.values(g.buildings).filter((b) => b.owner < 2).length, 4);
  // Second settlements still pay their starting resources.
  assert.ok(g.players.every((p) => handCount(p.hand) > 0));
  invariant(g);
});

test("desert and coast together pay 3 tokens, and a short supply pays what is left", () => {
  const { g } = setup();
  const both = g.board.vertices.filter((v) => duoTokenGain(g.board, v.id) === 3);
  const kinds = new Set(g.board.vertices.map((v) => duoTokenGain(g.board, v.id)));
  // The desert may sit inland, so a 3-token corner does not exist on every island.
  assert.ok(kinds.has(1) && kinds.has(2) && kinds.has(0));
  for (const v of both) {
    assert.ok(v.tiles.length < 3);
    assert.ok(v.tiles.some((t) => g.board.tiles[t].resource === "desert"));
  }
  let found = false;
  for (let seed = 1; seed <= 60 && !found; seed++) {
    const { g: island } = start(seed);
    found = island.board.vertices.some((v) => duoTokenGain(island.board, v.id) === 3);
  }
  assert.ok(found, "some island has a desert corner on the coast");
  // Building in the action phase pays too; with one token left in the supply, only one is paid.
  let m = toMain(g);
  const p = m.current,
    spot = reach(m, p);
  const gain = duoTokenGain(m.board, spot);
  stock(m, p, { wood: 1, brick: 1, wool: 1, grain: 1 });
  m.duo!.tokens = p === 0 ? [5, 14] : [14, 5];
  assert.equal(duoSupply(m.duo!), 1);
  m = act(m, { type: "settlement", at: spot });
  assert.equal(m.duo!.tokens[p], 5 + Math.min(gain, 1));
  invariant(m);
});

test("each turn has two rolls that both produce at once, and the second is rethrown until it differs", () => {
  const { g } = setup();
  const p = g.current;
  // Find a number that pays the current player, so production after roll 1 is visible.
  const paying = g.board.tiles.find(
    (t) =>
      t.number &&
      t.id !== g.robber &&
      t.vertices.some((v) => g.buildings[v]?.owner === p) &&
      t.number !== 7,
  )!;
  const pair = (sum: number) => (sum <= 7 ? [1, sum - 1] : [6, sum - 6]);
  const before = handCount(g.players[p].hand);
  let m = act(g, { type: "roll" }, dice(...pair(paying.number)));
  assert.equal(m.phase, "roll", "the second roll comes before any action");
  assert.equal(m.rolled, false);
  assert.equal(m.duo!.rolls, 1);
  assert.ok(handCount(m.players[p].hand) > before, "roll 1 pays immediately");
  refuses(m, { type: "end" }, "isle.err.finishStep");
  refuses(m, { type: "development" }, "isle.err.finishStep");
  // Second roll: the same total twice, then a different one.
  const other = paying.number === 5 ? 9 : 5,
    script = dice(...pair(paying.number), ...pair(paying.number).reverse(), ...pair(other));
  m = act(m, { type: "roll" }, script);
  assert.equal(script.used(), 6, "two equal totals were thrown away");
  assert.equal(m.phase, "main");
  assert.equal(m.rolled, true);
  assert.equal(m.duo!.rolls, 2);
  assert.deepEqual(m.duo!.dice, [pair(paying.number), pair(other)]);
  assert.deepEqual(m.dice, pair(other));
  assert.equal(m.log.filter((l) => l.k === "isle.log.duoRolled").length, 2);
  assert.deepEqual(
    m.log.filter((l) => l.k === "isle.log.duoRolled").map((l) => l.p!.nth),
    [1, 2],
  );
  assert.equal(m.events!.filter((e) => e.type === "roll").length, 2);
  refuses(m, { type: "roll" }, "isle.err.rolled");
  invariant(m);
  // Ending the turn clears the rolls for the opponent and keeps the tokens.
  const next = act(m, { type: "end" });
  assert.deepEqual(next.duo, { tokens: m.duo!.tokens, rolls: 0, dice: [] });
  assert.equal(next.phase, "roll");
  assert.equal(next.rolled, false);
  assert.equal(next.current, 1 - p);
});

test("a 7 on the first roll is fully resolved and then the second roll still happens", () => {
  const { g } = setup();
  const p = g.current,
    o = 1 - p;
  stock(g, o, { wood: 5, brick: 4 });
  stock(g, p, { grain: 8 });
  let m = act(g, { type: "roll" }, dice(3, 4));
  assert.equal(m.phase, "discard");
  assert.deepEqual(m.pendingDiscards, { [o]: 4, [p]: 4 });
  m = act(m, { type: "discard", cards: { wood: 4 } }, seeded(1), o);
  m = act(m, { type: "discard", cards: { grain: 4 } }, seeded(1), p);
  assert.equal(m.phase, "robber");
  const target = m.board.tiles.find(
    (t) => t.id !== m.robber && t.vertices.some((v) => m.buildings[v]?.owner === o),
  )!;
  m = act(m, { type: "robber", at: target.id });
  assert.equal(m.phase, "steal");
  assert.deepEqual(m.victims, [o]);
  m = act(m, { type: "steal", victim: o }, dice(1));
  assert.equal(handCount(m.players[p].hand), 5);
  assert.equal(m.phase, "roll", "back to the second roll, not the action phase");
  assert.equal(m.duo!.rolls, 1);
  assert.equal(m.rolled, false);
  // The second roll cannot be another 7.
  const script = dice(6, 1, 2, 5, 2, 2);
  m = act(m, { type: "roll" }, script);
  assert.equal(script.used(), 6);
  assert.deepEqual(m.duo!.dice, [
    [3, 4],
    [2, 2],
  ]);
  assert.equal(m.phase, "main");
  invariant(m);
});

test("a 7 on the second roll is resolved before the action phase", () => {
  const { g } = setup();
  const p = g.current;
  let m = act(g, { type: "roll" }, dice(1, 2));
  m = act(m, { type: "roll" }, dice(5, 2));
  assert.equal(m.phase, "robber");
  assert.equal(m.duo!.rolls, 2);
  const empty = m.board.tiles.find(
    (t) => t.id !== m.robber && t.vertices.every((v) => !m.buildings[v]),
  )!;
  m = act(m, { type: "robber", at: empty.id });
  assert.equal(m.phase, "main");
  assert.equal(m.current, p);
});

test("a development card may be played between the two rolls (official FAQ 31)", () => {
  const { g } = setup();
  const p = g.current;
  g.players[p].dev.push({ id: "k1", kind: "knight", bought: 0 });
  let m = act(g, { type: "roll" }, dice(1, 2));
  assert.equal(m.phase, "roll");
  m = act(m, { type: "play-dev", cardId: "k1" });
  assert.equal(m.phase, "robber");
  const empty = m.board.tiles.find(
    (t) => t.id !== m.robber && t.vertices.every((v) => !m.buildings[v]),
  )!;
  m = act(m, { type: "robber", at: empty.id });
  assert.equal(m.phase, "roll", "the knight returns play to the second roll");
  assert.equal(m.duo!.rolls, 1);
  assert.equal(m.players[p].knights, 1);
  m.players[p].dev.push({ id: "k2", kind: "knight", bought: 0 });
  refuses(m, { type: "play-dev", cardId: "k2" }, "isle.err.oneDev");
  m = act(m, { type: "roll" }, dice(1, 3));
  assert.equal(m.phase, "main");
});

test("building a road builds a neutral road in one step, for whichever neutral the spot belongs to", () => {
  const { g } = setup();
  let m = toMain(g);
  const p = m.current;
  stock(m, p, { wood: 2, brick: 2 });
  const before = Object.keys(m.roads).length;
  m = act(m, { type: "road", at: legalRoads(m, p)[0] });
  assert.equal(m.phase, "neutral-build");
  assert.deepEqual(m.duo!.pending, { kind: "road", resume: "main" });
  const spots = duoNeutralSpots(m, "road");
  // Each neutral has only its lone settlement, so three edges each.
  assert.equal(spots.filter((s) => s.owner === NA).length, 3);
  assert.equal(spots.filter((s) => s.owner === NB).length, 3);
  for (const blocked of [{ type: "end" }, { type: "road", at: legalRoads(m, p)[0] }] as Action[])
    refuses(m, blocked, "isle.err.finishStep");
  refuses(m, { type: "neutral-build", at: spots[0].at }, "isle.err.notYourTurn", 1 - p);
  refuses(m, { type: "neutral-build", at: legalRoads(m, p)[0] }, "isle.err.roadHere");
  const pick = spots.find((s) => s.owner === NB)!;
  m = act(m, { type: "neutral-build", at: pick.at });
  assert.equal(m.roads[pick.at], NB);
  assert.equal(m.phase, "main");
  assert.equal(m.duo!.pending, undefined);
  assert.equal(Object.keys(m.roads).length, before + 2);
  assert.deepEqual(m.events!.at(-1), {
    id: m.events!.at(-1)!.id,
    type: "build",
    player: NB,
    kind: "road",
    at: pick.at,
  });
  assert.equal(m.log.at(-1)!.k, "isle.log.neutralRoad");
  refuses(m, { type: "neutral-build", at: spots[0].at }, "isle.err.duoNoNeutral");
  invariant(m);
});

test("a spot both neutrals could use needs the neutral named", () => {
  const { g } = setup();
  let m = toMain(g);
  const p = m.current;
  // Walk both neutral road networks toward each other until one free edge touches both.
  const shared = () =>
    duoNeutralSpots(m, "road").filter(
      (s) =>
        s.owner === NA && duoNeutralSpots(m, "road").some((x) => x.owner === NB && x.at === s.at),
    );
  for (let guard = 0; guard < 40 && !shared().length; guard++) {
    const [top, bottom] = duoNeutralStarts(m.board).map((v) => m.board.vertices[v]);
    for (const [owner, goal] of [
      [NA, bottom],
      [NB, top],
    ] as const) {
      if (shared().length) break;
      const options = duoNeutralSpots(m, "road").filter((s) => s.owner === owner);
      const dist = (e: number) => {
        const edge = m.board.edges[e],
          a = m.board.vertices[edge.a],
          b = m.board.vertices[edge.b];
        return Math.hypot((a.x + b.x) / 2 - goal.x, (a.y + b.y) / 2 - goal.y);
      };
      options.sort((a, b) => dist(a.at) - dist(b.at));
      m.roads[options[0].at] = owner;
    }
  }
  const at = shared()[0]?.at;
  assert.ok(at !== undefined, "the two neutral networks meet");
  stock(m, p, { wood: 1, brick: 1 });
  m = act(m, { type: "road", at: legalRoads(m, p)[0] });
  refuses(m, { type: "neutral-build", at }, "isle.err.duoWhichNeutral");
  const a = act(m, { type: "neutral-build", at, neutral: NA }),
    b = act(m, { type: "neutral-build", at, neutral: NB });
  assert.equal(a.roads[at], NA);
  assert.equal(b.roads[at], NB);
});

test("building a settlement builds a neutral settlement, or a road when no neutral spot exists", () => {
  const { g } = setup();
  let m = toMain(g);
  const p = m.current;
  // No neutral has a road yet, so a neutral settlement is impossible: it becomes a road.
  let spot = reach(m, p);
  stock(m, p, { wood: 1, brick: 1, wool: 1, grain: 1 });
  assert.equal(duoNeutralSpots(m, "settlement").length, 0);
  let fallback = act(m, { type: "settlement", at: spot });
  assert.deepEqual(fallback.duo!.pending, { kind: "road", resume: "main" });
  fallback = act(fallback, { type: "neutral-build", at: duoNeutralSpots(fallback, "road")[0].at });
  assert.equal(fallback.phase, "main");
  // With a neutral road network that reaches a free corner, it is a settlement.
  const target = reach(m, NA);
  spot = reach(m, p);
  assert.ok(duoNeutralSpots(m, "settlement").some((s) => s.at === target && s.owner === NA));
  m = act(m, { type: "settlement", at: spot });
  assert.deepEqual(m.duo!.pending, { kind: "settlement", resume: "main" });
  refuses(
    m,
    { type: "neutral-build", at: duoNeutralSpots(m, "road")[0].at },
    "isle.err.settlementHere",
  );
  const choice = duoNeutralSpots(m, "settlement")[0];
  m = act(m, { type: "neutral-build", at: choice.at });
  assert.deepEqual(m.buildings[choice.at], { owner: choice.owner, level: 1 });
  assert.equal(m.phase, "main");
  assert.equal(m.log.at(-1)!.k, "isle.log.neutralSettlement");
  assert.equal(m.events!.at(-1)!.type, "build");
  // A neutral settlement obeys the distance rule and needs that neutral's own road.
  for (const s of duoNeutralSpots(m, "settlement")) {
    assert.ok(m.board.vertices[s.at].neighbors.every((n) => !m.buildings[n]));
    assert.ok(m.board.vertices[s.at].edges.some((e) => m.roads[e] === s.owner));
  }
  invariant(m);
});

test("each road of a Road Building card also builds a neutral road", () => {
  const { g } = setup();
  let m = toMain(g);
  const p = m.current;
  m.players[p].dev.push({ id: "r1", kind: "roads", bought: 0 });
  m = act(m, { type: "play-dev", cardId: "r1" });
  assert.equal(m.phase, "free-roads");
  m = act(m, { type: "road", at: legalRoads(m, p)[0] });
  assert.deepEqual(m.duo!.pending, { kind: "road", resume: "free-roads" });
  m = act(m, { type: "neutral-build", at: duoNeutralSpots(m, "road")[0].at });
  assert.equal(m.phase, "free-roads");
  assert.equal(m.freeRoads, 1);
  m = act(m, { type: "road", at: legalRoads(m, p)[0] });
  assert.deepEqual(m.duo!.pending, { kind: "road", resume: "main" });
  m = act(m, { type: "neutral-build", at: duoNeutralSpots(m, "road")[0].at });
  assert.equal(m.phase, "main");
  assert.equal(Object.values(m.roads).filter((o) => o === p).length, 4);
  assert.equal(Object.values(m.roads).filter((o) => o >= 2).length, 2);
  invariant(m);
});

test("Road Building between the two rolls returns to the second roll after the neutral roads", () => {
  const { g } = setup();
  const p = g.current;
  g.players[p].dev.push({ id: "r1", kind: "roads", bought: 0 });
  let m = act(g, { type: "roll" }, dice(1, 2));
  m = act(m, { type: "play-dev", cardId: "r1" });
  for (let i = 0; i < 2; i++) {
    m = act(m, { type: "road", at: legalRoads(m, p)[0] });
    assert.equal(m.phase, "neutral-build");
    m = act(m, { type: "neutral-build", at: duoNeutralSpots(m, "road")[0].at });
  }
  assert.equal(m.phase, "roll");
  assert.equal(m.duo!.rolls, 1);
  m = act(m, { type: "roll" }, dice(1, 3));
  assert.equal(m.phase, "main");
});

test("a neutral road that takes the last spot for the second free road ends Road Building", () => {
  const { g } = setup();
  let m = toMain(g);
  const p = m.current;
  m.players[p].dev.push({ id: "r1", kind: "roads", bought: 0 });
  m = act(m, { type: "play-dev", cardId: "r1" });
  m = act(m, { type: "road", at: legalRoads(m, p)[0] });
  // Leave the player a single legal edge, and make it one a neutral can take.
  const mine = legalRoads(m, p),
    keep = mine[0];
  for (const e of mine.slice(1)) m.roads[e] = 1 - p;
  const edge = m.board.edges[keep];
  m.roads[
    m.board.vertices[edge.a].edges.find((e) => m.roads[e] === undefined && e !== keep) ??
      m.board.vertices[edge.b].edges.find((e) => m.roads[e] === undefined && e !== keep)!
  ] = NA;
  assert.ok(duoNeutralSpots(m, "road").some((s) => s.at === keep));
  assert.deepEqual(legalRoads(m, p), [keep]);
  m = act(m, { type: "neutral-build", at: keep, neutral: NA });
  assert.equal(m.phase, "main", "nothing is left for the second free road");
  assert.equal(m.freeRoads, 0);
});

test("cities and development cards build nothing for the neutrals", () => {
  const { g } = setup();
  let m = toMain(g);
  const p = m.current;
  stock(m, p, { grain: 3, ore: 4, wool: 1 });
  const home = +Object.entries(m.buildings).find(([, b]) => b.owner === p)![0];
  m = act(m, { type: "city", at: home });
  assert.equal(m.phase, "main");
  m = act(m, { type: "development" });
  assert.equal(m.phase, "main");
  assert.equal(m.duo!.pending, undefined);
  assert.equal(Object.values(m.roads).filter((o) => o >= 2).length, 0);
  invariant(m);
});

test("a neutral build is skipped when no spot is legal or the pieces have run out", () => {
  const { g } = setup();
  let m = toMain(g);
  const p = m.current;
  // Wall both neutral settlements in with the opponent's roads.
  for (const v of duoNeutralStarts(m.board))
    for (const e of m.board.vertices[v].edges) m.roads[e] = 1 - p;
  assert.equal(duoNeutralSpots(m, "road").length, 0);
  stock(m, p, { wood: 2, brick: 2, wool: 1, grain: 1 });
  m = act(m, { type: "road", at: legalRoads(m, p)[0] });
  assert.equal(m.phase, "main");
  assert.equal(m.log.at(-1)!.k, "isle.log.neutralSkipped");
  const spot = reach(m, p);
  stock(m, p, { wood: 1, brick: 1, wool: 1, grain: 1 });
  m = act(m, { type: "settlement", at: spot });
  assert.equal(m.phase, "main", "no settlement spot and no road spot: skipped");
  // All 15 roads of both neutrals on the board: nothing more to place.
  const { g: fresh } = setup(5);
  let n = toMain(fresh);
  for (const owner of DUO_NEUTRALS) {
    const home = +Object.entries(n.buildings).find(([, b]) => b.owner === owner)![0];
    chain(n, owner, home, 15);
  }
  assert.equal(duoNeutralSpots(n, "road").length, 0);
  stock(n, n.current, { wood: 1, brick: 1 });
  n = act(n, { type: "road", at: legalRoads(n, n.current)[0] });
  assert.equal(n.phase, "main");
  invariant(n);
});

test("neutral settlements produce nothing, cannot be robbed, never discard and never win", () => {
  const neutralOnly = (g: Game, t: { vertices: number[] }) =>
    t.vertices.every((v) => !g.buildings[v] || g.buildings[v].owner >= 2);
  let produced = 0,
    robbed = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const { g } = setup(seed);
    const p = g.current,
      [top] = duoNeutralStarts(g.board);
    // A number that only neutral settlements touch anywhere on the island.
    const tile = g.board.vertices[top].tiles
      .map((t) => g.board.tiles[t])
      .find(
        (t) =>
          t.number &&
          t.id !== g.robber &&
          g.board.tiles.every((x) => x.number !== t.number || neutralOnly(g, x)),
      );
    if (tile) {
      const pair = tile.number <= 7 ? [1, tile.number - 1] : [6, tile.number - 6];
      const hands = g.players.map((x) => ({ ...x.hand })),
        bank = { ...g.bank };
      const m = act(g, { type: "roll" }, dice(...pair));
      assert.deepEqual(
        m.players.map((x) => x.hand),
        hands,
      );
      assert.deepEqual(m.bank, bank, "the bank pays a neutral settlement nothing");
      assert.deepEqual(m.events!.at(-1), {
        id: m.events!.at(-1)!.id,
        type: "roll",
        player: p,
        dice: pair,
        harvest: [],
        missed: [
          { player: 0, blocked: 0, shortage: 0 },
          { player: 1, blocked: 0, shortage: 0 },
        ],
      });
      invariant(m);
      produced++;
    }
    // A 7 with big hands: only the two seats discard. Then the robber goes to a hex
    // that only a neutral settlement touches, and there is nobody to steal from.
    let m = act(g, { type: "roll" }, dice(3, 4));
    assert.equal(m.phase, "robber");
    assert.deepEqual(m.pendingDiscards, {});
    const lonely = m.board.vertices[top].tiles
      .map((t) => m.board.tiles[t])
      .find((t) => t.id !== m.robber && neutralOnly(m, t));
    if (lonely) {
      m = act(m, { type: "robber", at: lonely.id });
      assert.deepEqual(m.victims, []);
      assert.equal(m.phase, "roll");
      robbed++;
    }
  }
  assert.ok(produced > 0 && robbed > 0, `checked ${produced} rolls and ${robbed} robber moves`);
  // Points belong to seats only; a neutral with 10 points' worth of pieces wins nothing.
  const { g: rich } = setup(7);
  let r = toMain(rich);
  const home = +Object.entries(r.buildings).find(([, b]) => b.owner === NA)![0];
  chain(r, NA, home, 9);
  updateAwards(r);
  assert.equal(r.longest, NA);
  assert.equal(publicPoints(r, NA), 3);
  r = act(r, { type: "end" });
  assert.equal(r.phase, "roll");
  assert.equal(r.winner, null);
});

test("a neutral can take and keep Longest Road, and its settlement cuts a player's road", () => {
  const { g } = setup();
  const m = toMain(g);
  const p = m.current;
  const home = +Object.entries(m.buildings).find(([, b]) => b.owner === NA)![0];
  chain(m, NA, home, 5);
  updateAwards(m);
  assert.equal(m.longest, NA, "five neutral roads take the card");
  assert.equal(publicPoints(m, 0) + publicPoints(m, 1), 4, "no seat scores for it");
  const view = projectGame(m, m.players[p].id);
  assert.equal(view.longest, NA);
  assert.deepEqual(
    view.duo!.neutrals.map((n) => [n.owner, n.roadLength, n.roads, n.settlements]),
    [
      [NA, 5, 5, 1],
      [NB, 0, 0, 1],
    ],
  );
  // A player's road of the same length does not take it; one longer does.
  const mine = +Object.entries(m.buildings).find(([, b]) => b.owner === p)![0];
  for (const e of m.board.vertices[mine].edges) if (m.roads[e] === p) delete m.roads[e];
  const five = chain(m, p, mine, 5);
  updateAwards(m);
  assert.equal(roadLength(m, p), 5);
  assert.equal(m.longest, NA);
  const sixth = structuredClone(m);
  for (const e of five) delete sixth.roads[e];
  chain(sixth, p, mine, 6);
  updateAwards(sixth);
  assert.equal(roadLength(sixth, p), 6);
  assert.equal(sixth.longest, p);
  assert.equal(publicPoints(sixth, p), 4);
  // A neutral settlement in the middle of the player's road breaks it in two.
  const third = m.board.edges[five[2]],
    middle = [third.a, third.b].find((v) =>
      [m.board.edges[five[1]].a, m.board.edges[five[1]].b].includes(v),
    )!;
  m.buildings[middle] = { owner: NB, level: 1 };
  assert.equal(roadLength(m, p), 3);
});

test("a played knight trades in for 2 tokens once a turn and can cost Largest Army", () => {
  const { g } = setup();
  const p = g.current,
    o = 1 - p;
  refuses(g, { type: "duo-sell-knight" }, "isle.err.duoNoKnight");
  // 3 knights against 2: after the discard only 2 are left, so the card is set aside.
  let a = structuredClone(g);
  a.players[p].knights = 3;
  a.players[o].knights = 2;
  a.army = p;
  a = act(a, { type: "duo-sell-knight" });
  assert.equal(a.players[p].knights, 2);
  assert.equal(a.army, null);
  assert.equal(a.duo!.tokens[p], 7);
  assert.equal(a.duo!.knightSold, true);
  refuses(a, { type: "duo-sell-knight" }, "isle.err.duoKnightOnce");
  assert.equal(a.log.at(-1)!.k, "isle.log.duoKnightSold");
  // 4 against 3: a tie at 3 after the discard. The old holder does not keep it.
  let b = structuredClone(g);
  b.players[p].knights = 4;
  b.players[o].knights = 3;
  b.army = p;
  b = act(b, { type: "duo-sell-knight" });
  assert.equal(b.army, null, "a tie after discarding sets the card aside");
  // The next knight either player plays breaks the tie and takes it.
  b.players[o].knights = 4;
  updateAwards(b);
  assert.equal(b.army, o);
  // 4 against 4 with the card: the opponent now has more and takes it.
  let c = structuredClone(g);
  c.players[p].knights = 4;
  c.players[o].knights = 4;
  c.army = p;
  c = act(c, { type: "duo-sell-knight" });
  assert.equal(c.army, o);
  // 5 against 2: still the sole leader with at least 3, so it stays.
  let d = structuredClone(g);
  d.players[p].knights = 5;
  d.players[o].knights = 2;
  d.army = p;
  d = act(d, { type: "duo-sell-knight" });
  assert.equal(d.army, p);
  // Someone who does not hold the card discarding changes nothing for the holder.
  let e = structuredClone(g);
  e.players[p].knights = 1;
  e.players[o].knights = 3;
  e.army = o;
  e = act(e, { type: "duo-sell-knight" });
  assert.equal(e.army, o);
  // An empty supply gives nothing, so the knight is not taken.
  const f = structuredClone(g);
  f.players[p].knights = 1;
  f.duo!.tokens = [10, 10];
  refuses(f, { type: "duo-sell-knight" }, "isle.err.duoNoSupply");
  // One token left: that is all the knight is worth.
  let h = structuredClone(g);
  h.players[p].knights = 1;
  h.duo!.tokens = p === 0 ? [5, 14] : [14, 5];
  h = act(h, { type: "duo-sell-knight" });
  assert.equal(h.duo!.tokens[p], 6);
  // A new turn allows another one.
  let next = act(toMain(a), { type: "end" });
  next = act(toMain(next), { type: "end" });
  assert.equal(next.current, p);
  assert.equal(next.duo!.knightSold, undefined);
  next.players[p].knights = 1;
  assert.equal(act(next, { type: "duo-sell-knight" }).duo!.tokens[p], 9);
});

test("a trade-token action costs 1 when not ahead on visible points and 2 when ahead", () => {
  const { g } = setup();
  const p = g.current,
    o = 1 - p;
  assert.equal(duoActionCost(g, p), 1, "level on points");
  // Hidden victory point cards do not count.
  g.players[p].dev.push({ id: "v1", kind: "vp", bought: 0 }, { id: "v2", kind: "vp", bought: 0 });
  assert.equal(totalPoints(g, p), 4);
  assert.equal(duoActionCost(g, p), 1);
  const home = +Object.entries(g.buildings).find(([, b]) => b.owner === p)![0];
  g.buildings[home].level = 2;
  assert.equal(duoActionCost(g, p), 2, "ahead on visible points");
  assert.equal(duoActionCost(g, o), 1);
  assert.equal(projectGame(g, g.players[p].id).duo!.cost, 2);
  assert.equal(projectGame(g, g.players[o].id).duo!.cost, 1);
  g.robber = g.board.tiles.find((t) => t.resource !== "desert")!.id;
  const paid = act(g, { type: "duo-robber-home" });
  assert.equal(paid.duo!.tokens[p], 3);
  assert.equal(duoSupply(paid.duo!), 12, "spent tokens return to the supply");
  const broke = structuredClone(g);
  broke.duo!.tokens[p] = 1;
  refuses(broke, { type: "duo-robber-home" }, "isle.err.duoTokenShort");
});

test("trade tokens are usable before the first roll or in the action phase, once a turn", () => {
  const { g } = setup();
  const p = g.current;
  g.robber = g.board.tiles.find((t) => t.resource !== "desert")!.id;
  stock(g, 1 - p, { wood: 3 });
  stock(g, p, { ore: 2 });
  const desert = g.board.tiles.find((t) => t.resource === "desert")!.id;
  refuses(g, { type: "duo-robber-home" }, "isle.err.notYourTurn", 1 - p);
  // Before rolling.
  const early = act(g, { type: "duo-robber-home" });
  assert.equal(early.robber, desert);
  assert.equal(early.phase, "roll");
  assert.equal(early.duo!.spent, true);
  refuses(early, { type: "duo-forced-trade" }, "isle.err.duoTokenOnce");
  // Not between the rolls.
  const between = act(g, { type: "roll" }, dice(1, 2));
  refuses(between, { type: "duo-robber-home" }, "isle.err.duoTokenTime");
  refuses(between, { type: "duo-forced-trade" }, "isle.err.duoTokenTime");
  refuses(between, { type: "duo-sell-knight" }, "isle.err.duoTokenTime");
  // In the action phase, and then not a second time that turn.
  let main = act(between, { type: "roll" }, dice(1, 3));
  main = act(main, { type: "duo-robber-home" });
  assert.equal(main.robber, desert);
  refuses(main, { type: "duo-robber-home" }, "isle.err.duoTokenOnce");
  refuses(main, { type: "duo-forced-trade" }, "isle.err.duoTokenOnce");
  // The limit is per turn.
  let later = act(main, { type: "end" });
  later = toMain(later);
  later = act(later, { type: "end" });
  assert.equal(later.current, p);
  assert.equal(later.duo!.spent, undefined);
});

test("moving the robber with tokens sends it to the desert without stealing", () => {
  const { g } = setup();
  const p = g.current,
    o = 1 - p;
  const desert = g.board.tiles.find((t) => t.resource === "desert")!.id;
  refuses(g, { type: "duo-robber-home" }, "isle.err.duoRobberHome");
  assert.equal(g.duo!.tokens[p], 5, "a refused action costs nothing");
  g.robber = g.board.tiles.find(
    (t) => t.resource !== "desert" && t.vertices.some((v) => g.buildings[v]?.owner === p),
  )!.id;
  stock(g, o, { wood: 4 });
  const hands = g.players.map((x) => ({ ...x.hand }));
  const m = act(g, { type: "duo-robber-home" });
  assert.equal(m.robber, desert);
  assert.deepEqual(
    m.players.map((x) => x.hand),
    hands,
    "nobody loses a card",
  );
  assert.equal(m.phase, "roll");
  assert.deepEqual(m.victims, []);
  assert.equal(m.duo!.tokens[p], 4);
  assert.equal(m.events!.at(-1)!.type, "robber");
  assert.equal(m.log.at(-1)!.k, "isle.log.duoRobberHome");
});

test("a forced trade draws 2 random cards and 2 chosen cards go back, even the ones just drawn", () => {
  const { g } = setup();
  let m = toMain(g);
  const p = m.current,
    o = 1 - p;
  stock(m, o, { wood: 2, ore: 1 });
  stock(m, p, { grain: 1 });
  m = act(m, { type: "duo-forced-trade" }, dice(1, 1));
  assert.equal(m.phase, "forced-return");
  assert.equal(handCount(m.players[p].hand), 3);
  assert.equal(handCount(m.players[o].hand), 1);
  assert.equal(m.duo!.forced!.taken.length, 2);
  assert.equal(m.duo!.tokens[p], 4);
  assert.equal(m.duo!.spent, true);
  for (const blocked of [{ type: "end" }, { type: "development" }] as Action[])
    refuses(m, blocked, "isle.err.finishStep");
  refuses(m, { type: "duo-return", cards: { grain: 1 } }, "isle.err.duoReturnCount");
  refuses(m, { type: "duo-return", cards: { grain: 2 } }, "isle.err.handShort");
  refuses(m, { type: "duo-return", cards: { grain: 1, wood: 1 } }, "isle.err.notYourTurn", o);
  // Give back exactly what was drawn.
  const back = blankHand();
  for (const r of m.duo!.forced!.taken) back[r]++;
  const same = act(m, { type: "duo-return", cards: back });
  assert.deepEqual(same.players[o].hand, { ...blankHand(), wood: 2, ore: 1 });
  assert.deepEqual(same.players[p].hand, { ...blankHand(), grain: 1 });
  assert.equal(same.phase, "main");
  assert.equal(same.duo!.forced, undefined);
  // Or keep one and hand over something else.
  const kept = m.duo!.forced!.taken[0],
    other = { ...blankHand(), grain: 1 };
  other[m.duo!.forced!.taken[1]]++;
  const swap = act(m, { type: "duo-return", cards: other });
  assert.equal(swap.players[p].hand[kept], 1);
  assert.equal(swap.players[o].hand.grain, 1);
  assert.equal(swap.events!.at(-1)!.type, "trade");
  refuses(swap, { type: "duo-return", cards: other }, "isle.err.duoNoReturn");
  invariant(same);
  invariant(swap);
});

test("forced trade with a short hand: 1 card is taken and 2 go back; none means no trade", () => {
  const { g } = setup();
  const base = toMain(g);
  const p = base.current,
    o = 1 - p;
  // Opponent has one card.
  let one = structuredClone(base);
  stock(one, o, { ore: 1 });
  stock(one, p, { grain: 1 });
  one = act(one, { type: "duo-forced-trade" });
  assert.deepEqual(one.duo!.forced!.taken, ["ore"]);
  assert.equal(handCount(one.players[o].hand), 0);
  one = act(one, { type: "duo-return", cards: { ore: 1, grain: 1 } });
  assert.equal(handCount(one.players[o].hand), 2);
  assert.equal(handCount(one.players[p].hand), 0);
  // Opponent has nothing: refused, and the tokens stay.
  const none = structuredClone(base);
  stock(none, o, {});
  stock(none, p, { grain: 3 });
  refuses(none, { type: "duo-forced-trade" }, "isle.err.duoForcedEmpty");
  assert.equal(none.duo!.tokens[p], 5);
  assert.equal(none.duo!.spent, undefined);
  // One card to draw and an empty hand: two cards could never go back.
  const short = structuredClone(base);
  stock(short, o, { ore: 1 });
  stock(short, p, {});
  refuses(short, { type: "duo-forced-trade" }, "isle.err.duoForcedShort");
  // An empty hand is fine when two cards can be drawn and returned.
  let empty = structuredClone(base);
  stock(empty, o, { ore: 1, wool: 1 });
  stock(empty, p, {});
  empty = act(empty, { type: "duo-forced-trade" });
  empty = act(empty, { type: "duo-return", cards: { ore: 1, wool: 1 } });
  assert.equal(handCount(empty.players[o].hand), 2);
  invariant(empty);
});

test("what a forced trade drew is never in the log, the events or anything public", () => {
  const { g } = setup();
  let m = toMain(g);
  const p = m.current,
    o = 1 - p;
  stock(m, o, { ore: 2 });
  stock(m, p, { grain: 2 });
  const before = m.log.length,
    events = m.events!.length;
  m = act(m, { type: "duo-forced-trade" });
  const done = act(m, { type: "duo-return", cards: { grain: 2 } });
  for (const state of [m, done]) {
    const lines = state.log.slice(before - state.log.length || state.log.length);
    for (const line of state.log.filter((l) => l.k?.startsWith("isle.log.duo")))
      assert.ok(!/ore|grain|矿石|麦子/.test(JSON.stringify(line)), JSON.stringify(line));
    assert.ok(lines.length >= 0);
    for (const e of (state.events ?? []).slice(events))
      assert.ok(!/ore|grain|wood|brick|wool/.test(JSON.stringify(e)), JSON.stringify(e));
  }
  // Both traders see the drawn cards while the trade is open; hands stay private as always.
  for (const seat of [p, o]) {
    const view = projectGame(m, m.players[seat].id);
    assert.deepEqual(view.duo!.forced, { taken: ["ore", "ore"] });
    assert.equal(view.players[1 - seat].hand, null);
    assert.equal(view.players[1 - seat].dev, null);
    assert.ok(!("deck" in view) && !("receipts" in view));
  }
  assert.equal(projectGame(done, done.players[o].id).duo!.forced, undefined);
});

test("the two players can still trade with each other", () => {
  const { g } = setup();
  let m = toMain(g);
  const p = m.current,
    o = 1 - p;
  stock(m, p, { wood: 1 });
  stock(m, o, { ore: 1 });
  m = act(m, { type: "offer", give: { wood: 1 }, want: { ore: 1 }, to: o });
  m = act(m, { type: "accept", offerId: m.offers[0].id }, seeded(1), o);
  assert.equal(m.players[p].hand.ore, 1);
  assert.equal(m.players[o].hand.wood, 1);
  invariant(m);
});

test("timers finish every new forced step: both rolls, the neutral piece and the forced return", () => {
  const { g } = setup();
  g.turnSeconds = 60;
  g.stepSeconds = 30;
  const id = (x: Game) => x.players[x.current].id;
  // The turn clock runs out before any roll: one roll per expiry, then the turn ends.
  let t = advanceExpiredGame(g, 1000, seeded(4));
  const p = t.current;
  t = advanceExpiredGame(t, t.clock!.deadline, dice(1, 2));
  assert.equal(t.duo!.rolls, 1);
  assert.equal(t.phase, "roll");
  assert.equal(t.clock!.ending, true);
  t = advanceExpiredGame(t, t.clock!.deadline, dice(1, 3));
  assert.equal(t.duo!.rolls, 2);
  assert.equal(t.phase, "main");
  t = advanceExpiredGame(t, t.clock!.deadline, seeded(4));
  assert.equal(t.current, 1 - p);
  assert.equal(t.phase, "roll");
  assert.deepEqual(t.duo!.dice, []);
  // A neutral piece left unplaced is put on a random legal spot.
  let n = advanceExpiredGame(g, 1000, seeded(4));
  n = applyTimedAction(n, id(n), { type: "roll" }, 1100, dice(1, 2));
  n = applyTimedAction(n, id(n), { type: "roll" }, 1200, dice(1, 3));
  stock(n, n.current, { wood: 1, brick: 1 });
  n = applyTimedAction(n, id(n), { type: "road", at: legalRoads(n, n.current)[0] }, 20_000);
  assert.equal(n.phase, "neutral-build");
  assert.equal(n.clock!.key, "neutral-build");
  assert.equal(n.clock!.durationMs, 30_000);
  assert.equal(advanceExpiredGame(n, n.clock!.deadline - 1, seeded(4)), n, "not yet due");
  const placed = advanceExpiredGame(n, n.clock!.deadline, seeded(4));
  assert.equal(placed.phase, "main");
  assert.equal(Object.values(placed.roads).filter((o) => o >= 2).length, 1);
  assert.equal(placed.log.at(-1)!.k, "isle.log.neutralTimeout");
  assert.equal(placed.clock!.key, "turn");
  // A forced trade left open gives two random cards back.
  let f = advanceExpiredGame(g, 1000, seeded(4));
  f = applyTimedAction(f, id(f), { type: "roll" }, 1100, dice(1, 2));
  f = applyTimedAction(f, id(f), { type: "roll" }, 1200, dice(1, 3));
  stock(f, f.current, { grain: 1 });
  stock(f, 1 - f.current, { ore: 2 });
  f = applyTimedAction(f, id(f), { type: "duo-forced-trade" }, 20_000, seeded(4));
  assert.equal(f.clock!.key, "forced-return");
  const returned = advanceExpiredGame(f, f.clock!.deadline, seeded(4));
  assert.equal(returned.phase, "main");
  assert.equal(handCount(returned.players[1 - f.current].hand), 2);
  assert.equal(handCount(returned.players[f.current].hand), 1);
  assert.equal(returned.duo!.forced, undefined);
  assert.equal(returned.log.at(-1)!.k, "isle.log.duoReturnTimeout");
  invariant(returned);
});

test("a rematch returns to a two-seat lobby and starts a fresh two-player game", () => {
  const { g } = setup();
  let m = toMain(g);
  m.duo!.tokens = [9, 2];
  m.phase = "finished";
  m.winner = 0;
  m = applyAction(m, m.host, { type: "rematch" }, seeded(8));
  assert.equal(m.phase, "lobby");
  assert.equal(m.capacity, 2);
  assert.equal(m.duo, undefined);
  for (const x of m.players) x.ready = true;
  m = applyAction(m, m.host, { type: "start" }, seeded(8));
  assert.deepEqual(m.duo, { tokens: [5, 5], rolls: 0, dice: [] });
  assert.equal(Object.values(m.buildings).filter((b) => b.owner >= 2).length, 2);
});

test("other table sizes carry no two-player state and roll once as before", () => {
  for (const n of [3, 4, 6]) {
    let g = createGame("OLD23456", createPlayer("a", "A"), n, seeded(3));
    for (let i = 1; i < n; i++) {
      const p = createPlayer(String(i), String.fromCharCode(65 + i), i);
      p.ready = true;
      g.players.push(p);
    }
    g = applyAction(g, g.host, { type: "start" }, seeded(3));
    while (g.phase.startsWith("setup"))
      g = act(
        g,
        g.phase === "setup-settlement"
          ? { type: "settlement", at: legalSettlements(g, g.current, true)[0] }
          : { type: "road", at: legalRoads(g, g.current, g.setupVertex)[0] },
      );
    assert.equal(g.duo, undefined);
    assert.equal(Object.keys(g.buildings).length, n * 2);
    assert.ok(Object.values(g.buildings).every((b) => b.owner < n));
    const view = projectGame(g, g.host);
    assert.equal(view.duo, undefined);
    for (const type of ["duo-forced-trade", "duo-robber-home", "duo-sell-knight"])
      refuses(g, { type }, "isle.err.impossible");
    refuses(g, { type: "neutral-build", at: 0 }, "isle.err.duoNoNeutral");
    refuses(g, { type: "duo-return", cards: { wood: 2 } }, "isle.err.duoNoReturn");
    const rolled = act(g, { type: "roll" }, dice(1, 2));
    assert.equal(rolled.phase, "main");
    assert.equal(rolled.rolled, true);
    assert.equal(rolled.log.at(-1)!.k, "isle.log.rolled");
    // A room saved before this variant has no field at all, not even an empty one.
    assert.ok(!("duo" in JSON.parse(JSON.stringify(g))));
  }
});

/** One seeded two-player game played with legal moves only; returns what happened. */
function playthrough(seed: number) {
  const random = seeded(seed);
  let g = createGame("SIMU2345", createPlayer("0", "A"), 2, random);
  const guest = createPlayer("1", "B", 1);
  guest.ready = true;
  g.players.push(guest);
  g = applyAction(g, g.host, { type: "start" }, random);
  const seen = { neutral: 0, forced: 0, robber: 0, knight: 0, skipped: 0, sevens: 0 };
  let steps = 0;
  const cards = (hand: Record<Resource, number>, count: number) => {
    const left = { ...hand },
      out = blankHand();
    for (let i = 0; i < count; i++) {
      const pool = RESOURCES.flatMap((r) => Array(left[r]).fill(r) as Resource[]),
        r = pool[Math.floor(random() * pool.length)];
      left[r]--;
      out[r]++;
    }
    return out;
  };
  while (g.phase !== "finished" && steps < 8000) {
    const p = g.current,
      me = g.players[p],
      duo = g.duo!;
    let action: Action,
      player = p;
    if (g.phase === "neutral-build") {
      const spots = duoNeutralSpots(g, duo.pending!.kind),
        spot = spots[Math.floor(random() * spots.length)];
      action = { type: "neutral-build", at: spot.at, neutral: spot.owner };
      seen.neutral++;
    } else if (g.phase === "forced-return") {
      action = { type: "duo-return", cards: cards(me.hand, 2) };
    } else {
      const window = g.phase === "main" || (g.phase === "roll" && duo.rolls === 0),
        other = g.players[1 - p],
        desert = g.board.tiles.find((t) => t.resource === "desert")!.id,
        cost = duoActionCost(g, p),
        roll = random();
      if (window && !duo.knightSold && me.knights > 0 && duoSupply(duo) > 0 && roll < 0.2) {
        action = { type: "duo-sell-knight" };
        seen.knight++;
      } else if (
        window &&
        !duo.spent &&
        duo.tokens[p] >= cost &&
        handCount(other.hand) > 0 &&
        handCount(me.hand) + Math.min(2, handCount(other.hand)) >= 2 &&
        roll < 0.35
      ) {
        action = { type: "duo-forced-trade" };
        seen.forced++;
      } else if (
        window &&
        !duo.spent &&
        duo.tokens[p] >= cost &&
        g.robber !== desert &&
        roll < 0.5
      ) {
        action = { type: "duo-robber-home" };
        seen.robber++;
      } else ({ action, player } = chooseAction(g, random));
    }
    const before = g.log.length ? g.log.at(-1)!.id : 0;
    g = applyAction(g, g.players[player].id, action, random);
    if (action.type === "roll" && g.dice[0] + g.dice[1] === 7) seen.sevens++;
    seen.skipped += g.log.filter((l) => l.id > before && l.k === "isle.log.neutralSkipped").length;
    invariant(g);
    // The phase always belongs to someone who can move: no dead ends.
    if (g.phase === "neutral-build") assert.ok(duoNeutralSpots(g, g.duo!.pending!.kind).length);
    if (g.phase === "forced-return") assert.ok(handCount(g.players[g.current].hand) >= 2);
    if (g.duo!.rolls === 2 && g.phase !== "finished")
      assert.notEqual(g.duo!.dice[0][0] + g.duo!.dice[0][1], g.duo!.dice[1][0] + g.duo!.dice[1][1]);
    steps++;
  }
  assert.equal(
    g.phase,
    "finished",
    `two-player game ${seed} stalled at ${g.phase}, turn ${g.turn}`,
  );
  assert.ok(g.winner === 0 || g.winner === 1);
  assert.ok(totalPoints(g, g.winner!) >= 10);
  return { steps, turns: g.turn, tokens: g.duo!.tokens, longest: g.longest, ...seen };
}

test("300 seeded two-player games finish without a stall, an illegal state or a lost card, piece or token", () => {
  const total = { games: 0, steps: 0, turns: 0, neutral: 0, forced: 0, robber: 0, knight: 0 };
  const more = { skipped: 0, sevens: 0, neutralLongest: 0 };
  for (let i = 1; i <= 300; i++) {
    const r = playthrough(i * 977);
    total.games++;
    for (const k of ["steps", "turns", "neutral", "forced", "robber", "knight"] as const)
      total[k] += r[k];
    more.skipped += r.skipped;
    more.sevens += r.sevens;
    if (r.longest !== null && r.longest >= 2) more.neutralLongest++;
  }
  console.log(JSON.stringify({ ...total, ...more }));
  // The run must actually have exercised the two-player rules.
  for (const k of ["neutral", "forced", "robber", "knight"] as const) assert.ok(total[k] > 100, k);
  assert.ok(more.sevens > 100);
});
