import { legalRoads, legalSettlements } from "./game";
import { buildSeaTutorialGuide } from "./seafarers-guide";
import { buildAdvancedSeaGuide } from "./seafarers-advanced-guide";
import { SEA_SCENARIOS, type SeaScenario } from "./seafarers-maps";
import { legalShips } from "./seafarers";
import { guideMove, type GuideMove, type GuideScene } from "./tutorial-guide";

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
export const SEA_LESSONS: Record<SeaLesson, SeaLessonInfo> = {
  basics: {
    title: "出海小练习",
    summary: "已经会基础卡坦，只补上船、金矿和海盗的操作。",
    highlights: ["船怎么建、怎么移动", "金矿自选资源与海盗", "修路卡也能造船"],
    winGoal: "学会出海新增的操作即可，不用打完整局",
  },
  shores: {
    title: "新海岸",
    summary: "从主岛出海，在新岛建第一座村庄。",
    highlights: ["开局都在主岛", "自己首次登上每座新岛，额外得2分", "目标14分"],
    winGoal: "自己的行动中达到14分",
  },
  islands: {
    title: "群岛",
    summary: "认清自己的家园岛，再向别的岛发展。",
    highlights: ["开局所在的岛是自己的家园", "首次在其他岛建村，额外得2分", "目标13分"],
    winGoal: "自己的行动中达到13分",
  },
  fog: {
    title: "迷雾群岛",
    summary: "沿未知海域探索，边航行边发现地图。",
    highlights: ["路线延伸时揭开迷雾", "发现陆地领1张资源，不是胜利点", "目标12分，没有登岛加分"],
    winGoal: "自己的行动中达到12分",
  },
  desert: {
    title: "穿越沙漠",
    summary: "把沙漠另一侧看成一个可以开发的新区域。",
    highlights: ["道路能穿过沙漠", "首次在新区域建村，额外得2分", "也能出海绕行，目标14分"],
    winGoal: "自己的行动中达到14分",
  },
  tribes: {
    title: "遗忘的部族",
    summary: "把船接到礼物所在的边，领取一次奖励。",
    highlights: [
      "外围部族领地不能建村",
      "礼物有分数、发展卡和港口三种",
      "港口能搬回自己的海岸，目标13分",
    ],
    winGoal: "自己的行动中达到13分",
  },
  cloth: {
    title: "卡坦布匹",
    summary: "用船接通村落，让布匹成为新的得分来源。",
    highlights: [
      "开局放三组建筑，第三座才给资源",
      "接通村落领布，每2匹布得1分",
      "14分获胜，或五个村落售罄后结算",
    ],
    winGoal: "达到14分；或五个村落售罄，在行动结束时比较总分和布匹",
  },
  pirates: {
    title: "海盗群岛",
    summary: "把船升级为战船，沿航线夺回自己的要塞。",
    highlights: ["骑士改为升级战船", "舰队战力看两颗骰子的较小值", "达到10分，并夺回自己的要塞"],
    winGoal: "自己的行动中达到10分，并已夺回自己的要塞",
  },
  wonders: {
    title: "卡坦奇迹",
    summary: "选择一座奇迹，把资源投入它的四级建设。",
    highlights: [
      "满足条件后独占一座奇迹",
      "有资源就能在同一次行动连续升级",
      "四级完成，或10分且奇迹进度严格领先",
    ],
    winGoal: "完成奇迹四级；或达到10分且奇迹进度严格领先所有人",
  },
  world: {
    title: "新世界",
    summary: "先为随机地图放好港口，再照基础规则开局。",
    highlights: ["海陆和数字每局重新生成", "开局前轮流放港口", "首次在新岛建村额外得1分，目标12分"],
    winGoal: "自己的行动中达到12分",
  },
};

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

function desertPractice(base: GuideScene): GuideScene[] {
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
      chapter: "01 穿过沙漠",
      title: "把路接到沙漠另一侧",
      body: "基础版的道路照常使用。沙漠不生产资源，但道路能穿过它，接到另一侧的新区域。",
      task: "沿红圈修好最后一段道路。",
      game,
      moves: [road],
      preparation: "前半段道路已按规则铺好，资源已准备好；这里只练最后一段和建村。",
    },
    {
      ...structuredClone(base),
      chapter: "01 穿过沙漠",
      title: "在新区域建村，领取额外2分",
      body: "村庄本身照常得1分。第一次在这个新区域建村，再额外得2分；同一区域不会重复领取。",
      task: "在红圈交点建村，看看分数和场景奖励。",
      game: landing,
      moves: [{ actor: 0, action: { type: "settlement", at: chosen.vertex } }],
      preparation: undefined,
    },
  ];
}

function preparePiratePractice(pirate: GuideScene, steal: GuideScene) {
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
  pirate.preparation =
    "海风已按规则把一艘船接到开阔海域，建船资源由银行提供；弃牌已处理完，现在练习移动海盗。";
  steal.game = guideMove(game, pirate.moves[0]);
  steal.preparation = undefined;
  if (!steal.game.victims.includes(1)) throw Error("Missing tutorial ship owner to steal from");
}

export function buildSeaLesson(id: SeaLesson): GuideScene[] {
  const initial = ["basics", "shores", "islands", "fog", "desert"].includes(id);
  const original = initial ? buildSeaTutorialGuide() : buildAdvancedSeaGuide();
  const chosen: GuideScene[] = [];
  let previous = -2;
  function take(title: string, chapter: string, body?: string) {
    const selected = source(original, title);
    const scene = selected.scene;
    scene.chapter = chapter;
    if (body) scene.body = body;
    scene.tip =
      "已会的生产、交易和建造照常使用。本节的局面与骰点预先安排，正式对局仍由你自由决定。";
    scene.result = "这一步完成了，继续本场景的下一步。";
    if (selected.index !== previous + 1 && !scene.preparation)
      scene.preparation = "已准备到这一节的练习局面，只练眼前的新操作。";
    previous = selected.index;
    chosen.push(scene);
  }
  if (id === "basics") {
    take("付费延长航线", "01 造船", "船花1木材和1羊毛。船与道路换接时，中间要有自己的村庄或城市。");
    take(
      "免费调整一艘旧船",
      "02 移船",
      "每次行动可免费移动一艘旧船，只能选开放航线末端；刚造的船和封闭航线上的船不能移。",
    );
    take(
      "朋友掷中金矿，你也能领取",
      "03 金矿",
      "金矿不产金色资源，而是让你自选普通资源。村庄领1张，城市领2张；别人掷中也能领。",
    );
    take(
      "亲自选择金矿资源",
      "03 金矿",
      "这座城市可以领2张，可选同种，也可各选一种。只能从银行现有资源中选择。",
    );
    take(
      "这次选择海盗",
      "04 海盗",
      "7点仍先处理弃牌；需要移动强盗时，也能选择海盗。海盗封锁相邻船只，并从相邻船主处偷牌。",
    );
    take(
      "从船主处随机拿一张",
      "04 海盗",
      "海风在这片海域边上有船，所以能被选中；只有沿海村庄，没有相邻船，不算海盗的目标。",
    );
    preparePiratePractice(chosen.at(-2)!, chosen.at(-1)!);
    take(
      "修路卡也可以造船",
      "05 修路卡",
      "修路卡仍免费放两个棋子，现在可以选择道路、船，或各一个。",
    );
    take(
      "免费道路与免费船各一个",
      "05 修路卡",
      "先放一道路，再放一艘船。两次放置之间不能插入普通建造，船与路的连接仍要经过自己的建筑。",
    );
  } else if (id === "shores") {
    take(
      "向金矿岛延伸航线",
      "01 登上新岛",
      "开局都在主岛。现在只差最后一段船，就能把航线接到新岛岸边。",
    );
    const approach = chosen[0];
    for (const move of approach.moves.slice(0, -1)) approach.game = guideMove(approach.game, move);
    approach.moves = approach.moves.slice(-1);
    approach.game.events = [];
    approach.preparation = "前面的航线已按规则建好，资源已备好；这里只练最后一艘船和新岛建村。";
    take(
      "首次登岛：村庄加额外奖励",
      "01 登上新岛",
      "村庄照常得1分，自己首次在这座新岛建村再加2分。每个人都能领取自己的首次奖励。",
    );
  } else if (id === "islands") {
    take(
      "离开家园，开发另一座岛",
      "01 离开家园",
      "自己开局村庄所在的岛是家园。只要不是自己的家园，就算别人已在那里定居，也可以获得新岛奖励。",
    );
    take(
      "确认群岛奖励",
      "01 离开家园",
      "这座村庄照常得1分，再拿首次定居的2分。同一个岛只给自己一次额外奖励。",
    );
  } else if (id === "fog") {
    take(
      "迷雾：不知道下一块是什么",
      "01 揭开迷雾",
      "船到达未知区域时揭开地形。这次发现砖块地，立即领1张砖块；发现普通陆地给资源，不加分。",
    );
    take(
      "也可能发现海域",
      "01 揭开迷雾",
      "这次发现海域，没有数字，也不领资源。本场景没有登岛加分，按12分目标发展即可。",
    );
  } else if (id === "desert") {
    chosen.push(...desertPractice(source(original, "穿越沙漠：陆路与海路都能拓展").scene));
  } else {
    for (const scene of original.filter((scene) => scene.game.sea!.scenario === id)) {
      if (!scene.moves.length) continue;
      take(scene.title, `01 ${SEA_SCENARIOS[id].name}`);
    }
  }
  if (!chosen.length) throw Error(`Empty Seafarers lesson: ${id}`);
  const info = SEA_LESSONS[id];
  const first = chosen[0];
  const last = chosen.at(-1)!;
  let finished = structuredClone(last.game);
  for (const move of last.moves) finished = guideMove(finished, move);
  const exceptions =
    id === "cloth"
      ? "本场不评最长航线。"
      : id === "pirates"
        ? "本场没有强盗，也不评最长航线或最大骑士军队；骑士改为升级战船。"
        : id === "wonders"
          ? "本场不使用海盗。"
          : "";
  const intro: GuideScene = {
    chapter: "00 本节只学这些",
    title: `${info.title}：先看这一局有什么不同`,
    body: `${info.summary}${exceptions}其他基础卡坦规则照常使用，不需要先学完别的场景。`,
    task: info.winGoal,
    tip: info.highlights.join("；") + "。",
    mode: "welcome",
    game: structuredClone(first.game),
    moves: [],
    result: "准备好了，就开始这一小节。",
  };
  const outro: GuideScene = {
    chapter: `${String(new Set(chosen.map((scene) => scene.chapter)).size + 1).padStart(2, "0")} 本节完成`,
    title: `${info.title}${id === "basics" ? "完成" : "练习完成"}`,
    body: `记住这一局的区别就够了：${info.highlights.join("；")}。`,
    task: info.winGoal,
    tip:
      id === "basics"
        ? "这些是常用航海操作。卡坦布匹、海盗群岛和卡坦奇迹的特别规定，请看各自场景的小教程。"
        : "每局只选一个场景，刚学的特别规则只用于这一局；其他场景可以以后再看。",
    mode: "finish",
    game: finished,
    moves: [],
    result: "本节已完成。",
  };
  return [intro, ...chosen, outro];
}
