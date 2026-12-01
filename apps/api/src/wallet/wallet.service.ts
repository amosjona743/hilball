import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { loadConfig } from "@hilball/configuration";
import { DEMO_VIRTUAL_CREDITS_MINOR, WalletMode as SharedWalletMode } from "@hilball/shared-types";
import { validateDemoTopUpInput } from "@hilball/validation";
import {
  applyDemoTopUp,
  applyHold,
  creditWin,
  forfeitHold,
  legacyBetLossKey,
  legacyBetWinKey,
  toWalletPublic,
  type WalletBalance,
} from "@hilball/wallet-ledger";
import { AuditAction, LedgerEntryType, WalletMode } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

function toBalance(row: {
  id: string;
  mode: WalletMode;
  availableMinor: number;
  heldMinor: number;
  currency: string;
}): WalletBalance {
  return {
    walletId: row.id,
    mode: row.mode as unknown as SharedWalletMode,
    availableMinor: row.availableMinor as WalletBalance["availableMinor"],
    heldMinor: row.heldMinor as WalletBalance["heldMinor"],
    currency: row.currency,
  };
}

/**
 * FREE DEMO / VIRTUAL CREDITS wallet service.
 * Isolates DEMO wallets; refuses REAL mode while product gates keep real money off.
 */
@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  assertDemoPlayEnabled(): void {
    const config = loadConfig();
    if (!config.demoPlayEnabled) {
      throw new ServiceUnavailableException({
        error: "demo_play_disabled",
        message: "Demo play is disabled by configuration",
      });
    }
    if (config.realMoneyEnabled) {
      throw new ServiceUnavailableException({
        error: "real_money_must_stay_disabled",
        message: "Refusing wallet mutation: realMoneyEnabled must stay false",
      });
    }
  }

  async getOrCreateDemoWallet(userId: string, currency = "USD"): Promise<WalletBalance> {
    this.assertDemoPlayEnabled();
    const existing = await this.prisma.wallet.findUnique({
      where: { userId_mode_currency: { userId, mode: WalletMode.DEMO, currency } },
    });
    if (existing) return toBalance(existing);

    const created = await this.prisma.wallet.create({
      data: {
        userId,
        mode: WalletMode.DEMO,
        currency,
        availableMinor: 0,
        heldMinor: 0,
      },
    });
    await this.prisma.auditLog.create({
      data: {
        action: AuditAction.WALLET_CREATED,
        userId,
        entityType: "wallet",
        entityId: created.id,
        payload: { mode: "DEMO", currency, realMoneyEnabled: false },
      },
    });
    return toBalance(created);
  }

  async getDemoWalletPublic(userId: string) {
    const balance = await this.getOrCreateDemoWallet(userId);
    return toWalletPublic(balance);
  }

  async topUpDemo(userId: string, raw: unknown) {
    this.assertDemoPlayEnabled();
    const parsed = validateDemoTopUpInput(raw, DEMO_VIRTUAL_CREDITS_MINOR);
    if (!parsed.ok) {
      throw new BadRequestException({ message: "Validation failed", errors: parsed.errors });
    }

    const wallet = await this.getOrCreateDemoWallet(userId);
    const existing = await this.prisma.ledgerEntry.findUnique({
      where: { idempotencyKey: parsed.value.idempotencyKey },
    });
    if (existing) {
      const current = await this.prisma.wallet.findUniqueOrThrow({ where: { id: wallet.walletId } });
      return toWalletPublic(toBalance(current));
    }

    const next = applyDemoTopUp(wallet, parsed.value.amountMinor);
    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.wallet.update({
        where: { id: wallet.walletId },
        data: {
          availableMinor: next.availableMinor,
          heldMinor: next.heldMinor,
        },
      });
      await tx.ledgerEntry.create({
        data: {
          walletId: wallet.walletId,
          type: LedgerEntryType.DEMO_TOP_UP,
          amountMinor: parsed.value.amountMinor,
          balanceAfterMinor: next.availableMinor + next.heldMinor,
          idempotencyKey: parsed.value.idempotencyKey,
          referenceType: "demo_top_up",
          referenceId: parsed.value.idempotencyKey,
          metadata: { creditKind: "VIRTUAL_DEMO", realMoneyEnabled: false },
        },
      });
      await tx.auditLog.create({
        data: {
          action: AuditAction.DEMO_TOP_UP,
          userId,
          entityType: "wallet",
          entityId: wallet.walletId,
          payload: {
            amountMinor: parsed.value.amountMinor,
            creditKind: "VIRTUAL_DEMO",
            realMoneyEnabled: false,
          },
        },
      });
      return row;
    });

    return toWalletPublic(toBalance(updated));
  }

  async placeDemoHold(input: {
    userId: string;
    stakeMinor: number;
    idempotencyKey: string;
    referenceType: string;
    referenceId: string;
  }): Promise<WalletBalance> {
    this.assertDemoPlayEnabled();
    const wallet = await this.getOrCreateDemoWallet(input.userId);
    const existing = await this.prisma.ledgerEntry.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    if (existing) {
      const current = await this.prisma.wallet.findUniqueOrThrow({ where: { id: wallet.walletId } });
      return toBalance(current);
    }

    let next: WalletBalance;
    try {
      next = applyHold(wallet, input.stakeMinor);
    } catch (err) {
      throw new BadRequestException({
        error: "insufficient_demo_balance",
        message: err instanceof Error ? err.message : "Insufficient DEMO balance",
      });
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.wallet.update({
        where: { id: wallet.walletId },
        data: {
          availableMinor: next.availableMinor,
          heldMinor: next.heldMinor,
        },
      });
      await tx.ledgerEntry.create({
        data: {
          walletId: wallet.walletId,
          type: LedgerEntryType.BET_HOLD,
          amountMinor: -input.stakeMinor,
          balanceAfterMinor: next.availableMinor + next.heldMinor,
          idempotencyKey: input.idempotencyKey,
          referenceType: input.referenceType,
          referenceId: input.referenceId,
          metadata: { mode: "DEMO", realMoneyEnabled: false },
        },
      });
      return row;
    });
    return toBalance(updated);
  }

  private async findLedgerByKeys(keys: string[]) {
    for (const idempotencyKey of keys) {
      const existing = await this.prisma.ledgerEntry.findUnique({ where: { idempotencyKey } });
      if (existing) return existing;
    }
    return null;
  }

  async settleDemoCashOut(input: {
    walletId: string;
    userId: string;
    releaseHeldMinor: number;
    payoutMinor: number;
    idempotencyKey: string;
    referenceType: string;
    referenceId: string;
  }): Promise<WalletBalance> {
    this.assertDemoPlayEnabled();
    const existing = await this.findLedgerByKeys([
      input.idempotencyKey,
      legacyBetWinKey(input.referenceId),
    ]);
    if (existing) {
      const current = await this.prisma.wallet.findUniqueOrThrow({ where: { id: input.walletId } });
      return toBalance(current);
    }

    const walletRow = await this.prisma.wallet.findUniqueOrThrow({ where: { id: input.walletId } });
    if (walletRow.mode !== WalletMode.DEMO) {
      throw new ForbiddenException({
        error: "real_money_disabled",
        message: "Only DEMO wallets can settle while real money is disabled",
      });
    }
    if (walletRow.userId !== input.userId) {
      throw new ForbiddenException({ error: "wallet_mismatch" });
    }

    const next = creditWin(toBalance(walletRow), input.payoutMinor, input.releaseHeldMinor);
    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.wallet.update({
        where: { id: input.walletId },
        data: {
          availableMinor: next.availableMinor,
          heldMinor: next.heldMinor,
        },
      });
      await tx.ledgerEntry.create({
        data: {
          walletId: input.walletId,
          type: LedgerEntryType.WIN,
          amountMinor: input.payoutMinor,
          balanceAfterMinor: next.availableMinor + next.heldMinor,
          idempotencyKey: input.idempotencyKey,
          referenceType: input.referenceType,
          referenceId: input.referenceId,
          metadata: {
            releaseHeldMinor: input.releaseHeldMinor,
            mode: "DEMO",
            realMoneyEnabled: false,
          },
        },
      });
      return row;
    });
    return toBalance(updated);
  }

  async forfeitDemoHold(input: {
    walletId: string;
    heldMinor: number;
    idempotencyKey: string;
    referenceType: string;
    referenceId: string;
  }): Promise<WalletBalance> {
    this.assertDemoPlayEnabled();
    const existing = await this.findLedgerByKeys([
      input.idempotencyKey,
      legacyBetLossKey(input.referenceId),
    ]);
    if (existing) {
      const current = await this.prisma.wallet.findUniqueOrThrow({ where: { id: input.walletId } });
      return toBalance(current);
    }

    const walletRow = await this.prisma.wallet.findUniqueOrThrow({ where: { id: input.walletId } });
    if (walletRow.mode !== WalletMode.DEMO) {
      throw new ForbiddenException({
        error: "real_money_disabled",
        message: "Only DEMO wallets can forfeit while real money is disabled",
      });
    }

    const next = forfeitHold(toBalance(walletRow), input.heldMinor);
    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.wallet.update({
        where: { id: input.walletId },
        data: {
          availableMinor: next.availableMinor,
          heldMinor: next.heldMinor,
        },
      });
      await tx.ledgerEntry.create({
        data: {
          walletId: input.walletId,
          type: LedgerEntryType.BET_RELEASE,
          amountMinor: 0,
          balanceAfterMinor: next.availableMinor + next.heldMinor,
          idempotencyKey: input.idempotencyKey,
          referenceType: input.referenceType,
          referenceId: input.referenceId,
          metadata: {
            forfeitedMinor: input.heldMinor,
            mode: "DEMO",
            outcome: "LOST",
            realMoneyEnabled: false,
          },
        },
      });
      return row;
    });
    return toBalance(updated);
  }
}
