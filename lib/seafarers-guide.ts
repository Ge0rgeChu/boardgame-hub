import { blankHand, RESOURCES, seeded, isResource, type Hand } from "./board";
import {
  applyAction,
  createGame,
  createPlayer,
  legalRoads,
  legalSettlements,
  updateAwards,
  type Game,
  type Action,
} from "./game";
import {
  initSeafarers,
  legalShips,
  movableShips,
  shipDestinations,
  goldPlayer,
  land,
} from "./seafarers";
import type { SeaScenario } from "./seafarers-maps";
import { guideMove, type GuideScene, type GuideMove } from "./tutorial-guide";
import type { Lang } from "./i18n/core";
import { guideText, practiceName, tutorialText } from "./isle/tutorial";

const move = (actor: number, action: Action, dice?: [number, number]): GuideMove => ({
  actor,
  action,
  dice,
});
const diceFor = (n: number): [number, number] => [Math.min(6, n - 1), n - Math.min(6, n - 1)];
function fresh(scenario: SeaScenario, lang: Lang) {
  const g = createGame("SEAGUIDE", createPlayer("sea-you", practiceName(lang, 0)), 3, seeded(4401));
  g.players.push(
    createPlayer("sea-friend-1", practiceName(lang, 1), 1),
    createPlayer("sea-friend-2", practiceName(lang, 2), 2),
  );
  initSeafarers(g, scenario, 3, seeded(4301));
  g.phase = "setup-settlement";
  return g;
}
function bestCoast(g: Game) {
  return (
    legalSettlements(g, g.current, true)
      .filter(
        (v) =>
          legalShips(
            { ...g, buildings: { ...g.buildings, [v]: { owner: g.current, level: 1 } } },
            g.current,
            v,
          ).length,
      )
      .sort(
        (a, b) =>
          g.board.vertices[b].tiles.reduce(
            (n, id) => n + (isResource(g.board.tiles[id].resource) ? 1 : 0),
            0,
          ) -
          g.board.vertices[a].tiles.reduce(
            (n, id) => n + (isResource(g.board.tiles[id].resource) ? 1 : 0),
            0,
          ),
      )[0] ?? legalSettlements(g, g.current, true)[0]
  );
}
function completeSetup(g: Game) {
  while (g.phase.startsWith("setup")) {
    const p = g.current;
    g = guideMove(
      g,
      move(
        p,
        g.phase === "setup-settlement"
          ? { type: "settlement", at: bestCoast(g) }
          : legalShips(g, p, g.setupVertex).length
            ? { type: "ship", at: legalShips(g, p, g.setupVertex)[0] }
            : { type: "road", at: legalRoads(g, p, g.setupVertex)[0] },
      ),
    );
  }
  return g;
}
// Find an actual legal shortest shipping route. Presets change only disclosed
// resources/turn timing; every learner move is passed through the live engine.
function routeTo(g: Game, goal: (v: number) => boolean): number[] {
  const starts = g.board.vertices.filter(
    (v) => g.buildings[v.id]?.owner === 0 || v.edges.some((id) => g.sea!.ships[id] === 0),
  );
  const queue = starts.map((v) => ({ v: v.id, path: [] as number[] })),
    seen = new Set(starts.map((v) => v.id));
  while (queue.length) {
    const { v, path } = queue.shift()!;
    if (path.length && goal(v)) return path;
    if (g.buildings[v] && g.buildings[v].owner !== 0) continue;
    for (const id of g.board.vertices[v].edges) {
      const e = g.board.edges[id];
      if (
        g.roads[id] !== undefined ||
        g.sea!.ships[id] !== undefined ||
        e.tiles.includes(g.sea!.pirate) ||
        !(e.tiles.length === 1 || e.tiles.some((t) => g.board.tiles[t].resource === "sea"))
      )
        continue;
      const to = e.a === v ? e.b : e.a;
      if (seen.has(to)) continue;
      seen.add(to);
      queue.push({ v: to, path: [...path, id] });
    }
  }
  throw new Error("No tutorial sea route");
}
export function buildSeaTutorialGuide(lang: Lang = "zh"): GuideScene[] {
  const T = (key: Parameters<typeof tutorialText>[1]) => tutorialText(lang, key);
  let g = fresh("shores", lang);
  const scenes: GuideScene[] = [];
  const add = (chapter: string, id: string, moves: GuideMove[] = []) => {
    const { title, body, task, preparation } = guideText(lang, `isle.tut.sea.${id}`);
    scenes.push({
      chapter,
      title,
      body,
      task,
      moves,
      preparation,
      tip: T("isle.tut.sea.tip"),
      result: T("isle.tut.sea.result"),
      mode: moves.length ? "npc" : "welcome",
      game: structuredClone(g),
    });
    for (const m of moves) g = guideMove(g, m);
  };
  const stock = (hands: Partial<Hand>[]) => {
    g.players.forEach((p, i) => (p.hand = { ...blankHand(), ...hands[i] }));
    for (const r of RESOURCES) g.bank[r] = 19 - g.players.reduce((n, p) => n + p.hand[r], 0);
  };
  const main = () => {
    g.phase = "main";
    g.current = 0;
    g.turn += 3;
    g.rolled = true;
    g.devPlayed = false;
    g.events = [];
    g.offers = [];
    g.sea!.pendingGold = {};
  };
  add(T("isle.tut.sea.ch1"), "intro");
  add(T("isle.tut.sea.ch1"), "coast", [move(0, { type: "settlement", at: bestCoast(g) })]);
  add(T("isle.tut.sea.ch1"), "setupShip", [
    move(0, { type: "ship", at: legalShips(g, 0, g.setupVertex)[0] }),
  ]);
  const setup: GuideMove[] = [];
  let plan = structuredClone(g);
  while (plan.current !== 0) {
    const m = move(
      plan.current,
      plan.phase === "setup-settlement"
        ? { type: "settlement", at: bestCoast(plan) }
        : legalShips(plan, plan.current, plan.setupVertex).length
          ? { type: "ship", at: legalShips(plan, plan.current, plan.setupVertex)[0] }
          : { type: "road", at: legalRoads(plan, plan.current, plan.setupVertex)[0] },
    );
    setup.push(m);
    plan = guideMove(plan, m);
  }
  add(T("isle.tut.sea.ch1"), "friendsSetup", setup);
  const v = bestCoast(g);
  plan = guideMove(g, move(0, { type: "settlement", at: v }));
  add(T("isle.tut.sea.ch1"), "second", [
    move(0, { type: "settlement", at: v }),
    move(0, { type: "ship", at: legalShips(plan, 0, v)[0] }),
  ]);
  main();
  stock([{ wood: 10, wool: 10, brick: 2, grain: 3, ore: 3 }, { wood: 1 }, { wool: 1 }]);
  add(T("isle.tut.sea.ch2"), "paidShip", [move(0, { type: "ship", at: legalShips(g, 0)[0] })]);
  add(T("isle.tut.sea.ch2"), "friendsRoll", [
    move(0, { type: "end" }),
    move(1, { type: "roll" }, [1, 1]),
    move(1, { type: "end" }),
    move(2, { type: "roll" }, [1, 1]),
    move(2, { type: "end" }),
    move(0, { type: "roll" }, [1, 1]),
  ]);
  const from = movableShips(g, 0, g.turn).find((id) => shipDestinations(g, 0, id, g.turn).length)!;
  const to = shipDestinations(g, 0, from, g.turn)[0];
  add(T("isle.tut.sea.ch2"), "moveShip", [move(0, { type: "move-ship", from, at: to })]);
  const path = routeTo(
    g,
    (v) =>
      !g.buildings[v] &&
      g.board.vertices[v].neighbors.every((n) => !g.buildings[n]) &&
      g.board.vertices[v].tiles.some((t) => g.board.tiles[t].resource === "gold"),
  );
  add(
    T("isle.tut.sea.ch2"),
    "goldRoute",
    path.map((at) => move(0, { type: "ship", at })),
  );
  const landing = legalSettlements(g, 0).find((v) =>
    g.board.vertices[v].tiles.some((t) => g.board.tiles[t].resource === "gold"),
  )!;
  add(T("isle.tut.sea.ch2"), "landing", [move(0, { type: "settlement", at: landing })]);
  add(T("isle.tut.sea.ch2"), "goldCity", [move(0, { type: "city", at: landing })]);
  g.current = 1;
  g.phase = "roll";
  g.rolled = false;
  g.turn++;
  g.events = [];
  const gold = g.board.vertices[landing].tiles
    .map((id) => g.board.tiles[id])
    .find((t) => t.resource === "gold")!;
  add(T("isle.tut.sea.ch3"), "friendGold", [move(1, { type: "roll" }, diceFor(gold.number))]);
  add(T("isle.tut.sea.ch3"), "goldChoice", [
    move(0, { type: "gold-choice", cards: { brick: 1, grain: 1 } }),
  ]);
  main();
  stock([{ wood: 4, wool: 4 }, { grain: 4, ore: 4 }, {}]);
  g.phase = "roll";
  g.rolled = false;
  add(T("isle.tut.sea.ch3"), "seven", [move(0, { type: "roll" }, [3, 4])]);
  add(T("isle.tut.sea.ch3"), "discards", [
    move(0, { type: "discard", cards: { wood: 4 } }),
    move(1, { type: "discard", cards: { ore: 4 } }),
  ]);
  const pirate = g.board.tiles.find(
    (t) =>
      t.resource === "sea" &&
      g.board.edges.some((e) => e.tiles.includes(t.id) && g.sea!.ships[e.id] === 1),
  )!;
  add(T("isle.tut.sea.ch3"), "pirate", [move(0, { type: "pirate", at: pirate.id })]);
  add(T("isle.tut.sea.ch3"), "steal", [move(0, { type: "steal", victim: 1 })]);
  main();
  stock([{}, {}, {}]);
  g.players[0].dev = [{ id: "sea-road-card", kind: "roads", bought: g.turn - 1 }];
  add(T("isle.tut.sea.ch3"), "roadCard", [move(0, { type: "play-dev", cardId: "sea-road-card" })]);
  const road = legalRoads(g, 0)[0];
  plan = guideMove(g, move(0, { type: "road", at: road }));
  add(T("isle.tut.sea.ch3"), "roadShip", [
    move(0, { type: "road", at: road }),
    move(0, { type: "ship", at: legalShips(plan, 0)[0] }),
  ]);
  g = completeSetup(fresh("islands", lang));
  main();
  stock([{ wood: 10, wool: 10, brick: 1, grain: 1 }, {}, {}]);
  add(T("isle.tut.sea.ch4"), "islands", []);
  const islandPath = routeTo(
    g,
    (v) =>
      !g.buildings[v] &&
      g.board.vertices[v].neighbors.every((n) => !g.buildings[n]) &&
      g.board.vertices[v].tiles.some(
        (id) =>
          g.board.tiles[id].region !== undefined &&
          !g.sea!.homes[0].includes(g.board.tiles[id].region!),
      ),
  );
  add(
    T("isle.tut.sea.ch4"),
    "leaveHome",
    islandPath.map((at) => move(0, { type: "ship", at })),
  );
  const island = legalSettlements(g, 0).find((v) =>
    g.board.vertices[v].tiles.some(
      (id) =>
        g.board.tiles[id].region !== undefined &&
        !g.sea!.homes[0].includes(g.board.tiles[id].region!),
    ),
  )!;
  add(T("isle.tut.sea.ch4"), "islandBonus", [move(0, { type: "settlement", at: island })]);
  g = completeSetup(fresh("fog", lang));
  main();
  stock([{ wood: 10, wool: 10 }, {}, {}]);
  // First exploration is land; second is water, so both visible outcomes are taught.
  const landIndex = g.sea!.fogDeck.findIndex((t) => t === "brick");
  [g.sea!.fogDeck[landIndex], g.sea!.fogDeck[g.sea!.fogDeck.length - 1]] = [
    g.sea!.fogDeck.at(-1)!,
    "brick",
  ];
  const fogPath = routeTo(g, (v) =>
    g.board.vertices[v].tiles.some((id) => g.board.tiles[id].resource === "fog"),
  );
  add(
    T("isle.tut.sea.ch4"),
    "fogLand",
    fogPath.map((at) => move(0, { type: "ship", at })),
  );
  const waterIndex = g.sea!.fogDeck.findIndex((t) => t === "sea");
  [g.sea!.fogDeck[waterIndex], g.sea!.fogDeck[g.sea!.fogDeck.length - 1]] = [
    g.sea!.fogDeck.at(-1)!,
    "sea",
  ];
  const nextFog = routeTo(g, (v) =>
    g.board.vertices[v].tiles.some((id) => g.board.tiles[id].resource === "fog"),
  );
  add(
    T("isle.tut.sea.ch4"),
    "fogSea",
    nextFog.map((at) => move(0, { type: "ship", at })),
  );
  g = completeSetup(fresh("desert", lang));
  main();
  stock([{ wood: 10, brick: 10, wool: 5, grain: 2 }, {}, {}]);
  const desertRoad =
    legalRoads(g, 0).find((id) =>
      g.board.edges[id].tiles.some((t) => g.board.tiles[t].resource === "desert"),
    ) ?? legalRoads(g, 0)[0];
  add(T("isle.tut.sea.ch4"), "desert", [move(0, { type: "road", at: desertRoad })]);
  add(T("isle.tut.sea.ch5"), "done");
  return scenes;
}
