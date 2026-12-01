import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeArenaFrame } from "./animation.js";
import { ArenaSfx } from "./audio.js";

describe("ArenaSfx", () => {
  it("starts disabled and tolerates sync without an AudioContext", () => {
    const sfx = new ArenaSfx({ enabled: false });
    const frame = computeArenaFrame({
      phase: "running",
      multiplierBp: 150,
      crashMultiplierBp: null,
      elapsedMs: 2_000,
    });
    assert.doesNotThrow(() => sfx.sync(frame));
    sfx.setEnabled(false);
    sfx.dispose();
  });

  it("keeps enabled flag under setEnabled", () => {
    const sfx = new ArenaSfx();
    assert.equal(sfx.enabled, false);
    sfx.setEnabled(true);
    assert.equal(sfx.enabled, true);
    sfx.setEnabled(false);
    assert.equal(sfx.enabled, false);
    sfx.dispose();
  });
});
