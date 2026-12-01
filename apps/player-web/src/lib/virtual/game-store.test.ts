import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  VIRTUAL_BET_SECONDS,
  VIRTUAL_COUNT_SECONDS,
  VIRTUAL_DEFAULT_BALANCE,
  VIRTUAL_END_SECONDS,
  VIRTUAL_STAKE_MIN,
} from "./types.js";

describe("virtual play constants (reference HTML timing)", () => {
  it("matches the reference round phase durations", () => {
    assert.equal(VIRTUAL_BET_SECONDS, 15);
    assert.equal(VIRTUAL_COUNT_SECONDS, 3);
    assert.equal(VIRTUAL_END_SECONDS, 5);
  });

  it("starts with reference balance and stake floor", () => {
    assert.equal(VIRTUAL_DEFAULT_BALANCE, 100_000);
    assert.equal(VIRTUAL_STAKE_MIN, 100);
  });
});
