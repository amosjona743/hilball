import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { HttpException, HttpStatus } from "@nestjs/common";
import { RoundsService } from "./rounds.service";

describe("RoundsService stubs and math disclosure", () => {
  const service = new RoundsService({} as never);

  it("publishes math config with realMoneyEnabled false", () => {
    const math = service.getMathConfigPublic();
    assert.equal(math.version, "math-v1");
    assert.equal(math.realMoneyEnabled, false);
    assert.equal(math.rtpBps, 9900);
  });

  it("returns 501 for bet and cash-out stubs", () => {
    try {
      service.placeBetStub();
      assert.fail("expected placeBetStub to throw");
    } catch (err) {
      assert.ok(err instanceof HttpException);
      assert.equal(err.getStatus(), HttpStatus.NOT_IMPLEMENTED);
      const body = err.getResponse() as { realMoneyEnabled?: boolean };
      assert.equal(body.realMoneyEnabled, false);
    }

    try {
      service.cashOutStub();
      assert.fail("expected cashOutStub to throw");
    } catch (err) {
      assert.ok(err instanceof HttpException);
      assert.equal(err.getStatus(), HttpStatus.NOT_IMPLEMENTED);
    }
  });
});
