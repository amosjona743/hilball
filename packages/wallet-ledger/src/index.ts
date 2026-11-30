/**
 * Wallet / ledger helpers for HILBALL.
 *
 * Demo wallets are fully isolated from real-money wallets.
 * Real-money paths are disabled in Phase 1 — do not enable WalletMode.REAL
 * until licences, certification, and provider approvals are documented.
 *
 * All balances and mutations use integer minor units.
 */

import { LedgerEntryType, WalletMode, toMinorUnits, type MinorUnits } from "@hilball/shared-types";

export interface WalletBalance {
  walletId: string;
  mode: WalletMode;
  availableMinor: MinorUnits;
  heldMinor: MinorUnits;
  currency: string;
}

export interface LedgerDraft {
  walletId: string;
  type: LedgerEntryType;
  /** Signed integer minor units: credit positive, debit negative. */
  amountMinor: MinorUnits;
  idempotencyKey: string;
  referenceType?: string;
  referenceId?: string;
  metadata?: Record<string, unknown>;
}

export function assertDemoOnly(mode: WalletMode): void {
  if (mode !== WalletMode.DEMO) {
    throw new Error(
      "Real-money wallets are disabled. HILBALL Phase 1 supports DEMO mode only.",
    );
  }
}

export function applyHold(
  balance: WalletBalance,
  stakeMinor: number,
): WalletBalance {
  assertDemoOnly(balance.mode);
  if (!Number.isInteger(stakeMinor) || stakeMinor <= 0) {
    throw new Error("stakeMinor must be a positive integer");
  }
  if (balance.availableMinor < stakeMinor) {
    throw new Error("Insufficient available balance");
  }
  return {
    ...balance,
    availableMinor: toMinorUnits(balance.availableMinor - stakeMinor),
    heldMinor: toMinorUnits(balance.heldMinor + stakeMinor),
  };
}

export function releaseHold(
  balance: WalletBalance,
  heldMinor: number,
): WalletBalance {
  assertDemoOnly(balance.mode);
  if (!Number.isInteger(heldMinor) || heldMinor <= 0) {
    throw new Error("heldMinor must be a positive integer");
  }
  if (balance.heldMinor < heldMinor) {
    throw new Error("Insufficient held balance");
  }
  return {
    ...balance,
    availableMinor: toMinorUnits(balance.availableMinor + heldMinor),
    heldMinor: toMinorUnits(balance.heldMinor - heldMinor),
  };
}

/**
 * Settle a winning bet: clear the hold and credit the full payout (minor units).
 * `payoutMinor` is the total return (stake * multiplier), not net profit.
 */
export function creditWin(
  balance: WalletBalance,
  payoutMinor: number,
  releaseHeldMinor: number,
): WalletBalance {
  assertDemoOnly(balance.mode);
  if (!Number.isInteger(releaseHeldMinor) || releaseHeldMinor <= 0) {
    throw new Error("releaseHeldMinor must be a positive integer");
  }
  if (balance.heldMinor < releaseHeldMinor) {
    throw new Error("Insufficient held balance");
  }
  if (!Number.isInteger(payoutMinor) || payoutMinor < 0) {
    throw new Error("payoutMinor must be a non-negative integer");
  }
  return {
    ...balance,
    heldMinor: toMinorUnits(balance.heldMinor - releaseHeldMinor),
    availableMinor: toMinorUnits(balance.availableMinor + payoutMinor),
  };
}

export function draftDemoTopUp(
  walletId: string,
  amountMinor: number,
  idempotencyKey: string,
): LedgerDraft {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) {
    throw new Error("amountMinor must be a positive integer");
  }
  return {
    walletId,
    type: LedgerEntryType.DEMO_TOP_UP,
    amountMinor: toMinorUnits(amountMinor),
    idempotencyKey,
  };
}
