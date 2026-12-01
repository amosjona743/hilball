/** Shared HILBALL UI tokens — professional player platform. */

export const tokens = {
  color: {
    /** Main background */
    bg: "#0E1015",
    /** Betting panels */
    panel: "#22252D",
    /** Inputs */
    input: "#14161B",
    /** Secondary panels */
    secondary: "#343944",
    /** Primary text */
    text: "#FFFFFF",
    /** Secondary text */
    muted: "#A6ADB9",
    /** Brand accent */
    accent: "#F5C451",
    /** Place Bet */
    place: "#28A745",
    /** Cash Out */
    cashOut: "#D99B25",
    /** Win */
    win: "#28A745",
    /** Lose */
    lose: "#EF4444",
    /** History strip tones */
    historyLow: "#3B82F6",
    historyMid: "#A855F7",
    historyHigh: "#EC4899",
    /** Legacy aliases used by older pages */
    bgElevated: "#22252D",
    gold: "#F5C451",
    goldSoft: "#F5C451",
    border: "rgba(166, 173, 185, 0.28)",
    danger: "#EF4444",
  },
  brand: {
    name: "HILBALL",
    slogan: "One Ball. Endless Momentum.",
  },
  layout: {
    activityDesktopPct: 24,
    gameDesktopPct: 76,
  },
} as const;

export type UiTokens = typeof tokens;
