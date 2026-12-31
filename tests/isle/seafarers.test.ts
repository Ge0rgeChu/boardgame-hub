import test from "node:test";
import assert from "node:assert/strict";
import { makeSeaBoard, SEA_SCENARIOS, type SeaScenario } from "../../src/lib/isle/seafarers-maps";
import {
  initSeafarers,
  legalShips,
  shipDestinations,
  movableShips,
  seaSettlement,
  seaRouteLength,
  seaTarget,
  goldPlayer,
  land,
  discover,
  enterGold,
} from "../../src/lib/isle/seafarers";
import {
  createGame,
  createPlayer,
  applyAction,
  projectGame,
  legalRoads,
  legalSettlements,
  totalPoints,
  handCount,
  produce,
  updateAwards,
  COST,
  type Game,
  type Action,
} from "../../src/lib/isle/game";
import { seeded, RESOURCES, blankHand } from "../../src/lib/isle/board";
import { advanceExpiredGame, syncClock } from "../../src/lib/isle/turn-clock";
import { buildSeaTutorialGuide } from "../../src/lib/isle/seafarers-guide";
import { applyGuideAction, guideMove } from "../../src/lib/isle/tutorial-guide";
const scenarios = ["shores", "islands", "fog", "desert"] as const;
function game(s: SeaScenario = "shores", n = 3) {
  const random = seeded(9300 + n),
    g = createGame("SEATEST1", createPlayer("sea-0", "你"), n, random);
  for (let i = 1; i < n; i++) g.players.push(createPlayer("sea-" + i, "玩家" + i, i));
  initSeafarers(g, s, n, random);
  return g;
}
const act = (g: Game, a: Action, p = g.current) => applyAction(g, g.players[p].id, a, seeded(301));
function stock(g: Game, p: number, h: Partial<Game["bank"]>) {
  for (const r of RESOURCES) {
    g.bank[r] += g.players[p].hand[r];
    g.players[p].hand[r] = h[r] ?? 0;
    g.bank[r] -= g.players[p].hand[r];
  }
}
function conservation(g: Game) {
  for (const r of RESOURCES) {
    assert.equal(
      g.bank[r] + g.players.reduce((n, p) => n + p.hand[r], 0),
      g.capacity > 4 ? 24 : 19,
    );
    assert(g.bank[r] >= 0);
    g.players.forEach((p) => assert(p.hand[r] >= 0));
  }
}
function setup(s: SeaScenario, n: number) {
  let g = game(s, n);
  g.phase = "setup-settlement";
  if (n > 4) g.paired = { primary: 0, stage: 1 };
  while (g.phase.startsWith("setup") || g.phase === "gold-choice") {
    const p = g.current;
    if (g.phase === "gold-choice") {
      const who = goldPlayer(g);
      g = act(g, { type: "gold-choice", cards: { wood: g.sea!.pendingGold[who] } }, who);
      continue;
    }
    if (g.phase === "setup-settlement") {
      const choices = legalSettlements(g, p, true);
      assert(choices.length);
      g = act(g, { type: "settlement", at: choices[0] });
    } else {
      const ships = legalShips(g, p, g.setupVertex);
      g = act(
        g,
        ships.length
          ? { type: "ship", at: ships[0] }
          : { type: "road", at: legalRoads(g, p, g.setupVertex)[0] },
      );
    }
    conservation(g);
  }
  return g;
}

test("12 scenario layouts have exact official terrain counts, connected topology and separate coastal ports", () => {
  const totals = {
    shores: [35, 42, 56],
    islands: [35, 35, 56],
    fog: [42, 42, 56],
    desert: [35, 42, 63],
  };
  for (const s of scenarios)
    for (const [i, n] of [3, 4, 6].entries())
      for (let seed = 1; seed <= 12; seed++) {
        const b = makeSeaBoard(s, n, seeded(seed)),
          counts = Object.fromEntries(
            [...new Set(b.tiles.map((t) => t.resource))].map((r) => [
              r,
              b.tiles.filter((t) => t.resource === r).length,
            ]),
          );
        assert.equal(b.tiles.length, totals[s][i]);
        assert.equal(new Set(b.tiles.map((t) => `${t.x},${t.y}`)).size, b.tiles.length);
        b.edges.forEach((e) => {
          assert(e.tiles.length >= 1 && e.tiles.length <= 2);
          assert(b.vertices[e.a].edges.includes(e.id));
          assert(b.vertices[e.b].edges.includes(e.id));
        });
        const ends = new Set<number>();
        for (const p of b.ports) {
          const e = b.edges[p.edge];
          assert(e.tiles.some((id) => land(b.tiles[id].resource)));
          assert(e.tiles.length === 1 || e.tiles.some((id) => b.tiles[id].resource === "sea"));
          for (const v of [e.a, e.b]) {
            assert(!ends.has(v), `${s}/${n} touching ports`);
            ends.add(v);
          }
        }
        if (s === "fog") {
          assert.equal(counts.fog, n > 4 ? 18 : 12);
          if (n > 4)
            assert.deepEqual(
              [counts.wood, counts.brick, counts.wool, counts.grain, counts.ore],
              [5, 5, 5, 5, 4],
            );
        }
        if (s === "islands")
          assert.equal(
            new Set(b.tiles.filter((t) => t.region !== undefined).map((t) => t.region)).size,
            n > 4 ? 6 : 4,
          );
        if (s === "desert") assert.equal(counts.desert, n > 4 ? 5 : 3);
      }
});
test("all four scenarios support forward/reverse setup at 3,4,5,6 seats with exact resources", () => {
  for (const s of scenarios)
    for (const n of [3, 4, 5, 6]) {
      const g = setup(s, n);
      assert.equal(g.phase, "roll");
      assert.equal(Object.keys(g.buildings).length, n * 2);
      assert.equal(Object.keys(g.roads).length + Object.keys(g.sea!.ships).length, n * 2);
      for (let p = 0; p < n; p++) {
        assert.equal(totalPoints(g, p), 2);
        assert(g.sea!.homes[p].length);
      }
      conservation(g);
    }
});
test("ordinary game creation stays classic, and sea rematch retains scene and seating without old rewards", () => {
  const classic = createGame("BASETEST", createPlayer("old", "旧玩家"));
  assert(!classic.sea);
  let g = setup("desert", 3);
  g.phase = "finished";
  g.winner = 0;
  g.sea!.bonus[0] = 8;
  const next = act(g, { type: "rematch" }, 0);
  assert.equal(next.sea!.scenario, "desert");
  assert.equal(next.players.length, 3);
  assert.equal(next.phase, "lobby");
  assert.deepEqual(next.sea!.ships, {});
  assert.deepEqual(next.sea!.bonus, {});
  assert.equal(next.previousResult!.players[0].bonus, 8);
});
test("three players in a four-seat sea lobby receive the three-player map on start", () => {
  let g = game("shores", 4);
  g.players.pop();
  g.players.forEach((p) => (p.ready = true));
  g = act(g, { type: "start" });
  assert.equal(g.board.tiles.length, 35);
  assert.equal(g.phase, "setup-settlement");
});
test("ship cost, piece cap, water placement and road/ship junction guards are enforced", () => {
  let g = setup("shores", 3);
  g.phase = "main";
  stock(g, 0, { wood: 3, wool: 3, brick: 3 });
  const ship = legalShips(g, 0)[0];
  g = act(g, { type: "ship", at: ship });
  assert.equal(g.players[0].hand.wood, 2);
  assert.equal(g.players[0].hand.wool, 2);
  assert(!legalRoads(g, 0).includes(ship));
  const e = g.board.edges[ship],
    far = [e.a, e.b].find((v) => !g.buildings[v]);
  if (far !== undefined)
    for (const id of g.board.vertices[far].edges)
      if (g.board.edges[id].tiles.every((t) => g.board.tiles[t].resource === "sea"))
        assert(!legalRoads(g, 0).includes(id));
  assert(!movableShips(g, 0, g.turn).includes(ship));
  conservation(g);
});
test("one old open ship can relocate for free, and second move in same action is rejected", () => {
  const scenes = buildSeaTutorialGuide(),
    scene = scenes.find((s) => s.title === "免费调整一艘旧船")!,
    m = scene.moves[0],
    before = scene.game,
    g = guideMove(before, m);
  assert.equal(g.sea!.ships[m.action.from!], undefined);
  assert.equal(g.sea!.ships[m.action.at!], 0);
  assert.deepEqual(g.players[0].hand, before.players[0].hand);
  assert.equal(movableShips(g, 0, g.turn).length, 0);
  assert.throws(() => act(g, m.action));
  conservation(g);
});
test("closed routes cannot be dismantled, including when another player later interrupts them", () => {
  let g = game("islands"),
    tile = g.board.tiles.find(
      (t) =>
        t.resource === "sea" && g.board.edges.filter((e) => e.tiles.includes(t.id)).length === 6,
    )!;
  const es = g.board.edges.filter((e) => e.tiles.includes(tile.id));
  g.sea!.ships = Object.fromEntries(es.map((e) => [e.id, 0]));
  g.turn = 9;
  const a = tile.vertices[0],
    b = tile.vertices[3];
  g.buildings = { [a]: { owner: 0, level: 1 }, [b]: { owner: 0, level: 1 } };
  assert.equal(movableShips(g, 0, 9).length, 0);
  g.buildings[tile.vertices[1]] = { owner: 1, level: 1 };
  assert.equal(movableShips(g, 0, 9).length, 0);
  delete g.buildings[b];
  delete g.buildings[tile.vertices[1]];
  assert.equal(movableShips(g, 0, 9).length, 2);
  g.buildings = {};
  assert.equal(movableShips(g, 0, 9).length, 6);
});
test("mixed longest route connects only through own building; pirate does not cut it", () => {
  const g = game("shores"),
    v = g.board.vertices.find((v) => v.edges.length === 3)!;
  g.roads[v.edges[0]] = 0;
  g.sea!.ships[v.edges[1]] = 0;
  assert.equal(seaRouteLength(g, 0), 1);
  g.buildings[v.id] = { owner: 0, level: 1 };
  assert.equal(seaRouteLength(g, 0), 2);
  g.sea!.pirate = g.board.edges[v.edges[1]].tiles[0];
  assert.equal(seaRouteLength(g, 0), 2);
  g.buildings[v.id].owner = 1;
  assert.equal(seaRouteLength(g, 0), 1);
});
test("pirate steals only from adjacent ship owners and blocks construction and movement", () => {
  let g = setup("shores", 3);
  g.phase = "robber";
  g.resumePhase = "main";
  stock(g, 1, { wood: 2 });
  const tile = g.board.tiles.find(
    (t) =>
      t.resource === "sea" &&
      g.board.edges.some((e) => e.tiles.includes(t.id) && g.sea!.ships[e.id] === 1),
  )!;
  g = act(g, { type: "pirate", at: tile.id });
  assert(g.victims.includes(1));
  for (const e of g.board.edges.filter((e) => e.tiles.includes(tile.id))) {
    assert(!legalShips(g, 0).includes(e.id));
    assert(!movableShips(g, 1, g.turn).includes(e.id));
  }
  g = act(g, { type: "steal", victim: 1 });
  assert.equal(g.players[0].hand.wood >= 1, true);
  assert.equal(g.phase, "main");
  conservation(g);
});
test("robber and pirate reject wrong/hidden terrains; returning pirate to frame cannot steal", () => {
  let g = setup("fog", 3);
  g.phase = "robber";
  g.resumePhase = "main";
  assert.throws(() =>
    act(g, { type: "robber", at: g.board.tiles.find((t) => t.resource === "sea")!.id }),
  );
  assert.throws(() =>
    act(g, { type: "pirate", at: g.board.tiles.find((t) => t.resource === "fog")!.id }),
  );
  g.sea!.pirate = g.board.tiles.find((t) => t.resource === "sea")!.id;
  g = act(g, { type: "pirate", at: -1 });
  assert.equal(g.phase, "main");
  assert.deepEqual(g.victims, []);
});
test("gold production uses choices in turn order, cities get two, and shortage cannot mint cards", () => {
  let g = game("shores");
  g.phase = "roll";
  g.current = 1;
  g.turn = 1;
  const t = g.board.tiles.find((t) => t.resource === "gold")!;
  g.buildings[t.vertices[0]] = { owner: 0, level: 2 };
  g.buildings[t.vertices[3]] = { owner: 1, level: 1 };
  produce(g, t.number);
  g.phase = "main";
  enterGold(g);
  assert.equal(goldPlayer(g), 1);
  assert.throws(() => act(g, { type: "gold-choice", cards: { wood: 2 } }, 0));
  g = act(g, { type: "gold-choice", cards: { wood: 1 } }, 1);
  assert.equal(goldPlayer(g), 0);
  g = act(g, { type: "gold-choice", cards: { wool: 1, ore: 1 } }, 0);
  assert.equal(g.phase, "main");
  conservation(g);
  g.sea!.pendingGold = { 0: 2 };
  g.sea!.goldResume = "main";
  g.phase = "gold-choice";
  for (const r of RESOURCES)
    stock(g, 2, {
      ...g.players[2].hand,
      [r]: g.bank[r] + g.players[2].hand[r] - (r === "wood" ? 1 : 0),
    });
  g = act(g, { type: "gold-choice", cards: { wood: 1 } }, 0);
  assert.equal(g.phase, "main");
  assert.equal(handCount(g.bank), 0);
  conservation(g);
});
test("gold choice timeout resolves and resumes safely; personal gold actor need not own the turn", () => {
  let g = game("shores");
  g.phase = "gold-choice";
  g.turn = 4;
  g.current = 1;
  g.sea!.pendingGold = { 0: 2, 2: 1 };
  g.sea!.goldResume = "main";
  g.turnSeconds = 60;
  g.stepSeconds = 30;
  g = syncClock(g, g, 100);
  const next = advanceExpiredGame(g, g.clock!.deadline, seeded(55));
  assert.equal(next.phase, "main");
  assert.equal(handCount(next.players[0].hand), 2);
  assert.equal(handCount(next.players[2].hand), 1);
  conservation(next);
});
test("fog order and future numbers are absent from every public projection", () => {
  const g = game("fog", 6);
  for (const p of g.players) {
    const v = projectGame(g, p.id),
      json = JSON.stringify(v);
    assert(!json.includes("fogDeck"));
    assert(!json.includes("fogNumbers"));
    assert(
      v.board.tiles
        .filter((t) => t.resource === "fog")
        .every((t) => t.number === 0 && t.region === undefined),
    );
    assert.equal(v.players.filter((x) => x.hand !== null).length, 1);
  }
});
test("discovery reveals one tile once, consumes its deck and grants exact bank-backed resource", () => {
  const g = game("fog"),
    t = g.board.tiles.find((t) => t.resource === "fog")!,
    e = g.board.edges.find((e) =>
      [e.a, e.b].some((v) => g.board.vertices[v].tiles.includes(t.id)),
    )!;
  g.sea!.fogDeck.fill("brick");
  const before = g.sea!.fogDeck.length;
  discover(g, 0, e.id);
  const discovered = before - g.sea!.fogDeck.length;
  assert(discovered >= 1);
  assert.equal(g.players[0].hand.brick, discovered);
  const left = g.sea!.fogDeck.length;
  discover(g, 0, e.id);
  assert.equal(g.sea!.fogDeck.length, left);
  conservation(g);
});
test("foreign island bonuses are per player/per island, absent for home islands and fog", () => {
  for (const s of ["shores", "islands", "desert", "fog"] as SeaScenario[]) {
    const g = game(s),
      v = g.board.vertices.find((v) => v.tiles.some((id) => g.board.tiles[id].region === 1))!;
    g.sea!.homes = { 0: [0], 1: [0], 2: [1] };
    seaSettlement(g, 0, v.id, false);
    seaSettlement(g, 0, v.id, false);
    seaSettlement(g, 1, v.id, false);
    seaSettlement(g, 2, v.id, false);
    assert.equal(g.sea!.bonus[0] ?? 0, s === "fog" ? 0 : 2);
    assert.equal(g.sea!.bonus[1] ?? 0, s === "fog" ? 0 : 2);
    assert.equal(g.sea!.bonus[2] ?? 0, 0);
  }
});
test("victory threshold is scenario-specific and six-player secondary actor may win immediately", () => {
  for (const s of scenarios) {
    let g = setup(s, 6);
    g.current = 3;
    g.paired = { primary: 0, stage: 2 };
    g.phase = "main";
    g.turn = 2;
    stock(g, 3, COST.development);
    g.sea!.bonus[3] = seaTarget(g) - 3;
    const ix = g.deck.indexOf("vp");
    g.deck.splice(ix, 1);
    g.deck.push("vp");
    g = act(g, { type: "development" });
    assert.equal(g.winner, 3);
    assert.equal(totalPoints(g, 3), seaTarget(g));
    conservation(g);
  }
});
test("all 26 guided checkpoints and their real form payloads complete, with alternative choices", () => {
  const scenes = buildSeaTutorialGuide();
  assert.equal(scenes.length, 26);
  for (const scene of scenes) {
    let g = structuredClone(scene.game);
    for (const m of scene.moves) {
      g = m.actor === 0 ? applyGuideAction(g, m, m.action) : guideMove(g, m);
      conservation(g);
    }
    assert(!g.log.some((l) => /undefined|NaN/.test(l.text)));
  }
  const gold = scenes.find((s) => s.title === "亲自选择金矿资源")!;
  assert.equal(
    applyGuideAction(gold.game, gold.moves[0], { type: "gold-choice", cards: { ore: 2 } })
      .players[0].hand.ore,
    gold.game.players[0].hand.ore + 2,
  );
  const ship = scenes.find((s) => s.title === "开局可以选道路，也可以选船")!;
  assert.throws(() =>
    applyGuideAction(ship.game, ship.moves[0], {
      type: "road",
      at: legalRoads(ship.game, 0, ship.game.setupVertex)[0],
    }),
  );
});

import { simulateSea } from "./seafarers-simulation";
test("eight complete sea games conserve supply and reach scenario victories at three and six seats", () => {
  for (const scenario of scenarios)
    for (const n of [3, 6]) console.log(simulateSea(7200 + n, n, scenario));
});

test("gold payout events use actual source tiles and pause the mandatory-action clock", () => {
  let g = game("shores");
  g.current = 1;
  g.turn = 3;
  g.phase = "main";
  g.turnSeconds = 60;
  g.stepSeconds = 30;
  const t = g.board.tiles.find((t) => t.resource === "gold")!;
  g.buildings[t.vertices[0]] = { owner: 0, level: 2 };
  produce(g, t.number);
  enterGold(g);
  g = syncClock(g, g, 100);
  const next = act(g, { type: "gold-choice", cards: { wood: 1, ore: 1 } }, 0),
    event = next.events!.at(-1)!;
  assert.equal(event.type, "sea-harvest");
  if (event.type === "sea-harvest") {
    assert.equal(event.harvest.length, 2);
    assert(event.harvest.every((h) => h.tile === t.id && h.player === 0 && h.amount === 1));
  }
  syncClock(g, next, 200, { type: "gold-choice" });
  assert(next.clock!.startedAt > 200);
  assert(!next.sea!.goldSources?.[0]);
  conservation(next);
});
