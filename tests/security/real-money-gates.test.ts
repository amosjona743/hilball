import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "@hilball/configuration";
import { WalletMode } from "@hilball/shared-types";
import { validateRegisterInput } from "@hilball/validation";
import { applyHold, assertDemoOnly, creditWin } from "@hilball/wallet-ledger";
import { toMinorUnits } from "@hilball/shared-types";

describe("security — real-money hard gates", () => {
  it("cannot enable real money via environment", () => {
    const config = loadConfig({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://test:test@localhost:5432/test",
      REDIS_URL: "redis://localhost:6379",
      REAL_MONEY_ENABLED: "true",
      JWT_ACCESS_SECRET: "prod-secret-at-least-32-characters!!",
    });
    assert.equal(config.realMoneyEnabled, false);
    assert.equal(config.paymentsEnabled, false);
  });

  it("blocks REAL wallet ledger operations", () => {
    const real = {
      walletId: "real-1",
      mode: WalletMode.REAL,
      availableMinor: toMinorUnits(10_000),
      heldMinor: toMinorUnits(0),
      currency: "USD",
    };
    assert.throws(() => assertDemoOnly(WalletMode.REAL));
    assert.throws(() => applyHold(real, 100));
    assert.throws(() =>
      creditWin({ ...real, heldMinor: toMinorUnits(100) }, 200, 100),
    );
  });

  it("rejects non-demo account registration payloads", () => {
    const result = validateRegisterInput({
      email: "player@example.com",
      password: "securePass1",
      isDemoAccount: false,
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.some((e) => /real-money/i.test(e)));
    }
  });
});
