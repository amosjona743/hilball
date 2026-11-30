import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { WalletMode, toMinorUnits } from "@hilball/shared-types";
import { applyHold, assertDemoOnly, creditWin } from "./index.js";

describe("assertDemoOnly", () => {
  it("allows DEMO", () => {
    assert.doesNotThrow(() => assertDemoOnly(WalletMode.DEMO));
  });

  it("blocks REAL", () => {
    assert.throws(() => assertDemoOnly(WalletMode.REAL));
  });
});

describe("applyHold / creditWin", () => {
  it("holds and pays out in minor units", () => {
    const start = {
      walletId: "w1",
      mode: WalletMode.DEMO,
      availableMinor: toMinorUnits(10_000),
      heldMinor: toMinorUnits(0),
      currency: "USD",
    };
    const held = applyHold(start, 1_000);
    assert.equal(held.availableMinor, 9_000);
    assert.equal(held.heldMinor, 1_000);

    const won = creditWin(held, 2_500, 1_000);
    assert.equal(won.availableMinor, 11_500);
    assert.equal(won.heldMinor, 0);
  });
});
