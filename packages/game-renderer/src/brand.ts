/** HILBALL arena identity — midnight env, grey stone, metallic gold ball. */

export const ARENA_BRAND = {
  name: "HILBALL",
  slogan: "One Ball. Endless Momentum.",
  /** Midnight-blue game environment (matches reference arena). */
  background: "#101722",
  backgroundElevated: "#182232",
  panel: "#23262e",
  gold: "#E2BC4A",
  goldSoft: "#FFE39A",
  goldDeep: "#94600e",
  /** Grey stone tread top (reference #919eaa). */
  stair: "#a0adb8",
  /** Cooler riser / side stone (reference #5a6875). */
  stairEdge: "#5a6875",
  /** Deep masonry fill under steps (reference #465462). */
  stairFill: "#465462",
  /** Soft worn highlight on tread edges. */
  stairWear: "#b8c4ce",
  /** Subtle edge metal — not decorative brass rails. */
  stairMetal: "#7a8794",
  fog: "#2a3a4c",
  accentDanger: "#ff7474",
  /** Arena gradient top (reference canvas). */
  skyTop: "#4a6178",
  skyBottom: "#101722",
} as const;

export type ArenaBrand = typeof ARENA_BRAND;
