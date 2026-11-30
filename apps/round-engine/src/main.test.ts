import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { RoundStatus } from "@hilball/shared-types";

describe("round-engine stub", () => {
  it("exposes WAITING as initial status", () => {
    assert.equal(RoundStatus.WAITING, "WAITING");
  });
});
