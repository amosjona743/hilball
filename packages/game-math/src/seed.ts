import { createHash, randomBytes } from "node:crypto";

/** Hex-encoded CSPRNG server seed (32 bytes). */
export function generateServerSeed(bytes = 32): string {
  if (!Number.isInteger(bytes) || bytes < 16) {
    throw new Error("server seed length must be an integer >= 16 bytes");
  }
  return randomBytes(bytes).toString("hex");
}

/** SHA-256 hex digest used as the public commitment before the seed is revealed. */
export function hashServerSeed(serverSeed: string): string {
  if (typeof serverSeed !== "string" || serverSeed.length === 0) {
    throw new Error("serverSeed must be a non-empty string");
  }
  return createHash("sha256").update(serverSeed, "utf8").digest("hex");
}

/**
 * Derive a uniform float in [0, 1) from the first 52 bits of SHA-256(serverSeed).
 * Uses integer division so the mapping is deterministic and portable.
 */
export function uniformFromServerSeed(serverSeed: string): number {
  const digest = createHash("sha256").update(serverSeed, "utf8").digest();
  // 52-bit mantissa (IEEE double integer-safe range).
  const hi = digest.readUInt32BE(0);
  const lo = digest.readUInt32BE(4);
  const value = (BigInt(hi) << 20n) | (BigInt(lo) >> 12n);
  const max = 1n << 52n;
  return Number(value) / Number(max);
}
