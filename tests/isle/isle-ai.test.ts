import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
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
  handCount,
  projectGame,
  type Action,
  type DevKind,
  type Game,
} from "../../src/lib/isle/game";
import { legalRobberTiles } from "../../src/lib/isle/seafarers-advanced";
import { BOT_LEVELS, decideBotAction, safeAction, type BotLevel } from "../../src/lib/isle/ai";
import { advanceRoom, botView, pendingBot } from "../../src/lib/isle/bots";
import { playGame, summarize } from "./isle-ai-selfplay";

/** An AI-only table after setup, ready for the first roll. */
function table(levels: BotLevel[], seed = 11): Game {
  const random = seeded(seed),
    players = levels.map((level, i) => {
      const p = createPlayer(`bot:${i}`, `AI ${i + 1}`, i);
      p.bot = level;
      p.ready = true;
      return p;
    });
  let g = createGame("AITEST23", players[0], levels.length, random);
  g.players = players;
  g = applyAction(g, g.host, { type: "start" }, random);
  let now = 0;
  while (g.phase.startsWith("setup")) g = advanceRoom(g, (now += 60_000), { random });
  return g;
}
function give(g: Game, seat: number, cards: Partial<Hand>) {
  for (const r of RESOURCES) {
    const n = cards[r] ?? 0;
    g.bank[r] -= n;
    g.players[seat].hand[r] += n;
  }
}
function card(g: Game, seat: number, kind: DevKind) {
  g.players[seat].dev.push({ id: `test-${kind}-${g.players[seat].dev.length}`, kind, bought: 0 });
}
/** Ask the level for a move and require the rules engine to accept exactly that move. */
function mustBeLegal(
  g: Game,
  seat: number,
  seed = 3,
  hurry = false,
): { action: Action; next: Game } {
  const player = g.players[seat],
    action = decideBotAction(botView(g, player.id), {
      level: player.bot!,
      random: seeded(seed),
      hurry,
    });
  assert.ok(action, `${player.bot} had no move in ${g.phase}`);
  return { action, next: applyAction(g, player.id, action, seeded(seed + 1)) };
}
const each = (run: (level: BotLevel) => void) => BOT_LEVELS.forEach(run);

test("every level places a legal opening and takes a legal first turn", () =>
  each((level) => {
    const g = table([level, level, level]);
    assert.equal(g.phase, "roll");
    assert.equal(Object.keys(g.buildings).length, 6);
    assert.equal(Object.keys(g.roads).length, 6);
    const rolled = mustBeLegal(g, g.current);
    assert.equal(rolled.action.type, "roll");
  }));

test("a 7 discard returns exactly the owed cards from the AI's own hand", () =>
  each((level) => {
    const g = table([level, level, level]);
    give(g, 1, { wood: 4, grain: 3, ore: 2, wool: 2 });
    const before = handCount(g.players[1].hand);
    g.phase = "discard";
    g.pendingDiscards = { 1: before >> 1 };
    const { action, next } = mustBeLegal(g, 1);
    assert.equal(action.type, "discard");
    assert.equal(handCount(action.cards!), before >> 1);
    assert.equal(handCount(next.players[1].hand), before - (before >> 1));
    assert.equal(next.phase, "robber");
  }));

test("the robber moves to a legal hex and steals from a neighbour of that hex", () =>
  each((level) => {
    let g = table([level, level, level]);
    g.phase = "robber";
    g.resumePhase = "main";
    const { action, next } = mustBeLegal(g, g.current);
    assert.equal(action.type, "robber");
    assert.ok(legalRobberTiles(g).includes(action.at!));
    g = next;
    if (g.phase === "steal") {
      const stolen = mustBeLegal(g, g.current);
      assert.equal(stolen.action.type, "steal");
      assert.ok(g.victims.includes(stolen.action.victim!));
      assert.equal(stolen.next.phase, "main");
    }
  }));

test("each development card is played with arguments the engine accepts", () =>
  each((level) => {
    for (const kind of ["knight", "roads", "plenty", "monopoly"] as DevKind[]) {
      let g = table([level, level, level], 17);
      const seat = g.current;
      g.phase = "main";
      g.rolled = true;
      // A playable card, the robber on this seat's hex and a rich hand make every level use it.
      card(g, seat, kind);
      g.robber = g.board.tiles.find(
        (t) => t.number && t.vertices.some((v) => g.buildings[v]?.owner === seat),
      )!.id;
      give(g, seat, { wood: 1, brick: 1 });
      give(g, (seat + 1) % 3, { ore: 3, grain: 3 });
      let played = false;
      for (let step = 0; step < 12 && g.phase !== "finished"; step++) {
        const pending = pendingBot(g);
        if (!pending || g.current !== seat) break;
        const { action, next } = mustBeLegal(g, pending.seat, 5 + step);
        if (action.type === "play-dev") played = true;
        g = next;
        if (action.type === "end") break;
      }
      // Hard may keep a card for a better moment; when any level plays one it must be legal.
      if (level !== "hard" || kind === "knight") assert.ok(played, `${level} never played ${kind}`);
    }
  }));

test("builds, bank trades and the end of the turn are all accepted", () =>
  each((level) => {
    let g = table([level, level, level], 23);
    const seat = g.current;
    g.phase = "main";
    g.rolled = true;
    give(g, seat, { wood: 3, brick: 3, wool: 2, grain: 4, ore: 5 });
    const types = new Set<string>();
    for (let step = 0; step < 40; step++) {
      const { action, next } = mustBeLegal(g, seat, 9 + step);
      types.add(action.type);
      g = next;
      if (action.type === "end" || g.phase === "finished") break;
    }
    assert.ok(types.has("end") || g.phase === "finished");
    assert.ok(
      ["city", "settlement", "road", "development"].some((t) => types.has(t)),
      `${level} built nothing with seventeen cards`,
    );
  }));

test("a hand over the 7 limit goes through the bank when nothing can be built", () =>
  each((level) => {
    const g = table([level, level, level], 29);
    const seat = g.current;
    g.phase = "main";
    g.rolled = true;
    g.players[seat].hand = blankHand();
    g.bank = { wood: 19, brick: 19, wool: 19, grain: 19, ore: 19 };
    for (const p of g.players) for (const r of RESOURCES) g.bank[r] -= p.hand[r];
    give(g, seat, { wool: 10 });
    const { action } = mustBeLegal(g, seat);
    assert.equal(action.type, "bank");
  }));

test("trade offers from a person get a legal accept or reject, never from a hurried AI", () =>
  each((level) => {
    const g = table(["easy", level, "easy"], 31);
    // Seat 0 plays the person: it is their turn and they offer wood for ore.
    g.current = 0;
    g.phase = "main";
    g.rolled = true;
    delete g.players[0].bot;
    give(g, 0, { wood: 2 });
    give(g, 1, { ore: 3, grain: 2 });
    const offered = applyAction(g, g.players[0].id, {
      type: "offer",
      give: { wood: 1 },
      want: { ore: 1 },
      to: 1,
    });
    assert.deepEqual(pendingBot(offered), { seat: 1 });
    const { action, next } = mustBeLegal(offered, 1);
    assert.ok(["accept", "reject"].includes(action.type));
    assert.ok(
      action.type === "accept" ? !next.offers.length : next.offers[0].rejected?.includes(1),
    );
    assert.equal(mustBeLegal(offered, 1, 3, true).action.type, "reject");
    assert.equal(pendingBot(next), null);
  }));

test("with the clock expired an AI ends its turn instead of starting something new", () =>
  each((level) => {
    const g = table([level, level, level], 37);
    const seat = g.current;
    g.phase = "main";
    g.rolled = true;
    give(g, seat, { wood: 3, brick: 3, wool: 2, grain: 4, ore: 5 });
    assert.equal(mustBeLegal(g, seat, 3, true).action.type, "end");
  }));

test("the safe default is legal in every phase an AI can be asked to act in", () => {
  let g = table(["easy", "medium", "hard"], 41),
    now = 10_000_000,
    seen = 0;
  const random = seeded(4);
  while (g.phase !== "finished" && seen < 600) {
    const pending = pendingBot(g)!,
      id = g.players[pending.seat].id,
      safe = safeAction(botView(g, id), seeded(seen));
    assert.ok(safe, `no safe move in ${g.phase}`);
    // Applying it must not throw; the real game then continues with the level's own move.
    applyAction(g, id, safe, seeded(seen + 1));
    g = advanceRoom(g, (now += 60_000), { random });
    seen++;
  }
  assert.ok(seen > 200);
});

/** Same public table, different secrets: opponents' cards, hidden VP cards and deck order. */
function reshuffleSecrets(g: Game, seat: number, seed: number): Game {
  const random = seeded(seed),
    copy = structuredClone(g),
    pool: DevKind[] = [...copy.deck];
  copy.players.forEach((p, i) => {
    if (i === seat) return;
    const cards = shuffled(
      RESOURCES.flatMap((r) => Array(p.hand[r]).fill(r) as Resource[]),
      random,
    ).map(() => RESOURCES[Math.floor(random() * 5)]);
    p.hand = blankHand();
    for (const r of cards) p.hand[r]++;
    pool.push(...p.dev.map((c) => c.kind));
  });
  const mixed = shuffled(pool, random);
  copy.players.forEach((p, i) => {
    if (i !== seat) p.dev = p.dev.map((c) => ({ ...c, kind: mixed.pop()! }));
  });
  copy.deck = mixed;
  return copy;
}

test("decisions are identical when only opponents' hidden information differs", () => {
  let checked = 0,
    changed = 0;
  for (const [levels, seed] of [
    [["easy", "medium", "hard"], 101],
    [["hard", "hard", "medium", "easy"], 202],
  ] as [BotLevel[], number][]) {
    let g = table(levels, seed),
      now = 50_000_000;
    const random = seeded(seed + 1);
    for (let step = 0; g.phase !== "finished" && step < 900; step++) {
      const pending = pendingBot(g)!,
        player = g.players[pending.seat],
        other = reshuffleSecrets(g, pending.seat, seed * 1000 + step);
      if (JSON.stringify(other.players) !== JSON.stringify(g.players)) changed++;
      const a = botView(g, player.id),
        b = botView(other, player.id);
      // The projection is the boundary: both tables look the same from this seat.
      assert.deepEqual({ ...a, serverNow: 0 }, { ...b, serverNow: 0 });
      const ctx = () => ({ level: player.bot!, random: seeded(step), offered: step % 3 === 0 });
      assert.deepEqual(decideBotAction(a, ctx()), decideBotAction(b, ctx()));
      checked++;
      g = advanceRoom(g, (now += 60_000), { random });
    }
  }
  console.log(`${checked} decisions compared, ${changed} with different hidden cards`);
  assert.ok(checked > 400, `only ${checked} decisions compared`);
  assert.ok(changed > checked * 0.9, "the secret reshuffle rarely changed anything");
});

test("an AI's view hides what a person in that seat could not see", () => {
  const g = table(["hard", "medium", "easy"], 53);
  give(g, 1, { ore: 2 });
  card(g, 1, "vp");
  const view = botView(g, g.players[0].id);
  assert.equal(view.self, 0);
  assert.deepEqual(view, { ...projectGame(g, g.players[0].id), serverNow: view.serverNow });
  assert.equal(view.players[1].hand, null);
  assert.equal(view.players[1].dev, null);
  assert.equal(view.players[1].points, 2);
  assert.ok(!("deck" in view) && !("ai" in view) && !("receipts" in view));
  // @ts-expect-error The full server state is not an AiView and must not type-check.
  assert.throws(() => decideBotAction(g, { level: "hard", random: seeded(1) }));
});

test("AI decision modules only import public rules helpers, never the full game state", () => {
  const dir = "src/lib/isle/ai";
  for (const file of readdirSync(dir)) {
    const source = readFileSync(`${dir}/${file}`, "utf8");
    for (const match of source.matchAll(/import\s+(type\s+)?\{([^}]*)\}\s+from\s+"([^"]+)"/g)) {
      const names = match[2].split(",").map((n) => n.trim().replace(/^type\s+/, ""));
      for (const banned of ["Game", "projectGame", "applyAction", "totalPoints", "Player"])
        assert.ok(!names.includes(banned), `${file} imports ${banned} from ${match[3]}`);
      assert.ok(!/turn-clock|storage|bots"/.test(match[3]), `${file} imports ${match[3]}`);
    }
  }
});

test("self-play smoke: mixed tables finish with no illegal move, stall or lost resource", () => {
  const tables: BotLevel[][] = [
    ["easy", "medium", "hard"],
    ["easy", "easy", "hard", "hard"],
    ["medium", "medium", "hard", "hard"],
    ["easy", "easy", "medium", "medium"],
  ];
  const lines = [];
  for (const [t, levels] of tables.entries()) {
    const games = Array.from({ length: 6 }, (_, i) => playGame(9000 + t * 131 + i * 17, levels)),
      s = summarize(levels, games);
    assert.equal(s.illegal, 0, JSON.stringify(games.flatMap((g) => g.illegal)));
    assert.equal(s.stalled, 0);
    lines.push(`${s.table}: ${JSON.stringify(s.wins)}, ${s.avgRounds.toFixed(1)} rounds`);
  }
  console.log(lines.join(" | "));
  // Easy against hard is lopsided enough to assert on a dozen seeded games.
  const games = Array.from({ length: 12 }, (_, i) =>
      playGame(7000 + i * 13, ["easy", "easy", "hard", "hard"]),
    ),
    s = summarize(["easy", "easy", "hard", "hard"], games);
  assert.ok(s.wins.hard! > s.wins.easy!, JSON.stringify(s.wins));
});

test("a fixed seed replays the same game", () => {
  const strip = (g: ReturnType<typeof playGame>) => ({ ...g, ms: undefined });
  assert.deepEqual(
    strip(playGame(4242, ["easy", "medium", "hard", "hard"])),
    strip(playGame(4242, ["easy", "medium", "hard", "hard"])),
  );
});
