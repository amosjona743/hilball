import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { RoundsService } from "./rounds.service";

describe("RoundsService math disclosure", () => {
  const service = new RoundsService({} as never);

  it("publishes math config with realMoneyEnabled false", () => {
    const math = service.getMathConfigPublic();
    assert.equal(math.version, "math-v1");
    assert.equal(math.realMoneyEnabled, false);
    assert.equal(math.rtpBps, 9900);
    assert.equal(math.demoPlayEnabled, true);
    assert.equal(math.wsSyncPath, "/rounds/sync");
  });
});
