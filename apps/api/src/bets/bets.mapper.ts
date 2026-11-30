import type { Bet, BetStatus as PrismaBetStatus, CashOut, WalletMode } from "@prisma/client";
import {
  BetStatus,
  WalletMode as SharedWalletMode,
  toMinorUnits,
  type BetPanelIndex,
  type BetPublic,
} from "@hilball/shared-types";

type BetWithCashOut = Bet & { cashOuts: CashOut[]; wallet?: { mode: WalletMode } };

export function toBetPublic(bet: BetWithCashOut): BetPublic {
  const cash = bet.cashOuts[0] ?? null;
  return {
    id: bet.id,
    roundId: bet.roundId,
    panelIndex: bet.panelIndex as BetPanelIndex,
    stakeMinor: toMinorUnits(bet.stakeMinor),
    status: bet.status as unknown as BetStatus,
    autoCashOutBp: bet.autoCashOutBp,
    cashOut: cash
      ? {
          multiplierBp: cash.multiplierBp,
          payoutMinor: toMinorUnits(cash.payoutMinor),
          createdAt: cash.createdAt.toISOString(),
        }
      : null,
    createdAt: bet.createdAt.toISOString(),
    walletMode: SharedWalletMode.DEMO,
  };
}

export function mapBetStatus(status: PrismaBetStatus): BetStatus {
  return status as unknown as BetStatus;
}
