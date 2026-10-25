import { goldPlayer } from "./seafarers";
import type { GameView } from "./game";
const roundKey = (g: GameView) =>
  `${g.code}:${g.sea ? g.sea.scenario : g.board.tiles.map((t) => t.resource + t.number).join(",")}`;
export function turnCueKey(g: GameView | null) {
  return !g || ["lobby", "finished"].includes(g.phase)
    ? ""
    : `${roundKey(g)}:${g.players[g.current].id}:${g.phase.startsWith("setup") ? "setup-" + g.setupStep : "turn-" + g.turn}`;
}
export function discardCueKey(g: GameView | null) {
  return g?.phase === "discard" && g.pendingDiscards[g.self]
    ? `${roundKey(g)}:${g.turn}:discard`
    : "";
}
export function attentionCueKey(g: GameView | null) {
  if (!g) return "";
  if (g.phase === "gold-choice" && goldPlayer(g) === g.self)
    return `${g.code}:${g.turn}:gold:${g.self}`;
  const discard = discardCueKey(g);
  if (discard) return discard;
  if (
    g.self !== g.current ||
    !["setup-road", "setup-port", "place-port", "robber", "steal", "free-roads"].includes(g.phase)
  )
    return "";
  return `${turnCueKey(g)}:${g.phase}:${g.rolled ? "rolled" : "unrolled"}:${g.phase === "free-roads" ? g.freeRoads : ""}`;
}
export type TableCue = "turn" | "own" | "attention" | "action";
export function tableAudioCue(
  g: GameView | null,
  blocked = false,
): { key: string; cue: TableCue } | null {
  if (!g || blocked) return null;
  const attention = attentionCueKey(g),
    turn = turnCueKey(g);
  return attention
    ? { key: attention, cue: "attention" }
    : turn
      ? { key: turn, cue: g.self === g.current ? "own" : "turn" }
      : null;
}
