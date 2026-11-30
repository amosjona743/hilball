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
