import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  MATH_CONFIG_V1,
  cashOutPayoutMinor,
  elapsedMsForMultiplier,
  generateServerSeed,
  getMathConfig,
  hashServerSeed,
  multiplierAtElapsedMs,
  rtpBps,
  sampleCrashOutcome,
  sampleCrashPointBp,
  toMultiplierBp,
  uniformFromServerSeed,
  verifyCrashOutcome,
} from "./index.js";

describe("cashOutPayoutMinor", () => {
  it("computes integer minor-unit payouts", () => {
    assert.equal(cashOutPayoutMinor(1000, toMultiplierBp(250)), 2500);
  });

  it("floors fractional results", () => {
    assert.equal(cashOutPayoutMinor(101, toMultiplierBp(150)), 151);
  });
});

describe("multiplierAtElapsedMs", () => {
  it("starts at 1.00x", () => {
    assert.equal(multiplierAtElapsedMs(0), 100);
  });

  it("grows over time and inverts via elapsedMsForMultiplier", () => {
    const target = toMultiplierBp(200);
    const ms = elapsedMsForMultiplier(target);
    assert.ok(ms > 0);
    assert.ok(multiplierAtElapsedMs(ms) >= 200);
  });
});

describe("CSPRNG seeds and crash sampling", () => {
  it("hashes and verifies a crash outcome", () => {
    const serverSeed = generateServerSeed();
    const outcome = sampleCrashOutcome(serverSeed);
    assert.equal(outcome.serverSeedHash, hashServerSeed(serverSeed));
    assert.ok(outcome.crashMultiplierBp >= MATH_CONFIG_V1.minMultiplierBp);
    assert.ok(outcome.crashMultiplierBp <= MATH_CONFIG_V1.maxMultiplierBp);
    assert.equal(
      verifyCrashOutcome({
        serverSeed: outcome.serverSeed,
        serverSeedHash: outcome.serverSeedHash,
        crashMultiplierBp: outcome.crashMultiplierBp,
        mathConfigVersion: outcome.mathConfigVersion,
      }),
      true,
    );
  });

  it("rejects tampered crash multipliers", () => {
    const serverSeed = generateServerSeed();
    const outcome = sampleCrashOutcome(serverSeed);
    assert.equal(
      verifyCrashOutcome({
        serverSeed: outcome.serverSeed,
        serverSeedHash: outcome.serverSeedHash,
        crashMultiplierBp: outcome.crashMultiplierBp + 1,
        mathConfigVersion: outcome.mathConfigVersion,
      }),
      false,
    );
  });

  it("is deterministic for a fixed seed", () => {
    const seed = "a".repeat(64);
    const a = sampleCrashOutcome(seed);
    const b = sampleCrashOutcome(seed);
    assert.equal(a.crashMultiplierBp, b.crashMultiplierBp);
    assert.equal(a.uniform, uniformFromServerSeed(seed));
  });

  it("legacy sampleCrashPointBp returns >= 1.00x", () => {
    assert.ok(sampleCrashPointBp(42) >= 100);
  });
});

describe("math config versioning", () => {
  it("exposes math-v1 with ~99% RTP", () => {
    assert.equal(getMathConfig().version, "math-v1");
    assert.equal(rtpBps(), 9900);
  });
});

describe("statistical smoke — survival curve", () => {
  it("P(crash > x) is roughly (1-e)/x for moderate x", () => {
    const e = MATH_CONFIG_V1.houseEdgeBps / 10_000;
    const n = 4_000;
    const thresholds = [150, 200, 300, 500]; // 1.50x, 2.00x, 3.00x, 5.00x

    for (const xBp of thresholds) {
      let above = 0;
      for (let i = 0; i < n; i++) {
        const outcome = sampleCrashOutcome(generateServerSeed());
        if (outcome.crashMultiplierBp > xBp) above += 1;
      }
      const empirical = above / n;
      const expected = (1 - e) / (xBp / 100);
      // Loose band — smoke test, not a formal certification suite.
      assert.ok(
        Math.abs(empirical - expected) < 0.05,
        `x=${xBp / 100}x empirical=${empirical.toFixed(4)} expected=${expected.toFixed(4)}`,
      );
    }
  });
});
