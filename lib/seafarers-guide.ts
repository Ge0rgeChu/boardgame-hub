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

const move = (actor: number, action: Action, dice?: [number, number]): GuideMove => ({
  actor,
  action,
  dice,
});
const diceFor = (n: number): [number, number] => [Math.min(6, n - 1), n - Math.min(6, n - 1)];
function fresh(scenario: SeaScenario) {
  const g = createGame("SEAGUIDE", createPlayer("sea-you", "你"), 3, seeded(4401));
  g.players.push(createPlayer("sea-friend-1", "海风", 1), createPlayer("sea-friend-2", "松林", 2));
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
export function buildSeaTutorialGuide(): GuideScene[] {
  let g = fresh("shores");
  const scenes: GuideScene[] = [];
  const add = (
    chapter: string,
    title: string,
    body: string,
    task: string,
    moves: GuideMove[] = [],
    preparation?: string,
  ) => {
    scenes.push({
      chapter,
      title,
      body,
      task,
      moves,
      preparation,
      tip: "教学骰点、牌序与部分局面固定。全部选项保留；本步只执行红圈目标，正式对局可自由选择。",
      result: "这一步完成。点击红圈中的下一步，继续练习。",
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
  add(
    "01 出海",
    "航海家：从沿海村庄启航",
    "这次海风、松林陪你练习基础卡坦之外的规则。第一段在新海岸，后面会切换到群岛、迷雾和沙漠的独立练习。",
    "先看场景条：本场景 14 分获胜，首次在新岛定居额外得 2 分。",
  );
  add(
    "01 出海",
    "在主岛选择沿海村庄",
    "新海岸开局只能在主岛。靠海的村庄让你可以从这里造船；所有合法交点都保留。",
    "点击红圈交点，预览并确认村庄。",
    [move(0, { type: "settlement", at: bestCoast(g) })],
  );
  add(
    "01 出海",
    "开局可以选道路，也可以选船",
    "道路和船两个选项都在。本次免费选择船，让航线直接从自己的村庄出发。",
    "先点击「船」，再点红圈边，确认建造。",
    [move(0, { type: "ship", at: legalShips(g, 0, g.setupVertex)[0] })],
  );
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
  add(
    "01 出海",
    "两位朋友也在规划航线",
    "仍是先正序、再倒序。留意海风和松林的沿海建筑及各自颜色的船；港口的大帆船是兑换标记，不是玩家的船。",
    "观察两位朋友完成开局。",
    setup,
  );
  const v = bestCoast(g);
  plan = guideMove(g, move(0, { type: "settlement", at: v }));
  add(
    "01 出海",
    "完成第二组，领取起始资源",
    "第二座村庄正常领取资源，船不额外提供资源。船和道路不能直接换接，中间要有自己的建筑。",
    "先确认村庄，再选择船并确认。",
    [
      move(0, { type: "settlement", at: v }),
      move(0, { type: "ship", at: legalShips(plan, 0, v)[0] }),
    ],
  );
  main();
  stock([{ wood: 10, wool: 10, brick: 2, grain: 3, ore: 3 }, { wood: 1 }, { wool: 1 }]);
  add(
    "02 航线与登陆",
    "付费延长航线",
    "正式造船花 1 木材＋1 羊毛，和道路的费用不同。刚造的船本次不能移动。",
    "点击建造栏的「船」，点红圈，确认费用。",
    [move(0, { type: "ship", at: legalShips(g, 0)[0] })],
    "快进到你的行动阶段，给足航海练习资源；银行同步扣除。",
  );
  add(
    "02 航线与登陆",
    "朋友掷骰，海上也按正常顺序轮流行动",
    "不是所有人同时造船。你结束后，海风和松林各自掷骰、行动，再轮到你。",
    "结束回合，观察朋友的骰子与资源结算。",
    [
      move(0, { type: "end" }),
      move(1, { type: "roll" }, [1, 1]),
      move(1, { type: "end" }),
      move(2, { type: "roll" }, [1, 1]),
      move(2, { type: "end" }),
      move(0, { type: "roll" }, [1, 1]),
    ],
  );
  const from = movableShips(g, 0, g.turn).find((id) => shipDestinations(g, 0, id, g.turn).length)!;
  const to = shipDestinations(g, 0, from, g.turn)[0];
  add(
    "02 航线与登陆",
    "免费调整一艘旧船",
    "这艘船已跨过一个回合，并位于开放航线末端。每次行动最多移动一艘；不是把整条航线重新摆放。",
    "点击「移动旧船」，依次点红圈旧位置、新位置，再确认。",
    [move(0, { type: "move-ship", from, at: to })],
  );
  const path = routeTo(
    g,
    (v) =>
      !g.buildings[v] &&
      g.board.vertices[v].neighbors.every((n) => !g.buildings[n]) &&
      g.board.vertices[v].tiles.some((t) => g.board.tiles[t].resource === "gold"),
  );
  add(
    "02 航线与登陆",
    "向金矿岛延伸航线",
    "把航线接到金矿岛岸边。每段都正常付费；红圈会随着路线延伸向前移动。",
    "依次造船到达小岛。每次都先选船，再预览确认。",
    path.map((at) => move(0, { type: "ship", at })),
  );
  const landing = legalSettlements(g, 0).find((v) =>
    g.board.vertices[v].tiles.some((t) => g.board.tiles[t].resource === "gold"),
  )!;
  add(
    "02 航线与登陆",
    "首次登岛：村庄加额外奖励",
    "在这个新岛建村庄，正常得 1 分，并额外得 2 分。不是只有全桌第一个登岛的人能拿奖励。",
    "选择「村庄」，在红圈确认登陆。",
    [move(0, { type: "settlement", at: landing })],
  );
  add(
    "02 航线与登陆",
    "航线封闭，金矿城市能选两张",
    "连接两处自己的建筑后，这条航线封闭，不能再拆船。升级金矿旁的村庄，观察之后的双份产出。",
    "选择「城市」，升级刚才的金矿村庄。",
    [move(0, { type: "city", at: landing })],
  );
  g.current = 1;
  g.phase = "roll";
  g.rolled = false;
  g.turn++;
  g.events = [];
  const gold = g.board.vertices[landing].tiles
    .map((id) => g.board.tiles[id])
    .find((t) => t.resource === "gold")!;
  add(
    "03 金矿与海盗",
    "朋友掷中金矿，你也能领取",
    "海风掷中金矿数字。先结算普通资源，再由应领金矿资源的玩家选择；你不用等自己的回合。",
    "观察骰子与产出，接着在弹窗中选择资源。",
    [move(1, { type: "roll" }, diceFor(gold.number))],
    "把回合切到海风的掷骰阶段，骰点固定为金矿数字。",
  );
  add(
    "03 金矿与海盗",
    "亲自选择金矿资源",
    "这座城市应领 2 张。可以同种，也可以各选一种；可选项显示银行库存和你现有的手牌。",
    "自由选择合计 2 张资源，点击领取。",
    [move(0, { type: "gold-choice", cards: { brick: 1, grain: 1 } })],
  );
  main();
  stock([{ wood: 4, wool: 4 }, { grain: 4, ore: 4 }, {}]);
  g.phase = "roll";
  g.rolled = false;
  add(
    "03 金矿与海盗",
    "七点：先弃牌，再决定强盗或海盗",
    "航海家仍遵守超过七张弃一半。你与海风都持有 8 张，要各弃 4 张；先完成弃牌，才能移动棋子。",
    "掷骰，然后在真实弃牌窗口操作。",
    [move(0, { type: "roll" }, [3, 4])],
    "预设你和海风各有 8 张，固定掷出 7。",
  );
  add(
    "03 金矿与海盗",
    "双方弃牌",
    "你可以自行挑选 4 张；海风随后会自动提交他的弃牌。",
    "选满 4 张并确认，再观察海风弃牌。",
    [
      move(0, { type: "discard", cards: { wood: 4 } }),
      move(1, { type: "discard", cards: { ore: 4 } }),
    ],
  );
  const pirate = g.board.tiles.find(
    (t) =>
      t.resource === "sea" &&
      g.board.edges.some((e) => e.tiles.includes(t.id) && g.sea!.ships[e.id] === 1),
  )!;
  add(
    "03 金矿与海盗",
    "这次选择海盗",
    "海盗封锁海域边上的船，并可从邻接船主中偷取。这里只看船，单有沿海村庄并不构成被偷条件。",
    "点击「移动海盗」，再点击红圈海域。",
    [move(0, { type: "pirate", at: pirate.id })],
  );
  add(
    "03 金矿与海盗",
    "从船主处随机拿一张",
    "海风在这片海域边上有船，因此可以被选中。被偷的资源类型只让相关玩家知道。",
    "选择海风，完成偷取。",
    [move(0, { type: "steal", victim: 1 })],
  );
  main();
  stock([{}, {}, {}]);
  g.players[0].dev = [{ id: "sea-road-card", kind: "roads", bought: g.turn - 1 }];
  add(
    "03 金矿与海盗",
    "修路卡也可以造船",
    "这张旧修路卡可以免费放两个棋子，道路和船可以混用。费用栏保留，但本次由卡牌支付。",
    "打开发展卡，选择修路并使用。",
    [move(0, { type: "play-dev", cardId: "sea-road-card" })],
    "给一张旧修路卡；清空手牌，演示免费建造。",
  );
  const road = legalRoads(g, 0)[0];
  plan = guideMove(g, move(0, { type: "road", at: road }));
  add(
    "03 金矿与海盗",
    "免费道路与免费船各一个",
    "同一张卡连续完成两次放置，不能在两次之间插入付费建村庄。路线换接仍需要自己的建筑。",
    "先选择道路并确认，再切换船并确认。",
    [move(0, { type: "road", at: road }), move(0, { type: "ship", at: legalShips(plan, 0)[0] })],
  );
  g = completeSetup(fresh("islands"));
  main();
  stock([{ wood: 10, wool: 10, brick: 1, grain: 1 }, {}, {}]);
  add(
    "04 三种新地图",
    "群岛：哪些岛是你的家园？",
    "开局村庄所在岛属于自己的家园，首次去其他岛定居才有 2 分奖励。朋友的家园可能与你不同。三至四人四座岛，五至六人六座岛。",
    "看你和朋友的出生位置，以及目标 13 分。",
    [],
    "切换为群岛独立练习，开局建筑已放好。",
  );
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
    "04 三种新地图",
    "离开家园，开发另一座岛",
    "新岛不必是无人的岛。只要不是你开局的家园，并且你此前没在这里定居，就有首次奖励。",
    "沿红圈造船，抵达其他岛屿。",
    islandPath.map((at) => move(0, { type: "ship", at })),
  );
  const island = legalSettlements(g, 0).find((v) =>
    g.board.vertices[v].tiles.some(
      (id) =>
        g.board.tiles[id].region !== undefined &&
        !g.sea!.homes[0].includes(g.board.tiles[id].region!),
    ),
  )!;
  add(
    "04 三种新地图",
    "确认群岛奖励",
    "一个岛只给你一次首次定居奖励，再建第二个村庄不会重复给 2 分。",
    "在红圈建立新村庄，观察你的得分。",
    [move(0, { type: "settlement", at: island })],
  );
  g = completeSetup(fresh("fog"));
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
    "04 三种新地图",
    "迷雾：不知道下一块是什么",
    "这张地图有真实的未知区域。探索到陆地会得到 1 张相应资源，金矿可以自选；正式对局使用随机牌堆，本次先展示陆地。",
    "沿红圈造船，观察迷雾揭开和资源变化。",
    fogPath.map((at) => move(0, { type: "ship", at })),
    "切换迷雾练习，教学首张探索牌固定为砖块。",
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
    "04 三种新地图",
    "也可能发现海域",
    "海域没有数字，也不给资源。不要把每次探索都当成收益；迷雾场景不靠登岛额外加分，目标为 12 分。",
    "继续造船，观察这次发现海域。",
    nextFog.map((at) => move(0, { type: "ship", at })),
    "下一张探索牌固定为海域，其余牌序保持。",
  );
  g = completeSetup(fresh("desert"));
  main();
  stock([{ wood: 10, brick: 10, wool: 5, grain: 2 }, {}, {}]);
  const desertRoad =
    legalRoads(g, 0).find((id) =>
      g.board.edges[id].tiles.some((t) => g.board.tiles[t].resource === "desert"),
    ) ?? legalRoads(g, 0)[0];
  add(
    "04 三种新地图",
    "穿越沙漠：陆路与海路都能拓展",
    "沙漠另一侧的区域也算新区域，首次定居给 2 分。道路可以穿过沙漠，船不可以建在两块陆地之间；也可从海上绕行。",
    "先在红圈修一条路，对照船按钮能选择的位置。",
    [move(0, { type: "road", at: desertRoad })],
    "切换穿越沙漠独立练习，放好开局建筑并补足资源。",
  );
  add(
    "05 开桌前",
    "四个场景，分别开局",
    "新海岸 14 分、群岛 13 分、迷雾 12 分、穿越沙漠 14 分。达到目标时须轮到自己；五至六人的主行动与额外行动均可获胜。",
    "完成后创建房间，选择航海家与场景，邀请朋友加入。",
  );
  return scenes;
}
