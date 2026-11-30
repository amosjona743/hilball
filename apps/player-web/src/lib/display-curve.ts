/**
 * Cosmetic display multiplier curve for the play UI.
 * Never authoritative for cash-outs or crash — server owns money outcomes.
 */
export function displayMultiplierBpAtElapsed(
  elapsedMs: number,
  growthPerSecond = 0.06,
): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return 100;
  const bp = Math.floor(100 * Math.exp(growthPerSecond * (elapsedMs / 1000)));
  return Math.max(100, bp);
}
