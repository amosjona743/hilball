import type { MultiplierBp } from "./config.js";

/**
 * Compute cash-out payout in integer minor units.
 * payout = floor(stakeMinor * multiplierBp / 100)
 *
 * Never uses floating-point money; stake must already be integer minor units.
 */
export function cashOutPayoutMinor(stakeMinor: number, multiplierBp: MultiplierBp): number {
  if (!Number.isInteger(stakeMinor) || stakeMinor < 0) {
    throw new Error("stakeMinor must be a non-negative integer (minor units)");
  }
  if (!Number.isInteger(multiplierBp) || multiplierBp < 100) {
    throw new Error("multiplierBp must be an integer >= 100");
  }
  return Math.floor((stakeMinor * multiplierBp) / 100);
}
