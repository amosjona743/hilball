/**
 * HILBALL crash mathematics (server-authoritative).
 *
 * Multipliers are dimensionless ratios in fixed-point hundredths
 * (100 = 1.00x). Payout amounts are always integer minor units.
 * Outcomes are independent of player identity and stake.
 */

export {
  type MathConfig,
  type MultiplierBp,
  MATH_CONFIG_V1,
  getMathConfig,
  listMathConfigVersions,
  rtpBps,
  toMultiplierBp,
} from "./config.js";

export { generateServerSeed, hashServerSeed, uniformFromServerSeed } from "./seed.js";

export {
  type CrashOutcome,
  type OutcomeProofInput,
  sampleCrashOutcome,
  verifyCrashOutcome,
  multiplierAtElapsedMs,
  elapsedMsForMultiplier,
} from "./crash.js";

export { cashOutPayoutMinor } from "./payout.js";

import type { MultiplierBp } from "./config.js";
import { sampleCrashOutcome } from "./crash.js";

/**
 * Legacy numeric-seed helper for early stubs.
 * Prefer generateServerSeed + sampleCrashOutcome.
 */
export function sampleCrashPointBp(seed: number): MultiplierBp {
  const hex = Buffer.alloc(32);
  hex.writeDoubleBE(seed, 0);
  return sampleCrashOutcome(hex.toString("hex")).crashMultiplierBp;
}
