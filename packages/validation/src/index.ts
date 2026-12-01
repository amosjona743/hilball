/** Input validation helpers. Amounts must be integer minor units. */

export function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

export function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

export function assertCurrencyCode(code: string): void {
  if (!/^[A-Z]{3}$/.test(code)) {
    throw new Error("currency must be a 3-letter ISO-like code");
  }
}

export function assertStakeMinor(stakeMinor: number, minMinor: number, maxMinor: number): void {
  if (!isPositiveInteger(stakeMinor)) {
    throw new Error("stake must be a positive integer (minor units)");
  }
  if (stakeMinor < minMinor || stakeMinor > maxMinor) {
    throw new Error(`stake must be between ${minMinor} and ${maxMinor} minor units`);
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;

export interface RegisterInput {
  email: string;
  password: string;
  displayName?: string;
  dateOfBirth?: string;
  jurisdiction?: string;
  /** Defaults to true — demo accounts are isolated from real-money paths. */
  isDemoAccount?: boolean;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface PasswordResetRequestInput {
  email: string;
}

export interface PasswordResetConfirmInput {
  token: string;
  password: string;
}

export interface EmailVerifyConfirmInput {
  token: string;
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: string[] };

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateEmail(email: unknown): string | null {
  if (typeof email !== "string") return null;
  const normalized = normalizeEmail(email);
  if (normalized.length < 3 || normalized.length > 254) return null;
  if (!EMAIL_RE.test(normalized)) return null;
  return normalized;
}

export function validatePassword(password: unknown): string | null {
  if (typeof password !== "string") return null;
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) return null;
  // Require at least one letter and one digit for a basic strength floor.
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return null;
  return password;
}

export function validateRegisterInput(input: unknown): ValidationResult<RegisterInput> {
  if (!input || typeof input !== "object") {
    return { ok: false, errors: ["body must be an object"] };
  }
  const body = input as Record<string, unknown>;
  const errors: string[] = [];

  const email = validateEmail(body.email);
  if (!email) errors.push("email must be a valid email address");

  const password = validatePassword(body.password);
  if (!password) {
    errors.push(
      `password must be ${PASSWORD_MIN}–${PASSWORD_MAX} characters with at least one letter and one digit`,
    );
  }

  let displayName: string | undefined;
  if (body.displayName !== undefined && body.displayName !== null) {
    if (typeof body.displayName !== "string" || body.displayName.trim().length === 0) {
      errors.push("displayName must be a non-empty string when provided");
    } else if (body.displayName.trim().length > 64) {
      errors.push("displayName must be at most 64 characters");
    } else {
      displayName = body.displayName.trim();
    }
  }

  let dateOfBirth: string | undefined;
  if (body.dateOfBirth !== undefined && body.dateOfBirth !== null) {
    if (typeof body.dateOfBirth !== "string" || Number.isNaN(Date.parse(body.dateOfBirth))) {
      errors.push("dateOfBirth must be an ISO date string when provided");
    } else {
      dateOfBirth = body.dateOfBirth;
    }
  }

  let jurisdiction: string | undefined;
  if (body.jurisdiction !== undefined && body.jurisdiction !== null) {
    if (typeof body.jurisdiction !== "string" || !/^[A-Za-z]{2}(-[A-Za-z0-9]{1,6})?$/.test(body.jurisdiction)) {
      errors.push("jurisdiction must be a short ISO-like code (e.g. UG, US-CA)");
    } else {
      jurisdiction = body.jurisdiction.toUpperCase();
    }
  }

  let isDemoAccount = true;
  if (body.isDemoAccount !== undefined) {
    if (typeof body.isDemoAccount !== "boolean") {
      errors.push("isDemoAccount must be a boolean when provided");
    } else if (body.isDemoAccount === false) {
      // Real-money accounts are not creatable while the product gate is off.
      errors.push("real-money accounts are disabled; isDemoAccount must be true");
    } else {
      isDemoAccount = true;
    }
  }

  if (errors.length > 0 || !email || !password) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: { email, password, displayName, dateOfBirth, jurisdiction, isDemoAccount },
  };
}

export function validateLoginInput(input: unknown): ValidationResult<LoginInput> {
  if (!input || typeof input !== "object") {
    return { ok: false, errors: ["body must be an object"] };
  }
  const body = input as Record<string, unknown>;
  const errors: string[] = [];
  const email = validateEmail(body.email);
  if (!email) errors.push("email must be a valid email address");
  if (typeof body.password !== "string" || body.password.length === 0) {
    errors.push("password is required");
  }
  if (errors.length > 0 || !email || typeof body.password !== "string") {
    return { ok: false, errors };
  }
  return { ok: true, value: { email, password: body.password } };
}

export function validatePasswordResetRequestInput(
  input: unknown,
): ValidationResult<PasswordResetRequestInput> {
  if (!input || typeof input !== "object") {
    return { ok: false, errors: ["body must be an object"] };
  }
  const email = validateEmail((input as Record<string, unknown>).email);
  if (!email) return { ok: false, errors: ["email must be a valid email address"] };
  return { ok: true, value: { email } };
}

export function validatePasswordResetConfirmInput(
  input: unknown,
): ValidationResult<PasswordResetConfirmInput> {
  if (!input || typeof input !== "object") {
    return { ok: false, errors: ["body must be an object"] };
  }
  const body = input as Record<string, unknown>;
  const errors: string[] = [];
  if (typeof body.token !== "string" || body.token.length < 16) {
    errors.push("token is required");
  }
  const password = validatePassword(body.password);
  if (!password) {
    errors.push(
      `password must be ${PASSWORD_MIN}–${PASSWORD_MAX} characters with at least one letter and one digit`,
    );
  }
  if (errors.length > 0 || typeof body.token !== "string" || !password) {
    return { ok: false, errors };
  }
  return { ok: true, value: { token: body.token, password } };
}

export function validateEmailVerifyConfirmInput(
  input: unknown,
): ValidationResult<EmailVerifyConfirmInput> {
  if (!input || typeof input !== "object") {
    return { ok: false, errors: ["body must be an object"] };
  }
  const token = (input as Record<string, unknown>).token;
  if (typeof token !== "string" || token.length < 16) {
    return { ok: false, errors: ["token is required"] };
  }
  return { ok: true, value: { token } };
}

/** Default demo stake bounds (integer minor units). */
export const DEMO_STAKE_MIN_MINOR = 100; // 1.00
export const DEMO_STAKE_MAX_MINOR = 1_000_000; // 10_000.00
export const DEMO_STAKE_DEFAULT_MINOR = 1_000; // 10.00

export interface PlaceBetInput {
  roundId: string;
  panelIndex: 0 | 1;
  stakeMinor: number;
  autoCashOutBp?: number | null;
  idempotencyKey?: string;
}

export function validateAutoCashOutBp(value: unknown): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isInteger(value)) return undefined;
  // 100 = 1.00x minimum; hard cap matches math-v1 display range.
  if (value < 100 || value > 1_000_000) return undefined;
  return value;
}

export function validatePlaceBetInput(
  input: unknown,
  opts?: { minMinor?: number; maxMinor?: number },
): ValidationResult<PlaceBetInput> {
  if (!input || typeof input !== "object") {
    return { ok: false, errors: ["body must be an object"] };
  }
  const body = input as Record<string, unknown>;
  const errors: string[] = [];
  const minMinor = opts?.minMinor ?? DEMO_STAKE_MIN_MINOR;
  const maxMinor = opts?.maxMinor ?? DEMO_STAKE_MAX_MINOR;

  if (typeof body.roundId !== "string" || body.roundId.trim().length === 0) {
    errors.push("roundId is required");
  }

  if (body.panelIndex !== 0 && body.panelIndex !== 1) {
    errors.push("panelIndex must be 0 or 1");
  }

  if (!isPositiveInteger(body.stakeMinor)) {
    errors.push("stakeMinor must be a positive integer (minor units)");
  } else {
    try {
      assertStakeMinor(body.stakeMinor as number, minMinor, maxMinor);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : "stakeMinor out of range");
    }
  }

  let autoCashOutBp: number | null | undefined;
  if (body.autoCashOutBp !== undefined) {
    const parsed = validateAutoCashOutBp(body.autoCashOutBp);
    if (parsed === undefined && body.autoCashOutBp !== undefined) {
      errors.push("autoCashOutBp must be an integer between 100 and 1000000 when set");
    } else {
      autoCashOutBp = parsed ?? null;
    }
  }

  let idempotencyKey: string | undefined;
  if (body.idempotencyKey !== undefined && body.idempotencyKey !== null) {
    if (typeof body.idempotencyKey !== "string" || body.idempotencyKey.length < 8) {
      errors.push("idempotencyKey must be a string of at least 8 characters when provided");
    } else {
      idempotencyKey = body.idempotencyKey;
    }
  }

  if (
    errors.length > 0 ||
    typeof body.roundId !== "string" ||
    (body.panelIndex !== 0 && body.panelIndex !== 1) ||
    !isPositiveInteger(body.stakeMinor)
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      roundId: body.roundId.trim(),
      panelIndex: body.panelIndex,
      stakeMinor: body.stakeMinor,
      autoCashOutBp: autoCashOutBp ?? null,
      idempotencyKey,
    },
  };
}

export interface AdminLoginInput {
  email: string;
  password: string;
}

export function validateAdminLoginInput(input: unknown): ValidationResult<AdminLoginInput> {
  return validateLoginInput(input);
}

export interface ResponsibleGamingLimitsInput {
  dailyLossLimitMinor?: number | null;
  weeklyLossLimitMinor?: number | null;
  monthlyLossLimitMinor?: number | null;
  sessionLimitMinutes?: number | null;
}

export interface SelfExclusionInput {
  /** cool_off | self_exclude | clear (clear only allowed when status is NONE/COOL_OFF expired — service enforces). */
  action: "cool_off" | "self_exclude" | "clear_cool_off";
  /** Duration in hours for cool_off (1–72) or days for self_exclude (1–3650). */
  durationValue?: number;
}

function optionalNonNegativeMinor(
  value: unknown,
  field: string,
  errors: string[],
): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (!isNonNegativeInteger(value)) {
    errors.push(`${field} must be a non-negative integer minor units or null`);
    return undefined;
  }
  return value;
}

export function validateResponsibleGamingLimitsInput(
  input: unknown,
): ValidationResult<ResponsibleGamingLimitsInput> {
  if (!input || typeof input !== "object") {
    return { ok: false, errors: ["body must be an object"] };
  }
  const body = input as Record<string, unknown>;
  const errors: string[] = [];

  const dailyLossLimitMinor = optionalNonNegativeMinor(
    body.dailyLossLimitMinor,
    "dailyLossLimitMinor",
    errors,
  );
  const weeklyLossLimitMinor = optionalNonNegativeMinor(
    body.weeklyLossLimitMinor,
    "weeklyLossLimitMinor",
    errors,
  );
  const monthlyLossLimitMinor = optionalNonNegativeMinor(
    body.monthlyLossLimitMinor,
    "monthlyLossLimitMinor",
    errors,
  );

  let sessionLimitMinutes: number | null | undefined;
  if (body.sessionLimitMinutes === undefined) {
    sessionLimitMinutes = undefined;
  } else if (body.sessionLimitMinutes === null) {
    sessionLimitMinutes = null;
  } else if (
    typeof body.sessionLimitMinutes !== "number" ||
    !Number.isInteger(body.sessionLimitMinutes) ||
    body.sessionLimitMinutes < 1 ||
    body.sessionLimitMinutes > 24 * 60
  ) {
    errors.push("sessionLimitMinutes must be an integer 1–1440 or null");
  } else {
    sessionLimitMinutes = body.sessionLimitMinutes;
  }

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      dailyLossLimitMinor,
      weeklyLossLimitMinor,
      monthlyLossLimitMinor,
      sessionLimitMinutes,
    },
  };
}

export function validateSelfExclusionInput(input: unknown): ValidationResult<SelfExclusionInput> {
  if (!input || typeof input !== "object") {
    return { ok: false, errors: ["body must be an object"] };
  }
  const body = input as Record<string, unknown>;
  const action = body.action;
  if (action !== "cool_off" && action !== "self_exclude" && action !== "clear_cool_off") {
    return {
      ok: false,
      errors: ["action must be cool_off, self_exclude, or clear_cool_off"],
    };
  }

  if (action === "clear_cool_off") {
    return { ok: true, value: { action } };
  }

  const durationValue = body.durationValue;
  if (typeof durationValue !== "number" || !Number.isInteger(durationValue)) {
    return { ok: false, errors: ["durationValue must be a positive integer"] };
  }
  if (action === "cool_off" && (durationValue < 1 || durationValue > 72)) {
    return { ok: false, errors: ["cool_off durationValue must be 1–72 hours"] };
  }
  if (action === "self_exclude" && (durationValue < 1 || durationValue > 3650)) {
    return { ok: false, errors: ["self_exclude durationValue must be 1–3650 days"] };
  }

  return { ok: true, value: { action, durationValue } };
}

export interface RoundsPauseInput {
  paused: boolean;
  reason?: string;
}

export function validateRoundsPauseInput(input: unknown): ValidationResult<RoundsPauseInput> {
  if (!input || typeof input !== "object") {
    return { ok: false, errors: ["body must be an object"] };
  }
  const body = input as Record<string, unknown>;
  if (typeof body.paused !== "boolean") {
    return { ok: false, errors: ["paused must be a boolean"] };
  }
  let reason: string | undefined;
  if (body.reason !== undefined && body.reason !== null) {
    if (typeof body.reason !== "string" || body.reason.trim().length === 0) {
      return { ok: false, errors: ["reason must be a non-empty string when provided"] };
    }
    if (body.reason.trim().length > 280) {
      return { ok: false, errors: ["reason must be at most 280 characters"] };
    }
    reason = body.reason.trim();
  }
  return { ok: true, value: { paused: body.paused, reason } };
}

const KYC_STATUSES = [
  "NOT_STARTED",
  "PENDING_REVIEW",
  "VERIFIED",
  "REJECTED",
  "NOT_REQUIRED_DEMO",
] as const;

export type KycStatusInput = (typeof KYC_STATUSES)[number];

export interface AdminKycUpdateInput {
  status: KycStatusInput;
  notes?: string;
}

/** Admin KYC status update — does not enable real money or fabricate vendor verification. */
export function validateAdminKycUpdateInput(input: unknown): ValidationResult<AdminKycUpdateInput> {
  if (!input || typeof input !== "object") {
    return { ok: false, errors: ["body must be an object"] };
  }
  const body = input as Record<string, unknown>;
  if (typeof body.status !== "string" || !KYC_STATUSES.includes(body.status as KycStatusInput)) {
    return { ok: false, errors: [`status must be one of: ${KYC_STATUSES.join(", ")}`] };
  }
  let notes: string | undefined;
  if (body.notes !== undefined && body.notes !== null) {
    if (typeof body.notes !== "string") {
      return { ok: false, errors: ["notes must be a string when provided"] };
    }
    if (body.notes.trim().length > 500) {
      return { ok: false, errors: ["notes must be at most 500 characters"] };
    }
    notes = body.notes.trim() || undefined;
  }
  return { ok: true, value: { status: body.status as KycStatusInput, notes } };
}

const SUPPORT_STATUSES = ["OPEN", "IN_PROGRESS", "WAITING_PLAYER", "RESOLVED", "CLOSED"] as const;
const SUPPORT_CATEGORIES = ["ACCOUNT", "WALLET", "BETTING", "TECHNICAL", "RG", "OTHER"] as const;

export type SupportTicketStatusInput = (typeof SUPPORT_STATUSES)[number];
export type SupportTicketCategoryInput = (typeof SUPPORT_CATEGORIES)[number];

export interface AdminSupportTicketUpdateInput {
  status?: SupportTicketStatusInput;
  assignedAdminId?: string | null;
  replyBody?: string;
}

export function validateAdminSupportTicketUpdateInput(
  input: unknown,
): ValidationResult<AdminSupportTicketUpdateInput> {
  if (!input || typeof input !== "object") {
    return { ok: false, errors: ["body must be an object"] };
  }
  const body = input as Record<string, unknown>;
  const value: AdminSupportTicketUpdateInput = {};

  if (body.status !== undefined && body.status !== null) {
    if (
      typeof body.status !== "string" ||
      !SUPPORT_STATUSES.includes(body.status as SupportTicketStatusInput)
    ) {
      return { ok: false, errors: [`status must be one of: ${SUPPORT_STATUSES.join(", ")}`] };
    }
    value.status = body.status as SupportTicketStatusInput;
  }

  if (body.assignedAdminId !== undefined) {
    if (body.assignedAdminId === null) {
      value.assignedAdminId = null;
    } else if (typeof body.assignedAdminId !== "string" || body.assignedAdminId.trim().length === 0) {
      return { ok: false, errors: ["assignedAdminId must be a non-empty string or null"] };
    } else {
      value.assignedAdminId = body.assignedAdminId.trim();
    }
  }

  if (body.replyBody !== undefined && body.replyBody !== null) {
    if (typeof body.replyBody !== "string" || body.replyBody.trim().length === 0) {
      return { ok: false, errors: ["replyBody must be a non-empty string when provided"] };
    }
    if (body.replyBody.trim().length > 4000) {
      return { ok: false, errors: ["replyBody must be at most 4000 characters"] };
    }
    value.replyBody = body.replyBody.trim();
  }

  if (
    value.status === undefined &&
    value.assignedAdminId === undefined &&
    value.replyBody === undefined
  ) {
    return { ok: false, errors: ["provide status, assignedAdminId, and/or replyBody"] };
  }

  return { ok: true, value };
}

export interface CreateSupportTicketInput {
  subject: string;
  category: SupportTicketCategoryInput;
  body: string;
}

/** Player-facing support ticket create (also usable by admin tools for seeding). */
export function validateCreateSupportTicketInput(
  input: unknown,
): ValidationResult<CreateSupportTicketInput> {
  if (!input || typeof input !== "object") {
    return { ok: false, errors: ["body must be an object"] };
  }
  const body = input as Record<string, unknown>;
  const errors: string[] = [];

  if (typeof body.subject !== "string" || body.subject.trim().length < 3) {
    errors.push("subject must be at least 3 characters");
  } else if (body.subject.trim().length > 160) {
    errors.push("subject must be at most 160 characters");
  }

  let category: SupportTicketCategoryInput = "OTHER";
  if (body.category !== undefined && body.category !== null) {
    if (
      typeof body.category !== "string" ||
      !SUPPORT_CATEGORIES.includes(body.category as SupportTicketCategoryInput)
    ) {
      errors.push(`category must be one of: ${SUPPORT_CATEGORIES.join(", ")}`);
    } else {
      category = body.category as SupportTicketCategoryInput;
    }
  }

  if (typeof body.body !== "string" || body.body.trim().length < 3) {
    errors.push("body must be at least 3 characters");
  } else if (body.body.trim().length > 4000) {
    errors.push("body must be at most 4000 characters");
  }

  if (errors.length > 0 || typeof body.subject !== "string" || typeof body.body !== "string") {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      subject: body.subject.trim(),
      category,
      body: body.body.trim(),
    },
  };
}

export const DEMO_TOP_UP_MAX_MINOR = 100_000;

export interface DemoTopUpInput {
  amountMinor: number;
  idempotencyKey: string;
}

export function validateDemoTopUpInput(
  input: unknown,
  defaultAmountMinor: number,
): ValidationResult<DemoTopUpInput> {
  if (!input || typeof input !== "object") {
    return { ok: false, errors: ["body must be an object"] };
  }
  const body = input as Record<string, unknown>;
  const errors: string[] = [];

  let amountMinor = defaultAmountMinor;
  if (body.amountMinor !== undefined && body.amountMinor !== null) {
    if (!isPositiveInteger(body.amountMinor)) {
      errors.push("amountMinor must be a positive integer (minor units)");
    } else if (body.amountMinor > DEMO_TOP_UP_MAX_MINOR) {
      errors.push(`amountMinor must be <= ${DEMO_TOP_UP_MAX_MINOR}`);
    } else {
      amountMinor = body.amountMinor;
    }
  }

  if (typeof body.idempotencyKey !== "string" || body.idempotencyKey.length < 8) {
    errors.push("idempotencyKey must be at least 8 characters");
  } else if (body.idempotencyKey.length > 128) {
    errors.push("idempotencyKey must be at most 128 characters");
  }

  if (errors.length > 0 || typeof body.idempotencyKey !== "string") {
    return { ok: false, errors };
  }
  return { ok: true, value: { amountMinor, idempotencyKey: body.idempotencyKey } };
}
