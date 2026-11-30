import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { WalletMode } from "@hilball/shared-types";
import { assertDemoOnly } from "@hilball/wallet-ledger";

describe("settlement-worker gates", () => {
  it("allows DEMO and rejects REAL", () => {
    assert.doesNotThrow(() => assertDemoOnly(WalletMode.DEMO));
    assert.throws(() => assertDemoOnly(WalletMode.REAL));
  });
});
