import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cashOutPayoutMinor, toMultiplierBp } from "@hilball/game-math";

describe("suite — game-math payout invariants", () => {
  it("never returns fractional minor units", () => {
    for (const [stake, mult] of [
      [1, 101],
      [99, 133],
      [10_000, 250],
      [7, 1_000_000],
    ] as const) {
      const payout = cashOutPayoutMinor(stake, toMultiplierBp(mult));
      assert.equal(Number.isInteger(payout), true);
      assert.ok(payout >= 0);
    }
  });

  it("rejects invalid stakes and multipliers", () => {
    assert.throws(() => cashOutPayoutMinor(-1, toMultiplierBp(100)));
    assert.throws(() => cashOutPayoutMinor(10.5 as never, toMultiplierBp(100)));
    assert.throws(() => toMultiplierBp(99));
  });
});
