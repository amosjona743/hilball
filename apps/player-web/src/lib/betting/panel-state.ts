import {
  BetPanelMode,
  PanelBetPhase,
  type BetPanelIndex,
  type PanelBetView,
} from "@hilball/shared-types";
import {
  DEMO_DEFAULT_AUTO_X,
  DEMO_DEFAULT_STAKE_1,
  DEMO_DEFAULT_STAKE_2,
  DEMO_QUICK_STAKES,
} from "../demo/types";

/** Demo credits (integer) — matches Canvas reference stakes, not fiat cents. */
export const DEFAULT_STAKE_MINOR = DEMO_DEFAULT_STAKE_1;
export const STAKE_MIN_MINOR = 100;
export const STAKE_MAX_MINOR = 100_000;
export const STAKE_CHIPS_MINOR = DEMO_QUICK_STAKES;
export const DEFAULT_AUTO_CASHOUT_BP = Math.round(DEMO_DEFAULT_AUTO_X * 100);
export const STAKE_STEP = 100;

export type PanelAction =
  | { type: "SET_MODE"; mode: BetPanelMode }
  | { type: "SET_STAKE"; stakeMinor: number }
  | { type: "NUDGE_STAKE"; delta: number }
  | { type: "SET_AUTO_ENABLED"; enabled: boolean }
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
  | { type: "CLEAR_ERROR" }
  | { type: "SYNC_FROM_ARENA"; state: 0 | 1 | 2 | 3; paid: number | null; stake: number };

export type PanelUiState = PanelBetView & {
  autoEnabled: boolean;
};

export function createInitialPanel(panelIndex: BetPanelIndex): PanelUiState {
  return {
    panelIndex,
    mode: BetPanelMode.MANUAL,
    phase: PanelBetPhase.IDLE,
    stakeMinor: panelIndex === 0 ? DEMO_DEFAULT_STAKE_1 : DEMO_DEFAULT_STAKE_2,
    autoCashOutBp: DEFAULT_AUTO_CASHOUT_BP,
    autoEnabled: true,
    betId: null,
    cashOutMultiplierBp: null,
    payoutMinor: null,
    stubPreview: false,
    lastError: null,
  };
}

function clampStake(n: number): number {
  return Math.min(STAKE_MAX_MINOR, Math.max(STAKE_MIN_MINOR, Math.floor(n)));
}

export function panelReducer(state: PanelUiState, action: PanelAction): PanelUiState {
  switch (action.type) {
    case "SET_MODE":
      if (
        state.phase !== PanelBetPhase.IDLE &&
        state.phase !== PanelBetPhase.CASHED_OUT &&
        state.phase !== PanelBetPhase.LOST &&
        state.phase !== PanelBetPhase.REJECTED
      ) {
        return state;
      }
      return { ...state, mode: action.mode, lastError: null };
    case "SET_STAKE":
      if (
        state.phase === PanelBetPhase.OPEN ||
        state.phase === PanelBetPhase.PENDING ||
        state.phase === PanelBetPhase.CASHING_OUT
      ) {
        return state;
      }
      return { ...state, stakeMinor: clampStake(action.stakeMinor), lastError: null };
    case "NUDGE_STAKE":
      if (
        state.phase === PanelBetPhase.OPEN ||
        state.phase === PanelBetPhase.PENDING ||
        state.phase === PanelBetPhase.CASHING_OUT
      ) {
        return state;
      }
      return { ...state, stakeMinor: clampStake(state.stakeMinor + action.delta), lastError: null };
    case "SET_AUTO_ENABLED":
      return {
        ...state,
        autoEnabled: action.enabled,
        autoCashOutBp: action.enabled
          ? state.autoCashOutBp ?? DEFAULT_AUTO_CASHOUT_BP
          : state.autoCashOutBp,
        lastError: null,
      };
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
        autoEnabled: state.autoEnabled,
      };
    case "CLEAR_ERROR":
      return { ...state, lastError: null };
    case "SYNC_FROM_ARENA": {
      const next = { ...state, stakeMinor: clampStake(action.stake) };
      if (action.state === 0) {
        if (
          state.phase === PanelBetPhase.OPEN ||
          state.phase === PanelBetPhase.PENDING ||
          state.phase === PanelBetPhase.CASHING_OUT
        ) {
          return { ...next, phase: PanelBetPhase.IDLE, betId: null };
        }
        return next;
      }
      if (action.state === 1) {
        return {
          ...next,
          phase: PanelBetPhase.OPEN,
          betId: state.betId ?? `demo_${state.panelIndex}`,
        };
      }
      if (action.state === 2) {
        return {
          ...next,
          phase: PanelBetPhase.CASHED_OUT,
          payoutMinor: action.paid,
          cashOutMultiplierBp:
            action.paid != null && action.stake > 0
              ? Math.round((action.paid / action.stake) * 100)
              : state.cashOutMultiplierBp,
        };
      }
      if (action.state === 3) {
        return { ...next, phase: PanelBetPhase.LOST };
      }
      return next;
    }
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

export function canCancelBet(phase: PanelBetPhase, roundBettingOpen: boolean): boolean {
  return roundBettingOpen && phase === PanelBetPhase.OPEN;
}
