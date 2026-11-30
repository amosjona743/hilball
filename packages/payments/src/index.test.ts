import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DisabledPaymentProvider,
  PAYMENTS_ENABLED,
  PaymentsDisabledError,
  getPaymentProvider,
} from "./index.js";

describe("payments package", () => {
  it("keeps payments hard-disabled", () => {
    assert.equal(PAYMENTS_ENABLED, false);
  });

  it("getPaymentProvider returns disabled status", () => {
    const provider = getPaymentProvider();
    const status = provider.getStatus();
    assert.equal(status.paymentsEnabled, false);
    assert.equal(status.realMoneyEnabled, false);
    assert.equal(provider.id, "disabled");
  });

  it("rejects createIntent with PaymentsDisabledError", async () => {
    const provider = new DisabledPaymentProvider();
    await assert.rejects(
      () =>
        provider.createIntent({
          userId: "user_1",
          direction: "deposit",
          amountMinor: 1000,
          currency: "USD",
          idempotencyKey: "idem-12345678",
        }),
      (err: unknown) => {
        assert.ok(err instanceof PaymentsDisabledError);
        assert.equal(err.code, "payments_disabled");
        assert.equal(err.paymentsEnabled, false);
        return true;
      },
    );
  });

  it("validates intent shape before rejecting", async () => {
    const provider = new DisabledPaymentProvider();
    await assert.rejects(
      () =>
        provider.createIntent({
          userId: "user_1",
          direction: "deposit",
          amountMinor: 10.5,
          currency: "USD",
          idempotencyKey: "idem-12345678",
        }),
      /amountMinor/,
    );
  });
});
