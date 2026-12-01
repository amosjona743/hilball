import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  assertCurrencyCode,
  assertStakeMinor,
  isNonNegativeInteger,
  isPositiveInteger,
  validateEmailVerifyConfirmInput,
  validateLoginInput,
  validatePassword,
  validatePasswordResetConfirmInput,
  validatePasswordResetRequestInput,
  validatePlaceBetInput,
  validateRegisterInput,
  validateResponsibleGamingLimitsInput,
  validateAdminKycUpdateInput,
  validateAdminSupportTicketUpdateInput,
  validateCreateSupportTicketInput,
  validateRoundsPauseInput,
  validateSelfExclusionInput,
  validateDemoTopUpInput,
} from "./index";

describe("auth validation", () => {
  it("accepts a valid registration payload", () => {
    const result = validateRegisterInput({
      email: "Player@Example.com",
      password: "securePass1",
      displayName: "Player One",
      jurisdiction: "ug",
      dateOfBirth: "2000-01-15",
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.value.email, "player@example.com");
      assert.equal(result.value.jurisdiction, "UG");
      assert.equal(result.value.isDemoAccount, true);
    }
  });

  it("rejects weak passwords and invalid email", () => {
    const result = validateRegisterInput({ email: "nope", password: "short" });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.some((e) => e.includes("email")));
      assert.ok(result.errors.some((e) => e.includes("password")));
    }
  });

  it("rejects real-money account creation while gated", () => {
    const result = validateRegisterInput({
      email: "a@example.com",
      password: "securePass1",
      isDemoAccount: false,
    });
    assert.equal(result.ok, false);
  });

  it("validates login input", () => {
    assert.equal(validateLoginInput({ email: "a@b.co", password: "x" }).ok, true);
    assert.equal(validateLoginInput({ email: "bad", password: "" }).ok, false);
  });

  it("requires letter and digit in password", () => {
    assert.equal(validatePassword("abcdefgh"), null);
    assert.equal(validatePassword("12345678"), null);
    assert.ok(validatePassword("abcd1234"));
  });

  it("validates password reset and email verify payloads", () => {
    assert.equal(validatePasswordResetRequestInput({ email: "a@b.co" }).ok, true);
    assert.equal(validatePasswordResetRequestInput({ email: "bad" }).ok, false);
    assert.equal(
      validatePasswordResetConfirmInput({
        token: "x".repeat(16),
        password: "securePass1",
      }).ok,
      true,
    );
    assert.equal(
      validateEmailVerifyConfirmInput({ token: "y".repeat(16) }).ok,
      true,
    );
  });
});

describe("stake and currency helpers", () => {
  it("accepts integer stakes in range", () => {
    assert.equal(isPositiveInteger(1), true);
    assert.equal(isNonNegativeInteger(0), true);
    assert.doesNotThrow(() => assertStakeMinor(100, 10, 1_000));
    assert.throws(() => assertStakeMinor(5, 10, 1_000));
    assert.throws(() => assertStakeMinor(1.5, 1, 100));
  });

  it("requires ISO-like currency codes", () => {
    assert.doesNotThrow(() => assertCurrencyCode("USD"));
    assert.throws(() => assertCurrencyCode("usd"));
    assert.throws(() => assertCurrencyCode("US"));
  });
});

describe("place bet validation", () => {
  it("accepts a dual-panel stake payload", () => {
    const result = validatePlaceBetInput({
      roundId: "rnd_1",
      panelIndex: 1,
      stakeMinor: 2500,
      autoCashOutBp: 200,
      idempotencyKey: "idem-key-01",
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.value.panelIndex, 1);
      assert.equal(result.value.stakeMinor, 2500);
      assert.equal(result.value.autoCashOutBp, 200);
    }
  });

  it("rejects invalid panel and stake", () => {
    const result = validatePlaceBetInput({
      roundId: "rnd_1",
      panelIndex: 3,
      stakeMinor: 1.5,
    });
    assert.equal(result.ok, false);
  });
});

describe("RG + admin validation", () => {
  it("accepts responsible-gaming limits in minor units", () => {
    const result = validateResponsibleGamingLimitsInput({
      dailyLossLimitMinor: 5000,
      sessionLimitMinutes: 90,
      weeklyLossLimitMinor: null,
    });
    assert.equal(result.ok, true);
  });

  it("validates self-exclusion actions", () => {
    assert.equal(validateSelfExclusionInput({ action: "cool_off", durationValue: 24 }).ok, true);
    assert.equal(validateSelfExclusionInput({ action: "cool_off", durationValue: 100 }).ok, false);
    assert.equal(validateSelfExclusionInput({ action: "self_exclude", durationValue: 30 }).ok, true);
  });

  it("validates rounds pause payloads", () => {
    assert.equal(validateRoundsPauseInput({ paused: true, reason: "maintenance" }).ok, true);
    assert.equal(validateRoundsPauseInput({ paused: "yes" }).ok, false);
  });

  it("validates admin KYC and support ticket payloads", () => {
    assert.equal(validateAdminKycUpdateInput({ status: "PENDING_REVIEW" }).ok, true);
    assert.equal(validateAdminKycUpdateInput({ status: "FAKE" }).ok, false);
    assert.equal(
      validateAdminSupportTicketUpdateInput({ status: "RESOLVED", replyBody: "Looking into it" }).ok,
      true,
    );
    assert.equal(validateAdminSupportTicketUpdateInput({}).ok, false);
    assert.equal(
      validateCreateSupportTicketInput({
        subject: "Cannot cash out",
        category: "BETTING",
        body: "Need help with a DEMO bet",
      }).ok,
      true,
    );
  });
});


describe("demo top-up validation", () => {
  it("accepts demo top-up with default amount", () => {
    const result = validateDemoTopUpInput({ idempotencyKey: "idem-topup-1" }, 10_000);
    assert.equal(result.ok, true);
    if (result.ok) assert.equal(result.value.amountMinor, 10_000);
  });
});
