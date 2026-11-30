/** Original HILBALL black / gold identity for the arena. */

export const ARENA_BRAND = {
  name: "HILBALL",
  slogan: "One Ball. Endless Momentum.",
  background: "#080B10",
  backgroundElevated: "#10151E",
  gold: "#D4AF37",
  goldSoft: "#E6C76A",
  goldDeep: "#8A7020",
  stair: "#1A2030",
  stairEdge: "#2A3348",
  fog: "#080B10",
  accentDanger: "#C45C5C",
} as const;

export type ArenaBrand = typeof ARENA_BRAND;
