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
  /** Payment rails stay off with real money. */
  paymentsEnabled: false;
}

/** Admin RBAC roles for the separate admin-web console. */
export enum AdminRole {
  SUPER_ADMIN = "SUPER_ADMIN",
  OPERATIONS = "OPERATIONS",
  FINANCE_READ = "FINANCE_READ",
  COMPLIANCE = "COMPLIANCE",
  SUPPORT_READ = "SUPPORT_READ",
}

/** Permissions derived from AdminRole (Phase 6 admin console RBAC). */
export type AdminPermission =
  | "rounds:read"
  | "rounds:pause"
  | "finance:read"
  | "compliance:read"
  | "compliance:write"
  | "admins:manage"
  | "users:read"
  | "kyc:read"
  | "kyc:write"
  | "records:read"
  | "support:read"
  | "support:write"
  | "audit:read"
  | "settings:read"
  | "settings:write"
  | "health:read";

export const ADMIN_ROLE_PERMISSIONS: Record<AdminRole, readonly AdminPermission[]> = {
  [AdminRole.SUPER_ADMIN]: [
    "rounds:read",
    "rounds:pause",
    "finance:read",
    "compliance:read",
    "compliance:write",
    "admins:manage",
    "users:read",
    "kyc:read",
    "kyc:write",
    "records:read",
    "support:read",
    "support:write",
    "audit:read",
    "settings:read",
    "settings:write",
    "health:read",
  ],
  [AdminRole.OPERATIONS]: [
    "rounds:read",
    "rounds:pause",
    "compliance:read",
    "users:read",
    "kyc:read",
    "records:read",
    "support:read",
    "audit:read",
    "settings:read",
    "health:read",
  ],
  [AdminRole.FINANCE_READ]: ["finance:read", "rounds:read", "records:read", "audit:read", "health:read"],
  [AdminRole.COMPLIANCE]: [
    "compliance:read",
    "compliance:write",
    "rounds:read",
    "users:read",
    "kyc:read",
    "kyc:write",
    "records:read",
    "audit:read",
    "health:read",
  ],
  [AdminRole.SUPPORT_READ]: [
    "rounds:read",
    "compliance:read",
    "users:read",
    "kyc:read",
    "records:read",
    "support:read",
    "support:write",
    "health:read",
  ],
};

/** KYC / IDV status (vendor enforcement outstanding; no fake real-money approvals). */
export enum KycStatus {
  NOT_STARTED = "NOT_STARTED",
  PENDING_REVIEW = "PENDING_REVIEW",
  VERIFIED = "VERIFIED",
  REJECTED = "REJECTED",
  NOT_REQUIRED_DEMO = "NOT_REQUIRED_DEMO",
}

export enum SupportTicketStatus {
  OPEN = "OPEN",
  IN_PROGRESS = "IN_PROGRESS",
  WAITING_PLAYER = "WAITING_PLAYER",
  RESOLVED = "RESOLVED",
  CLOSED = "CLOSED",
}

export enum SupportTicketCategory {
  ACCOUNT = "ACCOUNT",
  WALLET = "WALLET",
  BETTING = "BETTING",
  TECHNICAL = "TECHNICAL",
  RG = "RG",
  OTHER = "OTHER",
}

/**
 * DEMO Gross Gaming Revenue definition (Phase 6 finance reports):
 * GGR = total DEMO stakes (minor) − total DEMO cash-out payouts (minor).
 * Real-money GGR is unavailable while payments / real wagering stay disabled.
 */
export const GGR_DEFINITION =
  "DEMO GGR = sum(DEMO bet stakeMinor) − sum(DEMO cash-out payoutMinor). Real-money GGR is not activated.";

export function adminHasPermission(role: AdminRole, permission: AdminPermission): boolean {
  return ADMIN_ROLE_PERMISSIONS[role].includes(permission);
}

export enum SelfExclusionStatus {
  NONE = "NONE",
  COOL_OFF = "COOL_OFF",
  SELF_EXCLUDED = "SELF_EXCLUDED",
}

/** Player-facing responsible gaming settings (integer minor units for money limits). */
export interface ResponsibleGamingPublic {
  dailyLossLimitMinor: number | null;
  weeklyLossLimitMinor: number | null;
  monthlyLossLimitMinor: number | null;
  sessionLimitMinutes: number | null;
  coolOffUntil: string | null;
  selfExcludedUntil: string | null;
  selfExclusionStatus: SelfExclusionStatus;
  /** True when cool-off or self-exclusion currently blocks play. */
  playBlocked: boolean;
  updatedAt: string;
}

/** Authenticated player bet history row. */
export interface PlayerBetHistoryItem {
  id: string;
  roundId: string;
  panelIndex: number;
  stakeMinor: number;
  status: BetStatus;
  autoCashOutBp: number | null;
  cashOutMultiplierBp: number | null;
  payoutMinor: number | null;
  roundCrashMultiplierBp: number | null;
  roundStatus: RoundStatus;
  walletMode: WalletMode;
  createdAt: string;
}

/** Authenticated player ledger history row. */
export interface PlayerLedgerHistoryItem {
  id: string;
  type: LedgerEntryType;
  amountMinor: number;
  balanceAfterMinor: number;
  referenceType: string | null;
  referenceId: string | null;
  createdAt: string;
  walletMode: WalletMode;
  currency: string;
}

export interface PublicAdminUser {
  id: string;
  email: string;
  displayName: string | null;
  role: AdminRole;
  permissions: readonly AdminPermission[];
  createdAt: string;
}

export interface AdminAuthSessionResponse {
  admin: PublicAdminUser;
  tokens: AuthTokens;
}

/** GameConfig key for admin pause-rounds control. */
export const ROUNDS_PAUSED_CONFIG_KEY = "rounds.paused";

export interface RoundsPauseState {
  paused: boolean;
  updatedAt: string | null;
  updatedByAdminId: string | null;
  reason: string | null;
}

/** Admin overview stats — counts from DB only; never fabricated. */
export interface AdminOverviewStats {
  realMoneyEnabled: false;
  paymentsEnabled: false;
  userCount: number;
  demoWalletCount: number;
  realWalletCount: number;
  openBetCount: number;
  roundCount: number;
  openSupportTicketCount: number;
  pendingKycCount: number;
  roundsPaused: boolean;
}

/** Admin finance report with explicit DEMO GGR. */
export interface AdminFinanceReport {
  realMoneyEnabled: false;
  paymentsEnabled: false;
  ggrDefinition: string;
  currency: string;
  demoStakeMinor: number;
  demoPayoutMinor: number;
  /** DEMO GGR = stakes − payouts. Zero when no DEMO activity. */
  demoGgrMinor: number;
  /** Real-money rails are not activated — always null, never fabricated. */
  realGgrMinor: null;
  demoBetCount: number;
  demoCashOutCount: number;
  note: string;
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

/** Two independent betting panels under one live round (Phase 5–6). */
export const BET_PANEL_COUNT = 2 as const;
export type BetPanelIndex = 0 | 1;

export function isBetPanelIndex(value: unknown): value is BetPanelIndex {
  return value === 0 || value === 1;
}

export enum BetPanelMode {
  MANUAL = "MANUAL",
  AUTO = "AUTO",
}

/** Client / API place-bet payload (wallet hold lands with settlement phases). */
export interface PlaceBetRequest {
  roundId: string;
  panelIndex: BetPanelIndex;
  stakeMinor: number;
  /** Optional auto cash-out multiplier in hundredths (e.g. 200 = 2.00x). */
  autoCashOutBp?: number | null;
  /** Client idempotency key for retries. */
  idempotencyKey?: string;
}

export interface CashOutRequest {
  betId: string;
  /** Optional client-observed multiplier; server remains authoritative. */
  observedMultiplierBp?: number;
}

/** Public bet DTO once placement is enabled. */
export interface BetPublic {
  id: string;
  roundId: string;
  panelIndex: BetPanelIndex;
  stakeMinor: number;
  status: BetStatus;
  autoCashOutBp: number | null;
  createdAt: string;
  cashOut?: {
    multiplierBp: number;
    payoutMinor: number;
    createdAt: string;
  } | null;
  /** Present on DEMO API responses — real-money bets stay disabled. */
  walletMode?: WalletMode.DEMO;
}

/**
 * Local / stub lifecycle for a single panel before wallet settlement ships.
 * Server outcomes remain authoritative once bets are enabled.
 */
export enum PanelBetPhase {
  IDLE = "IDLE",
  PENDING = "PENDING",
  OPEN = "OPEN",
  CASHING_OUT = "CASHING_OUT",
  CASHED_OUT = "CASHED_OUT",
  LOST = "LOST",
  REJECTED = "REJECTED",
}

export interface PanelBetView {
  panelIndex: BetPanelIndex;
  mode: BetPanelMode;
  phase: PanelBetPhase;
  stakeMinor: number;
  autoCashOutBp: number | null;
  betId: string | null;
  /** Cash-out multiplier when cashed out (hundredths). */
  cashOutMultiplierBp: number | null;
  payoutMinor: number | null;
  /** True when the UI is previewing against HTTP 501 stubs. */
  stubPreview: boolean;
  lastError: string | null;
}

/** Redis / WS channel for round broadcasts (Phase 8). */
export const ROUNDS_REDIS_CHANNEL = "hilball:rounds";

/** Default FREE DEMO virtual-credit grant (integer minor units). */
export const DEMO_VIRTUAL_CREDITS_MINOR = 10_000;

/** Public DEMO wallet balance (real-money wallets are never exposed while disabled). */
export interface WalletPublic {
  walletId: string;
  mode: WalletMode.DEMO;
  currency: string;
  availableMinor: MinorUnits;
  heldMinor: MinorUnits;
  /** Soft label for UI — always virtual while real money is off. */
  creditKind: "VIRTUAL_DEMO";
  realMoneyEnabled: false;
}

export interface DemoTopUpRequest {
  /** Integer minor units to credit. Defaults to DEMO_VIRTUAL_CREDITS_MINOR. */
  amountMinor?: number;
  idempotencyKey: string;
}

/** Authenticated WS client → server messages (Phase 8). */
export type WsClientMessage =
  | { type: "ping"; clientTime?: string }
  | { type: "restore" };

/** Server → client WS envelopes. */
export type WsServerMessage =
  | { type: "pong"; serverTime: string }
  | { type: "error"; error: string; message: string }
  | { type: "hello"; userId: string; isDemoAccount: boolean; serverTime: string }
  | RoundSnapshotMessage
  | MultiplierTickMessage
  | RoundLifecycleMessage
  | { type: "bet_update"; bet: BetPublic; wallet: WalletPublic; serverTime: string };

/**
 * Reconnect restore payload: current round + live multiplier + caller's open DEMO bets + wallet.
 * Animation never decides money — multiplierBp is derived from server round clock.
 */
export interface RoundSnapshotMessage {
  type: "round_snapshot";
  round: RoundPublic | null;
  /** Present when status is RUNNING; computed server-side from startedAt. */
  multiplierBp: number | null;
  elapsedMs: number | null;
  openBets: BetPublic[];
  wallet: WalletPublic | null;
  serverTime: string;
  realMoneyEnabled: false;
}
