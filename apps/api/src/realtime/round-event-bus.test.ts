import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { RoundStatus } from "@hilball/shared-types";
import { RoundEventBus } from "./round-event-bus";

describe("RoundEventBus", () => {
  it("fans out lifecycle and tick messages to subscribers", () => {
    const bus = new RoundEventBus();
    const seen: string[] = [];
    const stop = bus.subscribe((msg) => {
      seen.push(msg.type);
    });

    bus.publish({
      type: "round_lifecycle",
      event: "betting_open",
      roundId: "rnd_1",
      status: RoundStatus.BETTING_OPEN,
      serverTime: new Date().toISOString(),
    });
    bus.publish({
      type: "multiplier_tick",
      roundId: "rnd_1",
      multiplierBp: 150,
      elapsedMs: 500,
      serverTime: new Date().toISOString(),
    });

    assert.deepEqual(seen, ["round_lifecycle", "multiplier_tick"]);
    stop();
  });
});
