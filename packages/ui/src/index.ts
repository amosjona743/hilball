/** Shared HILBALL UI tokens — black / gold identity. */

export const tokens = {
  color: {
    bg: "#080B10",
    bgElevated: "#10151E",
    gold: "#D4AF37",
    goldSoft: "#E6C76A",
    text: "#F5F5F5",
    muted: "rgba(245, 245, 245, 0.72)",
    border: "rgba(212, 175, 55, 0.28)",
    danger: "#C45C5C",
  },
  brand: {
    name: "HILBALL",
    slogan: "One Ball. Endless Momentum.",
  },
} as const;

export type UiTokens = typeof tokens;
