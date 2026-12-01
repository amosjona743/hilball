/** Local FREE DEMO types — isolated from real-money wallets. */

export type DemoMode = "DEMO" | "REAL";

export type DemoPhase = "bet" | "count" | "run" | "end";

export type DemoBetState = 0 | 1 | 2 | 3;

export type DemoBetSnapshot = {
  stake: number;
  state: DemoBetState;
  target: number | null;
  paid: number | null;
};

export type DemoArenaState = {
  balance: number;
  phase: DemoPhase;
  m: number;
  stop: number;
  round: number;
  dist: number;
  hist: number[];
  bets: DemoBetSnapshot[];
  t: number;
};

export type DemoTx = {
  id: string;
  at: string;
  type: "RESET" | "BET_PLACE" | "BET_CANCEL" | "CASH_OUT" | "LOSS";
  amount: number;
  balanceAfter: number;
  note: string;
  round: number;
  panel?: 0 | 1;
};

export type DemoBetRecord = {
  id: string;
  at: string;
  round: number;
  panel: 0 | 1;
  stake: number;
  result: "OPEN" | "CASHED_OUT" | "LOST" | "CANCELLED";
  multiplier: number | null;
  payout: number | null;
  mode: "DEMO";
};

export type DemoRoundRecord = {
  id: string;
  round: number;
  crashAt: number;
  at: string;
  mode: "DEMO";
};

export const DEMO_START_CREDITS = 100_000;
export const DEMO_QUICK_STAKES = [100, 500, 1_000, 5_000] as const;
export const DEMO_DEFAULT_STAKE_1 = 1_000;
export const DEMO_DEFAULT_STAKE_2 = 2_000;
export const DEMO_DEFAULT_AUTO_X = 2;

export const PHASE_STATUS: Record<DemoPhase, string> = {
  bet: "Place Your Bets",
  count: "Get Ready",
  run: "Ball in Motion",
  end: "Ball Gone",
};

export function statusForPhase(phase: DemoPhase, t: number): string {
  if (phase === "bet" && t >= 15) return "Betting Closed";
  if (phase === "end" && t >= 4.2) return "Round Completed";
  return PHASE_STATUS[phase];
}
