import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { LedgerEntryType, WalletMode, toMinorUnits } from "@hilball/shared-types";
import { applyHold, assertDemoOnly, creditWin, draftDemoTopUp, releaseHold } from "./index.js";

function demoBalance(available = 10_000, held = 0) {
  return {
    walletId: "w1",
    mode: WalletMode.DEMO,
    availableMinor: toMinorUnits(available),
    heldMinor: toMinorUnits(held),
    currency: "USD",
  };
}

describe("assertDemoOnly", () => {
  it("allows DEMO", () => {
    assert.doesNotThrow(() => assertDemoOnly(WalletMode.DEMO));
  });

  it("blocks REAL", () => {
    assert.throws(() => assertDemoOnly(WalletMode.REAL));
  });
});

describe("applyHold / releaseHold / creditWin", () => {
  it("holds and pays out in minor units", () => {
    const held = applyHold(demoBalance(), 1_000);
    assert.equal(held.availableMinor, 9_000);
    assert.equal(held.heldMinor, 1_000);

    const won = creditWin(held, 2_500, 1_000);
    assert.equal(won.availableMinor, 11_500);
    assert.equal(won.heldMinor, 0);
  });

  it("releases a hold back to available without payout", () => {
    const held = applyHold(demoBalance(), 2_000);
    const released = releaseHold(held, 2_000);
    assert.equal(released.availableMinor, 10_000);
    assert.equal(released.heldMinor, 0);
  });

  it("rejects non-integer or oversize stakes", () => {
    assert.throws(() => applyHold(demoBalance(), 1.5));
    assert.throws(() => applyHold(demoBalance(), 0));
    assert.throws(() => applyHold(demoBalance(), 20_000));
  });

  it("rejects REAL wallet mutations", () => {
    const real = { ...demoBalance(), mode: WalletMode.REAL };
    assert.throws(() => applyHold(real, 100));
    assert.throws(() => releaseHold({ ...real, heldMinor: toMinorUnits(100) }, 100));
    assert.throws(() => creditWin({ ...real, heldMinor: toMinorUnits(100) }, 200, 100));
  });
});

describe("draftDemoTopUp", () => {
  it("builds an idempotent DEMO_TOP_UP ledger draft", () => {
    const draft = draftDemoTopUp("w1", 5_000, "topup-1");
    assert.equal(draft.type, LedgerEntryType.DEMO_TOP_UP);
    assert.equal(draft.amountMinor, 5_000);
    assert.equal(draft.idempotencyKey, "topup-1");
  });

  it("rejects non-positive amounts", () => {
    assert.throws(() => draftDemoTopUp("w1", 0, "k"));
    assert.throws(() => draftDemoTopUp("w1", 1.25, "k"));
  });
});
