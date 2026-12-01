import { Injectable } from "@nestjs/common";
import {
  GGR_DEFINITION,
  type AdminFinanceReport,
} from "@hilball/shared-types";
import { LedgerEntryType, WalletMode } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

export type AdminWalletRecord = {
  id: string;
  userId: string;
  userEmail: string;
  mode: WalletMode;
  currency: string;
  availableMinor: number;
  heldMinor: number;
  createdAt: string;
};

export type AdminLedgerRecord = {
  id: string;
  type: LedgerEntryType;
  amountMinor: number;
  balanceAfterMinor: number;
  currency: string;
  walletMode: WalletMode;
  userId: string;
  userEmail: string;
  referenceType: string | null;
  referenceId: string | null;
  idempotencyKey: string;
  createdAt: string;
  /**
   * Real DEPOSIT/WITHDRAWAL rails are not activated. DEMO_TOP_UP is virtual credit only.
   */
  activation: "demo_virtual" | "not_activated";
};

export type AdminBetRecord = {
  id: string;
  roundId: string;
  userId: string;
  userEmail: string;
  panelIndex: number;
  stakeMinor: number;
  status: string;
  walletMode: WalletMode;
  payoutMinor: number | null;
  cashOutMultiplierBp: number | null;
  createdAt: string;
};

/**
 * Server-facing ledger contract note for settlement + betting services.
 * Implementations must use idempotency keys; admin cannot invent entries.
 */
export const LEDGER_CONTRACT = {
  atomic: true as const,
  idempotent: true as const,
  realMoneyEnabled: false as const,
  allowedModes: [WalletMode.DEMO] as const,
  note: "All money mutations go through idempotent DEMO ledger posts. Real-money deposits, withdrawals, and wagering stay disabled.",
} as const;

@Injectable()
export class LedgerService {
  constructor(private readonly prisma: PrismaService) {}

  getContract() {
    return LEDGER_CONTRACT;
  }

  async listWallets(limit = 50): Promise<AdminWalletRecord[]> {
    const take = Math.min(Math.max(1, limit), 200);
    const rows = await this.prisma.wallet.findMany({
      orderBy: { createdAt: "desc" },
      take,
      include: { user: { select: { id: true, email: true } } },
    });
    return rows.map((w) => ({
      id: w.id,
      userId: w.userId,
      userEmail: w.user.email,
      mode: w.mode,
      currency: w.currency,
      availableMinor: w.availableMinor,
      heldMinor: w.heldMinor,
      createdAt: w.createdAt.toISOString(),
    }));
  }

  async listLedgerEntries(
    limit = 50,
    type?: LedgerEntryType,
  ): Promise<AdminLedgerRecord[]> {
    const take = Math.min(Math.max(1, limit), 200);
    const rows = await this.prisma.ledgerEntry.findMany({
      where: type ? { type } : undefined,
      orderBy: { createdAt: "desc" },
      take,
      include: {
        wallet: {
          select: {
            mode: true,
            currency: true,
            userId: true,
            user: { select: { email: true } },
          },
        },
      },
    });
    return rows.map((e) => ({
      id: e.id,
      type: e.type,
      amountMinor: e.amountMinor,
      balanceAfterMinor: e.balanceAfterMinor,
      currency: e.wallet.currency,
      walletMode: e.wallet.mode,
      userId: e.wallet.userId,
      userEmail: e.wallet.user.email,
      referenceType: e.referenceType,
      referenceId: e.referenceId,
      idempotencyKey: e.idempotencyKey,
      createdAt: e.createdAt.toISOString(),
      activation:
        e.wallet.mode === WalletMode.DEMO &&
        (e.type === LedgerEntryType.DEMO_TOP_UP ||
          e.type === LedgerEntryType.BET_HOLD ||
          e.type === LedgerEntryType.BET_RELEASE ||
          e.type === LedgerEntryType.WIN ||
          e.type === LedgerEntryType.ADJUSTMENT)
          ? "demo_virtual"
          : "not_activated",
    }));
  }

  /**
   * Deposit / withdrawal record view — honest unavailable for real rails.
   * DEMO_TOP_UP rows are listed as virtual credits, not successful real deposits.
   */
  async listDepositWithdrawalRecords(limit = 50) {
    const entries = await this.listLedgerEntries(limit);
    const depositLike = entries.filter(
      (e) =>
        e.type === LedgerEntryType.DEPOSIT ||
        e.type === LedgerEntryType.WITHDRAWAL ||
        e.type === LedgerEntryType.DEMO_TOP_UP,
    );
    return {
      realMoneyEnabled: false as const,
      paymentsEnabled: false as const,
      note: "Real deposits and withdrawals are not activated. DEMO_TOP_UP rows are virtual credits only — never treat them as successful real-money transactions.",
      records: depositLike,
      realDepositCount: 0,
      realWithdrawalCount: 0,
      realDepositStatus: "unavailable" as const,
      realWithdrawalStatus: "not_activated" as const,
    };
  }

  async listBets(limit = 50): Promise<AdminBetRecord[]> {
    const take = Math.min(Math.max(1, limit), 200);
    const rows = await this.prisma.bet.findMany({
      orderBy: { createdAt: "desc" },
      take,
      include: {
        user: { select: { email: true } },
        wallet: { select: { mode: true } },
        cashOuts: { take: 1, orderBy: { createdAt: "desc" } },
      },
    });
    return rows.map((b) => ({
      id: b.id,
      roundId: b.roundId,
      userId: b.userId,
      userEmail: b.user.email,
      panelIndex: b.panelIndex,
      stakeMinor: b.stakeMinor,
      status: b.status,
      walletMode: b.wallet.mode,
      payoutMinor: b.cashOuts[0]?.payoutMinor ?? null,
      cashOutMultiplierBp: b.cashOuts[0]?.multiplierBp ?? null,
      createdAt: b.createdAt.toISOString(),
    }));
  }

  async getFinanceReport(): Promise<AdminFinanceReport> {
    const demoBets = await this.prisma.bet.findMany({
      where: { wallet: { mode: WalletMode.DEMO } },
      select: { stakeMinor: true, cashOuts: { select: { payoutMinor: true } } },
    });

    let demoStakeMinor = 0;
    let demoPayoutMinor = 0;
    let demoCashOutCount = 0;
    for (const bet of demoBets) {
      demoStakeMinor += bet.stakeMinor;
      for (const co of bet.cashOuts) {
        demoPayoutMinor += co.payoutMinor;
        demoCashOutCount += 1;
      }
    }

    return {
      realMoneyEnabled: false,
      paymentsEnabled: false,
      ggrDefinition: GGR_DEFINITION,
      currency: "USD",
      demoStakeMinor,
      demoPayoutMinor,
      demoGgrMinor: demoStakeMinor - demoPayoutMinor,
      realGgrMinor: null,
      demoBetCount: demoBets.length,
      demoCashOutCount,
      note: "Finance report is DEMO-only. Real-money GGR is null because real wagering is not activated.",
    };
  }

  async countDemoWallets(): Promise<number> {
    return this.prisma.wallet.count({ where: { mode: WalletMode.DEMO } });
  }

  async countRealWallets(): Promise<number> {
    return this.prisma.wallet.count({ where: { mode: WalletMode.REAL } });
  }

  async countOpenBets(): Promise<number> {
    return this.prisma.bet.count({ where: { status: "OPEN" } });
  }
}
