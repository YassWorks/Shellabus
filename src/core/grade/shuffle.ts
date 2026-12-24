/** Mulberry32: small, fast and the same everywhere for the same seed. */
function randomFrom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The indices 0 to `length - 1` in an order that depends only on the seed. */
export function shuffledIndices(length: number, seed: number): number[] {
  const random = randomFrom(seed);
  const indices = Array.from({ length }, (_, i) => i);
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [indices[i], indices[j]] = [indices[j]!, indices[i]!];
  }
  return indices;
}

/** Like `shuffledIndices`, but never the original order. Needs at least two items. */
export function disorderedIndices(length: number, seed: number): number[] {
  const indices = shuffledIndices(length, seed);
  if (indices.every((value, i) => value === i)) indices.push(indices.shift()!);
  return indices;
}
