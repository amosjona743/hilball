import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  STAIR,
  stairPitchRad,
  stairSlopeLength,
  stairStepCenter,
  stairSurfaceAt,
  visibleStairTransforms,
} from "./stairs.js";

describe("stair architecture helpers", () => {
  it("keeps realistic tread proportions on the ball-path contract", () => {
    assert.ok(STAIR.treadThickness < STAIR.rise);
    assert.ok(STAIR.nosing > 0);
    assert.ok(STAIR.railHeight > STAIR.rise);
  });

  it("computes slope pitch and length consistently with rise/run", () => {
    const pitch = stairPitchRad();
    assert.ok(Math.abs(pitch - Math.atan2(STAIR.rise, STAIR.run)) < 1e-9);
    assert.equal(stairSlopeLength(0), 0);
    assert.ok(Math.abs(stairSlopeLength(10) - 10 * Math.hypot(STAIR.rise, STAIR.run)) < 1e-9);
  });

  it("keeps tread surface Y stable for physics (top of rise box)", () => {
    const c = stairStepCenter(3);
    const s = stairSurfaceAt(3);
    assert.equal(s.stepIndex, 3);
    assert.ok(Math.abs(s.y - (c.y + STAIR.rise * 0.5)) < 1e-9);
  });

  it("returns a contiguous visible window", () => {
    const steps = visibleStairTransforms(12, 8);
    assert.equal(steps.length, 8);
    for (let i = 1; i < steps.length; i += 1) {
      assert.equal(steps[i]!.index, steps[i - 1]!.index + 1);
    }
  });
});
