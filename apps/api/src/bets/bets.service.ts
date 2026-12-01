import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  cashOutPayoutMinor,
  MATH_CONFIG_V1,
  multiplierAtElapsedMs,
  toMultiplierBp,
} from "@hilball/game-math";
import { validatePlaceBetInput } from "@hilball/validation";
import {
  betHoldKey,
  betLossKey,
  betWinKey,
  toWalletPublic,
} from "@hilball/wallet-ledger";
import { AuditAction, BetStatus as PrismaBetStatus, RoundStatus as PrismaRoundStatus, WalletMode } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { WalletService } from "../wallet/wallet.service";
import { toBetPublic } from "./bets.mapper";

/**
 * DEMO-only betting. Real-money bets stay disabled.
 * Server recomputes cash-out multiplier from round startedAt — animation never decides money.
 */
@Injectable()
export class BetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wallets: WalletService,
  ) {}

  async listMine(userId: string, roundId?: string) {
    this.wallets.assertDemoPlayEnabled();
    const bets = await this.prisma.bet.findMany({
      where: {
        userId,
        ...(roundId ? { roundId } : {}),
        wallet: { mode: WalletMode.DEMO },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { cashOuts: true, wallet: true },
    });
    return bets.map(toBetPublic);
  }

  async placeBet(userId: string, isDemoAccount: boolean, raw: unknown) {
    this.wallets.assertDemoPlayEnabled();
    if (!isDemoAccount) {
      throw new ForbiddenException({
        error: "real_money_disabled",
        message: "Only demo accounts can place bets while real money is disabled",
      });
    }

    const parsed = validatePlaceBetInput(raw);
    if (!parsed.ok) {
      throw new BadRequestException({ message: "Validation failed", errors: parsed.errors });
    }
    const input = {
      ...parsed.value,
      idempotencyKey:
        parsed.value.idempotencyKey ??
        `auto_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`,
      autoCashOutBp: parsed.value.autoCashOutBp ?? null,
    };

    const existing = await this.prisma.bet.findFirst({
      where: {
        userId,
        roundId: input.roundId,
        // Idempotency via ledger key — also block duplicate panel open bets.
      },
      include: { cashOuts: true, wallet: true },
    });
    // Prefer ledger idempotency; also return existing open bet on same panel for same round.
    const samePanelOpen = await this.prisma.bet.findFirst({
      where: {
        userId,
        roundId: input.roundId,
        panelIndex: input.panelIndex,
        status: PrismaBetStatus.OPEN,
      },
      include: { cashOuts: true, wallet: true },
    });
    if (samePanelOpen) {
      const wallet = await this.wallets.getDemoWalletPublic(userId);
      return { bet: toBetPublic(samePanelOpen), wallet, idempotent: true };
    }

    const round = await this.prisma.round.findUnique({ where: { id: input.roundId } });
    if (!round) {
      throw new NotFoundException({ error: "round_not_found" });
    }
    if (round.status !== PrismaRoundStatus.BETTING_OPEN) {
      throw new HttpException(
        {
          error: "betting_closed",
          message: "Bets are only accepted while status is BETTING_OPEN",
          status: round.status,
        },
        HttpStatus.CONFLICT,
      );
    }

    // Create bet id first so hold ledger can reference it with the canonical key.
    const betId = `bet_${input.idempotencyKey}`.slice(0, 64);
    const holdKey = betHoldKey(betId);
    const priorHold = await this.prisma.ledgerEntry.findUnique({ where: { idempotencyKey: holdKey } });
    if (priorHold?.referenceId) {
      const priorBet = await this.prisma.bet.findUnique({
        where: { id: priorHold.referenceId },
        include: { cashOuts: true, wallet: true },
      });
      if (priorBet) {
        const wallet = await this.wallets.getDemoWalletPublic(userId);
        return { bet: toBetPublic(priorBet), wallet, idempotent: true };
      }
    }

    const walletBefore = await this.wallets.getOrCreateDemoWallet(userId);

    // Place hold then create bet row in a coordinated flow.
    await this.wallets.placeDemoHold({
      userId,
      stakeMinor: input.stakeMinor,
      idempotencyKey: holdKey,
      referenceType: "bet",
      referenceId: betId,
    });

    try {
      const bet = await this.prisma.bet.create({
        data: {
          id: betId,
          roundId: input.roundId,
          userId,
          walletId: walletBefore.walletId,
          panelIndex: input.panelIndex,
          stakeMinor: input.stakeMinor,
          status: PrismaBetStatus.OPEN,
          autoCashOutBp: input.autoCashOutBp,
        },
        include: { cashOuts: true, wallet: true },
      });
      await this.prisma.auditLog.create({
        data: {
          action: AuditAction.BET_PLACED,
          userId,
          entityType: "bet",
          entityId: bet.id,
          payload: {
            roundId: input.roundId,
            stakeMinor: input.stakeMinor,
            panelIndex: input.panelIndex,
            mode: "DEMO",
            realMoneyEnabled: false,
          },
        },
      });
      const wallet = await this.wallets.getDemoWalletPublic(userId);
      return { bet: toBetPublic(bet), wallet, idempotent: false };
    } catch (err) {
      // If bet create races, return existing by id.
      const raced = await this.prisma.bet.findUnique({
        where: { id: betId },
        include: { cashOuts: true, wallet: true },
      });
      if (raced) {
        const wallet = await this.wallets.getDemoWalletPublic(userId);
        return { bet: toBetPublic(raced), wallet, idempotent: true };
      }
      void existing;
      throw err;
    }
  }

  /**
   * Server-authoritative cash-out. Multiplier comes from round clock + math config, never the client.
   */
  async cashOut(userId: string, isDemoAccount: boolean, betId: string) {
    this.wallets.assertDemoPlayEnabled();
    if (!isDemoAccount) {
      throw new ForbiddenException({
        error: "real_money_disabled",
        message: "Only demo accounts can cash out while real money is disabled",
      });
    }

    const bet = await this.prisma.bet.findUnique({
      where: { id: betId },
      include: {
        cashOuts: true,
        wallet: true,
        round: { include: { proof: true } },
      },
    });
    if (!bet || bet.userId !== userId) {
      throw new NotFoundException({ error: "bet_not_found" });
    }
    if (bet.wallet.mode !== WalletMode.DEMO) {
      throw new ForbiddenException({
        error: "real_money_disabled",
        message: "Real-money bets are disabled",
      });
    }
    if (bet.status !== PrismaBetStatus.OPEN) {
      return {
        bet: toBetPublic(bet),
        wallet: await this.wallets.getDemoWalletPublic(userId),
        idempotent: true,
      };
    }
    if (bet.round.status !== PrismaRoundStatus.RUNNING || !bet.round.startedAt) {
      throw new HttpException(
        {
          error: "cashout_not_available",
          message: "Cash-out is only available while the round is RUNNING",
          status: bet.round.status,
        },
        HttpStatus.CONFLICT,
      );
    }

    const elapsedMs = Math.max(0, Date.now() - bet.round.startedAt.getTime());
    const liveBp = multiplierAtElapsedMs(elapsedMs, MATH_CONFIG_V1);
    // Crash point lives on the private proof until reveal — used server-side only to cap cash-outs.
    const crashCap = bet.round.proof?.crashMultiplierBp ?? bet.round.crashMultiplierBp;
    const multiplierBp =
      crashCap !== null && crashCap !== undefined ? Math.min(liveBp, crashCap) : liveBp;
    if (crashCap !== null && crashCap !== undefined && liveBp >= crashCap) {
      throw new HttpException(
        {
          error: "already_crashed",
          message: "Round has reached the crash point; cash-out rejected",
        },
        HttpStatus.CONFLICT,
      );
    }

    const payoutMinor = cashOutPayoutMinor(bet.stakeMinor, toMultiplierBp(multiplierBp));
    const cashOutKey = betWinKey(bet.id);

    await this.wallets.settleDemoCashOut({
      walletId: bet.walletId,
      userId,
      releaseHeldMinor: bet.stakeMinor,
      payoutMinor,
      idempotencyKey: cashOutKey,
      referenceType: "cash_out",
      referenceId: bet.id,
    });

    const updated = await this.prisma.$transaction(async (tx) => {
      const cash = await tx.cashOut.upsert({
        where: { betId: bet.id },
        create: {
          betId: bet.id,
          roundId: bet.roundId,
          multiplierBp,
          payoutMinor,
        },
        update: {},
      });
      const nextBet = await tx.bet.update({
        where: { id: bet.id },
        data: { status: PrismaBetStatus.CASHED_OUT },
        include: { cashOuts: true, wallet: true },
      });
      await tx.auditLog.create({
        data: {
          action: AuditAction.CASH_OUT,
          userId,
          entityType: "bet",
          entityId: bet.id,
          payload: {
            multiplierBp,
            payoutMinor,
            elapsedMs,
            mode: "DEMO",
            realMoneyEnabled: false,
          },
        },
      });
      return { bet: nextBet, cash };
    });

    return {
      bet: toBetPublic(updated.bet),
      wallet: toWalletPublic(await this.wallets.getOrCreateDemoWallet(userId)),
      multiplierBp,
      payoutMinor,
      elapsedMs,
      idempotent: false,
    };
  }

  /** Mark remaining OPEN DEMO bets on a round as LOST and forfeit holds (server settlement). */
  async settleLostBetsForRound(roundId: string): Promise<number> {
    this.wallets.assertDemoPlayEnabled();
    const openBets = await this.prisma.bet.findMany({
      where: {
        roundId,
        status: PrismaBetStatus.OPEN,
        wallet: { mode: WalletMode.DEMO },
      },
    });
    let settled = 0;
    for (const bet of openBets) {
      await this.wallets.forfeitDemoHold({
        walletId: bet.walletId,
        heldMinor: bet.stakeMinor,
        idempotencyKey: betLossKey(bet.id),
        referenceType: "bet_loss",
        referenceId: bet.id,
      });
      await this.prisma.bet.update({
        where: { id: bet.id },
        data: { status: PrismaBetStatus.LOST },
      });
      settled += 1;
    }
    return settled;
  }

  /** Auto cash-out OPEN bets whose threshold was reached at the given multiplier. */
  async autoCashOutAtMultiplier(roundId: string, multiplierBp: number): Promise<number> {
    const candidates = await this.prisma.bet.findMany({
      where: {
        roundId,
        status: PrismaBetStatus.OPEN,
        autoCashOutBp: { not: null, lte: multiplierBp },
        wallet: { mode: WalletMode.DEMO },
      },
      include: { wallet: true, round: true, cashOuts: true },
    });
    let count = 0;
    for (const bet of candidates) {
      try {
        await this.cashOut(bet.userId, true, bet.id);
        count += 1;
      } catch {
        // Race with crash / manual cash-out — ignore.
      }
    }
    return count;
  }
}
