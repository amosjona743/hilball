import {
  type MathConfig,
  type MultiplierBp,
  MATH_CONFIG_V1,
  getMathConfig,
  toMultiplierBp,
} from "./config.js";
import { hashServerSeed, uniformFromServerSeed } from "./seed.js";

export interface CrashOutcome {
  crashMultiplierBp: MultiplierBp;
  serverSeed: string;
  serverSeedHash: string;
  mathConfigVersion: string;
  /** Uniform [0,1) float that drove the outcome (audit aid; not a secret). */
  uniform: number;
}

/**
 * Sample crash multiplier from a CSPRNG server seed.
 *
 * Formula (documented in mathematics-disclosure):
 *   U ~ Uniform[0, 1) derived from SHA-256(serverSeed)
 *   raw = (1 − e) / (1 − U)   where e = houseEdgeBps / 10_000
 *   crashBp = clamp(floor(raw × 100), minBp, maxBp)
 *
 * Independent of player identity and stake. Animation must never call this.
 */
export function sampleCrashOutcome(
  serverSeed: string,
  config: MathConfig = MATH_CONFIG_V1,
): CrashOutcome {
  const e = config.houseEdgeBps / 10_000;
  if (!(e >= 0 && e < 1)) {
    throw new Error("houseEdgeBps must satisfy 0 <= e < 10_000");
  }

  const uniform = uniformFromServerSeed(serverSeed);
  const denom = 1 - uniform;
  // When denom is extremely small, raw → ∞; clamp via maxMultiplierBp.
  const raw = denom <= Number.EPSILON ? Number.POSITIVE_INFINITY : (1 - e) / denom;
  const floored = Math.floor(raw * 100);
  const clamped = Math.min(Math.max(floored, config.minMultiplierBp), config.maxMultiplierBp);

  return {
    crashMultiplierBp: toMultiplierBp(clamped),
    serverSeed,
    serverSeedHash: hashServerSeed(serverSeed),
    mathConfigVersion: config.version,
    uniform,
  };
}

export interface OutcomeProofInput {
  serverSeed: string;
  serverSeedHash: string;
  crashMultiplierBp: number;
  mathConfigVersion: string;
}

/**
 * Verify a revealed outcome proof: hash commitment + deterministic crash replay.
 */
export function verifyCrashOutcome(proof: OutcomeProofInput): boolean {
  try {
    if (hashServerSeed(proof.serverSeed) !== proof.serverSeedHash) {
      return false;
    }
    const config = getMathConfig(proof.mathConfigVersion);
    const replay = sampleCrashOutcome(proof.serverSeed, config);
    return replay.crashMultiplierBp === proof.crashMultiplierBp;
  } catch {
    return false;
  }
}

/**
 * Instantaneous display multiplier at elapsed running time.
 * Cosmetic only — cash-outs / crash use server authority, not this curve alone.
 */
export function multiplierAtElapsedMs(
  elapsedMs: number,
  config: MathConfig = MATH_CONFIG_V1,
): MultiplierBp {
  if (elapsedMs < 0) {
    throw new Error("elapsedMs must be >= 0");
  }
  const seconds = elapsedMs / 1000;
  const raw = Math.exp(config.growthPerSecond * seconds);
  const bp = Math.floor(raw * 100);
  return toMultiplierBp(Math.min(Math.max(bp, config.minMultiplierBp), config.maxMultiplierBp));
}

/**
 * Invert the display curve: elapsed ms when the curve first reaches targetBp.
 * Used by the round engine to schedule the crash moment for a known crash point.
 */
export function elapsedMsForMultiplier(
  targetBp: number,
  config: MathConfig = MATH_CONFIG_V1,
): number {
  if (!Number.isInteger(targetBp) || targetBp < config.minMultiplierBp) {
    throw new Error("targetBp must be an integer >= minMultiplierBp");
  }
  if (targetBp === config.minMultiplierBp) {
    return 0;
  }
  const ratio = targetBp / 100;
  const seconds = Math.log(ratio) / config.growthPerSecond;
  // Ceil so floor(exp(...) * 100) reaches targetBp despite fixed-point truncation.
  return Math.max(0, Math.ceil(seconds * 1000));
}
