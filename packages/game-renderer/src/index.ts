/**
 * Game renderer stub.
 * Client animation never decides money — server owns outcomes and settlements.
 */

export interface RenderFrame {
  /** Visual progress only; not authoritative for payouts. */
  elapsedMs: number;
  /** Display multiplier (hundredths). Cosmetic until server confirms. */
  displayMultiplierBp: number;
}

export function createIdleFrame(): RenderFrame {
  return { elapsedMs: 0, displayMultiplierBp: 100 };
}

export const BRAND_COLORS = {
  background: "#080B10",
  gold: "#D4AF37",
} as const;
