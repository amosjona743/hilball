/**
 * FREE DEMO / VIRTUAL CREDITS API boundary (Phase 9).
 * Phase 7 owns the double-entry ledger; this port is the HTTP/service contract.
 */

import {
  DEMO_VIRTUAL_CREDITS_MINOR,
  WalletMode,
  type WalletPublic,
} from "@hilball/shared-types";
import { assertDemoOnly, creditAvailable, type WalletBalance } from "./balances.js";

export { DEMO_VIRTUAL_CREDITS_MINOR };

export interface DemoWalletPort {
  getOrCreateDemoWallet(userId: string, currency?: string): Promise<WalletBalance>;
  topUpDemo(input: {
    userId: string;
    amountMinor: number;
    idempotencyKey: string;
  }): Promise<WalletBalance>;
  placeDemoHold(input: {
    userId: string;
    stakeMinor: number;
    idempotencyKey: string;
    referenceType: string;
    referenceId: string;
  }): Promise<WalletBalance>;
  settleDemoCashOut(input: {
    walletId: string;
    releaseHeldMinor: number;
    payoutMinor: number;
    idempotencyKey: string;
    referenceType: string;
    referenceId: string;
  }): Promise<WalletBalance>;
  forfeitDemoHold(input: {
    walletId: string;
    heldMinor: number;
    idempotencyKey: string;
    referenceType: string;
    referenceId: string;
  }): Promise<WalletBalance>;
}

export function toWalletPublic(balance: WalletBalance): WalletPublic {
  assertDemoOnly(balance.mode);
  return {
    walletId: balance.walletId,
    mode: WalletMode.DEMO,
    currency: balance.currency,
    availableMinor: balance.availableMinor,
    heldMinor: balance.heldMinor,
    creditKind: "VIRTUAL_DEMO",
    realMoneyEnabled: false,
  };
}

/** Alias for demo top-up balance mutation (integer minor units). */
export function applyDemoTopUp(balance: WalletBalance, amountMinor: number): WalletBalance {
  return creditAvailable(balance, amountMinor);
}
