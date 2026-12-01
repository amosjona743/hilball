import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  STAIR,
  fixedStairTransforms,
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
    assert.ok(STAIR.flatFrac > 0.4 && STAIR.flatFrac < 0.85);
  });

  it("computes slope pitch and length consistently with rise/run", () => {
    const pitch = stairPitchRad();
    assert.ok(Math.abs(pitch - Math.atan2(STAIR.rise, STAIR.run)) < 1e-9);
    assert.equal(stairSlopeLength(0), 0);
    assert.ok(Math.abs(stairSlopeLength(10) - 10 * Math.hypot(STAIR.rise, STAIR.run)) < 1e-9);
  });

  it("descends along +X / −Y for side-facing UL→LR orthographic view", () => {
    const a = stairStepCenter(0);
    const b = stairStepCenter(5);
    assert.equal(a.x, 0);
    assert.ok(a.y === 0);
    assert.ok(b.x > a.x);
    assert.ok(b.y < a.y);
    assert.equal(b.z, 0);
  });

  it("keeps tread surface Y flat across the roll portion", () => {
    const c = stairStepCenter(3);
    const top = c.y + STAIR.rise * 0.5;
    const a = stairSurfaceAt(3);
    const b = stairSurfaceAt(3 + STAIR.flatFrac * 0.5);
    assert.equal(a.stepIndex, 3);
    assert.ok(Math.abs(a.y - top) < 1e-9);
    assert.ok(Math.abs(b.y - top) < 1e-9);
    assert.ok(b.x > a.x);
  });

  it("drops Y only after the tread lip", () => {
    const atLip = stairSurfaceAt(5 + STAIR.flatFrac);
    const midDrop = stairSurfaceAt(5 + STAIR.flatFrac + (1 - STAIR.flatFrac) * 0.5);
    const next = stairSurfaceAt(6);
    assert.ok(midDrop.y < atLip.y);
    assert.ok(Math.abs(next.y - (stairStepCenter(6).y + STAIR.rise * 0.5)) < 1e-9);
  });

  it("builds a fixed 0..n-1 flight that never depends on progress", () => {
    const a = fixedStairTransforms(8);
    const b = visibleStairTransforms(12, 8);
    const c = visibleStairTransforms(40, 8);
    assert.equal(a.length, 8);
    assert.equal(a[0]!.index, 0);
    assert.equal(a[7]!.index, 7);
    // Progress must not shift the flight — stairs stay stationary in world space.
    assert.deepEqual(
      b.map((s) => s.position),
      a.map((s) => s.position),
    );
    assert.deepEqual(
      c.map((s) => s.position),
      a.map((s) => s.position),
    );
  });
});
