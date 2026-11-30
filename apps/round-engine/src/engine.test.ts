import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { verifyCrashOutcome } from "@hilball/game-math";
import { RoundStatus } from "@hilball/shared-types";
import { InMemoryRoundBroadcast } from "./broadcast.js";
import { RoundEngine } from "./engine.js";
import { InMemoryRoundStore } from "./store.js";
import { TEST_TIMING } from "./timing.js";

describe("RoundEngine state machine", () => {
  it("runs BETTING_OPEN → … → RESULTS and reveals a verifiable proof", async () => {
    const store = new InMemoryRoundStore();
    const broadcast = new InMemoryRoundBroadcast();
    const engine = new RoundEngine({
      store,
      broadcast,
      timing: TEST_TIMING,
      maxRounds: 1,
      sleep: async () => undefined,
    });

    const roundId = await engine.runOneRound();
    const round = await store.getRound(roundId);
    assert.ok(round);
    assert.equal(round.status, RoundStatus.RESULTS);
    assert.ok(round.crashMultiplierBp !== null && round.crashMultiplierBp >= 100);
    assert.equal(round.mathConfigVersion, "math-v1");
    assert.ok(round.serverSeedHash);

    const proof = store.proofs.get(roundId);
    assert.ok(proof);
    assert.ok(proof.serverSeed);
    assert.ok(proof.revealedAt);
    assert.equal(
      verifyCrashOutcome({
        serverSeed: proof.serverSeed,
        serverSeedHash: proof.serverSeedHash,
        crashMultiplierBp: proof.crashMultiplierBp,
        mathConfigVersion: proof.mathConfigVersion,
      }),
      true,
    );

    const statuses = broadcast.lifecycle.map((e) => e.status);
    assert.ok(statuses.includes(RoundStatus.BETTING_OPEN));
    assert.ok(statuses.includes(RoundStatus.BETTING_CLOSED));
    assert.ok(statuses.includes(RoundStatus.RUNNING));
    assert.ok(statuses.includes(RoundStatus.CRASHED));
    assert.ok(statuses.includes(RoundStatus.SETTLEMENT));
    assert.ok(statuses.includes(RoundStatus.RESULTS));

    assert.ok(broadcast.ticks.length >= 0);
    const crashed = broadcast.lifecycle.find((e) => e.event === "crashed");
    assert.ok(crashed?.serverSeed);
  });

  it("emits unique round ids across successive rounds", async () => {
    const store = new InMemoryRoundStore();
    const broadcast = new InMemoryRoundBroadcast();
    const engine = new RoundEngine({
      store,
      broadcast,
      timing: TEST_TIMING,
      sleep: async () => undefined,
    });

    const a = await engine.runOneRound();
    const b = await engine.runOneRound();
    assert.notEqual(a, b);
    assert.equal(store.rounds.size, 2);
  });

  it("waits while paused before opening the next round", async () => {
    const store = new InMemoryRoundStore();
    const broadcast = new InMemoryRoundBroadcast();
    let pausedChecks = 0;
    let paused = true;
    const engine = new RoundEngine({
      store,
      broadcast,
      timing: TEST_TIMING,
      maxRounds: 1,
      pausePollMs: 1,
      sleep: async () => {
        // Unpause after the engine has polled pause at least once.
        if (pausedChecks >= 1) paused = false;
      },
      isPaused: async () => {
        pausedChecks += 1;
        return paused;
      },
    });

    await engine.run();
    assert.ok(pausedChecks >= 2);
    assert.equal(store.rounds.size, 1);
  });
});
