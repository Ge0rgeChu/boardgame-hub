const RANGE = 0x100000000;
export function secureRandom() {
  return crypto.getRandomValues(new Uint32Array(1))[0] / RANGE;
}
// Reject the incomplete bucket: every accepted integer has exactly the same number of inputs.
export function uniformIndex(
  size: number,
  draw = () => crypto.getRandomValues(new Uint32Array(1))[0],
) {
  if (!Number.isSafeInteger(size) || size < 1 || size > RANGE)
    throw new Error("Invalid random range");
  const limit = RANGE - (RANGE % size);
  let value: number;
  do {
    value = draw();
  } while (value >= limit);
  return value % size;
}
export function randomIndex(size: number, random = secureRandom) {
  return random === secureRandom ? uniformIndex(size) : Math.floor(random() * size);
}
export function rollDice(random = secureRandom): [number, number] {
  return [1 + randomIndex(6, random), 1 + randomIndex(6, random)];
}
