import test from "node:test";
import assert from "node:assert/strict";
import {
  RESOURCES,
  blankHand,
  seeded,
  shuffled,
  type Hand,
  type Resource,
} from "../../src/lib/isle/board";
import {
  applyAction,
  createGame,
  createPlayer,
  duoNeutralSpots,
  handCount,
  legalRoads,
  legalSettlements,
  projectGame,
  roadLength,
  updateAwards,
  type Action,
  type DevKind,
  type Game,
} from "../../src/lib/isle/game";
import { DUO_NEUTRALS, duoSupply } from "../../src/lib/isle/duo";
import { BOT_LEVELS, decideBotAction, safeAction, type BotLevel } from "../../src/lib/isle/ai";
import { advanceRoom, applyRoomAction, botView, pendingBot } from "../../src/lib/isle/bots";
import { syncClock } from "../../src/lib/isle/turn-clock";
import { playGame, summarize } from "./isle-ai-selfplay";

const [NA, NB] = DUO_NEUTRALS;
/** An AI-only two-player table after setup, ready for the first roll. */
function table(levels: [BotLevel, BotLevel], seed = 11): Game {
  const random = seeded(seed),
    players = levels.map((level, i) => {
      const p = createPlayer(`bot:${i}`, `AI ${i + 1}`, i);
      p.bot = level;
      p.ready = true;
      return p;
    });
  let g = createGame("DUOAI234", players[0], 2, random);
  g.players = players;
  g = applyAction(g, g.host, { type: "start" }, random);
  let now = 0;
  while (g.phase.startsWith("setup")) g = advanceRoom(g, (now += 60_000), { random });
  return g;
}
/** The same table in the current seat's action phase, both rolls made, no 7. */
function inMain(levels: [BotLevel, BotLevel], seed = 11): Game {
  const g = table(levels, seed);
  g.phase = "main";
  g.rolled = true;
  g.dice = [1, 3];
  g.duo = {
    ...g.duo!,
    rolls: 2,
    dice: [
      [1, 2],
      [1, 3],
    ],
  };
  return g;
}
function setHand(g: Game, seat: number, cards: Partial<Hand>) {
  for (const r of RESOURCES) {
    g.bank[r] += g.players[seat].hand[r];
    g.players[seat].hand[r] = cards[r] ?? 0;
    g.bank[r] -= cards[r] ?? 0;
  }
}
/** Ask the level for a move and require the rules engine to accept exactly that move. */
function mustBeLegal(g: Game, seat: number, seed = 3, hurry = false) {
  const player = g.players[seat],
    action = decideBotAction(botView(g, player.id), {
      level: player.bot!,
      random: seeded(seed),
      hurry,
    });
  assert.ok(action, `${player.bot} had no move in ${g.phase}`);
  return { action, next: applyAction(g, player.id, action, seeded(seed + 1)) };
}
const decide = (g: Game, seat: number, seed = 3) =>
  decideBotAction(botView(g, g.players[seat].id), {
    level: g.players[seat].bot!,
    random: seeded(seed),
  });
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
/** Gives `owner` two roads that end on a corner it may settle. */
function reachCorner(g: Game, owner: number) {
  const start = home(g, owner);
  for (const e1 of g.board.vertices[start].edges) {
    if (g.roads[e1] !== undefined) continue;
    const a = g.board.edges[e1],
      mid = a.a === start ? a.b : a.a;
    for (const e2 of g.board.vertices[mid].edges) {
      if (e2 === e1 || g.roads[e2] !== undefined) continue;
      const trial = structuredClone(g);
      trial.roads[e1] = owner;
      trial.roads[e2] = owner;
      if (legalSettlements(trial, owner).length) {
        g.roads[e1] = owner;
        g.roads[e2] = owner;
        return;
      }
    }
  }
  throw Error("no corner two roads away");
}
function home(g: Game, owner: number) {
  return +Object.entries(g.buildings).find(([, b]) => b.owner === owner)![0];
}
const pairs: [BotLevel, BotLevel][] = [
  ["easy", "medium"],
  ["medium", "hard"],
  ["hard", "easy"],
];

test("the host can seat an AI in a two-player room and start with nobody else", () => {
  let g = createGame("DUOAI234", createPlayer("a".repeat(64), "Host"), 2, seeded(5));
  g = applyAction(g, g.host, { type: "add-bot", level: "hard" });
  assert.deepEqual(
    g.players.map((p) => [p.name, p.bot, p.ready]),
    [
      ["Host", undefined, false],
      ["AI 1", "hard", true],
    ],
  );
  assert.throws(() => applyAction(g, g.host, { type: "add-bot", level: "easy" }), /座位已满/);
  g = applyAction(g, g.host, { type: "start" }, seeded(5));
  assert.deepEqual(g.duo, { tokens: [5, 5], rolls: 0, dice: [] });
  assert.equal(g.players.length, 2);
  assert.equal(Object.values(g.buildings).filter((b) => b.owner >= 2).length, 2);
});

test("every level plays the opening and its first turns with moves the rules accept", () => {
  for (const levels of pairs) {
    let g = table(levels, 21),
      now = 5_000_000,
      steps = 0;
    const illegal: unknown[] = [];
    while (g.turn <= 6 && g.phase !== "finished") {
      g = advanceRoom(g, (now += 60_000), {
        random: seeded(steps + 9),
        onIllegal: (info) => illegal.push(info),
      });
      steps++;
      assert.ok(steps < 400);
      // Two rolls happen every turn before anything is built.
      if (g.phase === "main") assert.equal(g.duo!.rolls, 2);
    }
    assert.deepEqual(illegal, [], levels.join(" vs "));
    assert.equal(Object.keys(g.buildings).length >= 6, true);
  }
});

test("each level places an owed neutral road and neutral settlement on a legal spot", () => {
  for (const level of BOT_LEVELS) {
    const g = inMain([level, level], 31),
      me = g.current;
    g.phase = "neutral-build";
    g.duo!.pending = { kind: "road", resume: "main" };
    for (let seed = 1; seed <= 4; seed++) {
      const { action, next } = mustBeLegal(g, me, seed);
      assert.equal(action.type, "neutral-build");
      assert.ok(next.roads[action.at!] >= 2);
      assert.equal(next.phase, "main");
    }
    // A neutral road network that reaches a free corner makes a settlement possible.
    reachCorner(g, NA);
    g.duo!.pending = { kind: "settlement", resume: "main" };
    assert.ok(duoNeutralSpots(g, "settlement").length > 0);
    const { action, next } = mustBeLegal(g, me);
    assert.deepEqual(next.buildings[action.at!], { owner: action.neutral, level: 1 });
    // With the clock expired the AI still answers the forced step itself.
    assert.equal(mustBeLegal(g, me, 3, true).action.type, "neutral-build");
  }
});

test("each level ends its own forced trade by giving back two cards it holds", () => {
  for (const level of BOT_LEVELS) {
    const g = inMain([level, level], 33),
      me = g.current;
    setHand(g, me, { wood: 1, grain: 2, ore: 2 });
    setHand(g, 1 - me, { wool: 1 });
    g.phase = "forced-return";
    g.resumePhase = "main";
    g.duo!.forced = { taken: ["ore", "ore"] };
    g.duo!.spent = true;
    for (const hurry of [false, true]) {
      const { action, next } = mustBeLegal(g, me, 3, hurry);
      assert.equal(action.type, "duo-return");
      assert.equal(handCount(action.cards as Hand), 2);
      assert.equal(handCount(next.players[1 - me].hand), 3);
      assert.equal(next.phase, "main");
    }
  }
  // Medium and hard keep what their next build needs: a city here, so wood goes first.
  for (const level of ["medium", "hard"] as const) {
    const g = inMain([level, level], 33),
      me = g.current;
    setHand(g, me, { wood: 2, grain: 2, ore: 3 });
    g.phase = "forced-return";
    g.resumePhase = "main";
    g.duo!.forced = { taken: ["wood", "wood"] };
    assert.deepEqual(decide(g, me)!.cards, { ...blankHand(), wood: 2 }, level);
  }
});

test("trade tokens are used only in their window, and the robber is sent home from a good hex", () => {
  for (const level of BOT_LEVELS) {
    const g = table([level, level], 35),
      me = g.current;
    // The robber sits on this seat's best producing hex, and it has no knight to play.
    const mine = g.board.tiles
      .filter((t) => t.number && t.vertices.some((v) => g.buildings[v]?.owner === me))
      .sort((a, b) => Math.abs(7 - a.number) - Math.abs(7 - b.number))[0];
    g.robber = mine.id;
    setHand(g, 1 - me, {});
    const before = g.duo!.tokens[me];
    if (level !== "easy") {
      const { action, next } = mustBeLegal(g, me);
      assert.equal(action.type, "duo-robber-home", level);
      assert.equal(next.board.tiles[next.robber].resource, "desert");
      assert.equal(next.duo!.tokens[me], before - 1);
      // Once is all a turn allows, so the next move is the roll.
      assert.equal(decide(next, me)!.type, "roll");
    }
    // Between the two rolls no level reaches for a token or a knight sale.
    const between = structuredClone(g);
    between.duo = { ...between.duo!, rolls: 1, dice: [[1, 2]] };
    between.players[me].knights = 2;
    for (let seed = 1; seed <= 12; seed++) {
      const action = decide(between, me, seed)!;
      assert.ok(!action.type.startsWith("duo-"), `${level} used ${action.type} between rolls`);
    }
    // With no tokens the same seat just rolls.
    const broke = structuredClone(g);
    broke.duo!.tokens[me] = 0;
    for (let seed = 1; seed <= 12; seed++) assert.equal(decide(broke, me, seed)!.type, "roll");
  }
});

test("a forced trade is never started against an empty hand, and medium starts one with spare cards", () => {
  for (const level of BOT_LEVELS) {
    const g = inMain([level, level], 37),
      me = g.current;
    setHand(g, me, { wood: 4, wool: 3 });
    setHand(g, 1 - me, {});
    for (let seed = 1; seed <= 20; seed++) {
      const fresh = structuredClone(g);
      fresh.phase = seed % 2 ? "main" : "roll";
      if (fresh.phase === "roll") {
        fresh.rolled = false;
        fresh.duo = { ...fresh.duo!, rolls: 0, dice: [] };
      }
      assert.notEqual(decide(fresh, me, seed)?.type, "duo-forced-trade", level);
    }
  }
  const g = inMain(["medium", "medium"], 37),
    me = g.current;
  setHand(g, me, { wood: 4, wool: 3 });
  setHand(g, 1 - me, { ore: 2, grain: 2 });
  const { action, next } = mustBeLegal(g, me);
  assert.equal(action.type, "duo-forced-trade");
  assert.equal(next.phase, "forced-return");
  assert.equal(mustBeLegal(next, me).next.phase, "main");
});

test("a played knight is traded in only when Largest Army is out of reach, never by its holder", () => {
  for (const level of BOT_LEVELS) {
    const g = table([level, level], 39),
      me = g.current;
    g.players[me].knights = 3;
    g.players[1 - me].knights = 1;
    g.army = me;
    g.duo!.tokens[me] = 0;
    for (let seed = 1; seed <= 20; seed++)
      assert.notEqual(decide(g, me, seed)!.type, "duo-sell-knight", `${level} gave up the army`);
  }
  for (const level of ["medium", "hard"] as const) {
    const g = table([level, level], 39),
      me = g.current;
    g.players[me].knights = 1;
    g.players[1 - me].knights = 5;
    g.army = 1 - me;
    g.duo!.tokens[me] = 1;
    const { action, next } = mustBeLegal(g, me);
    assert.equal(action.type, "duo-sell-knight", level);
    assert.equal(next.duo!.tokens[me], 3);
    assert.equal(next.players[me].knights, 0);
    assert.equal(decide(next, me)!.type, "roll");
  }
});

test("with one opponent an even swap is refused and only a clearly better trade is accepted", () => {
  for (const level of BOT_LEVELS) {
    const g = inMain([level, level], 41),
      from = g.current,
      me = 1 - from;
    // This seat is one ore short of a city and holds spare wood.
    setHand(g, me, { wood: 3, grain: 2, ore: 2 });
    setHand(g, from, { ore: 2, grain: 2, wool: 2, brick: 2 });
    const offer = (give: Partial<Hand>, want: Partial<Hand>) => {
      const next = structuredClone(g);
      next.offers = [
        {
          id: "o1",
          from,
          to: me,
          give: { ...blankHand(), ...give },
          want: { ...blankHand(), ...want },
        },
      ];
      return next;
    };
    // One card for one card that it does not need: no.
    const even = offer({ brick: 1 }, { wood: 1 });
    assert.equal(mustBeLegal(even, me).action.type, "reject", `${level} took an even swap`);
    // Three cards, one of them the missing ore, for one spare wood: yes.
    const gift = offer({ ore: 1, grain: 1, wool: 1 }, { wood: 1 });
    const { action, next } = mustBeLegal(gift, me);
    assert.equal(action.type, "accept", `${level} refused a clearly better trade`);
    assert.equal(next.players[me].hand.ore, 3);
    // The same gift from an opponent who is ahead is refused by medium and hard.
    if (level !== "easy") {
      const ahead = structuredClone(gift);
      for (const [v, b] of Object.entries(ahead.buildings))
        if (b.owner === from) ahead.buildings[+v].level = 2;
      ahead.longest = from;
      ahead.army = from;
      assert.equal(mustBeLegal(ahead, me).action.type, "reject", `${level} fed the leader`);
    }
  }
});

test("medium and hard keep a neutral road from taking their Longest Road, and use one to take the opponent's", () => {
  for (const level of ["medium", "hard"] as const) {
    const g = inMain([level, level], 43),
      me = g.current,
      foe = 1 - me;
    // Both this seat and neutral A have five roads in a row; the card is held on the tie.
    for (const e of Object.keys(g.roads)) delete g.roads[+e];
    chain(g, me, home(g, me), 5);
    const neutral = chain(g, NA, home(g, NA), 5);
    assert.equal(roadLength(g, me), 5);
    assert.equal(roadLength(g, NA), 5);
    g.phase = "neutral-build";
    g.duo!.pending = { kind: "road", resume: "main" };
    const longer = duoNeutralSpots(g, "road").filter(
      (s) => s.owner === NA && roadLength({ ...g, roads: { ...g.roads, [s.at]: NA } }, NA) === 6,
    );
    assert.ok(longer.length > 0 && neutral.length === 5, "a sixth neutral road is possible");
    // Holding the card: never the road that hands it to the neutral player.
    const mine = structuredClone(g);
    mine.longest = me;
    const kept = mustBeLegal(mine, me).next;
    assert.equal(kept.longest, me, `${level} gave its Longest Road to a neutral player`);
    assert.equal(roadLength(kept, NA), 5);
    // The opponent holding it with five roads: the sixth neutral road takes it away.
    const theirs = structuredClone(g);
    for (const [e, o] of Object.entries(theirs.roads)) if (o === me) theirs.roads[+e] = foe;
    theirs.longest = foe;
    updateAwards(theirs);
    assert.equal(theirs.longest, foe);
    const taken = mustBeLegal(theirs, me).next;
    assert.equal(taken.longest, NA, `${level} left the opponent's Longest Road alone`);
  }
});

test("medium and hard put a neutral settlement on the opponent's corner, not their own", () => {
  for (const level of ["medium", "hard"] as const) {
    const g = inMain([level, level], 45),
      me = g.current,
      foe = 1 - me;
    // Two neutral corners are open: one this seat could settle next, one the opponent could.
    const spotFor = (seat: number) => {
      const start = home(g, seat);
      for (const e1 of g.board.vertices[start].edges) {
        if (g.roads[e1] !== undefined && g.roads[e1] !== seat) continue;
        const a = g.board.edges[e1],
          mid = a.a === start ? a.b : a.a;
        for (const e2 of g.board.vertices[mid].edges) {
          if (e2 === e1 || g.roads[e2] !== undefined) continue;
          const b = g.board.edges[e2],
            end = b.a === mid ? b.b : b.a;
          const trial = structuredClone(g);
          trial.roads[e1] = seat;
          trial.roads[e2] = seat;
          if (legalSettlements(trial, seat).includes(end)) return { roads: [e1, e2], end };
        }
      }
      throw Error("no corner two roads away");
    };
    const own = spotFor(me);
    for (const e of own.roads) g.roads[e] = me;
    const rival = spotFor(foe);
    for (const e of rival.roads) g.roads[e] = foe;
    assert.notEqual(own.end, rival.end);
    // A neutral road touches each of the two corners, so either is a legal neutral settlement.
    for (const [corner, owner] of [
      [own.end, NA],
      [rival.end, NB],
    ] as const) {
      const edge = g.board.vertices[corner].edges.find((e) => g.roads[e] === undefined)!;
      g.roads[edge] = owner;
    }
    g.phase = "neutral-build";
    g.duo!.pending = { kind: "settlement", resume: "main" };
    const spots = duoNeutralSpots(g, "settlement").map((s) => s.at);
    if (!spots.includes(own.end) || !spots.includes(rival.end)) continue;
    const { action } = mustBeLegal(g, me);
    assert.notEqual(action.at, own.end, `${level} blocked its own corner`);
    assert.equal(action.at, rival.end, `${level} did not take the opponent's corner`);
  }
});

/** Same public table, different secrets: the opponent's cards and the deck order. */
function reshuffleSecrets(g: Game, seat: number, seed: number): Game {
  const random = seeded(seed),
    copy = structuredClone(g),
    pool: DevKind[] = [...copy.deck],
    other = copy.players[1 - seat];
  const cards = shuffled(
    RESOURCES.flatMap((r) => Array(other.hand[r]).fill(r) as Resource[]),
    random,
  ).map(() => RESOURCES[Math.floor(random() * 5)]);
  other.hand = blankHand();
  for (const r of cards) other.hand[r]++;
  pool.push(...other.dev.map((c) => c.kind));
  const mixed = shuffled(pool, random);
  other.dev = other.dev.map((c) => ({ ...c, kind: mixed.pop()! }));
  copy.deck = mixed;
  return copy;
}

test("two-player decisions are identical when only the opponent's hidden cards differ", () => {
  let checked = 0,
    duoSteps = 0;
  for (const [levels, seed] of [
    [["hard", "medium"], 301],
    [["easy", "hard"], 302],
  ] as [[BotLevel, BotLevel], number][]) {
    let g = table(levels, seed),
      now = 70_000_000;
    const random = seeded(seed + 1);
    for (let step = 0; g.phase !== "finished" && step < 900; step++) {
      const pending = pendingBot(g)!,
        player = g.players[pending.seat],
        other = reshuffleSecrets(g, pending.seat, seed * 1000 + step);
      const a = botView(g, player.id),
        b = botView(other, player.id);
      assert.deepEqual({ ...a, serverNow: 0 }, { ...b, serverNow: 0 });
      const ctx = () => ({ level: player.bot!, random: seeded(step) });
      assert.deepEqual(decideBotAction(a, ctx()), decideBotAction(b, ctx()));
      checked++;
      if (["neutral-build", "forced-return"].includes(g.phase)) duoSteps++;
      g = advanceRoom(g, (now += 60_000), { random });
    }
  }
  console.log(`${checked} two-player decisions compared, ${duoSteps} of them in the new steps`);
  assert.ok(checked > 300 && duoSteps > 20);
});

test("the safe default is legal in every phase of a two-player game", () => {
  let g = table(["medium", "hard"], 51),
    now = 90_000_000,
    seen = 0;
  const phases = new Set<string>(),
    random = seeded(6);
  while (g.phase !== "finished" && seen < 900) {
    const pending = pendingBot(g)!,
      id = g.players[pending.seat].id,
      safe = safeAction(botView(g, id), seeded(seen));
    assert.ok(safe, `no safe move in ${g.phase}`);
    applyAction(g, id, safe, seeded(seen + 1));
    phases.add(g.phase);
    g = advanceRoom(g, (now += 60_000), { random });
    seen++;
  }
  assert.ok(phases.has("neutral-build"), [...phases].join(","));
  assert.ok(phases.has("forced-return"), [...phases].join(","));
});

/** A person who only does what the table forces, against one AI, through room reads. */
function personAgainst(level: BotLevel, seed: number, timed = false) {
  const random = seeded(seed);
  let g = createGame("DUOAI234", createPlayer("a".repeat(64), "Host"), 2, random);
  if (timed) {
    g.turnSeconds = 120;
    g.stepSeconds = 30;
  }
  let now = 1_000_000;
  g = applyRoomAction(g, g.host, { type: "add-bot", level }, now, random);
  g = applyRoomAction(g, g.host, { type: "start" }, now, random);
  const person = g.host;
  let botMoves = 0,
    guard = 0;
  while (g.phase !== "finished" && guard++ < 20_000) {
    now += 20_000;
    const seat = g.players.findIndex((p) => p.id === person);
    if (pendingBot(g)) {
      const next = advanceRoom(g, now, { random });
      if (next !== g) botMoves++;
      g = next;
      continue;
    }
    let action: Action | null = null;
    if (g.phase === "discard" && g.pendingDiscards[seat]) {
      const cards = blankHand();
      let owed = g.pendingDiscards[seat];
      for (const r of RESOURCES)
        while (owed && cards[r] < g.players[seat].hand[r]) {
          cards[r]++;
          owed--;
        }
      action = { type: "discard", cards };
    } else if (g.current !== seat) action = null;
    else if (g.phase === "setup-settlement")
      action = { type: "settlement", at: legalSettlements(g, seat, true)[0] };
    else if (g.phase === "setup-road")
      action = { type: "road", at: legalRoads(g, seat, g.setupVertex)[0] };
    else if (g.phase === "roll") action = { type: "roll" };
    else if (g.phase === "robber")
      action = { type: "robber", at: g.board.tiles.find((t) => t.id !== g.robber)!.id };
    else if (g.phase === "steal") action = { type: "steal", victim: g.victims[0] };
    else if (g.phase === "main") action = { type: "end" };
    assert.ok(action, `nobody can move in ${g.phase}`);
    g = applyRoomAction(g, person, action, now, random);
  }
  return { g, botMoves, person };
}

test("one person and one AI play a whole two-player game through room reads", () => {
  for (const level of BOT_LEVELS) {
    const { g, botMoves, person } = personAgainst(level, 61);
    assert.equal(g.phase, "finished", level);
    const seat = g.players.findIndex((p) => p.id === person);
    assert.equal(g.winner, 1 - seat, "the AI wins against a person who never builds");
    assert.ok(botMoves > 60);
    // The AI's own roads brought neutral roads with them.
    assert.ok(Object.values(g.roads).filter((o) => o >= 2).length > 0);
    for (const r of RESOURCES)
      assert.equal(g.bank[r] + g.players.reduce((n, p) => n + p.hand[r], 0), 19);
    assert.ok(g.duo!.tokens.every((t) => t >= 0) && duoSupply(g.duo!) >= 0);
    // With an AI at the table the result still hides the other seat's cards.
    const result = projectGame(g, person);
    assert.equal(result.players[1 - seat].hand, null);
    assert.equal(result.players[1 - seat].dev, null);
    assert.ok(!("ai" in result));
  }
});

test("an AI whose clock has run out finishes its forced steps itself and ends the turn", () => {
  const { g: start } = { g: table(["hard", "hard"], 63) };
  let g = structuredClone(start);
  g.turnSeconds = 60;
  g.stepSeconds = 30;
  g = syncClock(g, g, 1_000_000);
  const me = g.current;
  g.phase = "neutral-build";
  g.rolled = true;
  g.duo = {
    ...g.duo!,
    rolls: 2,
    dice: [
      [1, 2],
      [1, 3],
    ],
    pending: { kind: "road", resume: "main" },
  };
  g = syncClock(g, g, 1_000_000);
  let now = g.clock!.deadline + 60_000,
    steps = 0;
  while (g.current === me && steps++ < 6)
    g = advanceRoom(g, (now += 1000), { random: seeded(steps) });
  assert.equal(g.current, 1 - me, "the turn passed on");
  assert.equal(Object.values(g.roads).filter((o) => o >= 2).length, 1);
  assert.ok(!g.log.some((l) => l.k === "isle.log.neutralTimeout"), "the AI chose the spot");
});

test("two-player self-play: every pairing finishes, and hard beats medium beats easy", () => {
  const lines = [];
  for (const [levels, count] of [
    [["easy", "medium"], 10],
    // Hard against medium is closer, so it needs more games to show.
    [["medium", "hard"], 40],
    [["easy", "hard"], 10],
  ] as [BotLevel[], number][]) {
    const games = Array.from({ length: count }, (_, i) => playGame(8100 + i * 7919, levels)),
      s = summarize(levels, games);
    assert.equal(s.illegal, 0, JSON.stringify(games.flatMap((g) => g.illegal)));
    assert.equal(s.stalled, 0);
    assert.ok(
      games.every((g) => g.duo),
      "these are two-player games",
    );
    assert.ok(s.wins[levels[1]]! > s.wins[levels[0]]!, `${levels}: ${JSON.stringify(s.wins)}`);
    lines.push(`${s.table}: ${JSON.stringify(s.wins)}, ${s.avgRounds.toFixed(1)} rounds`);
  }
  console.log(lines.join(" | "));
  // The self-play control (no optional moves) really plays without them, and a room never does.
  const control = playGame(8300, ["hard", "hard"], 600, [false, true]),
    used = (seat: number) =>
      ["forced", "robberHome", "knightSold"].reduce(
        (n, k) => n + (control.duo!.moves[seat][k] ?? 0),
        0,
      );
  assert.equal(used(control.plain.indexOf(true)), 0);
  assert.ok(used(control.plain.indexOf(false)) > 0);
  const strip = (g: ReturnType<typeof playGame>) => ({ ...g, ms: undefined });
  assert.deepEqual(
    strip(playGame(8300, ["medium", "hard"])),
    strip(playGame(8300, ["medium", "hard"])),
  );
});
