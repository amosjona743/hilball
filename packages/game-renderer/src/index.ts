/**
 * @hilball/game-renderer
 *
 * Client rendering for the golden ball on a fixed endless staircase.
 * Visuals are cosmetic only — server owns crash outcomes, cash-outs, and money.
 *
 * Phase 5–6 player-web mounts the arena via ARENA_MOUNT_ID; Phase 4 fills it
 * with the R3F scene (`@hilball/game-renderer/react`).
 */

export { ARENA_BRAND, type ArenaBrand } from "./brand.js";

export {
  STAIR,
  stairPitchRad,
  stairSlopeLength,
  stairStepCenter,
  stairSurfaceAt,
  fixedStairTransforms,
  visibleStairTransforms,
  type StairStepTransform,
} from "./stairs.js";

export {
  QUALITY_PRESETS,
  suggestQualityTier,
  prefersReducedMotion,
  applyReducedMotion,
  resolveQuality,
  type QualityTier,
  type QualitySettings,
} from "./quality.js";

export {
  VISUAL_GROWTH_PER_SECOND,
  progressFromMultiplierBp,
  multiplierBpFromProgress,
  computeArenaFrame,
  cosmeticMultiplierAtElapsedMs,
  assertVisualOnlyContract,
  type ArenaVisualPhase,
  type ArenaVisualInput,
  type ArenaFrame,
  type BallPose,
  type Vec3,
} from "./animation.js";

export { ArenaSfx, type ArenaSfxOptions } from "./audio.js";

/** Legacy stub shape kept for early Phase 1 consumers. */
export interface RenderFrame {
  elapsedMs: number;
  displayMultiplierBp: number;
}

export function createIdleFrame(): RenderFrame {
  return { elapsedMs: 0, displayMultiplierBp: 100 };
}

export const BRAND_COLORS = {
  background: "#080B10",
  gold: "#D4AF37",
} as const;

/** Stable DOM id for the play-screen arena mount (Phase 5–6 ↔ Phase 4). */
export const ARENA_MOUNT_ID = "hilball-arena-root";

/** data-* attribute marking the arena mount element. */
export const ARENA_MOUNT_ATTR = "data-hilball-arena";

export interface ArenaMountOptions {
  /** Round id for the live scene, if known. */
  roundId?: string | null;
  /** Cosmetic display multiplier in hundredths. */
  displayMultiplierBp?: number;
  /** Prefer reduced motion (skip heavy animation). */
  reducedMotion?: boolean;
}

/**
 * Attach a lightweight placeholder into the arena root.
 * Prefer the R3F `ArenaCanvas` in player-web; this stub remains for
 * non-React / degraded mounts and contract tests.
 */
export function mountArenaStub(
  root: HTMLElement,
  options: ArenaMountOptions = {},
): { dispose: () => void } {
  root.setAttribute(ARENA_MOUNT_ATTR, "stub");
  root.replaceChildren();

  const layer = document.createElement("div");
  layer.className = "hilball-arena-stub";
  layer.style.cssText = [
    "position:absolute",
    "inset:0",
    "display:grid",
    "place-items:center",
    "pointer-events:none",
    "background:",
    "radial-gradient(ellipse 70% 55% at 50% 35%, rgba(212,175,55,0.18), transparent 60%),",
    "linear-gradient(180deg, #0d121c 0%, #080b10 70%)",
  ].join("");

  const ball = document.createElement("div");
  ball.setAttribute("aria-hidden", "true");
  const motion =
    options.reducedMotion === true
      ? "none"
      : "hilball-arena-bob 2.8s ease-in-out infinite";
  ball.style.cssText = [
    "width:72px",
    "height:72px",
    "border-radius:50%",
    "background:radial-gradient(circle at 32% 28%, #f0e0a0 0%, #d4af37 42%, #8a6f1a 100%)",
    "box-shadow:0 12px 28px rgba(0,0,0,0.45), 0 0 24px rgba(212,175,55,0.25)",
    `animation:${motion}`,
  ].join(";");

  const caption = document.createElement("p");
  caption.style.cssText =
    "margin:1rem 0 0;font-size:0.75rem;letter-spacing:0.14em;text-transform:uppercase;color:rgba(245,245,245,0.55);text-align:center";
  const mult =
    typeof options.displayMultiplierBp === "number"
      ? (options.displayMultiplierBp / 100).toFixed(2)
      : "1.00";
  caption.textContent = options.roundId
    ? `Arena stub · ${mult}x · visual only`
    : "Arena ready · 3D mount point";

  const wrap = document.createElement("div");
  wrap.style.textAlign = "center";
  wrap.append(ball, caption);
  layer.append(wrap);
  root.append(layer);

  return {
    dispose: () => {
      root.replaceChildren();
      root.setAttribute(ARENA_MOUNT_ATTR, "empty");
    },
  };
}
