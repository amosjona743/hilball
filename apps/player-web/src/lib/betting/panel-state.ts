import {
  BetPanelMode,
  PanelBetPhase,
  type BetPanelIndex,
  type PanelBetView,
} from "@hilball/shared-types";

/** Default demo stake: 10.00 in minor units. */
export const DEFAULT_STAKE_MINOR = 1_000;
export const STAKE_MIN_MINOR = 100;
export const STAKE_MAX_MINOR = 1_000_000;
export const STAKE_CHIPS_MINOR = [100, 500, 1_000, 5_000, 10_000] as const;

export type PanelAction =
  | { type: "SET_MODE"; mode: BetPanelMode }
  | { type: "SET_STAKE"; stakeMinor: number }
  | { type: "SET_AUTO_CASHOUT"; autoCashOutBp: number | null }
  | { type: "PLACE_PENDING" }
  | {
      type: "PLACE_OK";
      betId: string;
      stubPreview?: boolean;
    }
  | { type: "PLACE_REJECTED"; error: string }
  | { type: "CASH_OUT_PENDING" }
  | {
      type: "CASH_OUT_OK";
      multiplierBp: number;
      payoutMinor: number;
      stubPreview?: boolean;
    }
  | { type: "MARK_LOST" }
  | { type: "RESET_IDLE" }
  | { type: "CLEAR_ERROR" };

export function createInitialPanel(panelIndex: BetPanelIndex): PanelBetView {
  return {
    panelIndex,
    mode: BetPanelMode.MANUAL,
    phase: PanelBetPhase.IDLE,
    stakeMinor: DEFAULT_STAKE_MINOR,
    autoCashOutBp: null,
    betId: null,
    cashOutMultiplierBp: null,
    payoutMinor: null,
    stubPreview: false,
    lastError: null,
  };
}

export function panelReducer(state: PanelBetView, action: PanelAction): PanelBetView {
  switch (action.type) {
    case "SET_MODE":
      if (state.phase !== PanelBetPhase.IDLE && state.phase !== PanelBetPhase.CASHED_OUT && state.phase !== PanelBetPhase.LOST && state.phase !== PanelBetPhase.REJECTED) {
        return state;
      }
      return { ...state, mode: action.mode, lastError: null };
    case "SET_STAKE":
      if (state.phase === PanelBetPhase.OPEN || state.phase === PanelBetPhase.PENDING || state.phase === PanelBetPhase.CASHING_OUT) {
        return state;
      }
      return { ...state, stakeMinor: action.stakeMinor, lastError: null };
    case "SET_AUTO_CASHOUT":
      return { ...state, autoCashOutBp: action.autoCashOutBp, lastError: null };
    case "PLACE_PENDING":
      return {
        ...state,
        phase: PanelBetPhase.PENDING,
        lastError: null,
        cashOutMultiplierBp: null,
        payoutMinor: null,
      };
    case "PLACE_OK":
      return {
        ...state,
        phase: PanelBetPhase.OPEN,
        betId: action.betId,
        stubPreview: action.stubPreview === true,
        lastError: null,
      };
    case "PLACE_REJECTED":
      return {
        ...state,
        phase: PanelBetPhase.REJECTED,
        betId: null,
        lastError: action.error,
        stubPreview: false,
      };
    case "CASH_OUT_PENDING":
      if (state.phase !== PanelBetPhase.OPEN) return state;
      return { ...state, phase: PanelBetPhase.CASHING_OUT, lastError: null };
    case "CASH_OUT_OK":
      return {
        ...state,
        phase: PanelBetPhase.CASHED_OUT,
        cashOutMultiplierBp: action.multiplierBp,
        payoutMinor: action.payoutMinor,
        stubPreview: action.stubPreview === true || state.stubPreview,
        lastError: null,
      };
    case "MARK_LOST":
      if (state.phase !== PanelBetPhase.OPEN && state.phase !== PanelBetPhase.CASHING_OUT) {
        return state;
      }
      return {
        ...state,
        phase: PanelBetPhase.LOST,
        lastError: null,
      };
    case "RESET_IDLE":
      return {
        ...createInitialPanel(state.panelIndex),
        mode: state.mode,
        stakeMinor: state.stakeMinor,
        autoCashOutBp: state.autoCashOutBp,
      };
    case "CLEAR_ERROR":
      return { ...state, lastError: null };
    default:
      return state;
  }
}

export function canEditStake(phase: PanelBetPhase): boolean {
  return (
    phase === PanelBetPhase.IDLE ||
    phase === PanelBetPhase.CASHED_OUT ||
    phase === PanelBetPhase.LOST ||
    phase === PanelBetPhase.REJECTED
  );
}

export function canPlaceBet(phase: PanelBetPhase, roundBettingOpen: boolean): boolean {
  return roundBettingOpen && canEditStake(phase);
}

export function canCashOut(phase: PanelBetPhase, roundRunning: boolean): boolean {
  return roundRunning && phase === PanelBetPhase.OPEN;
}
