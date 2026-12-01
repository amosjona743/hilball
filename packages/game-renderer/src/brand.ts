/** Original HILBALL black / gold identity for the arena. */

export const ARENA_BRAND = {
  name: "HILBALL",
  slogan: "One Ball. Endless Momentum.",
  background: "#080B10",
  backgroundElevated: "#10151D",
  panel: "#181E28",
  gold: "#D4AF37",
  goldSoft: "#F5D77D",
  goldDeep: "#8A7020",
  /** Polished charcoal stone tread. */
  stair: "#151A22",
  /** Slightly cooler riser / stringer stone. */
  stairEdge: "#0E1218",
  /** Soft worn highlight on tread edges (not neon). */
  stairWear: "#2A3342",
  /** Brushed architectural brass for nosings / rails. */
  stairMetal: "#B8962E",
  fog: "#080B10",
  accentDanger: "#C45C5C",
} as const;

export type ArenaBrand = typeof ARENA_BRAND;
