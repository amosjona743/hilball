/**
 * Adaptive quality + reduced-motion helpers.
 * Pure client concerns — never affect server outcomes or money.
 */

export type QualityTier = "low" | "medium" | "high";

export interface QualitySettings {
  tier: QualityTier;
  /** Device pixel ratio clamp for the WebGL canvas. */
  dprMax: number;
  shadows: boolean;
  stairCount: number;
  antialias: boolean;
  /** Soft env lighting intensity. */
  envIntensity: number;
  bounceEnabled: boolean;
  particles: boolean;
}

export const QUALITY_PRESETS: Record<QualityTier, QualitySettings> = {
  low: {
    tier: "low",
    dprMax: 1,
    shadows: false,
    // Fixed flight length (no recycling) — enough for long virtual runs.
    stairCount: 64,
    antialias: false,
    envIntensity: 0.45,
    bounceEnabled: false,
    particles: false,
  },
  medium: {
    tier: "medium",
    dprMax: 1.5,
    shadows: true,
    stairCount: 96,
    antialias: true,
    envIntensity: 0.7,
    bounceEnabled: true,
    particles: false,
  },
  high: {
    tier: "high",
    dprMax: 2,
    shadows: true,
    stairCount: 120,
    antialias: true,
    envIntensity: 1,
    bounceEnabled: true,
    particles: true,
  },
};

export function prefersReducedMotion(
  media: Pick<MediaQueryList, "matches"> | null | undefined = typeof window !== "undefined"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null,
): boolean {
  return Boolean(media?.matches);
}

/**
 * Pick a quality tier from viewport / hardware hints.
 * Callers may override; reduced-motion forces bounce off via `applyReducedMotion`.
 */
export function suggestQualityTier(input: {
  deviceMemoryGb?: number;
  hardwareConcurrency?: number;
  saveData?: boolean;
  width?: number;
}): QualityTier {
  if (input.saveData) return "low";
  const mem = input.deviceMemoryGb ?? 4;
  const cores = input.hardwareConcurrency ?? 4;
  const width = input.width ?? 1280;
  if (mem <= 2 || cores <= 2 || width < 480) return "low";
  if (mem >= 8 && cores >= 6 && width >= 900) return "high";
  return "medium";
}

export function applyReducedMotion(settings: QualitySettings, reduced: boolean): QualitySettings {
  if (!reduced) return settings;
  return {
    ...settings,
    bounceEnabled: false,
    particles: false,
    shadows: false,
    antialias: settings.tier === "high" ? settings.antialias : false,
  };
}

export function resolveQuality(opts: {
  tier?: QualityTier;
  reducedMotion?: boolean;
  deviceMemoryGb?: number;
  hardwareConcurrency?: number;
  saveData?: boolean;
  width?: number;
}): QualitySettings {
  const tier = opts.tier ?? suggestQualityTier(opts);
  const base = QUALITY_PRESETS[tier];
  return applyReducedMotion(base, Boolean(opts.reducedMotion));
}
