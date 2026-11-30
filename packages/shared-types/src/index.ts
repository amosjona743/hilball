/**
 * HILBALL shared types.
 *
 * Money convention: all financial amounts are integer minor units
 * (e.g. cents, not decimal major units). Never use floating point for money.
 *
 * Real-money wagering is disabled. WalletMode.DEMO is the only
 * supported path until licences and certifications are complete.
 */

/** Integer minor currency units (e.g. 1000 = 10.00 in a 2-decimal currency). */
export type MinorUnits = number & { readonly __brand: "MinorUnits" };

export function toMinorUnits(value: number): MinorUnits {
  if (!Number.isInteger(value)) {
    throw new Error("MinorUnits must be an integer");
  }
  return value as MinorUnits;
}

export enum WalletMode {
  DEMO = "DEMO",
  /** Future: real-money. Disabled until regulatory approvals. */
  REAL = "REAL",
}

/**
 * Round lifecycle (Phase 3).
 * NEXT_ROUND is a transition (new row), not a persisted status.
 * WAITING / SETTLED remain for legacy DB rows until fully migrated.
 */
export enum RoundStatus {
  WAITING = "WAITING",
  BETTING_OPEN = "BETTING_OPEN",
  BETTING_CLOSED = "BETTING_CLOSED",
  RUNNING = "RUNNING",
  CRASHED = "CRASHED",
  SETTLEMENT = "SETTLEMENT",
  RESULTS = "RESULTS",
  SETTLED = "SETTLED",
  CANCELLED = "CANCELLED",
}

/** Active / live statuses that count as "current" for API reads. */
export const LIVE_ROUND_STATUSES: RoundStatus[] = [
  RoundStatus.BETTING_OPEN,
  RoundStatus.BETTING_CLOSED,
  RoundStatus.RUNNING,
  RoundStatus.CRASHED,
  RoundStatus.SETTLEMENT,
  RoundStatus.RESULTS,
];

export enum BetStatus {
  OPEN = "OPEN",
  CASHED_OUT = "CASHED_OUT",
  LOST = "LOST",
  REFUNDED = "REFUNDED",
}

export enum LedgerEntryType {
  DEPOSIT = "DEPOSIT",
  WITHDRAWAL = "WITHDRAWAL",
  BET_HOLD = "BET_HOLD",
  BET_RELEASE = "BET_RELEASE",
  WIN = "WIN",
  ADJUSTMENT = "ADJUSTMENT",
  DEMO_TOP_UP = "DEMO_TOP_UP",
}

export interface MoneyAmount {
  /** Integer minor units only. */
  amountMinor: MinorUnits;
  currency: string;
}

export interface UserId {
  value: string;
}

export interface RoundId {
  value: string;
}

export interface BetId {
  value: string;
}

export interface HealthStatus {
  status: "ok" | "degraded" | "down";
  service: string;
  timestamp: string;
  details?: Record<string, unknown>;
}

/** Feature flags / product gates. Real money stays off by default. */
export interface ProductGates {
  realMoneyEnabled: false;
  demoPlayEnabled: boolean;
}

/** Public player profile returned by auth endpoints. */
export interface PublicUser {
  id: string;
  email: string;
  displayName: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  isDemoAccount: boolean;
  jurisdiction: string | null;
  dateOfBirth: string | null;
  twoFactorEnabled: boolean;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  tokenType: "Bearer";
}

export interface AuthSessionResponse {
  user: PublicUser;
  tokens: AuthTokens;
}

/**
 * Age / jurisdiction enforcement gates (documented, not fully enforced in Phase 2).
 * Profile stores dateOfBirth + jurisdiction; KYC/IDV and geo-blocking come later.
 */
export interface ComplianceProfileGates {
  ageEnforcementEnabled: false;
  jurisdictionEnforcementEnabled: false;
  kycRequiredForRealMoney: true;
}

/** Public outcome proof after seed reveal (RESULTS / history). */
export interface RoundOutcomeProofPublic {
  algorithm: string;
  mathConfigVersion: string;
  serverSeedHash: string;
  /** Null until the round has crashed and the seed is revealed. */
  serverSeed: string | null;
  crashMultiplierBp: number | null;
  revealedAt: string | null;
}

/** Public round DTO for current / history API reads. */
export interface RoundPublic {
  id: string;
  status: RoundStatus;
  crashMultiplierBp: number | null;
  mathConfigVersion: string;
  bettingOpenedAt: string | null;
  bettingClosedAt: string | null;
  startedAt: string | null;
  crashedAt: string | null;
  settledAt: string | null;
  resultsAt: string | null;
  createdAt: string;
  /** Present when a proof row exists; seed only after crash reveal. */
  proof: RoundOutcomeProofPublic | null;
}

/** Multiplier tick payload for Redis pub/sub / WS gateway (Phase 8). */
export interface MultiplierTickMessage {
  type: "multiplier_tick";
  roundId: string;
  multiplierBp: number;
  elapsedMs: number;
  serverTime: string;
}

export type RoundLifecycleEventType =
  | "round_created"
  | "betting_open"
  | "betting_closed"
  | "running"
  | "crashed"
  | "settlement"
  | "results"
  | "round_complete";

export interface RoundLifecycleMessage {
  type: "round_lifecycle";
  event: RoundLifecycleEventType;
  roundId: string;
  status: RoundStatus;
  serverTime: string;
  crashMultiplierBp?: number;
  serverSeedHash?: string;
  /** Revealed only on/after crashed. */
  serverSeed?: string;
}
