// Shared by the UI audit's per-game state drivers. Local test rooms only.

/** One browser's view of one room: the room code and that player's Cookie header value. */
export type Viewer = { code: string; cookie: string };

/**
 * The room states the audit photographs for each game. Every state must stay put while it is
 * being captured, so the rooms have no running timers and no AI players waiting to move.
 */
export type States = {
  /** A waiting room before the game starts, seen by the host, with at least one other player in it. */
  lobby: Viewer;
  /** A started game, seen by the player who has to act now. */
  myTurn: Viewer;
  /** A started game, seen by a player who is waiting for someone else. */
  waiting: Viewer;
  /** A started game, seen by a player who must make a choice before play can continue. */
  forced: Viewer;
  /** A finished game, seen by one of its players. */
  result: Viewer;
  /** One line per state saying what the page should show, for the audit report. */
  notes: Record<"lobby" | "myTurn" | "waiting" | "forced" | "result", string>;
};

export type Prepare = (origin: string) => Promise<States>;
