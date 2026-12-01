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
  stair: "#181E28",
  stairEdge: "#222A38",
  fog: "#080B10",
  accentDanger: "#C45C5C",
} as const;

export type ArenaBrand = typeof ARENA_BRAND;
