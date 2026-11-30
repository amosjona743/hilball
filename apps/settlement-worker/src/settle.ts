/**
 * Idempotent round settlement.
 *
 * - CASHED_OUT bets → credit full payout, release hold
 * - OPEN bets on crashed/settlement/results → forfeit hold, mark LOST
 * - OPEN bets on CANCELLED rounds → release hold, mark REFUNDED
 * - LOST / REFUNDED → replay ledger keys only (no double pay)
 *
 * Real-money remains disabled; ledger asserts DEMO wallets.
 */

import { BetStatus, RoundStatus } from "@hilball/shared-types";
import {
  IdempotentLedger,
  roundSettlementKey,
  type LedgerPostResult,
} from "@hilball/wallet-ledger";
import type { SettlementBet, SettlementRound, SettlementStore } from "./store.js";

export interface BetSettlementResult {
  betId: string;
  action: "win" | "loss" | "refund" | "skip";
  created: boolean;
  availableMinor?: number;
  heldMinor?: number;
}

export interface RoundSettlementReport {
  roundId: string;
  idempotencyKey: string;
  statusAfter: RoundStatus;
  bets: BetSettlementResult[];
}

const SETTLEABLE: ReadonlySet<RoundStatus> = new Set([
  RoundStatus.CRASHED,
  RoundStatus.SETTLEMENT,
  RoundStatus.RESULTS,
  RoundStatus.SETTLED,
  RoundStatus.CANCELLED,
]);

function summarize(post: LedgerPostResult): Pick<BetSettlementResult, "created" | "availableMinor" | "heldMinor"> {
  return {
    created: post.created,
    availableMinor: post.balance.availableMinor,
    heldMinor: post.balance.heldMinor,
  };
}

async function settleBet(
  ledger: IdempotentLedger,
  store: SettlementStore,
  round: SettlementRound,
  bet: SettlementBet,
): Promise<BetSettlementResult> {
  if (round.status === RoundStatus.CANCELLED) {
    if (bet.status === BetStatus.REFUNDED) {
      const post = await ledger.cancelBet({
        walletId: bet.walletId,
        stakeMinor: bet.stakeMinor,
        betId: bet.id,
      });
      return { betId: bet.id, action: "refund", ...summarize(post) };
    }
    if (bet.status === BetStatus.OPEN) {
      const post = await ledger.cancelBet({
        walletId: bet.walletId,
        stakeMinor: bet.stakeMinor,
        betId: bet.id,
      });
      await store.markBetRefunded(bet.id);
      return { betId: bet.id, action: "refund", ...summarize(post) };
    }
    return { betId: bet.id, action: "skip", created: false };
  }

  if (bet.status === BetStatus.CASHED_OUT) {
    if (bet.payoutMinor === null || !Number.isInteger(bet.payoutMinor) || bet.payoutMinor < 0) {
      throw new Error(`cashed-out bet ${bet.id} missing integer payoutMinor`);
    }
    const post = await ledger.payoutWin({
      walletId: bet.walletId,
      stakeMinor: bet.stakeMinor,
      payoutMinor: bet.payoutMinor,
      betId: bet.id,
    });
    return { betId: bet.id, action: "win", ...summarize(post) };
  }

  if (bet.status === BetStatus.OPEN || bet.status === BetStatus.LOST) {
    const post = await ledger.forfeitLoss({
      walletId: bet.walletId,
      stakeMinor: bet.stakeMinor,
      betId: bet.id,
    });
    if (bet.status === BetStatus.OPEN) {
      await store.markBetLost(bet.id);
    }
    return { betId: bet.id, action: "loss", ...summarize(post) };
  }

  if (bet.status === BetStatus.REFUNDED) {
    const post = await ledger.cancelBet({
      walletId: bet.walletId,
      stakeMinor: bet.stakeMinor,
      betId: bet.id,
    });
    return { betId: bet.id, action: "refund", ...summarize(post) };
  }

  return { betId: bet.id, action: "skip", created: false };
}

/**
 * Settle all bets for a round. Safe to call repeatedly — ledger idempotency
 * keys prevent double pays / double forfeits.
 */
export async function settleRound(
  ledger: IdempotentLedger,
  store: SettlementStore,
  roundId: string,
  now: () => Date = () => new Date(),
): Promise<RoundSettlementReport> {
  const round = await store.getRound(roundId);
  if (!round) {
    throw new Error(`Round not found: ${roundId}`);
  }
  if (!SETTLEABLE.has(round.status)) {
    throw new Error(`Round ${roundId} status ${round.status} is not settleable`);
  }

  const bets: BetSettlementResult[] = [];
  for (const bet of round.bets) {
    bets.push(await settleBet(ledger, store, round, bet));
  }

  const settledAt = now();
  if (round.status !== RoundStatus.CANCELLED) {
    await store.markRoundSettled(roundId, settledAt);
  }

  return {
    roundId,
    idempotencyKey: roundSettlementKey(roundId),
    statusAfter:
      round.status === RoundStatus.CANCELLED ? RoundStatus.CANCELLED : RoundStatus.SETTLED,
    bets,
  };
}

export async function settlePendingRounds(
  ledger: IdempotentLedger,
  store: SettlementStore,
  limit = 20,
): Promise<RoundSettlementReport[]> {
  const ids = await store.listPendingRoundIds(limit);
  const reports: RoundSettlementReport[] = [];
  for (const id of ids) {
    reports.push(await settleRound(ledger, store, id));
  }
  return reports;
}
