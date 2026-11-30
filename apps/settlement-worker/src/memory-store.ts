import { BetStatus, RoundStatus, WalletMode, toMinorUnits } from "@hilball/shared-types";
import { InMemoryLedgerStore, type WalletBalance } from "@hilball/wallet-ledger";
import type { SettlementBet, SettlementRound, SettlementStore } from "./store.js";

export class InMemorySettlementStore implements SettlementStore {
  private readonly rounds = new Map<string, SettlementRound>();

  seedRound(round: SettlementRound): void {
    this.rounds.set(round.id, {
      ...round,
      bets: round.bets.map((b) => ({ ...b })),
    });
  }

  async getRound(roundId: string): Promise<SettlementRound | null> {
    const row = this.rounds.get(roundId);
    return row
      ? { ...row, bets: row.bets.map((b) => ({ ...b })) }
      : null;
  }

  async listPendingRoundIds(limit = 20): Promise<string[]> {
    const out: string[] = [];
    for (const round of this.rounds.values()) {
      if (round.status === RoundStatus.SETTLED) continue;
      const hasOpen = round.bets.some((b) => b.status === BetStatus.OPEN);
      if (
        round.status === RoundStatus.SETTLEMENT ||
        round.status === RoundStatus.CRASHED ||
        round.status === RoundStatus.RESULTS ||
        (round.status === RoundStatus.CANCELLED && hasOpen)
      ) {
        out.push(round.id);
      }
      if (out.length >= limit) break;
    }
    return out;
  }

  async markBetLost(betId: string): Promise<void> {
    this.updateBet(betId, BetStatus.LOST);
  }

  async markBetRefunded(betId: string): Promise<void> {
    this.updateBet(betId, BetStatus.REFUNDED);
  }

  async markRoundSettled(roundId: string, _settledAt: Date): Promise<void> {
    const round = this.rounds.get(roundId);
    if (!round) throw new Error(`Round not found: ${roundId}`);
    round.status = RoundStatus.SETTLED;
  }

  private updateBet(betId: string, status: BetStatus): void {
    for (const round of this.rounds.values()) {
      const bet = round.bets.find((b) => b.id === betId);
      if (bet) {
        bet.status = status;
        return;
      }
    }
    throw new Error(`Bet not found: ${betId}`);
  }
}

/** Helper for tests: seed a demo wallet + optional open holds via reserve. */
export function seedDemoWallet(
  store: InMemoryLedgerStore,
  walletId: string,
  availableMinor: number,
  heldMinor = 0,
): WalletBalance {
  const balance = {
    walletId,
    mode: WalletMode.DEMO,
    availableMinor: toMinorUnits(availableMinor),
    heldMinor: toMinorUnits(heldMinor),
    currency: "USD",
  };
  store.seedWallet(balance);
  return balance;
}

export function bet(partial: SettlementBet): SettlementBet {
  return { ...partial };
}
