import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { toMinorUnits, WalletMode } from "./index.js";

describe("toMinorUnits", () => {
  it("accepts integers", () => {
    assert.equal(toMinorUnits(1000), 1000);
  });

  it("rejects non-integers", () => {
    assert.throws(() => toMinorUnits(10.5));
  });
});

describe("WalletMode", () => {
  it("exposes DEMO as the Phase 1 path", () => {
    assert.equal(WalletMode.DEMO, "DEMO");
  });
});
