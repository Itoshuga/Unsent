// xorshift32-v1, stable across runtimes. This is narrative randomness, never security.
export function drawRandom(previousState: number): {
  readonly previousState: number;
  readonly nextState: number;
  readonly value: number;
} {
  if (
    !Number.isInteger(previousState) ||
    previousState < 1 ||
    previousState > 0xffffffff
  )
    throw new Error("Invalid xorshift32 state.");
  let next = previousState;
  next ^= next << 13;
  next ^= next >>> 17;
  next ^= next << 5;
  const nextState = next >>> 0;
  return { previousState, nextState, value: nextState / 0x100000000 };
}
