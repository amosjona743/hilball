import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MATH_CONFIG_V1, multiplierAtElapsedMs } from "@hilball/game-math";
import { RoundStatus, type RoundPublic, type RoundSnapshotMessage } from "@hilball/shared-types";

/**
 * Reconnect restore shape — mirrors RoundSyncGateway.buildSnapshot without Nest DI.
 */
function buildSnapshotFixture(input: {
  round: RoundPublic | null;
  nowMs: number;
}): Pick<RoundSnapshotMessage, "type" | "multiplierBp" | "elapsedMs" | "realMoneyEnabled"> {
  let multiplierBp: number | null = null;
  let elapsedMs: number | null = null;
  if (input.round?.status === RoundStatus.RUNNING && input.round.startedAt) {
    elapsedMs = Math.max(0, input.nowMs - new Date(input.round.startedAt).getTime());
    multiplierBp = multiplierAtElapsedMs(elapsedMs, MATH_CONFIG_V1);
  }
  return {
    type: "round_snapshot",
    multiplierBp,
    elapsedMs,
    realMoneyEnabled: false,
  };
}

describe("round_snapshot reconnect restore", () => {
  it("computes multiplier from server startedAt while RUNNING", () => {
    const startedAt = new Date("2026-03-01T12:00:00.000Z");
    const nowMs = startedAt.getTime() + 2_000;
    const snap = buildSnapshotFixture({
      round: {
        id: "rnd_test",
        status: RoundStatus.RUNNING,
        crashMultiplierBp: null,
        mathConfigVersion: "math-v1",
        bettingOpenedAt: startedAt.toISOString(),
        bettingClosedAt: startedAt.toISOString(),
        startedAt: startedAt.toISOString(),
        crashedAt: null,
        settledAt: null,
        resultsAt: null,
        createdAt: startedAt.toISOString(),
        proof: null,
      },
      nowMs,
    });
    assert.equal(snap.type, "round_snapshot");
    assert.equal(snap.realMoneyEnabled, false);
    assert.equal(snap.elapsedMs, 2_000);
    assert.ok(snap.multiplierBp !== null && snap.multiplierBp >= 100);
  });

  it("leaves multiplier null outside RUNNING", () => {
    const snap = buildSnapshotFixture({
      round: {
        id: "rnd_test",
        status: RoundStatus.BETTING_OPEN,
        crashMultiplierBp: null,
        mathConfigVersion: "math-v1",
        bettingOpenedAt: new Date().toISOString(),
        bettingClosedAt: null,
        startedAt: null,
        crashedAt: null,
        settledAt: null,
        resultsAt: null,
        createdAt: new Date().toISOString(),
        proof: null,
      },
      nowMs: Date.now(),
    });
    assert.equal(snap.multiplierBp, null);
    assert.equal(snap.elapsedMs, null);
  });
});
