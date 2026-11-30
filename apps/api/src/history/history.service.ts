import { Injectable } from "@nestjs/common";
import type {
  PlayerBetHistoryItem,
  PlayerLedgerHistoryItem,
} from "@hilball/shared-types";
import { BetStatus, LedgerEntryType, RoundStatus, WalletMode } from "@hilball/shared-types";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class HistoryService {
  constructor(private readonly prisma: PrismaService) {}

  async getBetHistory(userId: string, limit = 50): Promise<PlayerBetHistoryItem[]> {
    const take = Math.min(Math.max(1, limit), 100);
    const bets = await this.prisma.bet.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take,
      include: {
        cashOuts: true,
        round: { select: { crashMultiplierBp: true, status: true } },
        wallet: { select: { mode: true } },
      },
    });

    return bets.map((bet) => {
      const cashOut = bet.cashOuts[0] ?? null;
      return {
        id: bet.id,
        roundId: bet.roundId,
        panelIndex: bet.panelIndex,
        stakeMinor: bet.stakeMinor,
        status: bet.status as BetStatus,
        autoCashOutBp: bet.autoCashOutBp,
        cashOutMultiplierBp: cashOut?.multiplierBp ?? null,
        payoutMinor: cashOut?.payoutMinor ?? null,
        roundCrashMultiplierBp: bet.round.crashMultiplierBp,
        roundStatus: bet.round.status as RoundStatus,
        walletMode: bet.wallet.mode as WalletMode,
        createdAt: bet.createdAt.toISOString(),
      };
    });
  }

  async getLedgerHistory(userId: string, limit = 50): Promise<PlayerLedgerHistoryItem[]> {
    const take = Math.min(Math.max(1, limit), 100);
    const entries = await this.prisma.ledgerEntry.findMany({
      where: { wallet: { userId } },
      orderBy: { createdAt: "desc" },
      take,
      include: { wallet: { select: { mode: true, currency: true } } },
    });

    return entries.map((entry) => ({
      id: entry.id,
      type: entry.type as LedgerEntryType,
      amountMinor: entry.amountMinor,
      balanceAfterMinor: entry.balanceAfterMinor,
      referenceType: entry.referenceType,
      referenceId: entry.referenceId,
      createdAt: entry.createdAt.toISOString(),
      walletMode: entry.wallet.mode as WalletMode,
      currency: entry.wallet.currency,
    }));
  }
}
