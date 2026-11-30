import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatMultiplierBp,
  parseStakeMajorToMinor,
  previewPayoutMinor,
} from "./format";

describe("format helpers", () => {
  it("formats multipliers from hundredths", () => {
    assert.equal(formatMultiplierBp(100), "1.00x");
    assert.equal(formatMultiplierBp(250), "2.50x");
  });

  it("parses major stake strings to minor units", () => {
    assert.equal(parseStakeMajorToMinor("10"), 1000);
    assert.equal(parseStakeMajorToMinor("10.50"), 1050);
    assert.equal(parseStakeMajorToMinor(""), null);
  });

  it("previews integer payouts", () => {
    assert.equal(previewPayoutMinor(1000, 250), 2500);
    assert.equal(previewPayoutMinor(101, 150), 151);
  });
});
