import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  BetStatus,
  LedgerEntryType,
  LIVE_ROUND_STATUSES,
  RoundStatus,
  WalletMode,
  toMinorUnits,
} from "@hilball/shared-types";

describe("suite — shared money and enum contracts", () => {
  it("keeps minor units strictly integer", () => {
    assert.equal(toMinorUnits(0), 0);
    assert.throws(() => toMinorUnits(Number.NaN));
    assert.throws(() => toMinorUnits(1.01));
  });

  it("exposes demo-first wallet mode and ledger types", () => {
    assert.equal(WalletMode.DEMO, "DEMO");
    assert.equal(WalletMode.REAL, "REAL");
    assert.ok(Object.values(LedgerEntryType).includes(LedgerEntryType.DEMO_TOP_UP));
    assert.ok(Object.values(BetStatus).includes(BetStatus.OPEN));
  });

  it("lists live round statuses used by API current-round reads", () => {
    for (const status of [
      RoundStatus.BETTING_OPEN,
      RoundStatus.RUNNING,
      RoundStatus.CRASHED,
      RoundStatus.RESULTS,
    ]) {
      assert.ok(LIVE_ROUND_STATUSES.includes(status));
    }
  });
});
