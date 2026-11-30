/**
 * Double-entry journal helpers.
 *
 * Logical accounts for demo settlement:
 * - available: player spendable balance
 * - held: player funds reserved for open bets
 * - house: clearing / house (demo only; not a real-money liability)
 *
 * Every posting must balance: sum(debits) === sum(credits), all integer minor units.
 */

import { LedgerEntryType } from "@hilball/shared-types";
import { assertNonNegativeMinor, assertPositiveMinor, sumMinor } from "./money.js";

export type LedgerAccount = "available" | "held" | "house";

export interface JournalLine {
  account: LedgerAccount;
  /** Integer minor units; exactly one of debit/credit is positive. */
  debitMinor: number;
  creditMinor: number;
}

export interface JournalPosting {
  type: LedgerEntryType;
  idempotencyKey: string;
  lines: JournalLine[];
  referenceType?: string;
  referenceId?: string;
  metadata?: Record<string, unknown>;
}

function line(account: LedgerAccount, debitMinor: number, creditMinor: number): JournalLine {
  assertNonNegativeMinor(debitMinor, "debitMinor");
  assertNonNegativeMinor(creditMinor, "creditMinor");
  if ((debitMinor === 0) === (creditMinor === 0)) {
    throw new Error("each journal line needs exactly one of debitMinor or creditMinor > 0");
  }
  return { account, debitMinor, creditMinor };
}

export function debit(account: LedgerAccount, amountMinor: number): JournalLine {
  return line(account, assertPositiveMinor(amountMinor), 0);
}

export function credit(account: LedgerAccount, amountMinor: number): JournalLine {
  return line(account, 0, assertPositiveMinor(amountMinor));
}

export function assertBalanced(lines: readonly JournalLine[]): void {
  if (lines.length < 2) {
    throw new Error("double-entry posting requires at least two lines");
  }
  const debits = sumMinor(lines.map((l) => l.debitMinor));
  const credits = sumMinor(lines.map((l) => l.creditMinor));
  if (debits !== credits) {
    throw new Error(`unbalanced journal: debits=${debits} credits=${credits}`);
  }
}

/** Net signed delta for an account: credits − debits (asset-style). */
export function netDelta(lines: readonly JournalLine[], account: LedgerAccount): number {
  let delta = 0;
  for (const entry of lines) {
    if (entry.account !== account) continue;
    delta += entry.creditMinor - entry.debitMinor;
  }
  return delta;
}

export function betHoldPosting(input: {
  stakeMinor: number;
  idempotencyKey: string;
  betId: string;
}): JournalPosting {
  const stake = assertPositiveMinor(input.stakeMinor, "stakeMinor");
  const lines = [debit("available", stake), credit("held", stake)];
  assertBalanced(lines);
  return {
    type: LedgerEntryType.BET_HOLD,
    idempotencyKey: input.idempotencyKey,
    lines,
    referenceType: "bet",
    referenceId: input.betId,
    metadata: { stakeMinor: stake },
  };
}

export function betCancelPosting(input: {
  stakeMinor: number;
  idempotencyKey: string;
  betId: string;
}): JournalPosting {
  const stake = assertPositiveMinor(input.stakeMinor, "stakeMinor");
  const lines = [debit("held", stake), credit("available", stake)];
  assertBalanced(lines);
  return {
    type: LedgerEntryType.BET_RELEASE,
    idempotencyKey: input.idempotencyKey,
    lines,
    referenceType: "bet",
    referenceId: input.betId,
    metadata: { stakeMinor: stake, reason: "cancel" },
  };
}

/**
 * Win settlement: release held stake to house clearing, then credit full payout
 * (stake × multiplier, already floored) to available from house.
 */
export function betWinPosting(input: {
  stakeMinor: number;
  payoutMinor: number;
  idempotencyKey: string;
  betId: string;
}): JournalPosting {
  const stake = assertPositiveMinor(input.stakeMinor, "stakeMinor");
  const payout = assertNonNegativeMinor(input.payoutMinor, "payoutMinor");
  const lines: JournalLine[] = [debit("held", stake), credit("house", stake)];
  if (payout > 0) {
    lines.push(debit("house", payout), credit("available", payout));
  }
  assertBalanced(lines);
  return {
    type: LedgerEntryType.WIN,
    idempotencyKey: input.idempotencyKey,
    lines,
    referenceType: "bet",
    referenceId: input.betId,
    metadata: { stakeMinor: stake, payoutMinor: payout },
  };
}

/** Loss settlement: held stake moves to house; player available unchanged. */
export function betLossPosting(input: {
  stakeMinor: number;
  idempotencyKey: string;
  betId: string;
}): JournalPosting {
  const stake = assertPositiveMinor(input.stakeMinor, "stakeMinor");
  const lines = [debit("held", stake), credit("house", stake)];
  assertBalanced(lines);
  return {
    type: LedgerEntryType.ADJUSTMENT,
    idempotencyKey: input.idempotencyKey,
    lines,
    referenceType: "bet",
    referenceId: input.betId,
    metadata: { stakeMinor: stake, reason: "loss_forfeit" },
  };
}

export function demoTopUpPosting(input: {
  amountMinor: number;
  idempotencyKey: string;
  walletId: string;
}): JournalPosting {
  const amount = assertPositiveMinor(input.amountMinor, "amountMinor");
  const lines = [debit("house", amount), credit("available", amount)];
  assertBalanced(lines);
  return {
    type: LedgerEntryType.DEMO_TOP_UP,
    idempotencyKey: input.idempotencyKey,
    lines,
    referenceType: "wallet",
    referenceId: input.walletId,
    metadata: { amountMinor: amount },
  };
}
