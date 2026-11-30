import { BetStatus, RoundStatus } from "@hilball/shared-types";

export interface SettlementBet {
  id: string;
  roundId: string;
  walletId: string;
  stakeMinor: number;
  status: BetStatus;
  /** Present when status is CASHED_OUT (integer minor units). */
  payoutMinor: number | null;
}

export interface SettlementRound {
  id: string;
  status: RoundStatus;
  bets: SettlementBet[];
}

export interface SettlementStore {
  getRound(roundId: string): Promise<SettlementRound | null>;
  /** Rounds that still need wallet settlement work. */
  listPendingRoundIds(limit?: number): Promise<string[]>;
  markBetLost(betId: string): Promise<void>;
  markBetRefunded(betId: string): Promise<void>;
  markRoundSettled(roundId: string, settledAt: Date): Promise<void>;
}
