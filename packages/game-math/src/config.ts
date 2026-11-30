/**
 * Versioned mathematics parameters for HILBALL crash outcomes.
 * Config is independent of player identity and stake size.
 */

/** Multiplier in hundredths (100 = 1.00x, 250 = 2.50x). */
export type MultiplierBp = number & { readonly __brand: "MultiplierBp" };

export function toMultiplierBp(value: number): MultiplierBp {
  if (!Number.isInteger(value) || value < 100) {
    throw new Error("MultiplierBp must be an integer >= 100 (1.00x)");
  }
  return value as MultiplierBp;
}

export interface MathConfig {
  /** Stable config id persisted on rounds / proofs (e.g. "math-v1"). */
  version: string;
  /**
   * House edge in basis points of probability mass (100 = 1%).
   * RTP (return-to-player) ≈ 10_000 − houseEdgeBps under the documented formula.
   */
  houseEdgeBps: number;
  /** Minimum crash / cash-out multiplier (hundredths). */
  minMultiplierBp: MultiplierBp;
  /** Hard cap on crash multiplier (hundredths). */
  maxMultiplierBp: MultiplierBp;
  /**
   * Display-curve growth: multiplier ≈ e^(growthPerSecond * t) in continuous time,
   * sampled for ticks. Does not decide outcomes.
   */
  growthPerSecond: number;
}

/** Default production math parameters (Phase 3). */
export const MATH_CONFIG_V1: MathConfig = {
  version: "math-v1",
  houseEdgeBps: 100, // 1% house edge → ~99% RTP
  minMultiplierBp: toMultiplierBp(100),
  maxMultiplierBp: toMultiplierBp(1_000_000), // 10_000.00x
  growthPerSecond: 0.06,
};

const REGISTRY: Record<string, MathConfig> = {
  [MATH_CONFIG_V1.version]: MATH_CONFIG_V1,
};

export function getMathConfig(version: string = MATH_CONFIG_V1.version): MathConfig {
  const cfg = REGISTRY[version];
  if (!cfg) {
    throw new Error(`Unknown math config version: ${version}`);
  }
  return cfg;
}

export function listMathConfigVersions(): string[] {
  return Object.keys(REGISTRY);
}

/** Documented RTP in basis points for a config (10_000 = 100%). */
export function rtpBps(config: MathConfig = MATH_CONFIG_V1): number {
  return 10_000 - config.houseEdgeBps;
}
