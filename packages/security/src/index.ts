/**
 * Security stubs for Phase 1.
 * Real auth, signing, and rate limits land in later phases.
 */

export function redactSecrets(input: Record<string, unknown>): Record<string, unknown> {
  const secretKeys = new Set([
    "password",
    "secret",
    "token",
    "apiKey",
    "authorization",
    "DATABASE_URL",
  ]);
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    out[key] = secretKeys.has(key) || /secret|token|password|key/i.test(key)
      ? "[REDACTED]"
      : value;
  }
  return out;
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
