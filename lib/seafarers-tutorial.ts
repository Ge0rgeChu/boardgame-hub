import { legalRoads, legalSettlements } from "./game";
import { buildSeaTutorialGuide } from "./seafarers-guide";
import { buildAdvancedSeaGuide } from "./seafarers-advanced-guide";
import { SEA_SCENARIOS, type SeaScenario } from "./seafarers-maps";
import { legalShips } from "./seafarers";
import { guideMove, type GuideMove, type GuideScene } from "./tutorial-guide";
import { translate, type Lang } from "./i18n/core";
import { isle } from "./isle/messages";
import { guideText, tutorialText, type IsleTutorialKey } from "./isle/tutorial";

export type SeaLesson = "basics" | SeaScenario;
type SeaLessonInfo = {
  title: string;
  summary: string;
  highlights: string[];
  winGoal: string;
};

export const SEA_LESSON_IDS: SeaLesson[] = [
  "basics",
  ...(Object.keys(SEA_SCENARIOS) as SeaScenario[]),
];
/** A lesson's title, summary, highlights and goal in the given language. */
export function seaLessonInfo(id: SeaLesson, lang: Lang = "zh"): SeaLessonInfo {
  const T = (field: string) =>
    tutorialText(lang, `isle.tut.lesson.${id}.${field}` as IsleTutorialKey);
  return {
    title: T("title"),
    summary: T("summary"),
    highlights: [T("h1"), T("h2"), T("h3")],
    winGoal: T("goal"),
  };
}
export const SEA_LESSONS = Object.fromEntries(
  SEA_LESSON_IDS.map((id) => [id, seaLessonInfo(id)]),
) as Record<SeaLesson, SeaLessonInfo>;

export const seaLessonSaveKey = (id: SeaLesson) => `isle-sea-lesson-v1:${id}`;

// The old progress number identifies only a course. It is never reused as a new step number.
export function legacySeaLesson(index: number): SeaLesson | null {
  if (!Number.isInteger(index) || index < 0 || index >= 53) return null;
  const ranges: [number, SeaScenario][] = [
    [19, "shores"],
    [22, "islands"],
    [24, "fog"],
    [26, "desert"],
    [31, "tribes"],
    [39, "cloth"],
    [45, "pirates"],
    [49, "wonders"],
    [53, "world"],
  ];
  return ranges.find(([end]) => index < end)?.[1] ?? null;
}

function source(scenes: GuideScene[], title: string) {
  const index = scenes.findIndex((scene) => scene.title === title);
  if (index < 0) throw Error(`Missing Seafarers lesson checkpoint: ${title}`);
  return { index, scene: structuredClone(scenes[index]) };
}

function desertPractice(base: GuideScene, lang: Lang): GuideScene[] {
  const T = (key: IsleTutorialKey) => tutorialText(lang, key);
  let game = structuredClone(base.game);
  const home = game.sea!.homes[0];
  const starts = game.board.vertices.filter(
    (v) => game.buildings[v.id]?.owner === 0 || v.edges.some((id) => game.roads[id] === 0),
  );
  const queue = starts.map((v) => ({ vertex: v.id, path: [] as number[], crossed: false }));
  const seen = new Set(queue.map((item) => `${item.vertex}:${item.crossed}`));
  let chosen: { vertex: number; path: number[] } | undefined;
  while (queue.length) {
    const item = queue.shift()!;
    const vertex = game.board.vertices[item.vertex];
    if (
      item.path.length &&
      item.crossed &&
      !game.buildings[vertex.id] &&
      vertex.neighbors.every((id) => !game.buildings[id]) &&
      vertex.tiles.some((id) => {
        const region = game.board.tiles[id].region;
        return region !== undefined && !home.includes(region);
      })
    ) {
      chosen = item;
      break;
    }
    if (game.buildings[vertex.id] && game.buildings[vertex.id].owner !== 0) continue;
    for (const id of vertex.edges) {
      const edge = game.board.edges[id];
      if (
        game.roads[id] !== undefined ||
        game.sea!.ships[id] !== undefined ||
        !edge.tiles.some((tile) => !["sea", "fog"].includes(game.board.tiles[tile].resource))
      )
        continue;
      const next = edge.a === vertex.id ? edge.b : edge.a;
      const crossed =
        item.crossed || edge.tiles.some((tile) => game.board.tiles[tile].resource === "desert");
      const key = `${next}:${crossed}`;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ vertex: next, path: [...item.path, id], crossed });
    }
  }
  if (!chosen) throw Error("No legal guided road across the desert");
  for (const at of chosen.path.slice(0, -1)) {
    if (!legalRoads(game, 0).includes(at)) throw Error("Invalid prepared desert road");
    game = guideMove(game, { actor: 0, action: { type: "road", at } });
  }
  game.events = [];
  const road: GuideMove = { actor: 0, action: { type: "road", at: chosen.path.at(-1)! } };
  const landing = guideMove(game, road);
  if (!legalSettlements(landing, 0).includes(chosen.vertex))
    throw Error("Missing desert settlement");
  return [
    {
      ...structuredClone(base),
      chapter: T("isle.tut.lesson.desert.ch"),
      ...guideText(lang, "isle.tut.lesson.desert.road"),
      game,
      moves: [road],
    },
    {
      ...structuredClone(base),
      chapter: T("isle.tut.lesson.desert.ch"),
      ...guideText(lang, "isle.tut.lesson.desert.settle"),
      game: landing,
      moves: [{ actor: 0, action: { type: "settlement", at: chosen.vertex } }],
      preparation: undefined,
    },
  ];
}

function preparePiratePractice(pirate: GuideScene, steal: GuideScene, lang: Lang) {
  let game = structuredClone(pirate.game);
  const clearWater = (id: number) => {
    const tile = game.board.tiles[id];
    return (
      tile.resource === "sea" &&
      id !== game.sea!.pirate &&
      game.board.ports.every((port) => {
        const edge = game.board.edges[port.edge];
        if (edge.tiles.includes(id)) return false;
        const a = game.board.vertices[edge.a],
          b = game.board.vertices[edge.b];
        const mx = (a.x + b.x) / 2,
          my = (a.y + b.y) / 2,
          length = Math.hypot(mx, my);
        const x = port.x ?? mx + (mx / (length || 1)) * 80;
        const y = port.y ?? my + (my / (length || 1)) * 80;
        return Math.abs(tile.x - x) > 70 || Math.abs(tile.y - y) > 80;
      })
    );
  };
  let target = game.board.tiles.find(
    (tile) =>
      clearWater(tile.id) &&
      game.board.edges.some(
        (edge) => edge.tiles.includes(tile.id) && game.sea!.ships[edge.id] === 1,
      ),
  );
  if (!target) {
    const previous = {
      current: game.current,
      phase: game.phase,
      rolled: game.rolled,
      resumePhase: game.resumePhase,
    };
    game.current = 1;
    game.phase = "main";
    game.rolled = true;
    for (const resource of ["wood", "wool"] as const) {
      if (game.bank[resource] < 1) throw Error("Missing resource for prepared tutorial ship");
      game.bank[resource]--;
      game.players[1].hand[resource]++;
    }
    const extension = legalShips(game, 1)
      .flatMap((at) => game.board.edges[at].tiles.filter(clearWater).map((tile) => ({ at, tile })))
      .at(0);
    if (!extension) throw Error("No unobstructed tutorial pirate destination");
    game = guideMove(game, { actor: 1, action: { type: "ship", at: extension.at } });
    Object.assign(game, previous);
    target = game.board.tiles[extension.tile];
  }
  game.events = [];
  pirate.game = game;
  pirate.moves = [{ actor: 0, action: { type: "pirate", at: target.id } }];
  pirate.preparation = tutorialText(lang, "isle.tut.lesson.b.piratePrep");
  steal.game = guideMove(game, pirate.moves[0]);
  steal.preparation = undefined;
  if (!steal.game.victims.includes(1)) throw Error("Missing tutorial ship owner to steal from");
}

export function buildSeaLesson(id: SeaLesson, lang: Lang = "zh"): GuideScene[] {
  const T = (key: IsleTutorialKey, params?: Record<string, string | number>) =>
    tutorialText(lang, key, params);
  const initial = ["basics", "shores", "islands", "fog", "desert"].includes(id);
  const original = initial ? buildSeaTutorialGuide(lang) : buildAdvancedSeaGuide(lang);
  // Lessons pick their scenes from the full guides by the scene's title.
  const titleOf = (scene: string) => T(`isle.tut.sea.${scene}.title` as IsleTutorialKey);
  const chosen: GuideScene[] = [];
  let previous = -2;
  function take(title: string, chapter: string, body?: string) {
    const selected = source(original, title);
    const scene = selected.scene;
    scene.chapter = chapter;
    if (body) scene.body = body;
    scene.tip = T("isle.tut.lesson.tip");
    scene.result = T("isle.tut.lesson.result");
    if (selected.index !== previous + 1 && !scene.preparation)
      scene.preparation = T("isle.tut.lesson.prepared");
    previous = selected.index;
    chosen.push(scene);
  }
  if (id === "basics") {
    take(titleOf("paidShip"), T("isle.tut.lesson.b.ch1"), T("isle.tut.lesson.b.ship"));
    take(titleOf("moveShip"), T("isle.tut.lesson.b.ch2"), T("isle.tut.lesson.b.move"));
    take(titleOf("friendGold"), T("isle.tut.lesson.b.ch3"), T("isle.tut.lesson.b.goldFriend"));
    take(titleOf("goldChoice"), T("isle.tut.lesson.b.ch3"), T("isle.tut.lesson.b.goldChoice"));
    take(titleOf("pirate"), T("isle.tut.lesson.b.ch4"), T("isle.tut.lesson.b.pirate"));
    take(titleOf("steal"), T("isle.tut.lesson.b.ch4"), T("isle.tut.lesson.b.steal"));
    preparePiratePractice(chosen.at(-2)!, chosen.at(-1)!, lang);
    take(titleOf("roadCard"), T("isle.tut.lesson.b.ch5"), T("isle.tut.lesson.b.roadCard"));
    take(titleOf("roadShip"), T("isle.tut.lesson.b.ch5"), T("isle.tut.lesson.b.roadShip"));
  } else if (id === "shores") {
    take(titleOf("goldRoute"), T("isle.tut.lesson.shores.ch"), T("isle.tut.lesson.shores.route"));
    const approach = chosen[0];
    for (const move of approach.moves.slice(0, -1)) approach.game = guideMove(approach.game, move);
    approach.moves = approach.moves.slice(-1);
    approach.game.events = [];
    approach.preparation = T("isle.tut.lesson.shores.prep");
    take(titleOf("landing"), T("isle.tut.lesson.shores.ch"), T("isle.tut.lesson.shores.landing"));
  } else if (id === "islands") {
    take(titleOf("leaveHome"), T("isle.tut.lesson.islands.ch"), T("isle.tut.lesson.islands.leave"));
    take(
      titleOf("islandBonus"),
      T("isle.tut.lesson.islands.ch"),
      T("isle.tut.lesson.islands.bonus"),
    );
  } else if (id === "fog") {
    take(titleOf("fogLand"), T("isle.tut.lesson.fog.ch"), T("isle.tut.lesson.fog.land"));
    take(titleOf("fogSea"), T("isle.tut.lesson.fog.ch"), T("isle.tut.lesson.fog.sea"));
  } else if (id === "desert") {
    chosen.push(...desertPractice(source(original, titleOf("desert")).scene, lang));
  } else {
    for (const scene of original.filter((scene) => scene.game.sea!.scenario === id)) {
      if (!scene.moves.length) continue;
      take(
        scene.title,
        T("isle.tut.lesson.scenarioChapter", {
          name: translate(isle, lang, `isle.scenario.${id}`),
        }),
      );
    }
  }
  if (!chosen.length) throw Error(`Empty Seafarers lesson: ${id}`);
  const info = seaLessonInfo(id, lang);
  const list = info.highlights.join(T("isle.tut.lesson.listSep"));
  const first = chosen[0];
  const last = chosen.at(-1)!;
  let finished = structuredClone(last.game);
  for (const move of last.moves) finished = guideMove(finished, move);
  const exceptions =
    id === "cloth" || id === "pirates" || id === "wonders" ? T(`isle.tut.lesson.except.${id}`) : "";
  const intro: GuideScene = {
    chapter: T("isle.tut.lesson.introChapter"),
    title: T("isle.tut.lesson.introTitle", { title: info.title }),
    // Chinese runs the sentences together; English separates them with spaces.
    body: [info.summary, exceptions, T("isle.tut.lesson.introRest")]
      .filter(Boolean)
      .join(lang === "zh" ? "" : " "),
    task: info.winGoal,
    tip: T("isle.tut.lesson.introTip", { list }),
    mode: "welcome",
    game: structuredClone(first.game),
    moves: [],
    result: T("isle.tut.lesson.introResult"),
  };
  const outro: GuideScene = {
    chapter: T("isle.tut.lesson.outroChapter", {
      n: String(new Set(chosen.map((scene) => scene.chapter)).size + 1).padStart(2, "0"),
    }),
    title: T(id === "basics" ? "isle.tut.lesson.outroBasics" : "isle.tut.lesson.outroScenario", {
      title: info.title,
    }),
    body: T("isle.tut.lesson.outroBody", { list }),
    task: info.winGoal,
    tip: T(id === "basics" ? "isle.tut.lesson.outroTipBasics" : "isle.tut.lesson.outroTip"),
    mode: "finish",
    game: finished,
    moves: [],
    result: T("isle.tut.lesson.outroResult"),
  };
  return [intro, ...chosen, outro];
}
