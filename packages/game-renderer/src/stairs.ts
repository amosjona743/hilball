/**
 * Fixed endless staircase geometry helpers (world units).
 * Stairs do not move — the ball descends while the camera follows.
 *
 * Layout: steps advance along +X and drop along −Y so a side-facing
 * orthographic camera (looking from +Z) reads upper-left → lower-right.
 * Step width spans Z for visible 3D depth. No step numbers.
 */

export const STAIR = {
  /** Tread width along camera depth (Z) — chunky like the reference. */
  width: 5.4,
  depth: 1.75,
  rise: 0.95,
  /** Horizontal advance per step along +X (screen-right). */
  run: 1.85,
  /** Visible window of steps around the ball. */
  visibleCount: 18,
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

/** Transforms for a sliding window of stairs centered near `progress`. */
export function visibleStairTransforms(
  progress: number,
  count: number = STAIR.visibleCount,
): StairStepTransform[] {
  const center = Math.max(0, Math.floor(progress));
  const half = Math.floor(count / 2);
  const start = Math.max(0, center - half);
  const out: StairStepTransform[] = [];
  for (let i = 0; i < count; i += 1) {
    const index = start + i;
    out.push({ index, position: stairStepCenter(index) });
  }
  return out;
}
