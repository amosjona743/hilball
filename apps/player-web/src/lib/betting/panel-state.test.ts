import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { BetPanelMode, PanelBetPhase } from "@hilball/shared-types";
import {
  DEFAULT_AUTO_CASHOUT_BP,
  canCashOut,
  canPlaceBet,
  createInitialPanel,
  panelReducer,
} from "./panel-state";

describe("panelReducer", () => {
  it("keeps panels independent with demo defaults", () => {
    const a = createInitialPanel(0);
    const b = createInitialPanel(1);
    assert.equal(a.panelIndex, 0);
    assert.equal(b.panelIndex, 1);
    assert.equal(a.stakeMinor, 1000);
    assert.equal(b.stakeMinor, 2000);
    assert.equal(a.autoEnabled, true);
    assert.equal(a.autoCashOutBp, DEFAULT_AUTO_CASHOUT_BP);
  });

  it("places then cashes out on a single panel", () => {
    let state = createInitialPanel(0);
    state = panelReducer(state, { type: "SET_STAKE", stakeMinor: 2000 });
    state = panelReducer(state, { type: "SET_MODE", mode: BetPanelMode.AUTO });
    state = panelReducer(state, { type: "SET_AUTO_CASHOUT", autoCashOutBp: 250 });
    state = panelReducer(state, { type: "PLACE_PENDING" });
    assert.equal(state.phase, PanelBetPhase.PENDING);
    state = panelReducer(state, {
      type: "PLACE_OK",
      betId: "bet_local_1",
      stubPreview: true,
    });
    assert.equal(state.phase, PanelBetPhase.OPEN);
    assert.equal(state.stubPreview, true);
    state = panelReducer(state, { type: "CASH_OUT_PENDING" });
    state = panelReducer(state, {
      type: "CASH_OUT_OK",
      multiplierBp: 180,
      payoutMinor: 3600,
      stubPreview: true,
    });
    assert.equal(state.phase, PanelBetPhase.CASHED_OUT);
    assert.equal(state.payoutMinor, 3600);
  });

  it("gates place / cash-out by round phase", () => {
    assert.equal(canPlaceBet(PanelBetPhase.IDLE, true), true);
    assert.equal(canPlaceBet(PanelBetPhase.IDLE, false), false);
    assert.equal(canCashOut(PanelBetPhase.OPEN, true), true);
    assert.equal(canCashOut(PanelBetPhase.OPEN, false), false);
  });

  it("nudges stake within bounds", () => {
    let state = createInitialPanel(0);
    state = panelReducer(state, { type: "NUDGE_STAKE", delta: -100 });
    assert.equal(state.stakeMinor, 900);
    state = panelReducer(state, { type: "SET_STAKE", stakeMinor: 50 });
    assert.equal(state.stakeMinor, 100);
  });
});
