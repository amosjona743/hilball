/**
 * Fixed endless staircase geometry helpers (world units).
 * Stairs are 100% stationary in world space — never translate/rotate/recycle.
 * Only the ball and tracking camera move.
 *
 * Layout: steps advance along +X and drop along −Y so a side-facing
 * orthographic camera reads upper-left → lower-right.
 * Step width spans Z for visible 3D depth. No step numbers.
 */

export const STAIR = {
  /** Tread width along camera depth (Z) — chunky like the reference. */
  width: 5.4,
  depth: 1.75,
  rise: 0.95,
  /** Horizontal advance per step along +X (screen-right). */
  run: 1.85,
  /**
   * Default number of fixed steps built once in world space.
   * Must cover the longest virtual/demo descent without recycling.
   */
  visibleCount: 96,
  /** Tread slab thickness (visual only; surface Y unchanged). */
  treadThickness: 0.22,
  /** Front nosing overhang past the riser face. */
  nosing: 0.08,
  /** Vertical riser panel thickness. */
  riserThickness: 0.12,
  /** Side stringer thickness. */
  stringerThickness: 0.22,
  /**
   * Fraction of each step spent rolling on the flat tread before the lip drop.
   * Drives both `stairSurfaceAt` and bounce ballistics.
   */
  flatFrac: 0.62,
} as const;

/** Descent pitch in radians (rise over run). */
export function stairPitchRad(): number {
  return Math.atan2(STAIR.rise, STAIR.run);
}

/** Length along the stair slope for `stepCount` steps. */
export function stairSlopeLength(stepCount: number): number {
  return Math.max(0, stepCount) * Math.hypot(STAIR.rise, STAIR.run);
}

export interface StairStepTransform {
  index: number;
  position: { x: number; y: number; z: number };
}

/** World-space center of the tread for step `index` (0 = top / upper-left). */
export function stairStepCenter(index: number): { x: number; y: number; z: number } {
  return {
    x: index * STAIR.run,
    y: -index * STAIR.rise,
    z: 0,
  };
}

/**
 * Contact surface along progress: flat roll on the tread, then a lip drop to the next step.
 * Bounce ballistics layer airborne height on top; this is the solid stair geometry path.
 */
export function stairSurfaceAt(progress: number): {
  x: number;
  y: number;
  z: number;
  stepIndex: number;
} {
  const clamped = Math.max(0, progress);
  const stepIndex = Math.floor(clamped);
  const frac = clamped - stepIndex;
  const a = stairStepCenter(stepIndex);
  const b = stairStepCenter(stepIndex + 1);
  const flat = STAIR.flatFrac;
  if (frac <= flat) {
    const u = frac / flat;
    return {
      x: a.x + (b.x - a.x) * (u * 0.88),
      y: a.y + STAIR.rise * 0.5,
      z: a.z,
      stepIndex,
    };
  }
  const t = (frac - flat) / (1 - flat);
  // Smoothstep — soft leave at the lip, firm settle onto the next tread.
  const s = t * t * (3 - 2 * t);
  return {
    x: a.x + (b.x - a.x) * (0.88 + 0.12 * s),
    y: a.y + STAIR.rise * 0.5 + (b.y - a.y) * s,
    z: a.z,
    stepIndex,
  };
}

/**
 * Fixed stair transforms from index 0 .. count-1.
 * Positions never depend on ball progress — stairs stay put in world space.
 */
export function fixedStairTransforms(count: number = STAIR.visibleCount): StairStepTransform[] {
  const n = Math.max(1, Math.floor(count));
  const out: StairStepTransform[] = [];
  for (let i = 0; i < n; i += 1) {
    out.push({ index: i, position: stairStepCenter(i) });
  }
  return out;
}

/**
 * @deprecated Prefer `fixedStairTransforms`. Kept for callers that previously
 * used a sliding window; now always returns a fixed 0..count-1 flight so
 * stairs never appear to scroll with progress.
 */
export function visibleStairTransforms(
  _progress: number,
  count: number = STAIR.visibleCount,
): StairStepTransform[] {
  return fixedStairTransforms(count);
}
