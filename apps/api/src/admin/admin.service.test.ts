import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { adminHasPermission, AdminRole, GGR_DEFINITION } from "@hilball/shared-types";
import { LEDGER_CONTRACT } from "../ledger/ledger.service";
import {
  ROUND_TIMING_CONTRACT,
  SETTLEMENT_CONTRACT,
  SettlementContractsService,
} from "../settlement/settlement.contracts";

describe("Phase 6 admin contracts", () => {
  it("keeps outcome / silent balance mutation forbidden", () => {
    const svc = new SettlementContractsService();
    const deny = svc.assertAdminCannotMutateOutcomes();
    assert.equal(deny.allowed, false);
    assert.equal(ROUND_TIMING_CONTRACT.adminMayPickWinners, false);
    assert.equal(ROUND_TIMING_CONTRACT.adminMayAlterActiveRoundResults, false);
    assert.equal(ROUND_TIMING_CONTRACT.adminMayMutateBalancesSilently, false);
    assert.equal(SETTLEMENT_CONTRACT.realMoneyEnabled, false);
    assert.equal(LEDGER_CONTRACT.realMoneyEnabled, false);
  });

  it("defines DEMO GGR explicitly", () => {
    assert.match(GGR_DEFINITION, /DEMO GGR/);
    assert.match(GGR_DEFINITION, /stakeMinor/);
    assert.match(GGR_DEFINITION, /payoutMinor/);
  });

  it("grants SUPER_ADMIN Phase 6 permissions", () => {
    assert.equal(adminHasPermission(AdminRole.SUPER_ADMIN, "users:read"), true);
    assert.equal(adminHasPermission(AdminRole.SUPER_ADMIN, "support:write"), true);
    assert.equal(adminHasPermission(AdminRole.SUPER_ADMIN, "audit:read"), true);
    assert.equal(adminHasPermission(AdminRole.SUPER_ADMIN, "settings:write"), true);
    assert.equal(adminHasPermission(AdminRole.FINANCE_READ, "support:write"), false);
  });
});
