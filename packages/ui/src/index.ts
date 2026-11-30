/** Shared UI token stub — visual polish comes after Phase 1 structure. */

export const tokens = {
  color: {
    bg: "#080B10",
    gold: "#D4AF37",
    text: "#F5F5F5",
  },
  brand: {
    name: "HILBALL",
    slogan: "One Ball. Endless Momentum.",
  },
} as const;

export type UiTokens = typeof tokens;
