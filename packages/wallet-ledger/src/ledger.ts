/**
 * Idempotent double-entry ledger engine (demo wallets only).
 *
 * Replaying the same idempotency key returns the prior result without
 * mutating balances again. All amounts are integer minor units.
 */

import { LedgerEntryType, WalletMode, toMinorUnits, type MinorUnits } from "@hilball/shared-types";
import {
  applyJournalToBalance,
  assertDemoOnly,
  type WalletBalance,
} from "./balances.js";
import {
  assertBalanced,
  betCancelPosting,
  betHoldPosting,
  betLossPosting,
  betWinPosting,
  demoTopUpPosting,
  netDelta,
  type JournalPosting,
} from "./journal.js";
import {
  betCancelKey,
  betHoldKey,
  betLossKey,
  betWinKey,
  demoTopUpKey,
  legacyBetLossKey,
  legacyBetWinKey,
} from "./keys.js";
import { assertPositiveMinor } from "./money.js";

export interface PostedLedgerEntry {
  id: string;
  walletId: string;
  type: LedgerEntryType;
  /** Signed available-balance impact (credit +, debit −). */
  amountMinor: MinorUnits;
  balanceAfterMinor: MinorUnits;
  heldAfterMinor: MinorUnits;
  idempotencyKey: string;
  referenceType?: string;
  referenceId?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

export interface LedgerPostResult {
  created: boolean;
  balance: WalletBalance;
  entry: PostedLedgerEntry;
  posting: JournalPosting;
  /** Running house clearing balance after this post (demo accounting only). */
  houseMinor: MinorUnits;
}

export interface LedgerStore {
  getWallet(walletId: string): Promise<WalletBalance | null>;
  findByIdempotencyKey(idempotencyKey: string): Promise<LedgerPostResult | null>;
  /**
   * Persist wallet + ledger entry atomically when the idempotency key is new.
   * Implementations must enforce uniqueness on idempotencyKey.
   */
  commitNew(input: {
    walletId: string;
    nextBalance: WalletBalance;
    posting: JournalPosting;
    entry: Omit<PostedLedgerEntry, "id" | "createdAt"> & { id?: string; createdAt?: Date };
    houseMinor: MinorUnits;
  }): Promise<LedgerPostResult>;
}

export class InMemoryLedgerStore implements LedgerStore {
  private readonly wallets = new Map<string, WalletBalance>();
  private readonly byKey = new Map<string, LedgerPostResult>();
  private seq = 0;
  houseMinor: MinorUnits = toMinorUnits(0);

  seedWallet(balance: WalletBalance): void {
    assertDemoOnly(balance.mode);
    this.wallets.set(balance.walletId, { ...balance });
  }

  async getWallet(walletId: string): Promise<WalletBalance | null> {
    const row = this.wallets.get(walletId);
    return row ? { ...row } : null;
  }

  async findByIdempotencyKey(idempotencyKey: string): Promise<LedgerPostResult | null> {
    const row = this.byKey.get(idempotencyKey);
    return row ? structuredClone(row) : null;
  }

  async commitNew(input: {
    walletId: string;
    nextBalance: WalletBalance;
    posting: JournalPosting;
    entry: Omit<PostedLedgerEntry, "id" | "createdAt"> & { id?: string; createdAt?: Date };
    houseMinor: MinorUnits;
  }): Promise<LedgerPostResult> {
    const existing = this.byKey.get(input.posting.idempotencyKey);
    if (existing) {
      return structuredClone(existing);
    }
    this.seq += 1;
    const createdAt = input.entry.createdAt ?? new Date();
    const entry: PostedLedgerEntry = {
      id: input.entry.id ?? `led_${this.seq}`,
      walletId: input.entry.walletId,
      type: input.entry.type,
      amountMinor: input.entry.amountMinor,
      balanceAfterMinor: input.entry.balanceAfterMinor,
      heldAfterMinor: input.entry.heldAfterMinor,
      idempotencyKey: input.entry.idempotencyKey,
      referenceType: input.entry.referenceType,
      referenceId: input.entry.referenceId,
      metadata: input.entry.metadata,
      createdAt,
    };
    const result: LedgerPostResult = {
      created: true,
      balance: { ...input.nextBalance },
      entry,
      posting: input.posting,
      houseMinor: input.houseMinor,
    };
    this.wallets.set(input.walletId, { ...input.nextBalance });
    this.byKey.set(input.posting.idempotencyKey, result);
    this.houseMinor = input.houseMinor;
    return structuredClone(result);
  }
}

export class IdempotentLedger {
  private houseMinor: MinorUnits = toMinorUnits(0);

  constructor(private readonly store: LedgerStore) {}

  async getWallet(walletId: string): Promise<WalletBalance | null> {
    return this.store.getWallet(walletId);
  }

  async reserveBet(input: {
    walletId: string;
    stakeMinor: number;
    betId: string;
    idempotencyKey?: string;
  }): Promise<LedgerPostResult> {
    const posting = betHoldPosting({
      stakeMinor: input.stakeMinor,
      betId: input.betId,
      idempotencyKey: input.idempotencyKey ?? betHoldKey(input.betId),
    });
    return this.post(input.walletId, posting);
  }

  async cancelBet(input: {
    walletId: string;
    stakeMinor: number;
    betId: string;
    idempotencyKey?: string;
  }): Promise<LedgerPostResult> {
    const posting = betCancelPosting({
      stakeMinor: input.stakeMinor,
      betId: input.betId,
      idempotencyKey: input.idempotencyKey ?? betCancelKey(input.betId),
    });
    return this.post(input.walletId, posting);
  }

  async payoutWin(input: {
    walletId: string;
    stakeMinor: number;
    payoutMinor: number;
    betId: string;
    idempotencyKey?: string;
  }): Promise<LedgerPostResult> {
    const canonical = input.idempotencyKey ?? betWinKey(input.betId);
    const idempotencyKey = await this.resolveIdempotencyKey(canonical, [
      legacyBetWinKey(input.betId),
    ]);
    const posting = betWinPosting({
      stakeMinor: input.stakeMinor,
      payoutMinor: input.payoutMinor,
      betId: input.betId,
      idempotencyKey,
    });
    return this.post(input.walletId, posting);
  }

  async forfeitLoss(input: {
    walletId: string;
    stakeMinor: number;
    betId: string;
    idempotencyKey?: string;
  }): Promise<LedgerPostResult> {
    const canonical = input.idempotencyKey ?? betLossKey(input.betId);
    const idempotencyKey = await this.resolveIdempotencyKey(canonical, [
      legacyBetLossKey(input.betId),
    ]);
    const posting = betLossPosting({
      stakeMinor: input.stakeMinor,
      betId: input.betId,
      idempotencyKey,
    });
    return this.post(input.walletId, posting);
  }

  /** Prefer an already-written key (canonical or legacy alias) so replays never double-post. */
  private async resolveIdempotencyKey(
    canonical: string,
    aliases: string[],
  ): Promise<string> {
    for (const key of [canonical, ...aliases]) {
      const existing = await this.store.findByIdempotencyKey(key);
      if (existing) return key;
    }
    return canonical;
  }

  async demoTopUp(input: {
    walletId: string;
    amountMinor: number;
    nonce: string;
    idempotencyKey?: string;
  }): Promise<LedgerPostResult> {
    const amount = assertPositiveMinor(input.amountMinor, "amountMinor");
    const posting = demoTopUpPosting({
      amountMinor: amount,
      walletId: input.walletId,
      idempotencyKey: input.idempotencyKey ?? demoTopUpKey(input.walletId, input.nonce),
    });
    return this.post(input.walletId, posting);
  }

  async post(walletId: string, posting: JournalPosting): Promise<LedgerPostResult> {
    assertBalanced(posting.lines);
    const existing = await this.store.findByIdempotencyKey(posting.idempotencyKey);
    if (existing) {
      return { ...existing, created: false };
    }

    const wallet = await this.store.getWallet(walletId);
    if (!wallet) {
      throw new Error(`Wallet not found: ${walletId}`);
    }
    assertDemoOnly(wallet.mode);
    if (wallet.mode !== WalletMode.DEMO) {
      throw new Error("Real-money ledger posts are disabled");
    }

    const nextBalance = applyJournalToBalance(wallet, posting);
    const houseDelta = netDelta(posting.lines, "house");
    const nextHouse = toMinorUnits(this.houseMinor + houseDelta);
    const amountMinor = toMinorUnits(netDelta(posting.lines, "available"));

    const committed = await this.store.commitNew({
      walletId,
      nextBalance,
      posting,
      houseMinor: nextHouse,
      entry: {
        walletId,
        type: posting.type,
        amountMinor,
        balanceAfterMinor: nextBalance.availableMinor,
        heldAfterMinor: nextBalance.heldMinor,
        idempotencyKey: posting.idempotencyKey,
        referenceType: posting.referenceType,
        referenceId: posting.referenceId,
        metadata: {
          ...posting.metadata,
          journalLines: posting.lines,
          realMoneyEnabled: false,
        },
      },
    });

    // If another writer won the race, prefer the stored row.
    if (!committed.created) {
      return committed;
    }
    this.houseMinor = committed.houseMinor;
    return committed;
  }
}

/** Convenience draft kept for Phase 1 callers. */
export function draftDemoTopUp(
  walletId: string,
  amountMinor: number,
  idempotencyKey: string,
): JournalPosting {
  return demoTopUpPosting({ walletId, amountMinor, idempotencyKey });
}
