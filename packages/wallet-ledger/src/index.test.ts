import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { LedgerEntryType, WalletMode, toMinorUnits } from "@hilball/shared-types";
import {
  IdempotentLedger,
  InMemoryLedgerStore,
  applyDemoTopUp,
  applyHold,
  assertBalanced,
  assertDemoOnly,
  betHoldPosting,
  betWinPosting,
  creditWin,
  draftDemoTopUp,
  forfeitHold,
  netDelta,
  releaseHold,
  toWalletPublic,
} from "./index.js";

function demoWallet(available = 10_000, held = 0) {
  return {
    walletId: "w1",
    mode: WalletMode.DEMO,
    availableMinor: toMinorUnits(available),
    heldMinor: toMinorUnits(held),
    currency: "USD",
  };
}

describe("assertDemoOnly", () => {
  it("allows DEMO", () => {
    assert.doesNotThrow(() => assertDemoOnly(WalletMode.DEMO));
  });

  it("blocks REAL", () => {
    assert.throws(() => assertDemoOnly(WalletMode.REAL));
  });
});

describe("balance helpers", () => {
  it("holds and pays out in minor units", () => {
    const held = applyHold(demoWallet(), 1_000);
    assert.equal(held.availableMinor, 9_000);
    assert.equal(held.heldMinor, 1_000);

    const won = creditWin(held, 2_500, 1_000);
    assert.equal(won.availableMinor, 11_500);
    assert.equal(won.heldMinor, 0);
  });

  it("releases a hold back to available without payout", () => {
    const held = applyHold(demoWallet(), 2_000);
    const released = releaseHold(held, 2_000);
    assert.equal(released.availableMinor, 10_000);
    assert.equal(released.heldMinor, 0);
  });

  it("forfeits held stake on loss without crediting available", () => {
    const held = applyHold(demoWallet(), 1_000);
    const lost = forfeitHold(held, 1_000);
    assert.equal(lost.availableMinor, 9_000);
    assert.equal(lost.heldMinor, 0);
  });

  it("tops up virtual demo credits", () => {
    const topped = applyDemoTopUp(demoWallet(0), 10_000);
    const pub = toWalletPublic(topped);
    assert.equal(pub.availableMinor, 10_000);
    assert.equal(pub.creditKind, "VIRTUAL_DEMO");
    assert.equal(pub.realMoneyEnabled, false);
  });

  it("rejects non-integer or oversize stakes", () => {
    assert.throws(() => applyHold(demoWallet(), 1.5));
    assert.throws(() => applyHold(demoWallet(), 0));
    assert.throws(() => applyHold(demoWallet(), 20_000));
  });

  it("rejects REAL wallet mutations", () => {
    const real = { ...demoWallet(), mode: WalletMode.REAL };
    assert.throws(() => applyHold(real, 100));
    assert.throws(() => releaseHold({ ...real, heldMinor: toMinorUnits(100) }, 100));
    assert.throws(() => creditWin({ ...real, heldMinor: toMinorUnits(100) }, 200, 100));
  });
});

describe("draftDemoTopUp", () => {
  it("builds an idempotent DEMO_TOP_UP journal posting", () => {
    const draft = draftDemoTopUp("w1", 5_000, "topup-1");
    assert.equal(draft.type, LedgerEntryType.DEMO_TOP_UP);
    assert.equal(draft.idempotencyKey, "topup-1");
    assert.equal(draft.metadata?.amountMinor, 5_000);
    assertBalanced(draft.lines);
  });

  it("rejects non-positive amounts", () => {
    assert.throws(() => draftDemoTopUp("w1", 0, "k"));
    assert.throws(() => draftDemoTopUp("w1", 1.25, "k"));
  });
});

describe("double-entry journals", () => {
  it("balances hold / win postings", () => {
    const hold = betHoldPosting({ stakeMinor: 1_000, betId: "b1", idempotencyKey: "k-hold" });
    assertBalanced(hold.lines);
    assert.equal(netDelta(hold.lines, "available"), -1_000);
    assert.equal(netDelta(hold.lines, "held"), 1_000);

    const win = betWinPosting({
      stakeMinor: 1_000,
      payoutMinor: 2_500,
      betId: "b1",
      idempotencyKey: "k-win",
    });
    assertBalanced(win.lines);
    assert.equal(netDelta(win.lines, "held"), -1_000);
    assert.equal(netDelta(win.lines, "available"), 2_500);
    assert.equal(win.type, LedgerEntryType.WIN);
  });

  it("rejects unbalanced lines", () => {
    assert.throws(() =>
      assertBalanced([
        { account: "available", debitMinor: 100, creditMinor: 0 },
        { account: "held", debitMinor: 0, creditMinor: 50 },
      ]),
    );
  });
});

describe("IdempotentLedger", () => {
  it("reserves, wins, and replays safely", async () => {
    const store = new InMemoryLedgerStore();
    store.seedWallet(demoWallet());
    const ledger = new IdempotentLedger(store);

    const hold = await ledger.reserveBet({ walletId: "w1", stakeMinor: 1_000, betId: "bet-1" });
    assert.equal(hold.created, true);
    assert.equal(hold.balance.availableMinor, 9_000);
    assert.equal(hold.balance.heldMinor, 1_000);

    const holdReplay = await ledger.reserveBet({
      walletId: "w1",
      stakeMinor: 1_000,
      betId: "bet-1",
    });
    assert.equal(holdReplay.created, false);
    assert.equal(holdReplay.balance.availableMinor, 9_000);

    const win = await ledger.payoutWin({
      walletId: "w1",
      stakeMinor: 1_000,
      payoutMinor: 2_500,
      betId: "bet-1",
    });
    assert.equal(win.created, true);
    assert.equal(win.balance.availableMinor, 11_500);
    assert.equal(win.balance.heldMinor, 0);

    const winReplay = await ledger.payoutWin({
      walletId: "w1",
      stakeMinor: 1_000,
      payoutMinor: 2_500,
      betId: "bet-1",
    });
    assert.equal(winReplay.created, false);
    assert.equal(winReplay.balance.availableMinor, 11_500);
  });

  it("cancels a reserve back to available", async () => {
    const store = new InMemoryLedgerStore();
    store.seedWallet(demoWallet());
    const ledger = new IdempotentLedger(store);

    await ledger.reserveBet({ walletId: "w1", stakeMinor: 2_000, betId: "bet-2" });
    const cancel = await ledger.cancelBet({ walletId: "w1", stakeMinor: 2_000, betId: "bet-2" });
    assert.equal(cancel.balance.availableMinor, 10_000);
    assert.equal(cancel.balance.heldMinor, 0);
  });

  it("forfeits losses idempotently", async () => {
    const store = new InMemoryLedgerStore();
    store.seedWallet(demoWallet());
    const ledger = new IdempotentLedger(store);

    await ledger.reserveBet({ walletId: "w1", stakeMinor: 500, betId: "bet-3" });
    const loss = await ledger.forfeitLoss({ walletId: "w1", stakeMinor: 500, betId: "bet-3" });
    assert.equal(loss.created, true);
    assert.equal(loss.balance.availableMinor, 9_500);
    assert.equal(loss.balance.heldMinor, 0);

    const replay = await ledger.forfeitLoss({ walletId: "w1", stakeMinor: 500, betId: "bet-3" });
    assert.equal(replay.created, false);
    assert.equal(replay.balance.heldMinor, 0);
  });

  it("treats legacy API win/loss keys as already settled", async () => {
    const store = new InMemoryLedgerStore();
    store.seedWallet(demoWallet());
    const ledger = new IdempotentLedger(store);

    await ledger.reserveBet({ walletId: "w1", stakeMinor: 400, betId: "bet-legacy" });
    // Simulate pre-alignment API cash-out key.
    await ledger.payoutWin({
      walletId: "w1",
      stakeMinor: 400,
      payoutMinor: 800,
      betId: "bet-legacy",
      idempotencyKey: "bet_win:bet-legacy",
    });

    const replay = await ledger.payoutWin({
      walletId: "w1",
      stakeMinor: 400,
      payoutMinor: 800,
      betId: "bet-legacy",
    });
    assert.equal(replay.created, false);
    assert.equal(replay.balance.availableMinor, 10_400);
    assert.equal(replay.balance.heldMinor, 0);
  });

  it("blocks REAL wallets", async () => {
    const store = new InMemoryLedgerStore();
    assert.throws(() =>
      store.seedWallet({
        walletId: "real",
        mode: WalletMode.REAL,
        availableMinor: toMinorUnits(100),
        heldMinor: toMinorUnits(0),
        currency: "USD",
      }),
    );
  });
});
