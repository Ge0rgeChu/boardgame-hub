import { RESOURCES, blankHand, seeded, type Hand } from "./board";
import {
  applyAction,
  createGame,
  createPlayer,
  legalRoads,
  legalSettlements,
  tradeRate,
  type Game,
  type DevKind,
} from "./game";
import { guideMove, type GuideMove, type GuideScene } from "./tutorial-guide";
import type { Lang } from "./i18n/core";
import { guideText, practiceName, tutorialText } from "./isle/tutorial";

// This course assumes the base game is familiar. Presets are disclosed in each lesson.
export function buildPairedTutorialGuide(lang: Lang = "zh"): GuideScene[] {
  const T = (key: Parameters<typeof tutorialText>[1]) => tutorialText(lang, key);
  const random = seeded(5606),
    names = [0, 1, 2, 3, 4, 5].map((seat) => practiceName(lang, seat));
  let g = createGame("EXPAND56", createPlayer("paired-0", names[0]), 6, random);
  g.players = names.map((name, i) => ({ ...createPlayer("paired-" + i, name, i), ready: true }));
  g.host = g.players[0].id;
  g.phase = "setup-settlement";
  g.paired = { primary: 0, stage: 1 };
  while (g.phase.startsWith("setup")) {
    const p = g.current;
    g = applyAction(
      g,
      g.players[p].id,
      g.phase === "setup-settlement"
        ? {
            type: "settlement",
            at: legalSettlements(g, p, true).sort(
              (a, b) => g.board.vertices[b].tiles.length - g.board.vertices[a].tiles.length,
            )[0],
          }
        : { type: "road", at: legalRoads(g, p, g.setupVertex)[0] },
      random,
    );
  }
  const stock = (hands: Partial<Hand>[]) => {
    g.players.forEach((p, i) => (p.hand = { ...blankHand(), ...hands[i] }));
    for (const r of RESOURCES) g.bank[r] = 24 - g.players.reduce((n, p) => n + p.hand[r], 0);
  };
  const stage = (primary: number, part: 1 | 2, turn: number) => {
    g.paired = { primary, stage: part };
    g.current = part === 1 ? primary : (primary + 3) % g.players.length;
    g.turn = turn;
    g.phase = "main";
    g.rolled = true;
    g.devPlayed = false;
    g.dice = [];
    g.events = [];
    g.offers = [];
  };
  const top = (kind: DevKind) => {
    const i = g.deck.indexOf(kind);
    [g.deck[i], g.deck[g.deck.length - 1]] = [g.deck.at(-1)!, g.deck[i]];
  };
  const move = (
    actor: number,
    action: GuideMove["action"],
    dice?: [number, number],
  ): GuideMove => ({ actor, action, dice });
  const scenes: GuideScene[] = [];
  // The opening scene has no result line.
  const add = (
    id: string,
    scene: Pick<GuideScene, "chapter" | "mode" | "moves">,
    params?: Record<string, number>,
  ) => {
    const text = guideText(lang, `isle.tut.paired.${id}`, params);
    scenes.push({
      ...text,
      tip: text.tip!,
      result: text.result ?? "",
      ...scene,
      game: structuredClone(g),
    });
    for (const m of scene.moves) g = guideMove(g, m);
  };
  stage(0, 1, 1);
  stock([{ wood: 1 }, {}, {}, { wood: 6, brick: 1 }, {}, {}]);
  add("intro", {
    chapter: T("isle.tut.paired.ch1"),
    mode: "welcome",
    moves: [],
  });
  add("handoff", {
    chapter: T("isle.tut.paired.ch1"),
    mode: "npc",
    moves: [move(0, { type: "end" })],
  });
  add("friendExtra", {
    chapter: T("isle.tut.paired.ch1"),
    mode: "npc",
    moves: [
      move(3, { type: "bank", give: { wood: tradeRate(g, 3, "wood") }, want: { ore: 1 } }),
      move(3, { type: "road", at: legalRoads(g, 3)[0] }),
      move(3, { type: "end" }),
    ],
  });
  stage(3, 1, 7);
  stock([{ wood: 4, wool: 1, grain: 1, ore: 1 }, {}, {}, {}, {}, {}]);
  add("yourExtra", {
    chapter: T("isle.tut.paired.ch2"),
    mode: "npc",
    moves: [move(3, { type: "end" })],
  });
  const rate = tradeRate(g, 0, "wood");
  add(
    "maritime",
    {
      chapter: T("isle.tut.paired.ch2"),
      mode: "bank",
      moves: [move(0, { type: "bank", give: { wood: rate }, want: { ore: 1 } })],
    },
    { rate },
  );
  top("knight");
  add("buyDev", {
    chapter: T("isle.tut.paired.ch2"),
    mode: "buy",
    moves: [move(0, { type: "development" })],
  });
  add("whoNext", {
    chapter: T("isle.tut.paired.ch2"),
    mode: "npc",
    moves: [
      move(0, { type: "end" }),
      move(4, { type: "roll" }, [1, 1]),
      move(4, { type: "end" }),
      move(1, { type: "end" }),
      move(5, { type: "roll" }, [1, 1]),
      move(5, { type: "end" }),
      move(2, { type: "end" }),
    ],
  });
  add("playKnight", {
    chapter: T("isle.tut.paired.ch3"),
    mode: "knight",
    moves: [move(0, { type: "play-dev", cardId: "guide-old-knight" })],
  });
  const target = g.board.tiles.find(
    (t) =>
      t.id !== g.robber && t.vertices.every((v) => !g.buildings[v] || g.buildings[v].owner === 0),
  )!;
  add("robber", {
    chapter: T("isle.tut.paired.ch3"),
    mode: "robber",
    moves: [move(0, { type: "robber", at: target.id })],
  });
  stage(3, 2, 20);
  stock([{ wool: 1, grain: 1, ore: 1 }, {}, {}, {}, {}, {}]);
  const own = Object.keys(g.buildings)
    .map(Number)
    .filter((v) => g.buildings[v].owner === 0);
  own.forEach((v) => (g.buildings[v].level = 2));
  for (let i = 0; i < 3; i++) {
    const v = legalSettlements(g, 0, true)[0];
    g.buildings[v] = { owner: 0, level: i < 2 ? 2 : 1 };
  }
  top("vp");
  add("win", {
    chapter: T("isle.tut.paired.ch3"),
    mode: "buy",
    moves: [move(0, { type: "development" })],
  });
  add("done", {
    chapter: T("isle.tut.paired.ch3"),
    mode: "finish",
    moves: [],
  });
  return scenes;
}
