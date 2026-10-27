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

// This course assumes the base game is familiar. Presets are disclosed in each lesson.
export function buildPairedTutorialGuide(): GuideScene[] {
  const random = seeded(5606),
    names = ["你", "海风", "松林", "星野", "麦浪", "潮汐"];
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
  const add = (scene: Omit<GuideScene, "game">) => {
    scenes.push({ ...scene, game: structuredClone(g) });
    for (const m of scene.moves) g = guideMove(g, m);
  };
  stage(0, 1, 1);
  stock([{ wood: 1 }, {}, {}, { wood: 6, brick: 1 }, {}, {}]);
  add({
    chapter: "01 配对回合",
    title: "5–6 人版：配对回合与额外行动",
    body: "直接来到六人实战棋桌：开局落子已完成，主玩家也已掷骰。地图扩大到 30 块、2 片沙漠，仍只有 1 个强盗；资源每类 24 张，发展卡 34 张。建造费用、弃牌门槛和 10 分获胜不变。",
    task: "先看棋盘上方的 Ⅰ / Ⅱ 标记。你是主玩家，星野是额外行动者。",
    tip: "这是差异教学；不会重复基础建造、掷骰或所有发展卡的用法。",
    preparation: "六位玩家已完成初始建筑，本次生产已结算；教学手牌和骰点固定。",
    mode: "welcome",
    moves: [],
    result: "",
  });
  add({
    chapter: "01 配对回合",
    title: "结束后，先给第 3 位朋友行动",
    body: "你完成主行动后，先轮到顺序往后数第 3 位的星野：你 → 海风 → 松林 → 星野。此时主回合还没有传给海风。",
    task: "点击「结束回合」，观察 Ⅱ 标记亮起；星野不用再掷骰。",
    tip: "六个人不是同时建造。只有当前亮起标记的玩家可以行动。",
    mode: "npc",
    moves: [move(0, { type: "end" })],
    result: "现在由星野进行额外行动。他没有掷骰，也没有再次生产。",
  });
  add({
    chapter: "01 配对回合",
    title: "朋友兑换、修路，再交回主顺序",
    body: "星野用银行或港口兑换后修一条路，再结束额外行动。随后主标记从你传给海风，额外标记从星野传给麦浪。",
    task: "观察星野完成兑换、修路；接着海风进入掷骰阶段。",
    tip: "额外行动可以海运交易、建造、买发展卡和使用 1 张旧行动卡；不能与任何朋友交易。",
    mode: "npc",
    moves: [
      move(3, { type: "bank", give: { wood: tradeRate(g, 3, "wood") }, want: { ore: 1 } }),
      move(3, { type: "road", at: legalRoads(g, 3)[0] }),
      move(3, { type: "end" }),
    ],
    result: "海风接过主回合，需要掷骰；他的配对玩家变为麦浪。",
  });
  stage(3, 1, 7);
  stock([{ wood: 4, wool: 1, grain: 1, ore: 1 }, {}, {}, {}, {}, {}]);
  add({
    chapter: "02 亲自额外行动",
    title: "这次轮到你拿 Ⅱ 标记",
    body: "时间快进到星野的主行动末尾。星野的第 3 位是你，因此他结束后，你直接进入额外行动。界面与正式对局完全相同。",
    task: "观察星野结束；留意你收到行动提示，计时对局会给你完整的一段操作时间。",
    tip: "你这次不用掷骰，不能对朋友报价，但不必等到自己的主回合才能建设。",
    preparation: "快进到星野主行动末尾；给你兑换和买卡所需资源。",
    mode: "npc",
    moves: [move(3, { type: "end" })],
    result: "轮到你额外行动。骰子处明确标为“不掷骰”。",
  });
  const rate = tradeRate(g, 0, "wood");
  add({
    chapter: "02 亲自额外行动",
    title: "朋友交易暂停，海运兑换继续",
    body: "打开真实交易窗口：与朋友交易的页签仍显示，但此阶段不能点。银行与自己已拥有的港口仍按正常比例工作。",
    task: `点击「交易」，用 ${rate} 木材换 1 矿石，再确认兑换。`,
    tip: "其他玩家在你的额外行动期间也不能向你报价；不能绕过限制通过对方发起交易。",
    mode: "bank",
    moves: [move(0, { type: "bank", give: { wood: rate }, want: { ore: 1 } })],
    result: "兑换成功。这个限制只针对玩家之间的交易。",
  });
  top("knight");
  add({
    chapter: "02 亲自额外行动",
    title: "额外行动也能买发展卡",
    body: "支付正常费用购买一张发展卡。教学固定为骑士；它在这次额外行动仍算“新购”，不能立即使用。",
    task: "购买「发展卡」，查看骑士卡面，再查看手牌。",
    tip: "额外行动与主行动分别算使用时机：这次买到的卡，下次自己的主行动就可以用。",
    preparation: "教学牌序：下一张固定为骑士；其余对局状态保持。",
    mode: "buy",
    moves: [move(0, { type: "development" })],
    result: "骑士已入手，当前仍不能打出。下一次自己的主行动即可使用。",
  });
  add({
    chapter: "02 亲自额外行动",
    title: "你的额外行动结束，谁接着掷骰？",
    body: "答案是星野后面的麦浪。额外行动不会改变原本主回合的顺序。麦浪、潮汐完成各自配对回合后，你才接到主标记。",
    task: "点击「结束额外行动」，观看两组配对轮换，直到你的主行动开始。",
    tip: "主顺序一直是：你 → 海风 → 松林 → 星野 → 麦浪 → 潮汐。额外行动只是插在相邻主回合之间。",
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
    result: "你拿到主标记。现在可以先使用刚才买到的骑士，再正常掷骰。",
  });
  add({
    chapter: "03 用卡与获胜",
    title: "同一张新卡，跨到主行动就能用",
    body: "这张骑士是在你的额外行动买到的，现在已进入你的下一次主行动，因此可以使用。反过来，主行动买的卡，也可以在你下一次额外行动使用。",
    task: "打开「发展卡」手牌，选择骑士并确认使用。",
    tip: "每次主行动和每次额外行动，各最多使用 1 张行动发展卡；同一阶段新买的卡仍不能立即用。",
    mode: "knight",
    moves: [move(0, { type: "play-dev", cardId: "guide-old-knight" })],
    result: "骑士已经打出。主行动和额外行动分别计算卡牌使用时机。",
  });
  const target = g.board.tiles.find(
    (t) =>
      t.id !== g.robber && t.vertices.every((v) => !g.buildings[v] || g.buildings[v].owner === 0),
  )!;
  add({
    chapter: "03 用卡与获胜",
    title: "卡牌效果照旧，不会跳过主回合掷骰",
    body: "这次选一个没有对手建筑的地块移动强盗。骑士效果完成后，界面回到主回合的掷骰阶段；基础版的处理方式完全保留。",
    task: "点击红圈地块完成骑士效果，确认右上角重新出现「掷骰子」。",
    tip: "在额外行动使用骑士，效果完成后则回到额外行动，不会多获得一次掷骰。",
    mode: "robber",
    moves: [move(0, { type: "robber", at: target.id })],
    result: "回到正常主回合的掷骰阶段。卡牌效果与基础版相同，改变的是可用时机。",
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
  add({
    chapter: "03 用卡与获胜",
    title: "额外行动达到 10 分，立即获胜",
    body: "来到一个临近结束的教学局面：你有 4 座城市和 1 座村庄，共 9 分。正在进行你的额外行动，下一张卡固定为胜利点。",
    task: "购买「发展卡」，让总分从 9 变为 10，直接赢下这局。",
    tip: "不用等到自己的主回合。主玩家若先到 10 分，也会立即结束，配对玩家不再行动。",
    preparation: "教学终局预设：你的合法建筑调至 9 分，给足购买费用，下一张固定为胜利点。",
    mode: "buy",
    moves: [move(0, { type: "development" })],
    result: "你在额外行动获得第 10 分，对局立即结束。",
  });
  add({
    chapter: "03 用卡与获胜",
    title: "扩展规则已练完，邀请更多朋友",
    body: "5 人和 6 人使用同一张 30 地块地图、相同资源与卡堆。5 人时，第 3 位照样按座位循环数：A → D、B → E、C → A、D → B、E → C。初始建筑仍正序再倒序，随机开局没有第六人的中立村庄。",
    task: "记住三个区别：主行动后配对玩家行动；额外行动不掷骰、不与朋友交易；用卡与胜利都能在额外行动发生。",
    tip: "桌上始终显示两位玩家的角色与下一主玩家。不熟的细节可以查阅手册「5–6 人扩展」。",
    mode: "finish",
    moves: [],
    result: "差异教学完成。",
  });
  return scenes;
}
