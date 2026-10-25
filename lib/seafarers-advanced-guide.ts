import { blankHand, RESOURCES, seeded, type Hand } from "./board";
import {
  createGame,
  createPlayer,
  legalSettlements,
  legalRoads,
  type Game,
  type Action,
} from "./game";
import { initSeafarers, legalShips, goldPlayer } from "./seafarers";
import {
  advanced,
  startAdvanced,
  legalPortEdges,
  ownVertices,
  shipPath,
} from "./seafarers-advanced";
import { fortressRoute } from "./seafarers-pirates";
import type { SeaScenario } from "./seafarers-maps";
import { guideMove, type GuideScene, type GuideMove } from "./tutorial-guide";
const move = (actor: number, action: Action, dice?: [number, number]): GuideMove => ({
  actor,
  action,
  dice,
});
function fresh(s: SeaScenario) {
  const g = createGame("SEA-ADV-GUIDE", createPlayer("you", "你"), 3, seeded(934));
  g.players.push(createPlayer("b", "海风", 1), createPlayer("c", "松林", 2));
  initSeafarers(g, s, 3, seeded(97));
  g.phase = "setup-settlement";
  startAdvanced(g);
  return g;
}
function setupMove(g: Game): GuideMove {
  const p = g.current;
  if (g.phase === "setup-port") return move(p, { type: "place-port", at: legalPortEdges(g)[0] });
  if (g.phase === "gold-choice") {
    const who = goldPlayer(g);
    return move(who, { type: "gold-choice", cards: { wood: g.sea!.pendingGold[who] } });
  }
  if (g.phase === "setup-settlement") {
    const vs = legalSettlements(g, p, true).sort(
      (a, b) => g.board.vertices[b].tiles.length - g.board.vertices[a].tiles.length,
    );
    const v =
      vs.find(
        (v) =>
          legalShips({ ...g, buildings: { ...g.buildings, [v]: { owner: p, level: 1 } } }, p, v)
            .length,
      ) ?? vs[0];
    return move(p, { type: "settlement", at: v });
  }
  const ships = legalShips(g, p, g.setupVertex);
  return move(
    p,
    ships.length
      ? { type: "ship", at: ships[0] }
      : { type: "road", at: legalRoads(g, p, g.setupVertex)[0] },
  );
}
function settled(s: SeaScenario) {
  let g = fresh(s);
  while (g.phase.startsWith("setup") || g.phase === "gold-choice") g = guideMove(g, setupMove(g));
  g.phase = "main";
  g.rolled = true;
  g.current = 0;
  g.turn = 10;
  g.events = [];
  return g;
}
function stock(g: Game, cards: Partial<Hand>, p = 0) {
  for (const r of RESOURCES) {
    g.bank[r] += g.players[p].hand[r];
    g.players[p].hand[r] = cards[r] ?? 0;
    g.bank[r] -= g.players[p].hand[r];
  }
}
function pathTo(g: Game, goal: (vertex: number) => boolean, avoid: number[] = []) {
  const starts = g.board.vertices.filter(
    (v) => g.buildings[v.id]?.owner === 0 || v.edges.some((id) => g.sea!.ships[id] === 0),
  );
  const q = starts.map((v) => ({ v: v.id, path: [] as number[] })),
    seen = new Set(starts.map((v) => v.id));
  while (q.length) {
    const { v, path } = q.shift()!;
    if (goal(v)) return path;
    if (g.buildings[v] && g.buildings[v].owner !== 0) continue;
    for (const id of g.board.vertices[v].edges) {
      const e = g.board.edges[id];
      if (
        avoid.includes(id) ||
        g.roads[id] !== undefined ||
        g.sea!.ships[id] !== undefined ||
        e.tiles.includes(g.sea!.pirate) ||
        (e.tiles.length > 1 && !e.tiles.some((t) => g.board.tiles[t].resource === "sea"))
      )
        continue;
      const to = e.a === v ? e.b : e.a;
      if (seen.has(to)) continue;
      seen.add(to);
      q.push({ v: to, path: [...path, id] });
    }
  }
  throw new Error("No advanced teaching route");
}
function tribeApproach(kind: "vp" | "dev" | "port") {
  let g = settled("tribes");
  stock(g, { wood: 15, wool: 15 });
  const rewards = advanced(g)!.rewards!;
  const choices = rewards
    .filter((r) => r.kind === kind)
    .flatMap((r) => {
      try {
        const e = g.board.edges[r.edge],
          path = pathTo(
            g,
            (v) => v === e.a || v === e.b,
            rewards.map((r) => r.edge),
          );
        return [{ r, path }];
      } catch {
        return [];
      }
    })
    .sort((a, b) => a.path.length - b.path.length);
  const { r, path } = choices[0];
  for (const at of path) g = guideMove(g, move(0, { type: "ship", at }));
  g.events = [];
  return { g, edge: r.edge };
}
function fleetReady() {
  let g = settled("pirates");
  g.sea!.pirate = -1;
  stock(g, { wood: 15, wool: 15 });
  let safety = 0;
  while (!fortressRoute(g, 0) && safety++ < 15) {
    const choices = legalShips(g, 0).filter((id) =>
      g.board.edges[id].tiles.every((t) => g.board.tiles[t].region !== 0),
    );
    if (!choices.length) throw new Error("No guided fortress route");
    g = guideMove(g, move(0, { type: "ship", at: choices[0] }));
  }
  g.events = [];
  return g;
}
export function buildAdvancedSeaGuide(): GuideScene[] {
  const scenes: GuideScene[] = [];
  let g = settled("tribes");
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
      game: structuredClone(g),
      mode: moves.length ? "npc" : "welcome",
      tip: "这部分只练习各场景的差异。棋盘、操作和规则引擎与实战相同；教学局面和骰点预先安排。",
      result: "本步完成，点击红圈中的下一步。",
    });
    for (const m of moves) g = guideMove(g, m);
  };
  add(
    "06 部族的礼物",
    "遗忘的部族：奖励在船的落点",
    "外围领地不允许定居。三类标记分别奖励 1 分、暗置发展卡和可迁移港口。接下来练习最后一段航程。",
    "查看地图外侧的奖章、书本和港口标记。",
    [],
    "切换到部族场景，已按规则完成三人开局。",
  );
  let approach = tribeApproach("vp");
  g = approach.g;
  add(
    "06 部族的礼物",
    "驶到奖章所在的边",
    "船必须落在标记的边上，接近这块地形还不够。奖章只能领一次，其他玩家再到这里不会重复得分。",
    "选择船，确认红圈这一段。",
    [move(0, { type: "ship", at: approach.edge })],
    "预先建好通向奖励的合法航线，资源由银行提供；最后一段由你完成。",
  );
  approach = tribeApproach("dev");
  g = approach.g;
  add(
    "06 部族的礼物",
    "取得部族赠送的发展卡",
    "这张卡只有你能看见。领取方式虽不同，行动卡仍要等下次自己的行动才能使用；胜利点立即计分。",
    "造船领取，查看卡面后关闭窗口。",
    [move(0, { type: "ship", at: approach.edge })],
    "换到发展卡奖励附近的独立练习局面。",
  );
  approach = tribeApproach("port");
  g = approach.g;
  add(
    "06 部族的礼物",
    "领取可迁移港口",
    "取得港口后，有合法位置就要立即搬到自己的沿海建筑旁；没有位置才可以暂存。",
    "先造船领取港口。",
    [move(0, { type: "ship", at: approach.edge })],
    "换到港口奖励附近，保留自己的沿海开局建筑。",
  );
  add(
    "06 部族的礼物",
    "亲自把港口搬回海岸",
    "新港口要和已有港口留出至少一条边。放置后兑换比例立即生效，随后回到领取前的行动。",
    "点击红圈海岸边，再确认放置港口。",
    [move(0, { type: "place-port", at: legalPortEdges(g, 0)[0], from: 0 })],
  );
  g = fresh("cloth");
  while (g.setupStep < 6) g = guideMove(g, setupMove(g));
  add(
    "07 布匹贸易",
    "卡坦布匹：要放第三组建筑",
    "这局前两组建筑不领取起始资源。现在按正序放第三组，只从这座村庄领取资源。中央村落不能殖民。",
    "选择第三座村庄的位置，再接船或道路。",
    [],
    "切换到卡坦布匹，模拟朋友已完成前两轮，所有人的资源仍为零。",
  );
  const third = setupMove(g),
    afterThird = guideMove(g, third),
    route = setupMove(afterThird);
  add(
    "07 布匹贸易",
    "从第三座村庄收起始资源",
    "所有合法位置都保留，这次用红圈位置练习。接好路线后，两位朋友会接着放第三组。",
    "确认村庄，然后按红圈连接路线。",
    [third, route],
  );
  const friends: GuideMove[] = [];
  let plan = structuredClone(g);
  while (plan.phase.startsWith("setup")) {
    const m = setupMove(plan);
    friends.push(m);
    plan = guideMove(plan, m);
  }
  add(
    "07 布匹贸易",
    "朋友完成三轮开局",
    "海风和松林也只有第三座村庄会发资源；每人总共三座村庄。",
    "观察两位朋友放置与资源变化。",
    friends,
  );
  g = settled("cloth");
  stock(g, { wood: 15, wool: 15 });
  const options = advanced(g)!
    .villages!.map((v) => ({ v, path: pathTo(g, (id) => id === v.vertex) }))
    .sort((a, b) => a.path.length - b.path.length);
  const village = options[0].v,
    clothPath = options[0].path;
  for (const at of clothPath.slice(0, -1)) g = guideMove(g, move(0, { type: "ship", at }));
  g.events = [];
  add(
    "07 布匹贸易",
    "接通村落，建立布匹贸易",
    "这条船线从自己的建筑接到村落。连通立刻获得 1 匹布，村落库存从 5 降到 4；船线就此封闭。",
    "造最后一艘船，观察库存和你的布匹栏。",
    [move(0, { type: "ship", at: clothPath.at(-1)! })],
    "预先铺好通向最近村落的合法航线，只差最后一段。",
  );
  g.current = 1;
  g.phase = "roll";
  g.rolled = false;
  g.turn++;
  g.events = [];
  const die = Math.min(6, village.number - 1);
  add(
    "07 布匹贸易",
    "朋友掷骰，你的村落也产布",
    "村落数字和地形数字分别结算。第二匹布到手后，你的布匹分数变成 1 分；它们不进入资源手牌。",
    "观察海风的骰子和布匹数量。",
    [move(1, { type: "roll" }, [die, village.number - die])],
    "轮到海风掷骰，固定为已连通村落的数字。",
  );
  g.phase = "robber";
  g.current = 0;
  g.resumePhase = "main";
  g.events = [];
  const water = g.board.tiles.find((t) => t.resource === "sea" && t.id !== g.sea!.pirate)!;
  const edge = g.board.edges.find((e) => e.tiles.includes(water.id))!;
  g.sea!.ships[edge.id] = 1;
  advanced(g)!.cloth![1] = 1;
  advanced(g)!.villages![1].stock--;
  add(
    "07 布匹贸易",
    "有贸易伙伴后，可以动海盗",
    "你已经建立村落贸易，现在可以移动海盗。海风在目标海域有船，而且持有一匹布。",
    "切换海盗，点红圈海域。",
    [move(0, { type: "pirate", at: water.id })],
    "设置七点处理完弃牌后的局面，给海风一匹来自村落库存的布和一艘相邻船。",
  );
  add(
    "07 布匹贸易",
    "这次偷布，不偷资源",
    "卡坦布匹可在资源与布匹之间选择。偷布不会暴露对方的资源类型。",
    "点击「海风 · 偷 1 匹布」。",
    [move(0, { type: "steal-cloth", victim: 1 })],
  );
  g = settled("cloth");
  const ca = advanced(g)!;
  const moved = ca.villages!.slice(0, 5).reduce((n, v) => n + v.stock, 0);
  ca.villages!.slice(0, 5).forEach((v) => (v.stock = 0));
  ca.cloth = { 0: 15, 1: moved - 15 };
  add(
    "07 布匹贸易",
    "五个村落售罄，本次行动结束时结算",
    "这是一条独立结束条件，不必等有人到 14 分。结算先比总分，再比布匹；你的布匹分数已显示在面板里。",
    "结束回合，查看包含布匹的得分复盘。",
    [move(0, { type: "end" })],
    "快进到五个村落各卖完 5 匹布的局面，库存总量保持不变。",
  );
  g = settled("pirates");
  const knight = g.deck.indexOf("knight");
  g.deck.splice(knight, 1);
  g.players[0].dev.push({ id: "sea-warship-knight", kind: "knight", bought: 0 });
  add(
    "08 海盗与攻城",
    "海盗群岛：先把普通船升级",
    "骑士在这里不移动强盗，而是升级靠近主岛的普通船。要塞占用你的一枚村庄棋子，夺回前不生产，也不计分。",
    "打开发展卡，使用旧骑士。",
    [move(0, { type: "play-dev", cardId: "sea-warship-knight" })],
    "切换海盗群岛，完成三人开局，并从牌堆预留一张旧骑士。",
  );
  g = fleetReady();
  const pa = advanced(g)!;
  pa.warships = fortressRoute(g, 0)!.slice(0, 3);
  const home = pa.forts![0].home,
    target = pa.fleetPath!.findIndex((id) => g.board.tiles[id].vertices.includes(home));
  if (target < 0) throw new Error("Missing teaching pirate target");
  g.sea!.pirate = pa.fleetPath![(target - 1 + pa.fleetPath!.length) % pa.fleetPath!.length];
  g.current = 1;
  g.phase = "roll";
  g.rolled = false;
  g.events = [];
  add(
    "08 海盗与攻城",
    "先移动舰队，再生产",
    "两颗骰子较小值决定移动距离和海盗战力。你已有三艘战船，面对战力一的袭击会得到一张自选资源。",
    "观察海风掷骰以及舰队的目的地。",
    [move(1, { type: "roll" }, [1, 2])],
    "预设一条合法远征航线和三艘战船，安排舰队下一步靠近你的起始村庄。",
  );
  add(
    "08 海盗与攻城",
    "击退海盗的奖励要先选",
    "这次奖励发生在普通生产之前，领取后才会结算这次的三点资源。即使不是自己的回合也必须选择。",
    "自由选一张资源并领取。",
    [move(0, { type: "gold-choice", cards: { ore: 1 } })],
  );
  g = fleetReady();
  advanced(g)!.warships = [];
  add(
    "08 海盗与攻城",
    "攻城失败会损失末端船",
    "路线已经接到自己的要塞。结束行动自动掷一颗战斗骰；普通船也能连航线，但不会增加战力。",
    "结束回合，看清战斗骰与损失的两艘船。",
    [move(0, { type: "end" }, [2, 2])],
    "独立攻城练习：完整远征航线、零艘战船，战斗骰固定为 2。",
  );
  g = fleetReady();
  advanced(g)!.warships = fortressRoute(g, 0)!.slice(0, 2);
  add(
    "08 海盗与攻城",
    "战力相同也会失去一艘船",
    "进攻要塞时必须严格大于海盗战力才获胜。平局会损失一艘，这和舰队防御的平局无损失不同。",
    "结束回合，比较两艘战船与骰点 2。",
    [move(0, { type: "end" }, [2, 2])],
    "重新准备同一条合法航线，预设两艘战船。",
  );
  g = fleetReady();
  advanced(g)!.warships = fortressRoute(g, 0)!.slice(0, 7);
  add(
    "08 海盗与攻城",
    "战船更多，削去一层防御",
    "这次战船数量超过战斗骰。要塞有三层，需要三次成功攻城；每次攻击后都结束行动。",
    "结束回合，看要塞防御减少一层。",
    [move(0, { type: "end" }, [2, 2])],
    "再次重置完整航线，并预设足够的战船。",
  );
  g = settled("wonders");
  ownVertices(g, 0).forEach((v) => (g.buildings[v].level = 2));
  stock(g, { wood: 4, brick: 4, wool: 12 });
  add(
    "09 奇迹竞赛",
    "先满足条件，再领取独占奇迹",
    "你已有两座城市，满足大剧院的条件。领取不花资源，但每人只能领取一座；其他人之后不能领取同一座。",
    "在棋盘下方的大剧院卡面点击「领取奇迹」。",
    [move(0, { type: "claim-wonder", wonderId: "theater" })],
    "切换到奇迹场景，预设两座自己的城市和四级建设所需资源；银行同步扣除。",
  );
  add(
    "09 奇迹竞赛",
    "每一级付相同的五张资源",
    "大剧院每级花 1 砖、1 木、3 羊。建设进度不会增加胜利点；它决定另一条获胜路线。",
    "在大剧院卡面点击「建造第 1 级」。",
    [move(0, { type: "build-wonder", wonderId: "theater" })],
  );
  add(
    "09 奇迹竞赛",
    "同一次行动，可以继续建",
    "有足够资源就能在同一次行动建多级，不需要每级等一个回合。",
    "依次建造第二、三级，观察手牌和四格进度。",
    [
      move(0, { type: "build-wonder", wonderId: "theater" }),
      move(0, { type: "build-wonder", wonderId: "theater" }),
    ],
  );
  add(
    "09 奇迹竞赛",
    "完成第四级，不满十分也能赢",
    "奇迹完成即获胜；另一条条件是至少 10 分且进度严格领先所有人。只到 10 分而进度落后，不能赢。",
    "建造第四级，查看最终结果。",
    [move(0, { type: "build-wonder", wonderId: "theater" })],
  );
  g = fresh("world");
  add(
    "10 随机新世界",
    "新世界：先轮流放港口",
    "海陆与数字已经随机生成。每次展示一个随机港口，由当前玩家选择海岸位置；全部放完才开始放初始村庄。",
    "查看港口类型，点击红圈海岸，再确认放置。",
    [move(0, { type: "place-port", at: legalPortEdges(g)[0] })],
    "切换到随机新世界，使用固定随机种子方便练习；线上每局重新随机。",
  );
  const ports: GuideMove[] = [];
  plan = structuredClone(g);
  while (plan.phase === "setup-port") {
    const m = setupMove(plan);
    ports.push(m);
    plan = guideMove(plan, m);
  }
  add(
    "10 随机新世界",
    "朋友也会选择，依次放完所有港口",
    "海风、松林和你轮流放置，港口不能紧贴。你的回合仍保留所有合法海岸，这次依照红圈练习。",
    "轮到你时选红圈海岸并确认，其他时间观察朋友。",
    ports,
  );
  add(
    "10 随机新世界",
    "港口就位，选择自己的家园岛",
    "现在恢复正常的两轮开局。初始村庄所在岛是你的家园，之后首次在其他岛建村庄额外得 1 分。",
    "选择红圈村庄位置并确认。",
    [setupMove(g)],
  );
  add(
    "10 随机新世界",
    "九个场景，仍是一局选一个",
    "你可以回到章节练习某一种特殊机制。在线建房时选择场景和人数，所有朋友使用同一地图与胜利条件。",
    "练习结束，返回首页创建房间。",
  );
  return scenes;
}
