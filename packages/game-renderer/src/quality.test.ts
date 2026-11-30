import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyReducedMotion,
  QUALITY_PRESETS,
  resolveQuality,
  suggestQualityTier,
} from "./quality.js";

describe("quality helpers", () => {
  it("suggests low quality for constrained devices", () => {
    assert.equal(
      suggestQualityTier({ deviceMemoryGb: 2, hardwareConcurrency: 2, width: 390 }),
      "low",
    );
    assert.equal(suggestQualityTier({ saveData: true, deviceMemoryGb: 16 }), "low");
  });

  it("disables bounce and particles under reduced motion", () => {
    const high = applyReducedMotion(QUALITY_PRESETS.high, true);
    assert.equal(high.bounceEnabled, false);
    assert.equal(high.particles, false);
    assert.equal(high.shadows, false);
  });

  it("resolveQuality merges tier + reduced motion", () => {
    const q = resolveQuality({ tier: "medium", reducedMotion: true });
    assert.equal(q.tier, "medium");
    assert.equal(q.bounceEnabled, false);
  });
});
