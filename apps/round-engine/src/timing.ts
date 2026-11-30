/**
 * Round phase durations. Production floors match Phase 3 kickoff:
 * BETTING_OPEN ≥ 15s, BETTING_CLOSED = 3s, RESULTS = 5s.
 */
export interface RoundTimingConfig {
  bettingOpenMs: number;
  bettingClosedMs: number;
  resultsMs: number;
  /** Multiplier tick interval while RUNNING. */
  tickIntervalMs: number;
}

export const PRODUCTION_TIMING: RoundTimingConfig = {
  bettingOpenMs: 15_000,
  bettingClosedMs: 3_000,
  resultsMs: 5_000,
  tickIntervalMs: 100,
};

/** Fast timings for unit tests (still ordered correctly). */
export const TEST_TIMING: RoundTimingConfig = {
  bettingOpenMs: 15,
  bettingClosedMs: 3,
  resultsMs: 5,
  tickIntervalMs: 5,
};

export function assertTimingConfig(timing: RoundTimingConfig): void {
  if (timing.bettingOpenMs < 15_000 && process.env.NODE_ENV === "production") {
    throw new Error("BETTING_OPEN must be >= 15s in production");
  }
  if (timing.bettingOpenMs <= 0 || timing.bettingClosedMs <= 0 || timing.resultsMs <= 0) {
    throw new Error("round phase durations must be positive");
  }
  if (timing.tickIntervalMs <= 0) {
    throw new Error("tickIntervalMs must be positive");
  }
}
