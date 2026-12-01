/** HILBALL arena identity — midnight env, grey stone, metallic gold ball. */

export const ARENA_BRAND = {
  name: "HILBALL",
  slogan: "One Ball. Endless Momentum.",
  /** Midnight-blue game environment (matches reference arena). */
  background: "#101722",
  backgroundElevated: "#182232",
  panel: "#23262e",
  gold: "#D4AF37",
  goldSoft: "#F5D77D",
  goldDeep: "#8A7020",
  /** Grey stone tread top (reference #919eaa). */
  stair: "#919eaa",
  /** Cooler riser / side stone (reference #5a6875). */
  stairEdge: "#5a6875",
  /** Deep masonry fill under steps (reference #465462). */
  stairFill: "#465462",
  /** Soft worn highlight on tread edges. */
  stairWear: "#a8b4c0",
  /** Subtle edge metal — not decorative brass rails. */
  stairMetal: "#7a8794",
  fog: "#101722",
  accentDanger: "#ff7474",
  /** Arena gradient top (reference canvas). */
  skyTop: "#40556b",
  skyBottom: "#101722",
} as const;

export type ArenaBrand = typeof ARENA_BRAND;
