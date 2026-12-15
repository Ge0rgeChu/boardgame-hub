import { DEMO_BOARD, RESOURCES, blankHand, seeded, type Hand, type Resource } from "./board";
import { messageError, type Lang, type Params } from "./i18n/core";
import { guideText, isleTutorial, practiceName, tutorialText } from "./isle/tutorial";
import {
  applyAction,
  createGame,
  createPlayer,
  legalSettlements,
  legalRoads,
  roadLength,
  updateAwards,
  totalPoints,
  type Game,
  type Action,
} from "./game";

export type GuideMove = { actor: number; action: Action; dice?: [number, number] };
export type GuideMode =
  | "welcome"
  | "settlement"
  | "road"
  | "city"
  | "roll"
  | "npc"
  | "accept"
  | "counter"
  | "bank"
  | "buy"
  | "knight"
  | "robber"
  | "discard"
  | "finish";
export type GuideScene = {
  chapter: string;
  title: string;
  body: string;
  task: string;
  tip: string;
  mode: GuideMode;
  game: Game;
  moves: GuideMove[];
  preparation?: string;
  result: string;
};
export function guideMove(g: Game, move: GuideMove) {
  let i = 0;
  const dice = move.dice ?? [3, 4];
  let action = move.action;
  if (action.type === "accept" && action.offerId === "guide-counter")
    action = { ...action, offerId: g.offers.find((o) => o.from === 0)!.id };
  if (action.type === "play-dev" && action.cardId === "guide-old-knight")
    action = {
      ...action,
      cardId: g.players[move.actor].dev.find((c) => c.kind === "knight" && c.bought < g.turn)!.id,
    };
  return applyAction(g, g.players[move.actor].id, action, () => (dice[i++ % 2] - 0.5) / 6);
}
// Keep every real control available to inspect, but only the lesson's action can alter its scenario.
export function applyGuideAction(g: Game, expected: GuideMove | undefined, action: Action): Game {
  const target = expected?.action;
  const sameHand = (a: Partial<Hand> | undefined, b: Partial<Hand> | undefined) =>
    RESOURCES.every((r) => (a?.[r] ?? 0) === (b?.[r] ?? 0));
  let matches = !!expected && expected.actor === 0 && target?.type === action.type;
  if (matches && target) {
    if (target.wonderId !== undefined) matches = action.wonderId === target.wonderId;
    if (target.at !== undefined) matches = action.at === target.at;
    if (target.from !== undefined) matches = matches && action.from === target.from;
    if (target.victim !== undefined) matches = action.victim === target.victim;
    if (target.type === "bank" || target.type === "offer")
      matches =
        sameHand(action.give, target.give) &&
        sameHand(action.want, target.want) &&
        (g.current !== 0 || (action.to ?? null) === (target.to ?? null));
    if (target.type === "accept") matches = action.offerId === target.offerId;
    if (target.type === "play-dev")
      matches = g.players[0].dev.some(
        (c) =>
          c.id === action.cardId &&
          c.kind === (g.players[0].dev.find((x) => x.id === target.cardId)?.kind ?? "knight") &&
          c.bought < g.turn,
      );
  }
  if (!matches) throw messageError(isleTutorial, "isle.tut.err.target");
  // Discard choices remain free; the real engine checks the count and available cards.
  return guideMove(g, { ...expected!, action });
}
function pair(total: number): [number, number] {
  const first = Math.min(6, total - 1);
  return [first, total - first];
}
function stock(g: Game, hands: Partial<Hand>[]) {
  g.players.forEach((p, i) => {
    p.hand = { ...blankHand(), ...hands[i] };
  });
  for (const r of RESOURCES) {
    g.bank[r] = 19 - g.players.reduce((n, p) => n + p.hand[r], 0);
    if (g.bank[r] < 0) throw Error("Invalid tutorial bank");
  }
}
const scoreVertex = (g: Game, v: number) =>
  g.board.vertices[v].tiles.reduce(
    (n, i) =>
      n + (g.board.tiles[i].resource === "desert" ? 0 : 7 - Math.abs(7 - g.board.tiles[i].number)),
    0,
  );
const bestVertex = (g: Game) =>
  legalSettlements(g, g.current, true).sort((a, b) => scoreVertex(g, b) - scoreVertex(g, a))[0];
const step = (actor: number, action: Action, dice?: [number, number]): GuideMove => ({
  actor,
  action,
  dice,
});

export function buildTutorialGuide(lang: Lang = "zh"): GuideScene[] {
  const T = (key: Parameters<typeof tutorialText>[1]) => tutorialText(lang, key);
  let g = createGame("TUTORIAL", createPlayer("guide-you", practiceName(lang, 0)), 3, seeded(2309));
  g.board = structuredClone(DEMO_BOARD);
  g.robber = g.board.tiles.find((t) => t.resource === "desert")!.id;
  g.players.push(
    createPlayer("guide-harbor", practiceName(lang, 1), 1),
    createPlayer("guide-forest", practiceName(lang, 2), 2),
  );
  g.phase = "setup-settlement";
  g.current = 0;
  const scenes: GuideScene[] = [];
  function add(id: string, scene: Pick<GuideScene, "chapter" | "mode" | "moves">, params?: Params) {
    const text = guideText(lang, `isle.tut.base.${id}`, params);
    scenes.push({
      ...text,
      tip: text.tip!,
      result: text.result!,
      ...scene,
      game: structuredClone(g),
    });
    for (const move of scene.moves) g = guideMove(g, move);
  }
  const port = g.board.ports.find((p) => p.resource === "wood")!,
    portEdge = g.board.edges[port.edge],
    first = portEdge.a,
    sharedTile = g.board.tiles[portEdge.tiles[0]],
    offset = sharedTile.vertices.indexOf(first),
    firstVertices = [
      first,
      sharedTile.vertices[(offset + 2) % 6],
      sharedTile.vertices[(offset + 4) % 6],
    ];
  const production = pair(sharedTile.number);
  add("welcome", {
    chapter: T("isle.tut.base.ch1"),
    mode: "welcome",
    moves: [],
  });
  add("firstSettlement", {
    chapter: T("isle.tut.base.ch1"),
    mode: "settlement",
    moves: [step(0, { type: "settlement", at: first })],
  });
  const firstRoad = legalRoads(g, 0, g.setupVertex)[0];
  add("firstRoad", {
    chapter: T("isle.tut.base.ch1"),
    mode: "road",
    moves: [step(0, { type: "road", at: firstRoad })],
  });
  const setupMoves: GuideMove[] = [];
  let planned = structuredClone(g);
  for (const owner of [1, 2, 2, 1]) {
    const vertex = planned.setupStep < 3 ? firstVertices[owner] : bestVertex(planned);
    const village = step(owner, { type: "settlement", at: vertex });
    setupMoves.push(village);
    planned = guideMove(planned, village);
    const road = step(owner, { type: "road", at: legalRoads(planned, owner, vertex)[0] });
    setupMoves.push(road);
    planned = guideMove(planned, road);
  }
  add("setupWatch", {
    chapter: T("isle.tut.base.ch1"),
    mode: "npc",
    moves: setupMoves,
  });
  let second = -1,
    secondRoad = -1,
    expansion = -1,
    settlement = -1;
  search: for (const vertex of legalSettlements(g, 0, true).sort(
    (a, b) => scoreVertex(g, b) - scoreVertex(g, a),
  )) {
    const village = guideMove(g, step(0, { type: "settlement", at: vertex }));
    for (const road of legalRoads(village, 0, vertex)) {
      const ready = guideMove(village, step(0, { type: "road", at: road }));
      for (const next of legalRoads(ready, 0)) {
        const test = { ...ready, roads: { ...ready.roads, [next]: 0 } },
          sites = legalSettlements(test, 0);
        if (sites.length) {
          second = vertex;
          secondRoad = road;
          expansion = next;
          settlement = sites[0];
          break search;
        }
      }
    }
  }
  if (second < 0) throw Error("Tutorial expansion path unavailable");
  add("secondSettlement", {
    chapter: T("isle.tut.base.ch1"),
    mode: "settlement",
    moves: [step(0, { type: "settlement", at: second })],
  });
  add("secondRoad", {
    chapter: T("isle.tut.base.ch1"),
    mode: "road",
    moves: [step(0, { type: "road", at: secondRoad })],
  });
  add(
    "roll",
    {
      chapter: T("isle.tut.base.ch2"),
      mode: "roll",
      moves: [step(0, { type: "roll" }, production)],
    },
    { n: sharedTile.number },
  );
  stock(g, [{ wood: 1, brick: 1 }, { grain: 2 }, { wool: 2 }]);
  add("buyRoad", {
    chapter: T("isle.tut.base.ch2"),
    mode: "road",
    moves: [step(0, { type: "road", at: expansion })],
  });
  stock(g, [{ wood: 1, brick: 1, wool: 1, grain: 1 }, { grain: 2 }, { wool: 2 }]);
  add("buySettlement", {
    chapter: T("isle.tut.base.ch2"),
    mode: "settlement",
    moves: [step(0, { type: "settlement", at: settlement })],
  });
  stock(g, [{ grain: 2, ore: 3 }, { grain: 2 }, { wool: 2 }]);
  add("city", {
    chapter: T("isle.tut.base.ch2"),
    mode: "city",
    moves: [step(0, { type: "city", at: first })],
  });
  add(
    "othersRoll",
    {
      chapter: T("isle.tut.base.ch2"),
      mode: "npc",
      moves: [step(0, { type: "end" }), step(1, { type: "roll" }, production)],
    },
    { n: sharedTile.number },
  );
  stock(g, [{ grain: 1, wood: 2 }, { brick: 2, wool: 1 }, { wool: 2 }]);
  g = guideMove(g, step(1, { type: "offer", give: { wool: 1 }, want: { grain: 1 }, to: 0 }));
  add("acceptOffer", {
    chapter: T("isle.tut.base.ch3"),
    mode: "accept",
    moves: [step(0, { type: "accept", offerId: g.offers[0].id })],
  });
  g = guideMove(g, step(1, { type: "offer", give: { brick: 1 }, want: { wood: 2 }, to: 0 }));
  const counter = step(0, { type: "offer", give: { wood: 1 }, want: { brick: 1 } });
  add("counter", {
    chapter: T("isle.tut.base.ch3"),
    mode: "counter",
    moves: [counter, step(1, { type: "accept", offerId: "guide-counter" })],
  });
  stock(g, [{ wood: 2 }, { brick: 1 }, { wood: 1, brick: 1, wool: 1, grain: 1, ore: 1 }]);
  const forestRoad = legalRoads(g, 2)[0];
  add("pineBuilds", {
    chapter: T("isle.tut.base.ch3"),
    mode: "npc",
    moves: [
      step(1, { type: "end" }),
      step(2, { type: "roll" }, [2, 2]),
      step(2, { type: "road", at: forestRoad }),
      step(2, { type: "development" }),
      step(2, { type: "end" }),
    ],
  });
  add("newTurn", {
    chapter: T("isle.tut.base.ch3"),
    mode: "roll",
    moves: [step(0, { type: "roll" }, [1, 1])],
  });
  stock(g, [{ wood: 2 }, { brick: 1 }, { wool: 2 }]);
  add("harbor", {
    chapter: T("isle.tut.base.ch3"),
    mode: "bank",
    moves: [step(0, { type: "bank", give: { wood: 2 }, want: { ore: 1 } })],
  });
  stock(g, [{ wool: 1, grain: 1, ore: 1 }, { brick: 1 }, { wool: 2 }]);
  const knightIndex = g.deck.indexOf("knight");
  [g.deck[knightIndex], g.deck[g.deck.length - 1]] = [g.deck.at(-1)!, g.deck[knightIndex]];
  add("buyDev", {
    chapter: T("isle.tut.base.ch3"),
    mode: "buy",
    moves: [step(0, { type: "development" })],
  });
  add("waitKnight", {
    chapter: T("isle.tut.base.ch3"),
    mode: "npc",
    moves: [
      step(0, { type: "end" }),
      step(1, { type: "roll" }, [2, 3]),
      step(1, { type: "end" }),
      step(2, { type: "roll" }, [2, 2]),
      step(2, { type: "end" }),
    ],
  });
  add("playKnight", {
    chapter: T("isle.tut.base.ch4"),
    mode: "knight",
    moves: [step(0, { type: "play-dev", cardId: "guide-old-knight" })],
  });
  const knightTarget = g.board.tiles.find(
    (t) =>
      t.id !== g.robber &&
      t.id !== sharedTile.id &&
      t.vertices.some((v) => g.buildings[v]?.owner === 1),
  )!;
  stock(g, [{ wood: 2, brick: 1, grain: 2 }, { grain: 3, ore: 1 }, { wool: 2 }]);
  add("moveRobber", {
    chapter: T("isle.tut.base.ch4"),
    mode: "robber",
    moves: [
      step(0, { type: "robber", at: knightTarget.id }),
      step(0, { type: "steal", victim: 1 }),
    ],
  });
  stock(g, [
    { wood: 4, brick: 2, wool: 1, grain: 1, ore: 1 },
    { wood: 2, brick: 2, wool: 2, grain: 2 },
    { wool: 3, grain: 2, ore: 2 },
  ]);
  add("seven", {
    chapter: T("isle.tut.base.ch4"),
    mode: "roll",
    moves: [step(0, { type: "roll" }, [3, 4])],
  });
  add("discard", {
    chapter: T("isle.tut.base.ch4"),
    mode: "discard",
    moves: [
      step(0, { type: "discard", cards: { wood: 4 } }),
      step(1, { type: "discard", cards: { wood: 2, brick: 2 } }),
    ],
  });
  add("sharedRobber", {
    chapter: T("isle.tut.base.ch4"),
    mode: "robber",
    moves: [step(0, { type: "robber", at: sharedTile.id }), step(0, { type: "steal", victim: 1 })],
  });
  add(
    "blocked",
    {
      chapter: T("isle.tut.base.ch4"),
      mode: "npc",
      moves: [step(0, { type: "end" }), step(1, { type: "roll" }, production)],
    },
    { n: sharedTile.number },
  );
  g.robber = g.board.tiles.find((t) => t.resource === "desert")!.id;
  const scarce = sharedTile.resource as Resource;
  stock(g, [{}, {}, { [scarce]: 18 }]);
  add("bankShort", {
    chapter: T("isle.tut.base.ch4"),
    mode: "npc",
    moves: [step(1, { type: "end" }), step(2, { type: "roll" }, production)],
  });
  // Prepare a legal four-edge route by extending the existing network.
  g.current = 0;
  g.phase = "main";
  g.rolled = true;
  g.turn++;
  g.devPlayed = false;
  stock(g, [{ wood: 10, brick: 10 }, {}, {}]);
  while (roadLength(g, 0) < 4) {
    const next = legalRoads(g, 0).sort(
      (a, b) =>
        roadLength({ ...g, roads: { ...g.roads, [b]: 0 } }, 0) -
        roadLength({ ...g, roads: { ...g.roads, [a]: 0 } }, 0),
    )[0];
    if (next === undefined) throw Error("No tutorial award route");
    g = guideMove(g, step(0, { type: "road", at: next }));
  }
  const fifth = legalRoads(g, 0).find(
    (e) => roadLength({ ...g, roads: { ...g.roads, [e]: 0 } }, 0) >= 5,
  );
  if (fifth === undefined) throw Error("No fifth tutorial road");
  stock(g, [{ wood: 1, brick: 1 }, {}, {}]);
  add("longestRoad", {
    chapter: T("isle.tut.base.ch5"),
    mode: "road",
    moves: [step(0, { type: "road", at: fifth })],
  });
  g.players[0].knights = 2;
  g.players[0].dev = [{ id: "guide-third-knight", kind: "knight", bought: 0 }];
  g.devPlayed = false;
  updateAwards(g);
  add("largestArmy", {
    chapter: T("isle.tut.base.ch5"),
    mode: "knight",
    moves: [step(0, { type: "play-dev", cardId: "guide-third-knight" })],
  });
  stock(g, [{ grain: 1 }, { wool: 2 }, { wood: 2 }]);
  add("finishKnight", {
    chapter: T("isle.tut.base.ch5"),
    mode: "robber",
    moves: [
      step(0, { type: "robber", at: knightTarget.id }),
      step(0, { type: "steal", victim: 1 }),
    ],
  });
  const visible = totalPoints(g, 0);
  if (visible !== 8) throw Error(`Unexpected guide score ${visible}`);
  g.players[0].dev = [{ id: "guide-vp", kind: "vp", bought: 0 }];
  g.deck = ["vp"];
  stock(g, [{ wool: 1, grain: 1, ore: 1 }, {}, {}]);
  add("vpWin", {
    chapter: T("isle.tut.base.ch5"),
    mode: "buy",
    moves: [step(0, { type: "development" })],
  });
  add("done", {
    chapter: T("isle.tut.base.ch5"),
    mode: "finish",
    moves: [],
  });
  return scenes;
}
