import {
  BetStatus as PrismaBetStatus,
  PrismaClient,
  RoundStatus as PrismaRoundStatus,
} from "@prisma/client";
import { BetStatus, RoundStatus } from "@hilball/shared-types";
import type { SettlementBet, SettlementRound, SettlementStore } from "./store.js";

function mapBetStatus(status: PrismaBetStatus): BetStatus {
  return status as unknown as BetStatus;
}

function mapRoundStatus(status: PrismaRoundStatus): RoundStatus {
  return status as unknown as RoundStatus;
}

export class PrismaSettlementStore implements SettlementStore {
  constructor(private readonly prisma: PrismaClient) {}

  async getRound(roundId: string): Promise<SettlementRound | null> {
    const round = await this.prisma.round.findUnique({
      where: { id: roundId },
      include: {
        bets: { include: { cashOuts: true } },
      },
    });
    if (!round) return null;

    const bets: SettlementBet[] = round.bets.map((bet) => ({
      id: bet.id,
      roundId: bet.roundId,
      walletId: bet.walletId,
      stakeMinor: bet.stakeMinor,
      status: mapBetStatus(bet.status),
      payoutMinor: bet.cashOuts[0]?.payoutMinor ?? null,
    }));

    return {
      id: round.id,
      status: mapRoundStatus(round.status),
      bets,
    };
  }

  async listPendingRoundIds(limit = 20): Promise<string[]> {
    const rounds = await this.prisma.round.findMany({
      where: {
        OR: [
          { status: PrismaRoundStatus.SETTLEMENT },
          { status: PrismaRoundStatus.CRASHED },
          {
            status: { in: [PrismaRoundStatus.RESULTS, PrismaRoundStatus.CANCELLED] },
            bets: { some: { status: PrismaBetStatus.OPEN } },
          },
          {
            status: PrismaRoundStatus.RESULTS,
            bets: { some: { status: PrismaBetStatus.CASHED_OUT } },
          },
        ],
      },
      orderBy: { createdAt: "asc" },
      take: limit,
      select: { id: true },
    });
    return rounds.map((r) => r.id);
  }

  async markBetLost(betId: string): Promise<void> {
    await this.prisma.bet.update({
      where: { id: betId },
      data: { status: PrismaBetStatus.LOST },
    });
  }

  async markBetRefunded(betId: string): Promise<void> {
    await this.prisma.bet.update({
      where: { id: betId },
      data: { status: PrismaBetStatus.REFUNDED },
    });
  }

  async markRoundSettled(roundId: string, settledAt: Date): Promise<void> {
    await this.prisma.round.update({
      where: { id: roundId },
      data: {
        status: PrismaRoundStatus.SETTLED,
        settledAt,
      },
    });
  }
}
