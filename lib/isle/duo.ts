import type { Board, Resource } from "../board";

/**
 * Two-player ISLE ("Catan for Two"): state that only a two-player room has.
 * Rooms saved before this variant, and every other table size, have no such field.
 * Rules and sources are in docs/ISLE_DUO.md.
 */
export type DuoState = {
  /** Trade tokens held by each seat. The supply is whatever is left of the 20. */
  tokens: number[];
  /** Production rolls already made this turn. */
  rolls: 0 | 1 | 2;
  /** This turn's rolls in order, so both stay on the table. */
  dice: number[][];
  /** A trade-token action was taken this turn. */
  spent?: boolean;
  /** A played knight was traded in for tokens this turn. */
  knightSold?: boolean;
  /** A piece the current player still owes a neutral player, and where play resumes. */
  pending?: { kind: "road" | "settlement"; resume: "roll" | "main" | "free-roads" };
  /** Forced trade in progress: the cards just drawn. Shown to the two traders only. */
  forced?: { taken: Resource[] };
};

/** Board owner numbers of the two neutral players. Seats are 0 and 1. */
export const DUO_NEUTRALS = [2, 3] as const;
export const DUO_TOKEN_TOTAL = 20;
export const DUO_TOKEN_START = 5;
/** Tokens received for trading in one played knight. */
export const DUO_KNIGHT_TOKENS = 2;
/**
 * Whether a development card may be played between the two production rolls.
 * The official FAQ (Traders & Barbarians, question 31) says yes.
 */
export const DUO_DEV_BETWEEN_ROLLS = true;

export const isNeutralOwner = (owner: number) =>
  (DUO_NEUTRALS as readonly number[]).includes(owner);

export const duoSupply = (duo: Pick<DuoState, "tokens">) =>
  DUO_TOKEN_TOTAL - duo.tokens.reduce((n, t) => n + t, 0);

/**
 * Starting intersections of the two neutral settlements, as drawn in the rulebook:
 * the bottom corner of the middle hex in the top row, and its mirror image, the top
 * corner of the middle hex in the bottom row.
 */
export function duoNeutralStarts(board: Board): [number, number] {
  const rows = board.tiles.map((t) => t.r),
    top = Math.min(...rows),
    bottom = Math.max(...rows);
  const corner = (r: number, down: boolean) => {
    const row = board.tiles.filter((t) => t.r === r),
      middle = row[(row.length - 1) / 2];
    return middle.vertices
      .map((id) => board.vertices[id])
      .reduce((a, b) => ((down ? b.y > a.y : b.y < a.y) ? b : a)).id;
  };
  return [corner(top, true), corner(bottom, false)];
}

/** Trade tokens a settlement on this intersection earns: desert 2, coast 1, both 3. */
export function duoTokenGain(board: Board, vertex: number) {
  const tiles = board.vertices[vertex].tiles;
  return (
    (tiles.some((t) => board.tiles[t].resource === "desert") ? 2 : 0) + (tiles.length < 3 ? 1 : 0)
  );
}
