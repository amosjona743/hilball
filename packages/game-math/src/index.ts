/**
 * HILBALL crash mathematics (server-authoritative).
 *
 * Multipliers are dimensionless ratios expressed in fixed-point basis points
 * where 100 = 1.00x. Payout amounts are always computed in integer minor units.
 */

/** Multiplier in hundredths (100 = 1.00x, 250 = 2.50x). */
export type MultiplierBp = number & { readonly __brand: "MultiplierBp" };

export function toMultiplierBp(value: number): MultiplierBp {
  if (!Number.isInteger(value) || value < 100) {
    throw new Error("MultiplierBp must be an integer >= 100 (1.00x)");
  }
  return value as MultiplierBp;
}

/**
 * Instantaneous multiplier curve stub.
 * Real curve/seeded crash point come in later phases; this is a deterministic placeholder.
 */
export function multiplierAtElapsedMs(elapsedMs: number): MultiplierBp {
  if (elapsedMs < 0) {
    throw new Error("elapsedMs must be >= 0");
  }
  // Placeholder growth: ~1.00x + 0.01x per 100ms, capped for stub safety.
  const growth = Math.floor(elapsedMs / 100);
  return toMultiplierBp(Math.min(100 + growth, 100_000));
}

/**
 * Compute cash-out payout in integer minor units.
 * payout = floor(stakeMinor * multiplierBp / 100)
 */
export function cashOutPayoutMinor(stakeMinor: number, multiplierBp: MultiplierBp): number {
  if (!Number.isInteger(stakeMinor) || stakeMinor < 0) {
    throw new Error("stakeMinor must be a non-negative integer (minor units)");
  }
  return Math.floor((stakeMinor * multiplierBp) / 100);
}

/**
 * Placeholder crash-point sampler. Server owns the real seed later.
 * Returns a multiplier in hundredths between 1.00x and 100.00x for stub runs.
 */
export function sampleCrashPointBp(seed: number): MultiplierBp {
  const x = Math.abs(Math.sin(seed) * 10_000);
  const bp = 100 + Math.floor(x % 9900);
  return toMultiplierBp(bp);
}
