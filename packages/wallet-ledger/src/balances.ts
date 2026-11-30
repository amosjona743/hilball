/**
 * Pure wallet balance mutations (integer minor units).
 * Demo wallets only — real-money paths stay blocked.
 */

import { WalletMode, toMinorUnits, type MinorUnits } from "@hilball/shared-types";
import { assertNonNegativeMinor, assertPositiveMinor } from "./money.js";
import { netDelta, type JournalPosting } from "./journal.js";

export interface WalletBalance {
  walletId: string;
  mode: WalletMode;
  availableMinor: MinorUnits;
  heldMinor: MinorUnits;
  currency: string;
}

export function assertDemoOnly(mode: WalletMode): void {
  if (mode !== WalletMode.DEMO) {
    throw new Error(
      "Real-money wallets are disabled. HILBALL supports DEMO mode only until licences, certification, and provider approvals are complete.",
    );
  }
}

export function applyHold(balance: WalletBalance, stakeMinor: number): WalletBalance {
  assertDemoOnly(balance.mode);
  const stake = assertPositiveMinor(stakeMinor, "stakeMinor");
  if (balance.availableMinor < stake) {
    throw new Error("Insufficient available balance");
  }
  return {
    ...balance,
    availableMinor: toMinorUnits(balance.availableMinor - stake),
    heldMinor: toMinorUnits(balance.heldMinor + stake),
  };
}

export function releaseHold(balance: WalletBalance, heldMinor: number): WalletBalance {
  assertDemoOnly(balance.mode);
  const amount = assertPositiveMinor(heldMinor, "heldMinor");
  if (balance.heldMinor < amount) {
    throw new Error("Insufficient held balance");
  }
  return {
    ...balance,
    availableMinor: toMinorUnits(balance.availableMinor + amount),
    heldMinor: toMinorUnits(balance.heldMinor - amount),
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
  const release = assertPositiveMinor(releaseHeldMinor, "releaseHeldMinor");
  const payout = assertNonNegativeMinor(payoutMinor, "payoutMinor");
  if (balance.heldMinor < release) {
    throw new Error("Insufficient held balance");
  }
  return {
    ...balance,
    heldMinor: toMinorUnits(balance.heldMinor - release),
    availableMinor: toMinorUnits(balance.availableMinor + payout),
  };
}

/** Forfeit a held stake on loss — available unchanged. */
export function forfeitHold(balance: WalletBalance, heldMinor: number): WalletBalance {
  assertDemoOnly(balance.mode);
  const amount = assertPositiveMinor(heldMinor, "heldMinor");
  if (balance.heldMinor < amount) {
    throw new Error("Insufficient held balance");
  }
  return {
    ...balance,
    heldMinor: toMinorUnits(balance.heldMinor - amount),
  };
}

export function creditAvailable(balance: WalletBalance, amountMinor: number): WalletBalance {
  assertDemoOnly(balance.mode);
  const amount = assertPositiveMinor(amountMinor, "amountMinor");
  return {
    ...balance,
    availableMinor: toMinorUnits(balance.availableMinor + amount),
  };
}

/** Apply a balanced journal posting to a wallet balance (ignores house account). */
export function applyJournalToBalance(
  balance: WalletBalance,
  posting: JournalPosting,
): WalletBalance {
  assertDemoOnly(balance.mode);
  const availableDelta = netDelta(posting.lines, "available");
  const heldDelta = netDelta(posting.lines, "held");
  const nextAvailable = balance.availableMinor + availableDelta;
  const nextHeld = balance.heldMinor + heldDelta;
  if (!Number.isInteger(nextAvailable) || nextAvailable < 0) {
    throw new Error("journal would make availableMinor invalid");
  }
  if (!Number.isInteger(nextHeld) || nextHeld < 0) {
    throw new Error("journal would make heldMinor invalid");
  }
  return {
    ...balance,
    availableMinor: toMinorUnits(nextAvailable),
    heldMinor: toMinorUnits(nextHeld),
  };
}
