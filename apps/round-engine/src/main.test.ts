import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { RoundStatus } from "@hilball/shared-types";
import { PRODUCTION_TIMING, TEST_TIMING } from "./timing.js";

describe("round-engine timing", () => {
  it("keeps production BETTING_OPEN >= 15s", () => {
    assert.ok(PRODUCTION_TIMING.bettingOpenMs >= 15_000);
    assert.equal(PRODUCTION_TIMING.bettingClosedMs, 3_000);
    assert.equal(PRODUCTION_TIMING.resultsMs, 5_000);
  });

  it("exposes WAITING only as legacy shared status", () => {
    assert.equal(RoundStatus.WAITING, "WAITING");
    assert.equal(RoundStatus.BETTING_OPEN, "BETTING_OPEN");
  });

  it("uses short timings for tests", () => {
    assert.ok(TEST_TIMING.bettingOpenMs < PRODUCTION_TIMING.bettingOpenMs);
  });
});
