import { createHash, randomBytes } from "node:crypto";
import {
  MATH_CONFIG_V1,
  elapsedMsForMultiplier,
  generateServerSeed,
  multiplierAtElapsedMs,
  sampleCrashOutcome,
  type MathConfig,
  type MultiplierBp,
} from "@hilball/game-math";
import { RoundStatus } from "@hilball/shared-types";
import type { RoundBroadcast } from "./broadcast.js";
import type { RoundStore } from "./store.js";
import { PRODUCTION_TIMING, assertTimingConfig, type RoundTimingConfig } from "./timing.js";

export interface RoundEngineOptions {
  store: RoundStore;
  broadcast: RoundBroadcast;
  timing?: RoundTimingConfig;
  mathConfig?: MathConfig;
  /** Injectable sleep for tests. */
  sleep?: (ms: number) => Promise<void>;
  /** Injectable clock. */
  now?: () => Date;
  /** Stop after this many rounds (tests). Omit for infinite loop. */
  maxRounds?: number;
  /**
   * When true, the engine waits before opening the next round (admin pause).
   * In-flight rounds still complete.
   */
  isPaused?: () => Promise<boolean>;
  /** How often to re-check pause while waiting (default 2s). */
  pausePollMs?: number;
}

function createRoundId(now: Date): string {
  const stamp = now.toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
  const entropy = randomBytes(4).toString("hex");
  return `rnd_${stamp}_${entropy}`;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Server-authoritative round state machine:
 * BETTING_OPEN → BETTING_CLOSED → RUNNING → CRASHED → SETTLEMENT → RESULTS → (next round)
 *
 * Animation never decides outcomes. Crash point is sampled from CSPRNG at round create
 * and committed via serverSeedHash before bets close.
 */
export class RoundEngine {
  private readonly store: RoundStore;
  private readonly broadcast: RoundBroadcast;
  private readonly timing: RoundTimingConfig;
  private readonly mathConfig: MathConfig;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly now: () => Date;
  private readonly maxRounds?: number;
  private readonly isPaused?: () => Promise<boolean>;
  private readonly pausePollMs: number;
  private stopped = false;

  constructor(options: RoundEngineOptions) {
    this.store = options.store;
    this.broadcast = options.broadcast;
    this.timing = options.timing ?? PRODUCTION_TIMING;
    this.mathConfig = options.mathConfig ?? MATH_CONFIG_V1;
    this.sleep = options.sleep ?? defaultSleep;
    this.now = options.now ?? (() => new Date());
    this.maxRounds = options.maxRounds;
    this.isPaused = options.isPaused;
    this.pausePollMs = options.pausePollMs ?? 2000;
    assertTimingConfig(this.timing);
  }

  stop(): void {
    this.stopped = true;
  }

  async run(): Promise<void> {
    let completed = 0;
    while (!this.stopped) {
      await this.waitWhilePaused();
      if (this.stopped) break;
      await this.runOneRound();
      completed += 1;
      if (this.maxRounds !== undefined && completed >= this.maxRounds) {
        break;
      }
    }
  }

  private async waitWhilePaused(): Promise<void> {
    if (!this.isPaused) return;
    while (!this.stopped && (await this.isPaused())) {
      await this.sleep(this.pausePollMs);
    }
  }

  async runOneRound(): Promise<string> {
    const openedAt = this.now();
    const serverSeed = generateServerSeed();
    const outcome = sampleCrashOutcome(serverSeed, this.mathConfig);
    const roundId = createRoundId(openedAt);

    await this.store.createRoundWithProof({
      id: roundId,
      mathConfigVersion: outcome.mathConfigVersion,
      serverSeedHash: outcome.serverSeedHash,
      crashMultiplierBp: outcome.crashMultiplierBp,
      serverSeed: outcome.serverSeed,
      bettingOpenedAt: openedAt,
    });

    await this.broadcast.publishLifecycle({
      type: "round_lifecycle",
      event: "round_created",
      roundId,
      status: RoundStatus.BETTING_OPEN,
      serverTime: openedAt.toISOString(),
      serverSeedHash: outcome.serverSeedHash,
    });
    await this.broadcast.publishLifecycle({
      type: "round_lifecycle",
      event: "betting_open",
      roundId,
      status: RoundStatus.BETTING_OPEN,
      serverTime: openedAt.toISOString(),
      serverSeedHash: outcome.serverSeedHash,
    });

    await this.sleep(this.timing.bettingOpenMs);
    if (this.stopped) return roundId;

    const closedAt = this.now();
    await this.store.updateRound(roundId, {
      status: RoundStatus.BETTING_CLOSED,
      bettingClosedAt: closedAt,
    });
    await this.broadcast.publishLifecycle({
      type: "round_lifecycle",
      event: "betting_closed",
      roundId,
      status: RoundStatus.BETTING_CLOSED,
      serverTime: closedAt.toISOString(),
    });

    await this.sleep(this.timing.bettingClosedMs);
    if (this.stopped) return roundId;

    const startedAt = this.now();
    await this.store.updateRound(roundId, {
      status: RoundStatus.RUNNING,
      startedAt,
    });
    await this.broadcast.publishLifecycle({
      type: "round_lifecycle",
      event: "running",
      roundId,
      status: RoundStatus.RUNNING,
      serverTime: startedAt.toISOString(),
    });

    await this.runMultiplierTicks(roundId, outcome.crashMultiplierBp);

    const crashedAt = this.now();
    await this.store.updateRound(roundId, {
      status: RoundStatus.CRASHED,
      crashMultiplierBp: outcome.crashMultiplierBp,
      crashedAt,
    });
    await this.store.revealProof(roundId, outcome.serverSeed, crashedAt);
    await this.broadcast.publishLifecycle({
      type: "round_lifecycle",
      event: "crashed",
      roundId,
      status: RoundStatus.CRASHED,
      serverTime: crashedAt.toISOString(),
      crashMultiplierBp: outcome.crashMultiplierBp,
      serverSeedHash: outcome.serverSeedHash,
      serverSeed: outcome.serverSeed,
    });

    // Settlement stub — Phase 6/7 own wallet settlement. Mark phase only.
    const settledAt = this.now();
    await this.store.updateRound(roundId, {
      status: RoundStatus.SETTLEMENT,
      settledAt,
    });
    await this.broadcast.publishLifecycle({
      type: "round_lifecycle",
      event: "settlement",
      roundId,
      status: RoundStatus.SETTLEMENT,
      serverTime: settledAt.toISOString(),
      crashMultiplierBp: outcome.crashMultiplierBp,
    });

    const resultsAt = this.now();
    await this.store.updateRound(roundId, {
      status: RoundStatus.RESULTS,
      resultsAt,
    });
    await this.broadcast.publishLifecycle({
      type: "round_lifecycle",
      event: "results",
      roundId,
      status: RoundStatus.RESULTS,
      serverTime: resultsAt.toISOString(),
      crashMultiplierBp: outcome.crashMultiplierBp,
      serverSeed: outcome.serverSeed,
      serverSeedHash: outcome.serverSeedHash,
    });

    await this.sleep(this.timing.resultsMs);

    await this.broadcast.publishLifecycle({
      type: "round_lifecycle",
      event: "round_complete",
      roundId,
      status: RoundStatus.RESULTS,
      serverTime: this.now().toISOString(),
      crashMultiplierBp: outcome.crashMultiplierBp,
    });

    return roundId;
  }

  private async runMultiplierTicks(roundId: string, crashBp: MultiplierBp): Promise<void> {
    const crashElapsedMs = elapsedMsForMultiplier(crashBp, this.mathConfig);
    let elapsed = 0;

    while (elapsed < crashElapsedMs) {
      if (this.stopped) return;
      const step = Math.min(this.timing.tickIntervalMs, crashElapsedMs - elapsed);
      await this.sleep(step);
      elapsed += step;
      const multiplierBp = Math.min(
        multiplierAtElapsedMs(elapsed, this.mathConfig),
        crashBp,
      );
      await this.broadcast.publishTick({
        type: "multiplier_tick",
        roundId,
        multiplierBp,
        elapsedMs: elapsed,
        serverTime: this.now().toISOString(),
      });
    }
  }
}

/** Deterministic id helper exported for tests. */
export function hashRoundMaterial(parts: string[]): string {
  return createHash("sha256").update(parts.join("|")).digest("hex").slice(0, 16);
}
