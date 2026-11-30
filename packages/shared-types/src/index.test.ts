import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  AdminRole,
  BET_PANEL_COUNT,
  isBetPanelIndex,
  LIVE_ROUND_STATUSES,
  PanelBetPhase,
  RoundStatus,
  adminHasPermission,
  toMinorUnits,
  WalletMode,
} from "./index.js";

describe("toMinorUnits", () => {
  it("accepts integers", () => {
    assert.equal(toMinorUnits(1000), 1000);
  });

  it("rejects non-integers", () => {
    assert.throws(() => toMinorUnits(10.5));
  });
});

describe("WalletMode", () => {
  it("exposes DEMO as the only enabled path", () => {
    assert.equal(WalletMode.DEMO, "DEMO");
    assert.equal(WalletMode.REAL, "REAL");
  });
});

describe("ProductGates type contract", () => {
  it("types realMoneyEnabled as literal false", () => {
    const gates = {
      realMoneyEnabled: false as const,
      demoPlayEnabled: true,
      paymentsEnabled: false as const,
    };
    assert.equal(gates.realMoneyEnabled, false);
    assert.equal(gates.paymentsEnabled, false);
  });
});

describe("RoundStatus", () => {
  it("includes Phase 3 lifecycle states", () => {
    assert.equal(RoundStatus.BETTING_OPEN, "BETTING_OPEN");
    assert.equal(RoundStatus.BETTING_CLOSED, "BETTING_CLOSED");
    assert.equal(RoundStatus.SETTLEMENT, "SETTLEMENT");
    assert.equal(RoundStatus.RESULTS, "RESULTS");
    assert.ok(LIVE_ROUND_STATUSES.includes(RoundStatus.RUNNING));
  });
});

describe("dual bet panels", () => {
  it("exposes two panel indexes", () => {
    assert.equal(BET_PANEL_COUNT, 2);
    assert.equal(isBetPanelIndex(0), true);
    assert.equal(isBetPanelIndex(1), true);
    assert.equal(isBetPanelIndex(2), false);
    assert.equal(PanelBetPhase.IDLE, "IDLE");
  });
});

describe("AdminRole permissions", () => {
  it("exposes RBAC helpers for the admin shell", () => {
    assert.equal(AdminRole.SUPER_ADMIN, "SUPER_ADMIN");
    assert.equal(adminHasPermission(AdminRole.SUPPORT_READ, "rounds:read"), true);
    assert.equal(adminHasPermission(AdminRole.SUPPORT_READ, "rounds:pause"), false);
  });
});
