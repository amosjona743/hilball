/**
 * HILBALL shared types.
 *
 * Money convention: all financial amounts are integer minor units
 * (e.g. cents, not decimal major units). Never use floating point for money.
 *
 * Real-money wagering is disabled in Phase 1. WalletMode.DEMO is the only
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

export enum RoundStatus {
  WAITING = "WAITING",
  RUNNING = "RUNNING",
  CRASHED = "CRASHED",
  SETTLED = "SETTLED",
  CANCELLED = "CANCELLED",
}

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
