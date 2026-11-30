/** Display helpers — money stays integer minor units until formatted. */

export function formatMultiplierBp(bp: number | null | undefined): string {
  if (bp == null || !Number.isFinite(bp)) return "—";
  return `${(bp / 100).toFixed(2)}x`;
}

export function formatMinorUnits(amountMinor: number, currency = "USD"): string {
  if (!Number.isInteger(amountMinor)) return "—";
  const major = amountMinor / 100;
  return `${currency} ${major.toFixed(2)}`;
}

export function parseStakeMajorToMinor(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n <= 0) return null;
  const minor = Math.round(n * 100);
  if (!Number.isInteger(minor) || minor <= 0) return null;
  return minor;
}

export function minorToMajorString(minor: number): string {
  return (minor / 100).toFixed(2);
}

export function parseAutoCashOutToBp(raw: string): number | null {
  const trimmed = raw.trim().replace(/x$/i, "");
  if (!trimmed) return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < 1) return null;
  return Math.round(n * 100);
}

/**
 * Cosmetic / stub payout helper (integer minor units).
 * Server settlement remains authoritative when cash-out API is live.
 */
export function previewPayoutMinor(stakeMinor: number, multiplierBp: number): number {
  if (!Number.isInteger(stakeMinor) || stakeMinor < 0) return 0;
  if (!Number.isInteger(multiplierBp) || multiplierBp < 100) return stakeMinor;
  return Math.floor((stakeMinor * multiplierBp) / 100);
}
