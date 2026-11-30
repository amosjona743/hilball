import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { BetStatus, RoundStatus, toMinorUnits } from "@hilball/shared-types";
import { IdempotentLedger, InMemoryLedgerStore } from "@hilball/wallet-ledger";
import { InMemorySettlementStore, seedDemoWallet } from "./memory-store.js";
import { settlePendingRounds, settleRound } from "./settle.js";

describe("settleRound", () => {
  it("pays cashed-out bets and forfeits open bets idempotently", async () => {
    const ledgerStore = new InMemoryLedgerStore();
    seedDemoWallet(ledgerStore, "w-win", 10_000);
    seedDemoWallet(ledgerStore, "w-lose", 10_000);
    const ledger = new IdempotentLedger(ledgerStore);

    await ledger.reserveBet({ walletId: "w-win", stakeMinor: 1_000, betId: "bet-win" });
    await ledger.reserveBet({ walletId: "w-lose", stakeMinor: 1_000, betId: "bet-lose" });

    const rounds = new InMemorySettlementStore();
    rounds.seedRound({
      id: "rnd-1",
      status: RoundStatus.SETTLEMENT,
      bets: [
        {
          id: "bet-win",
          roundId: "rnd-1",
          walletId: "w-win",
          stakeMinor: 1_000,
          status: BetStatus.CASHED_OUT,
          payoutMinor: 2_500,
        },
        {
          id: "bet-lose",
          roundId: "rnd-1",
          walletId: "w-lose",
          stakeMinor: 1_000,
          status: BetStatus.OPEN,
          payoutMinor: null,
        },
      ],
    });

    const first = await settleRound(ledger, rounds, "rnd-1", () => new Date("2026-03-01T00:00:00Z"));
    assert.equal(first.statusAfter, RoundStatus.SETTLED);
    assert.equal(first.bets.length, 2);
    assert.equal(first.bets[0]?.action, "win");
    assert.equal(first.bets[0]?.created, true);
    assert.equal(first.bets[0]?.availableMinor, 11_500);
    assert.equal(first.bets[1]?.action, "loss");
    assert.equal(first.bets[1]?.created, true);
    assert.equal(first.bets[1]?.availableMinor, 9_000);

    const roundAfter = await rounds.getRound("rnd-1");
    assert.equal(roundAfter?.status, RoundStatus.SETTLED);
    assert.equal(roundAfter?.bets.find((b) => b.id === "bet-lose")?.status, BetStatus.LOST);

    const second = await settleRound(ledger, rounds, "rnd-1");
    assert.equal(second.bets[0]?.created, false);
    assert.equal(second.bets[1]?.created, false);
    assert.equal(second.bets[0]?.availableMinor, 11_500);
    assert.equal(second.bets[1]?.availableMinor, 9_000);
  });

  it("refunds open bets on cancelled rounds", async () => {
    const ledgerStore = new InMemoryLedgerStore();
    seedDemoWallet(ledgerStore, "w1", 5_000);
    const ledger = new IdempotentLedger(ledgerStore);
    await ledger.reserveBet({ walletId: "w1", stakeMinor: 500, betId: "bet-c" });

    const rounds = new InMemorySettlementStore();
    rounds.seedRound({
      id: "rnd-c",
      status: RoundStatus.CANCELLED,
      bets: [
        {
          id: "bet-c",
          roundId: "rnd-c",
          walletId: "w1",
          stakeMinor: 500,
          status: BetStatus.OPEN,
          payoutMinor: null,
        },
      ],
    });

    const report = await settleRound(ledger, rounds, "rnd-c");
    assert.equal(report.statusAfter, RoundStatus.CANCELLED);
    assert.equal(report.bets[0]?.action, "refund");
    assert.equal(report.bets[0]?.availableMinor, 5_000);
    assert.equal(report.bets[0]?.heldMinor, 0);

    const wallet = await ledger.getWallet("w1");
    assert.equal(wallet?.availableMinor, toMinorUnits(5_000));
  });

  it("drains pending rounds in batch", async () => {
    const ledgerStore = new InMemoryLedgerStore();
    seedDemoWallet(ledgerStore, "w1", 3_000);
    const ledger = new IdempotentLedger(ledgerStore);
    await ledger.reserveBet({ walletId: "w1", stakeMinor: 100, betId: "b1" });

    const rounds = new InMemorySettlementStore();
    rounds.seedRound({
      id: "rnd-p",
      status: RoundStatus.RESULTS,
      bets: [
        {
          id: "b1",
          roundId: "rnd-p",
          walletId: "w1",
          stakeMinor: 100,
          status: BetStatus.OPEN,
          payoutMinor: null,
        },
      ],
    });

    const reports = await settlePendingRounds(ledger, rounds, 10);
    assert.equal(reports.length, 1);
    assert.equal(reports[0]?.statusAfter, RoundStatus.SETTLED);
  });
});
