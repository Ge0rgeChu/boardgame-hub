import { goldPlayer } from "./seafarers";
import { LABEL, RESOURCES, type Hand } from "./board";
import { pieceCount, type GameView, type Offer } from "./game";
export function offerRecipients(g: Pick<GameView, "players" | "current">, o: Offer) {
  return g.players
    .map((_, i) => i)
    .filter(
      (i) =>
        i !== o.from && (o.to === null || o.to === i) && (o.from === g.current || i === g.current),
    );
}

export function resourceText(hand: Partial<Hand>) {
  return (
    RESOURCES.filter((r) => hand[r])
      .map((r) => `${hand[r]} ${LABEL[r]}`)
      .join("、") || "尚未选择"
  );
}
export function shortageText(hand: Hand, cost: Partial<Hand>) {
  return resourceText(
    Object.fromEntries(RESOURCES.map((r) => [r, Math.max(0, (cost[r] || 0) - hand[r])])),
  );
}
export function waitingText(g: GameView) {
  if (g.phase === "gold-choice") {
    const p = goldPlayer(g);
    return `等待 ${g.players[p]?.name ?? "玩家"} 选择自选资源奖励。`;
  }
  const name = g.players[g.current].name;
  if (g.phase === "discard") {
    const waiting = g.players
      .map((p, i) =>
        g.pendingDiscards[i]
          ? `${i === g.self ? "你" : p.name}（${g.pendingDiscards[i]} 张）`
          : null,
      )
      .filter(Boolean);
    return `等待 ${waiting.join("、")} 弃牌；完成后由 ${name} 移动强盗。`;
  }
  const step: Record<string, string> = {
    "setup-port": "选择开局港口位置",
    "place-port": "迁移取得的港口",
    roll: "掷骰",
    main:
      g.paired?.stage === 2
        ? "完成额外行动；此阶段不能与朋友交易"
        : "交易或建造，你也可以向对方报价",
    "setup-settlement": "选择村庄位置",
    "setup-road": "连接开局道路",
    robber: "选择强盗的新位置",
    steal: "选择要偷取资源的对手",
    "free-roads": `放置免费道路（剩余 ${g.freeRoads} 条）`,
  };
  return `等待 ${name} ${step[g.phase] || "完成当前操作"}。`;
}
export function scoreRows(g: GameView) {
  return g.players.map((p, i) => ({
    id: p.id,
    name: p.name,
    color: p.color,
    settlements: Object.values(g.buildings).filter((b) => b.owner === i && b.level === 1).length,
    cities: pieceCount(g, i, "city"),
    victoryCards: p.dev?.filter((c) => c.kind === "vp").length || 0,
    longest: g.longest === i ? 2 : 0,
    army: g.army === i ? 2 : 0,
    roads: p.roadLength,
    knights: p.knights,
    total: p.points,
    bonus: (g.sea?.bonus[i] ?? 0) + Math.floor((g.sea?.advanced?.cloth?.[i] ?? 0) / 2),
    winner: g.sea?.advanced?.sharedWinners?.includes(i) ?? g.winner === i,
  }));
}
export type ScoreRow = ReturnType<typeof scoreRows>[number];
