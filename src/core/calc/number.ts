/** Rounds away floating point noise, so 0.1 + 0.2 shows as 0.3. */
export function formatNumber(value: number): string {
  if (Number.isSafeInteger(value)) return String(value);
  return String(Number(value.toPrecision(12)));
}

/**
 * Two whole numbers are compared exactly. Anything else gets a tiny margin for rounding noise, as
 * a share of the numbers themselves, so 0 is not accepted for an answer such as 1.6e-19.
 */
export function isWithin(value: number, expected: number, tolerance: number): boolean {
  const difference = Math.abs(value - expected);
  if (tolerance === 0 && Number.isSafeInteger(value) && Number.isSafeInteger(expected)) {
    return difference === 0;
  }
  const scale = expected === 0 ? 0.01 : Math.max(Math.abs(value), Math.abs(expected));
  return difference <= tolerance + scale * 1e-10;
}

/** Reads `0.01` as an absolute tolerance and `1%` as a share of the expected answer. */
export function absoluteTolerance(tolerance: string, expected: number): number {
  const amount = Number.parseFloat(tolerance);
  return tolerance.trim().endsWith("%") ? (amount / 100) * Math.abs(expected) : amount;
}
