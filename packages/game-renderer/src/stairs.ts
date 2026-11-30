/**
 * Fixed endless staircase geometry helpers (world units).
 * Stairs do not move — the ball descends while the camera follows.
 */

export const STAIR = {
  width: 4.2,
  depth: 1.15,
  rise: 0.48,
  /** Horizontal advance per step along +Z. */
  run: 1.15,
  /** Visible window of steps around the ball. */
  visibleCount: 28,
} as const;

export interface StairStepTransform {
  index: number;
  position: { x: number; y: number; z: number };
}

/** World-space center of the tread for step `index` (0 = top). */
export function stairStepCenter(index: number): { x: number; y: number; z: number } {
  return {
    x: 0,
    y: -index * STAIR.rise,
    z: index * STAIR.run,
  };
}

/**
 * Top surface Y for a continuous descent along progress (fractional steps).
 * Progress 0 sits on step 0; progress 1.5 is halfway between steps 1 and 2.
 */
export function stairSurfaceAt(progress: number): { x: number; y: number; z: number; stepIndex: number } {
  const clamped = Math.max(0, progress);
  const stepIndex = Math.floor(clamped);
  const frac = clamped - stepIndex;
  const a = stairStepCenter(stepIndex);
  const b = stairStepCenter(stepIndex + 1);
  return {
    x: a.x + (b.x - a.x) * frac,
    // Flat tread then drop at the lip — lerp Y for a continuous path; bounce adds liftoff.
    y: a.y + (b.y - a.y) * frac + STAIR.rise * 0.5,
    z: a.z + (b.z - a.z) * frac,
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
