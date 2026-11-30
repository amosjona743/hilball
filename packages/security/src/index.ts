/**
 * Security helpers for HILBALL.
 * Phase 2: password hashing (bcrypt), token hashing, JWT access tokens.
 *
 * Session choice (documented): short-lived JWT access tokens + opaque refresh
 * tokens stored hashed in the sessions table. Browser clients may also receive
 * httpOnly cookies; API clients can use Authorization Bearer for access tokens.
 */

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 12;
const ACCESS_TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes

export function redactSecrets(input: Record<string, unknown>): Record<string, unknown> {
  const secretKeys = new Set([
    "password",
    "secret",
    "token",
    "apiKey",
    "authorization",
    "DATABASE_URL",
    "passwordHash",
    "refreshToken",
    "accessToken",
    "JWT_ACCESS_SECRET",
  ]);
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    out[key] =
      secretKeys.has(key) || /secret|token|password|key/i.test(key) ? "[REDACTED]" : value;
  }
  return out;
}

export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  if (!passwordHash) return false;
  return bcrypt.compare(password, passwordHash);
}

/** Cryptographically random URL-safe token (e.g. refresh / verification). */
export function generateOpaqueToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/** SHA-256 hex digest for storing opaque tokens at rest. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export interface AccessTokenPayload {
  sub: string;
  email: string;
  sid: string;
  isDemoAccount: boolean;
  /** Player tokens omit kind or set "player". Admin tokens must be "admin". */
  kind?: "player" | "admin";
  iat: number;
  exp: number;
}

export type AdminRoleClaim =
  | "SUPER_ADMIN"
  | "OPERATIONS"
  | "FINANCE_READ"
  | "COMPLIANCE"
  | "SUPPORT_READ";

export interface AdminAccessTokenPayload {
  sub: string;
  email: string;
  sid: string;
  kind: "admin";
  role: AdminRoleClaim;
  iat: number;
  exp: number;
}

function base64urlJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

function signHs256(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export function createAccessToken(
  claims: Omit<AccessTokenPayload, "iat" | "exp">,
  secret: string,
  ttlSeconds = ACCESS_TOKEN_TTL_SECONDS,
): { token: string; expiresAt: Date } {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + ttlSeconds;
  const header = base64urlJson({ alg: "HS256", typ: "JWT" });
  const payload = base64urlJson({ ...claims, iat, exp } satisfies AccessTokenPayload);
  const data = `${header}.${payload}`;
  const token = `${data}.${signHs256(data, secret)}`;
  return { token, expiresAt: new Date(exp * 1000) };
}

export function verifyAccessToken(token: string, secret: string): AccessTokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  if (!header || !payload || !signature) return null;
  const data = `${header}.${payload}`;
  const expected = signHs256(data, secret);
  if (!constantTimeEqual(signature, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as AccessTokenPayload;
    if (typeof parsed.exp !== "number" || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (typeof parsed.sub !== "string" || typeof parsed.sid !== "string") return null;
    // Reject admin tokens on the player verifier.
    if (parsed.kind === "admin") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function createAdminAccessToken(
  claims: Omit<AdminAccessTokenPayload, "iat" | "exp" | "kind">,
  secret: string,
  ttlSeconds = ACCESS_TOKEN_TTL_SECONDS,
): { token: string; expiresAt: Date } {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + ttlSeconds;
  const header = base64urlJson({ alg: "HS256", typ: "JWT" });
  const payload = base64urlJson({
    ...claims,
    kind: "admin",
    iat,
    exp,
  } satisfies AdminAccessTokenPayload);
  const data = `${header}.${payload}`;
  const token = `${data}.${signHs256(data, secret)}`;
  return { token, expiresAt: new Date(exp * 1000) };
}

export function verifyAdminAccessToken(
  token: string,
  secret: string,
): AdminAccessTokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  if (!header || !payload || !signature) return null;
  const data = `${header}.${payload}`;
  const expected = signHs256(data, secret);
  if (!constantTimeEqual(signature, expected)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as AdminAccessTokenPayload;
    if (typeof parsed.exp !== "number" || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (parsed.kind !== "admin") return null;
    if (typeof parsed.sub !== "string" || typeof parsed.sid !== "string") return null;
    if (typeof parsed.role !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

export const ACCESS_TOKEN_TTL_SECONDS_DEFAULT = ACCESS_TOKEN_TTL_SECONDS;
