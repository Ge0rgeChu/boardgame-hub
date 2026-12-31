import { goldPlayer } from "./seafarers";
import { RESOURCES, type Hand } from "./board";
import type { Lang } from "./i18n/core";
import { isleText, type IsleTextKey } from "./isle/text";
import { pieceCount, publicPoints, type GameView, type Offer } from "./game";
export function offerRecipients(g: Pick<GameView, "players" | "current">, o: Offer) {
  return g.players
    .map((_, i) => i)
    .filter(
      (i) =>
        i !== o.from && (o.to === null || o.to === i) && (o.from === g.current || i === g.current),
    );
}

export function resourceText(hand: Partial<Hand>, lang: Lang = "zh") {
  const { t, res } = isleText(lang);
  return (
    RESOURCES.filter((r) => hand[r])
      .map((r) => t("isle.ui.res.amount", { count: hand[r]!, resource: res(r) }))
      .join(lang === "zh" ? "、" : ", ") || t("isle.ui.res.none")
  );
}
export function shortageText(hand: Hand, cost: Partial<Hand>, lang: Lang = "zh") {
  return resourceText(
    Object.fromEntries(RESOURCES.map((r) => [r, Math.max(0, (cost[r] || 0) - hand[r])])),
    lang,
  );
}
export function waitingText(g: GameView, lang: Lang = "zh") {
  const { t } = isleText(lang);
  if (g.phase === "gold-choice") {
    const p = goldPlayer(g);
    return t("isle.ui.wait.gold", { name: g.players[p]?.name ?? t("isle.ui.wait.player") });
  }
  const name = g.players[g.current].name;
  if (g.phase === "discard") {
    const waiting = g.players
      .map((p, i) =>
        g.pendingDiscards[i]
          ? t("isle.ui.wait.discardItem", {
              name: i === g.self ? t("isle.ui.you") : p.name,
              count: g.pendingDiscards[i],
            })
          : null,
      )
      .filter(Boolean);
    return t("isle.ui.wait.discard", {
      names: waiting.join(lang === "zh" ? "、" : ", "),
      name,
    });
  }
  const steps = [
    "setup-port",
    "place-port",
    "roll",
    "setup-settlement",
    "setup-road",
    "robber",
    "steal",
    "neutral-build",
    "forced-return",
  ];
  const step =
    g.phase === "main"
      ? t(g.paired?.stage === 2 ? "isle.ui.wait.step.mainExtra" : "isle.ui.wait.step.main")
      : g.phase === "free-roads"
        ? t("isle.ui.wait.step.free-roads", { count: g.freeRoads })
        : steps.includes(g.phase)
          ? t(`isle.ui.wait.step.${g.phase}` as IsleTextKey)
          : t("isle.ui.wait.step.default");
  return t("isle.ui.wait.other", { name, step });
}
export function scoreRows(g: GameView) {
  return g.players.map((p, i) => ({
    id: p.id,
    name: p.name,
    bot: p.bot,
    color: p.color,
    settlements: Object.values(g.buildings).filter((b) => b.owner === i && b.level === 1).length,
    cities: pieceCount(g, i, "city"),
    victoryCards: p.dev?.filter((c) => c.kind === "vp").length ?? p.points - publicPoints(g, i),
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
