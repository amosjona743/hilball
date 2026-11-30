import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  cashOutPayoutMinor,
  MATH_CONFIG_V1,
  multiplierAtElapsedMs,
  toMultiplierBp,
} from "@hilball/game-math";
import { validatePlaceBetInput } from "@hilball/validation";

/**
 * Pure-logic coverage for demo betting rules used by BetsService.
 * Full Prisma integration is covered in staging; CI stays DB-free.
 */
describe("demo bet math authority", () => {
  it("computes cash-out payout in integer minor units", () => {
    assert.equal(cashOutPayoutMinor(1_000, toMultiplierBp(250)), 2_500);
  });

  it("derives live multiplier from elapsed ms (server clock)", () => {
    const bp = multiplierAtElapsedMs(1_000, MATH_CONFIG_V1);
    assert.ok(Number.isInteger(bp));
    assert.ok(bp >= MATH_CONFIG_V1.minMultiplierBp);
  });

  it("rejects invalid place-bet panel indexes", () => {
    const bad = validatePlaceBetInput({
      roundId: "rnd_20260301_abcdef12",
      panelIndex: 2,
      stakeMinor: 500,
      idempotencyKey: "idem-xyz-001",
    });
    assert.equal(bad.ok, false);
  });

  it("accepts place-bet without idempotencyKey (server may mint one)", () => {
    const ok = validatePlaceBetInput({
      roundId: "rnd_20260301_abcdef12",
      panelIndex: 0,
      stakeMinor: 500,
    });
    assert.equal(ok.ok, true);
  });
});
