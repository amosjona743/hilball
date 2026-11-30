import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "@hilball/configuration";
import { getMathConfig, rtpBps } from "@hilball/game-math";
import type { ProductGates } from "@hilball/shared-types";
import { validateRegisterInput } from "@hilball/validation";
import { assertDemoOnly } from "@hilball/wallet-ledger";
import { WalletMode } from "@hilball/shared-types";

/**
 * Cross-package contract: real-money stays off until external approvals.
 * This is not a claim of production readiness.
 */
describe("integration — product gate contracts", () => {
  it("configuration, registration, wallet, and math all keep real money off", () => {
    const config = loadConfig({
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://test:test@localhost:5432/test",
      REDIS_URL: "redis://localhost:6379",
      REAL_MONEY_ENABLED: "true",
      JWT_ACCESS_SECRET: "test-secret-at-least-32-chars-long!!",
    });
    assert.equal(config.realMoneyEnabled, false);
    assert.equal(config.paymentsEnabled, false);

    const gates: ProductGates = {
      realMoneyEnabled: false,
      demoPlayEnabled: config.demoPlayEnabled,
      paymentsEnabled: false,
    };
    assert.equal(gates.realMoneyEnabled, false);
    assert.equal(gates.paymentsEnabled, false);

    const register = validateRegisterInput({
      email: "demo@example.com",
      password: "securePass1",
      isDemoAccount: false,
    });
    assert.equal(register.ok, false);

    assert.doesNotThrow(() => assertDemoOnly(WalletMode.DEMO));
    assert.throws(() => assertDemoOnly(WalletMode.REAL));

    const math = getMathConfig();
    assert.equal(math.version, "math-v1");
    assert.equal(rtpBps(math), 9900);
  });
});
