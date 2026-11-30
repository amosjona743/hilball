/** Input validation helpers. Amounts must be integer minor units. */

export function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

export function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

export function assertCurrencyCode(code: string): void {
  if (!/^[A-Z]{3}$/.test(code)) {
    throw new Error("currency must be a 3-letter ISO-like code");
  }
}

export function assertStakeMinor(stakeMinor: number, minMinor: number, maxMinor: number): void {
  if (!isPositiveInteger(stakeMinor)) {
    throw new Error("stake must be a positive integer (minor units)");
  }
  if (stakeMinor < minMinor || stakeMinor > maxMinor) {
    throw new Error(`stake must be between ${minMinor} and ${maxMinor} minor units`);
  }
}
