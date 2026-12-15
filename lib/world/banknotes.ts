import { worldError } from "./messages";
const DENOMINATIONS = [500, 100, 50, 20, 10, 5, 1];
export const startingNotes = () =>
  [
    500,
    500,
    100,
    100,
    50,
    50,
    ...Array(6).fill(20),
    ...Array(5).fill(10),
    ...Array(5).fill(5),
    ...Array(5).fill(1),
  ] as number[];
export function change(amount: number) {
  const result: number[] = [];
  for (const d of DENOMINATIONS)
    while (amount >= d) {
      amount -= d;
      result.push(d);
    }
  return result;
}
// Pay with existing notes, breaking only the last note if necessary. The bank gives change.
export function tender(notes: number[], amount: number) {
  if (!Number.isSafeInteger(amount) || amount < 0 || notes.reduce((a, b) => a + b, 0) < amount)
    throw worldError("world.err.noCash");
  const remaining = [...notes].sort((a, b) => a - b);
  let paid = 0;
  while (paid < amount) paid += remaining.shift()!;
  remaining.push(...change(paid - amount));
  return remaining;
}
