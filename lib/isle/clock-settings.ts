export type GameClock = {
  key: string;
  startedAt: number;
  deadline: number;
  durationMs: number;
  remainingMs: number;
  ending: boolean;
};
export function validClockSettings(turn: unknown, step: unknown) {
  return (
    typeof turn === "number" &&
    Number.isInteger(turn) &&
    (turn === 0 || (turn >= 30 && turn <= 900)) &&
    typeof step === "number" &&
    Number.isInteger(step) &&
    step >= 30 &&
    step <= 180
  );
}
