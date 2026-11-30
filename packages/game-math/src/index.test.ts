import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  cashOutPayoutMinor,
  multiplierAtElapsedMs,
  sampleCrashPointBp,
  toMultiplierBp,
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
});

describe("sampleCrashPointBp", () => {
  it("returns a value >= 1.00x", () => {
    assert.ok(sampleCrashPointBp(42) >= 100);
  });
});
