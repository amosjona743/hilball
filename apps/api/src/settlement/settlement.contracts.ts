import { Injectable } from "@nestjs/common";
import { RoundStatus } from "@hilball/shared-types";

/**
 * Server-authoritative round timing + settlement contract (WS-ready).
 * Admin consoles may observe status and pause *new* rounds only.
 * They must never set crashMultiplierBp, reveal seeds early, or rewrite settlements.
 */
export const ROUND_TIMING_CONTRACT = {
  bettingOpenSeconds: 15,
  countdownSeconds: 3,
  resultsSeconds: 5,
  statuses: [
    RoundStatus.BETTING_OPEN,
    RoundStatus.BETTING_CLOSED,
    RoundStatus.RUNNING,
    RoundStatus.CRASHED,
    RoundStatus.SETTLEMENT,
    RoundStatus.RESULTS,
  ] as const,
  serverAuthoritative: true as const,
  adminMayPickWinners: false as const,
  adminMayAlterActiveRoundResults: false as const,
  adminMayMutateBalancesSilently: false as const,
  wsChannel: "hilball:rounds",
  wsPath: "/rounds/sync",
} as const;

export const SETTLEMENT_CONTRACT = {
  worker: "apps/settlement-worker",
  atomicWithLedger: true as const,
  idempotent: true as const,
  realMoneyEnabled: false as const,
  note: "Settlement applies DEMO bet holds/releases/wins via idempotent ledger keys. Real-money settlement paths stay gated off.",
} as const;

@Injectable()
export class SettlementContractsService {
  getRoundTimingContract() {
    return ROUND_TIMING_CONTRACT;
  }

  getSettlementContract() {
    return SETTLEMENT_CONTRACT;
  }

  /** Hard deny surface — keeps admin tooling honest if miswired. */
  assertAdminCannotMutateOutcomes(): {
    allowed: false;
    reason: string;
  } {
    return {
      allowed: false,
      reason:
        "Admins cannot pick winners, alter active round results, or silently mutate balances. Only audited non-money procedures (pause, KYC status notes, support replies, authorized settings) are available.",
    };
  }
}
