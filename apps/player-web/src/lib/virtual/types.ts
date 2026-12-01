/** Virtual free-play types — local credits only; no backend money. */

export type VirtualPhase = "bet" | "count" | "run" | "end";

/** 0 idle · 1 accepted · 2 cashed out · 3 lost */
export type VirtualBetState = 0 | 1 | 2 | 3;

export interface VirtualBetPanel {
  stake: number;
  state: VirtualBetState;
  target: number | null;
  autoEnabled: boolean;
  paid: number;
}

export interface VirtualGameSnapshot {
  balance: number;
  phase: VirtualPhase;
  round: number;
  multiplier: number;
  crashAt: number;
  stairProgress: number;
  history: number[];
  panels: [VirtualBetPanel, VirtualBetPanel];
  /** Phase-local elapsed seconds. */
  phaseElapsedSec: number;
  /** Countdown seconds remaining (bet / count). */
  countdownSec: number;
  soundEnabled: boolean;
}

export const VIRTUAL_DEFAULT_BALANCE = 100_000;
export const VIRTUAL_STAKE_MIN = 100;
export const VIRTUAL_STAKE_STEP = 500;
export const VIRTUAL_BET_SECONDS = 15;
export const VIRTUAL_COUNT_SECONDS = 3;
export const VIRTUAL_END_SECONDS = 5;
export const VIRTUAL_GROWTH = 0.19;
