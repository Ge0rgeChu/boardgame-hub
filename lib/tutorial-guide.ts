import { DEMO_BOARD, RESOURCES, blankHand, seeded, type Hand, type Resource } from "./board";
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
  if (!matches)
    throw new Error("先完成红圈标出的教学目标。其他选项会保留，正式对局时可以自由选择。");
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

export function buildTutorialGuide(): GuideScene[] {
  let g = createGame("TUTORIAL", createPlayer("guide-you", "你"), 3, seeded(2309));
  g.board = structuredClone(DEMO_BOARD);
  g.robber = g.board.tiles.find((t) => t.resource === "desert")!.id;
  g.players.push(createPlayer("guide-harbor", "海风", 1), createPlayer("guide-forest", "松林", 2));
  g.phase = "setup-settlement";
  g.current = 0;
  const scenes: GuideScene[] = [];
  function add(scene: Omit<GuideScene, "game">) {
    scenes.push({ ...scene, game: structuredClone(g) });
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
  add({
    chapter: "01 开局放置",
    title: "认识棋桌与开局顺序",
    body: "海风和松林会陪你走过一场引导对局。你按照目标做操作，系统演示朋友的行动；不用同时记住所有规则。",
    task: "认识棋桌，开始第一组村庄与道路。",
    tip: "这是独立教学：骰点、资源和部分局面固定，部分章节会重设练习资源；不会影响线上房间。你可以暂停，也可以按章节复习。",
    mode: "welcome",
    moves: [],
    result: "准备出发。",
  });
  add({
    chapter: "01 开局放置",
    title: "先把村庄放在一个交点",
    body: "红圈所在的交点靠近木材港口。村庄会收取相邻地形的资源；开局免费，不扣手牌。",
    task: "保留全部合法交点，这次点击红圈中的交点放置第一座村庄。",
    tip: "六边形的角是建筑位置，边是道路位置。所有建筑之间至少隔两条边。",
    mode: "settlement",
    moves: [step(0, { type: "settlement", at: first })],
    result: "第一座村庄落成。它的港口以后可以帮你优惠兑换木材。",
  });
  const firstRoad = legalRoads(g, 0, g.setupVertex)[0];
  add({
    chapter: "01 开局放置",
    title: "道路必须连接刚放下的村庄",
    body: "每人先放一座村庄，再放一条相邻道路。道路帮助你向新交点扩张。",
    task: "点击发光的虚线，放下第一条道路。",
    tip: "开局道路免费。之后修路通常需要 1 木材 + 1 砖块。",
    mode: "road",
    moves: [step(0, { type: "road", at: firstRoad })],
    result: "轮到海风，然后是松林。",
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
  add({
    chapter: "01 开局放置",
    title: "看朋友落子：先正序，再倒序",
    body: "海风、松林依次放第一组。到最后一位后，顺序反转：松林、海风、你放第二组。留意棋盘上的落子和当前玩家。",
    task: "观察两位朋友自动完成他们的开局。",
    tip: "三人顺序是：你 → 海风 → 松林 → 松林 → 海风 → 你。只按第二座村庄领取起始资源。",
    mode: "npc",
    moves: setupMoves,
    result: "两位朋友都放好了。现在轮到你的第二组。",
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
  add({
    chapter: "01 开局放置",
    title: "第二座村庄，带来起始手牌",
    body: "这次放置后，周围每块非沙漠地形都给你 1 张资源。不需要等到掷骰。",
    task: "在发光交点放置第二座村庄。",
    tip: "第一座村庄不额外发起始资源。自己的两座开局村庄不需要连接。",
    mode: "settlement",
    moves: [step(0, { type: "settlement", at: second })],
    result: "起始资源已经放进你的手牌。",
  });
  add({
    chapter: "01 开局放置",
    title: "完成开局的最后一条道路",
    body: "连接第二座村庄。随后正式轮流掷骰，大家都从 2 分起步。",
    task: "放置高亮道路，完成开局。",
    tip: "这个位置还留有扩张空间，稍后你会沿路建起第三座村庄。",
    mode: "road",
    moves: [step(0, { type: "road", at: secondRoad })],
    result: "开局完成。你、海风、松林都拥有两座村庄、两条道路。",
  });
  add({
    chapter: "02 生产与建设",
    title: "你掷骰，三个人一起收资源",
    body: `这次固定掷出 ${sharedTile.number}。你们三人都在同一块地形旁有村庄，观察资源从地图飞向对应玩家。`,
    task: "点击掷骰，观察三位玩家的资源变化。",
    tip: "生产对所有玩家生效，与谁掷骰无关。只有邻接数字相符地块的建筑会收取资源。",
    mode: "roll",
    moves: [step(0, { type: "roll" }, production)],
    result: "每座相邻村庄收取 1 张资源。数字下的圆点越多，正常随机掷骰时越容易产出。",
  });
  stock(g, [{ wood: 1, brick: 1 }, { grain: 2 }, { wool: 2 }]);
  add({
    chapter: "02 生产与建设",
    title: "付费修建道路",
    body: "我们准备了 1 木材和 1 砖块。两个费用图标都亮起时，资源已经足够。",
    task: "选择建造栏的道路，再点击红圈中的边，观察费用扣除。",
    tip: "道路必须接入自己的道路或建筑，不能穿过对手的村庄。",
    preparation: "教学补给：你的手牌设为 1 木材 + 1 砖块。",
    mode: "road",
    moves: [step(0, { type: "road", at: expansion })],
    result: "木材和砖块回到银行。新的道路通向了可以建村的空交点。",
  });
  stock(g, [{ wood: 1, brick: 1, wool: 1, grain: 1 }, { grain: 2 }, { wool: 2 }]);
  add({
    chapter: "02 生产与建设",
    title: "有路，还要满足建筑间距",
    body: "新村庄连接自己的道路，并与每个人的建筑保持间距。系统只会高亮合法位置。",
    task: "支付四种资源，在高亮交点建村庄。",
    tip: "不合法的位置不会发光。资源齐了，也不代表每个空交点都能建。",
    preparation: "教学补给：你的手牌补齐建村所需的四种资源。",
    mode: "settlement",
    moves: [step(0, { type: "settlement", at: settlement })],
    result: "第三座村庄建成，你增加了 1 分。",
  });
  stock(g, [{ grain: 2, ore: 3 }, { grain: 2 }, { wool: 2 }]);
  add({
    chapter: "02 生产与建设",
    title: "城市替换村庄，收入也翻倍",
    body: "升级要付 2 麦子 + 3 矿石。城市值 2 分；因为替换了原本 1 分的村庄，所以净增加 1 分。",
    task: "点击你的第一座村庄，把它升级为城市。",
    tip: "城市不能直接放在空地。被替换的村庄棋子会回到你的供应中。",
    preparation: "教学补给：你的手牌补齐升级城市的费用。",
    mode: "city",
    moves: [step(0, { type: "city", at: first })],
    result: "你现在有 4 分。下一回合看看城市的产出。",
  });
  add({
    chapter: "02 生产与建设",
    title: "其他玩家掷骰，你也会获得资源",
    body: `你结束回合，海风掷出 ${sharedTile.number}。你的城市这次拿 2 张，朋友的村庄各拿 1 张。`,
    task: "让海风开始回合，观察自己的资源栏。",
    tip: "别人掷骰时也会自动发放资源，不用点击领取。",
    mode: "npc",
    moves: [step(0, { type: "end" }), step(1, { type: "roll" }, production)],
    result: "不是你的回合也有收入。城市已经开始带来更多资源。",
  });
  stock(g, [{ grain: 1, wood: 2 }, { brick: 2, wool: 1 }, { wool: 2 }]);
  g = guideMove(g, step(1, { type: "offer", give: { wool: 1 }, want: { grain: 1 }, to: 0 }));
  add({
    chapter: "03 交易与卡牌",
    title: "海风提出了一笔交易",
    body: "海风愿意付出 1 羊毛，换你的 1 麦子。报价会标出你要付出的麦子，以及你会得到的羊毛。",
    task: "接受这笔报价，观察双方同时交换资源。",
    tip: "交易至少包含当前玩家。此时海风在行动，所以你可以与海风交易。",
    preparation: "教学设定：你有麦子，海风有羊毛，并向你发来报价。",
    mode: "accept",
    moves: [step(0, { type: "accept", offerId: g.offers[0].id })],
    result: "交易成功。双方的资源同时更新，不需要互相手动转交。",
  });
  g = guideMove(g, step(1, { type: "offer", give: { brick: 1 }, want: { wood: 2 }, to: 0 }));
  const counter = step(0, { type: "offer", give: { wood: 1 }, want: { brick: 1 } });
  add({
    chapter: "03 交易与卡牌",
    title: "不满意价格，可以还价",
    body: "海风想用 1 砖块换你 2 木材。你决定只出 1 木材；调整数量并发送反报价，海风会接受。",
    task: "把“付出木材”调到 1，再发送还价。",
    tip: "非当前玩家只能向当前玩家报价。双方都要付出资源，不能赠送或交易发展卡。",
    preparation: "教学设定：海风再次报价，这次想用 1 砖块换 2 木材。",
    mode: "counter",
    moves: [counter, step(1, { type: "accept", offerId: "guide-counter" })],
    result: "你们以 1 木材换 1 砖块成交。别人回合里也可以主动还价。",
  });
  stock(g, [{ wood: 2 }, { brick: 1 }, { wood: 1, brick: 1, wool: 1, grain: 1, ore: 1 }]);
  const forestRoad = legalRoads(g, 2)[0];
  add({
    chapter: "03 交易与卡牌",
    title: "观察松林修路和购买发展卡",
    body: "海风结束回合，松林掷骰、支付木材与砖块修路，再买一张发展卡。你能看到新道路和发展卡数量，但看不到他的卡面。然后轮到你。",
    task: "观察松林修路、买卡和结束回合。",
    tip: "购买卡牌不是公开卡种。动画也不会把别人的新卡面展示给你。",
    preparation: "教学补给：松林获得修路与购买发展卡所需资源。",
    mode: "npc",
    moves: [
      step(1, { type: "end" }),
      step(2, { type: "roll" }, [2, 2]),
      step(2, { type: "road", at: forestRoad }),
      step(2, { type: "development" }),
      step(2, { type: "end" }),
    ],
    result: "松林延伸了道路，并持有 1 张未公开的发展卡。现在是你的回合，先掷骰。",
  });
  add({
    chapter: "03 交易与卡牌",
    title: "新的回合，先完成掷骰",
    body: "在进入交易和建造前，先掷骰并处理结果。手里的旧发展卡可以在掷骰前使用，但这次先掷骰。",
    task: "掷骰，让回合进入交易建造阶段。",
    tip: "骰子为教学预设。正式房间中的两枚骰子由服务器独立随机生成。",
    mode: "roll",
    moves: [step(0, { type: "roll" }, [1, 1])],
    result: "现在可以交易、建造或购买发展卡。",
  });
  stock(g, [{ wood: 2 }, { brick: 1 }, { wool: 2 }]);
  add({
    chapter: "03 交易与卡牌",
    title: "使用 2:1 木材港口",
    body: "你在木材专属港口拥有城市，所以 2 木材就能换 1 张其他资源。普通银行需要 4 张。",
    task: "确认使用 2 木材兑换 1 矿石。",
    tip: "专属港口只优惠对应资源。城市和村庄都能使用；只有道路经过不算拥有港口。",
    preparation: "教学补给：你的手牌设为 2 木材。",
    mode: "bank",
    moves: [step(0, { type: "bank", give: { wood: 2 }, want: { ore: 1 } })],
    result: "2:1 兑换完成。港口自动按你拥有的最佳比例计算。",
  });
  stock(g, [{ wool: 1, grain: 1, ore: 1 }, { brick: 1 }, { wool: 2 }]);
  const knightIndex = g.deck.indexOf("knight");
  [g.deck[knightIndex], g.deck[g.deck.length - 1]] = [g.deck.at(-1)!, g.deck[knightIndex]];
  add({
    chapter: "03 交易与卡牌",
    title: "买一张卡，但暂时不能打出",
    body: "支付羊毛、麦子、矿石各 1 张。这次教学会抽到骑士；先看清它的效果和使用时机。",
    task: "购买发展卡，查看属于你的骑士卡面。",
    tip: "新买的行动卡不能在同一回合使用。胜利点卡是例外，会自动计分。",
    preparation: "教学补给与牌序：已备好购买费用，下一张固定为骑士。",
    mode: "buy",
    moves: [step(0, { type: "development" })],
    result: "骑士收入手牌。它现在标为“新购”，等下次你的回合再使用。",
  });
  add({
    chapter: "03 交易与卡牌",
    title: "等两位朋友行动后，再用这张卡",
    body: "你结束回合。海风和松林分别掷骰、收资源，然后结束回合。你的骑士已经不是本回合新买的卡。",
    task: "观看朋友们完成一轮。",
    tip: "自己的回合每次最多使用 1 张行动发展卡。掷骰前用了，掷骰后就不能再用另一张。",
    mode: "npc",
    moves: [
      step(0, { type: "end" }),
      step(1, { type: "roll" }, [2, 3]),
      step(1, { type: "end" }),
      step(2, { type: "roll" }, [2, 2]),
      step(2, { type: "end" }),
    ],
    result: "轮到你了。这次可以在掷骰前打出骑士。",
  });
  add({
    chapter: "04 强盗与异常",
    title: "先打骑士，再掷骰",
    body: "骑士会移动强盗并偷取资源，也计入已打出的骑士数量。它不会让任何人弃掉一半手牌。",
    task: "使用上一回合买到的骑士。",
    tip: "本回合的行动发展卡次数会被占用。完成移动和偷牌后，仍需要正常掷骰。",
    mode: "knight",
    moves: [step(0, { type: "play-dev", cardId: "guide-old-knight" })],
    result: "骑士已经打出。现在必须移动强盗。",
  });
  const knightTarget = g.board.tiles.find(
    (t) =>
      t.id !== g.robber &&
      t.id !== sharedTile.id &&
      t.vertices.some((v) => g.buildings[v]?.owner === 1),
  )!;
  stock(g, [{ wood: 2, brick: 1, grain: 2 }, { grain: 3, ore: 1 }, { wool: 2 }]);
  add({
    chapter: "04 强盗与异常",
    title: "移动强盗，再挑一位相邻对手",
    body: "点击发光地块移动强盗，再选择海风，随机拿走他的一张资源。不能指定偷哪种。",
    task: "先移动强盗，再在棋盘下方选择海风。",
    tip: "被占据的地块停止生产。偷取的资源类型只体现在相关玩家自己的手牌中。",
    preparation: "教学设定：海风手中有可偷取的资源。",
    mode: "robber",
    moves: [
      step(0, { type: "robber", at: knightTarget.id }),
      step(0, { type: "steal", victim: 1 }),
    ],
    result: "偷取完成，没有人因此弃牌。接下来正常掷骰。",
  });
  stock(g, [
    { wood: 4, brick: 2, wool: 1, grain: 1, ore: 1 },
    { wood: 2, brick: 2, wool: 2, grain: 2 },
    { wool: 3, grain: 2, ore: 2 },
  ]);
  add({
    chapter: "04 强盗与异常",
    title: "这次掷出 7：多人需要弃牌",
    body: "你有 9 张，海风有 8 张，松林有 7 张。掷出 7 后，你和海风各弃 4 张；松林不弃。发展卡不计入数量。",
    task: "掷出教学骰点 7，进入弃牌阶段。",
    tip: "只有资源总数大于 7 才弃一半，向下取整。9 ÷ 2 向下取整是 4。",
    preparation: "教学手牌设定：你 9 张、海风 8 张、松林 7 张。",
    mode: "roll",
    moves: [step(0, { type: "roll" }, [3, 4])],
    result: "本次不生产。请先处理弃牌，暂时不能交易或建造。",
  });
  add({
    chapter: "04 强盗与异常",
    title: "自己选弃哪些，等待大家完成",
    body: "从你的手牌中选出任意 4 张归还银行。你确认后，海风也会弃掉他的 4 张。所有人完成后才能移动强盗。",
    task: "选择合计 4 张资源，确认弃牌。",
    tip: "留下什么由你决定。界面会显示已选数量；本教学不限时，你可以慢慢选择。正式计时对局超时后会自动弃牌。",
    mode: "discard",
    moves: [
      step(0, { type: "discard", cards: { wood: 4 } }),
      step(1, { type: "discard", cards: { wood: 2, brick: 2 } }),
    ],
    result: "你和海风都完成了弃牌。现在轮到当前玩家移动强盗。",
  });
  add({
    chapter: "04 强盗与异常",
    title: "把强盗放到大家共同生产的地块",
    body: "为了演示封锁效果，这次把强盗移到先前三人都收过资源的地块，再从海风拿 1 张资源。",
    task: "移动强盗到高亮地块，再选择海风。",
    tip: "实际对局中，通常要权衡封锁谁的收入；这次特意选择共同地块做对照。",
    mode: "robber",
    moves: [step(0, { type: "robber", at: sharedTile.id }), step(0, { type: "steal", victim: 1 })],
    result: "7 的处理全部完成，恢复交易建造阶段。",
  });
  add({
    chapter: "04 强盗与异常",
    title: "同样的骰点，现在却没有收入",
    body: `你结束回合，海风再次掷出 ${sharedTile.number}。这块地形被强盗封锁，因此城市和村庄都无法从它获得资源。`,
    task: "观察海风掷骰，比较之前的丰收。",
    tip: "强盗封锁整块地形，所有玩家都受影响。其他未被封锁、同数字的地形仍照常生产。",
    mode: "npc",
    moves: [step(0, { type: "end" }), step(1, { type: "roll" }, production)],
    result: "没有资源从被封锁的地块飞出。骰点相同，收入也可能不同。",
  });
  g.robber = g.board.tiles.find((t) => t.resource === "desert")!.id;
  const scarce = sharedTile.resource as Resource;
  stock(g, [{}, {}, { [scarce]: 18 }]);
  add({
    chapter: "04 强盗与异常",
    title: "银行缺货，也可能暂时拿不到",
    body: "这一节移开强盗，但让对应资源在银行只剩 1 张。三位玩家都应该领取，银行无法满足大家，因此本次这种资源不发放。",
    task: "观察松林掷出同一个点数，查看银行和收获结果。",
    tip: "如果只有一个玩家应得这种资源，他可以领取银行剩余的部分。其他类型资源不受影响。",
    preparation: "教学局面：强盗回到沙漠；对应资源银行仅剩 1 张，其余 18 张在松林手中。",
    mode: "npc",
    moves: [step(1, { type: "end" }), step(2, { type: "roll" }, production)],
    result: "银行缺货不会凭空生成资源。实际对局仍始终只有每种 19 张。",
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
  add({
    chapter: "05 荣誉与胜利",
    title: "第五段连起来，获得最长道路",
    body: "这一节把你的连续道路准备到 4 段。再修高亮的一条，就会达到至少 5 段，获得 2 分奖励。",
    task: "修下第五段连续道路。",
    tip: "分叉不能简单相加，每条边只能计一次。对手的村庄可能截断道路；别人严格更长时会夺走奖励。",
    preparation: "教学局面：你的连通道路已延伸至 4 段，手牌补齐一次修路费用。",
    mode: "road",
    moves: [step(0, { type: "road", at: fifth })],
    result: "你拿到了最长道路，增加 2 分。平手时，原持有者通常保留奖励。",
  });
  g.players[0].knights = 2;
  g.players[0].dev = [{ id: "guide-third-knight", kind: "knight", bought: 0 }];
  g.devPlayed = false;
  updateAwards(g);
  add({
    chapter: "05 荣誉与胜利",
    title: "第三张骑士，建立最大军队",
    body: "这一节将你已打出的骑士数设为 2。再使用一张，便达到 3 张并获得最大骑士军队的 2 分。",
    task: "使用骑士，观察军队标记和分数。",
    tip: "只算已经打出的骑士。手里存着的骑士不算；别人要严格超过你才会夺走奖励。",
    preparation: "教学局面：你已打出 2 张骑士，并持有 1 张旧骑士。",
    mode: "knight",
    moves: [step(0, { type: "play-dev", cardId: "guide-third-knight" })],
    result: "最大骑士军队属于你。现在还要完成这张骑士的移动与偷牌。",
  });
  stock(g, [{ grain: 1 }, { wool: 2 }, { wood: 2 }]);
  add({
    chapter: "05 荣誉与胜利",
    title: "荣誉到手，仍要完成卡牌效果",
    body: "拿到军队奖励后，骑士的移动和偷牌还没有结束。完成当前事件后，才能继续买卡。",
    task: "移动强盗到高亮地块，再选择海风。",
    tip: "系统会引导你完成每个强制步骤；不能中途跳到交易或普通建造。",
    mode: "robber",
    moves: [
      step(0, { type: "robber", at: knightTarget.id }),
      step(0, { type: "steal", victim: 1 }),
    ],
    result: "现在恢复交易与建造。最后来认识隐藏胜利点。",
  });
  const visible = totalPoints(g, 0);
  if (visible !== 8) throw Error(`Unexpected guide score ${visible}`);
  g.players[0].dev = [{ id: "guide-vp", kind: "vp", bought: 0 }];
  g.deck = ["vp"];
  stock(g, [{ wool: 1, grain: 1, ore: 1 }, {}, {}]);
  add({
    chapter: "05 荣誉与胜利",
    title: "胜利点卡与 10 分获胜",
    body: "你有 8 个公开分和 1 张隐藏胜利点卡，自己的分数显示为 9。这次再买到一张胜利点卡，就会在自己的回合立即达到 10 分。",
    task: "购买最后这张教学发展卡，达到 10 分。",
    tip: "胜利点不需要主动使用，不受“新买当回合不可用”和“一回合一张行动卡”限制。",
    preparation: "教学局面：你保留 1 张隐藏胜利点；费用已备好，下一张固定为胜利点。",
    mode: "buy",
    moves: [step(0, { type: "development" })],
    result: "10 分！你在自己的回合获胜，隐藏卡牌现在公开。",
  });
  add({
    chapter: "05 荣誉与胜利",
    title: "基础教学完成",
    body: "你练习了开局、共享生产、建造、城市、报价与还价、港口、发展卡、强盗、多人弃牌、银行缺货、荣誉和胜利。正式对局中，可以按自己的判断选择位置、交易和用牌。",
    task: "返回首页，邀请朋友一起开局。",
    tip: "修路、丰收、垄断等卡牌的完整使用方法可以在“玩法手册”的发展卡章节随时查阅。本教学练习骑士与胜利点，不逐张演练所有卡种。",
    mode: "finish",
    moves: [],
    result: "基础教学完成。",
  });
  return scenes;
}
