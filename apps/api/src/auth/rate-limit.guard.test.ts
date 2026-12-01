import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { HttpException } from "@nestjs/common";
import { AuthRateLimitGuard } from "./rate-limit.guard";

function mockContext(ip: string, path: string) {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        ip,
        method: "POST",
        path,
        route: { path },
        socket: { remoteAddress: ip },
      }),
    }),
  };
}

describe("AuthRateLimitGuard", () => {
  it("allows traffic under the limit and blocks after", () => {
    const guard = new AuthRateLimitGuard().withLimits(3, 60_000);
    const ctx = mockContext("1.2.3.4", "/auth/login");
    assert.equal(guard.canActivate(ctx as never), true);
    assert.equal(guard.canActivate(ctx as never), true);
    assert.equal(guard.canActivate(ctx as never), true);
    assert.throws(() => guard.canActivate(ctx as never), HttpException);
  });
});
