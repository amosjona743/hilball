import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ARENA_MOUNT_ATTR, ARENA_MOUNT_ID, createIdleFrame } from "./index.js";

describe("arena mount contract", () => {
  it("exports a stable mount id for player-web ↔ Phase 4", () => {
    assert.equal(ARENA_MOUNT_ID, "hilball-arena-root");
    assert.equal(ARENA_MOUNT_ATTR, "data-hilball-arena");
  });

  it("starts idle frames at 1.00x", () => {
    assert.deepEqual(createIdleFrame(), { elapsedMs: 0, displayMultiplierBp: 100 });
  });
});
