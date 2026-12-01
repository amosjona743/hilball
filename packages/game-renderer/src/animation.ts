/**
 * Visual-only arena animation.
 *
 * IMPORTANT: This module never samples crash outcomes, never settles bets,
 * and never decides money. It only maps *server-provided* multiplier / crash
 * point / phase into ball poses for the client renderer.
 */

import { STAIR, stairSurfaceAt } from "./stairs.js";

/** Display growth used to map multiplier → stair progress (mirrors math-v1 curve). */
export const VISUAL_GROWTH_PER_SECOND = 0.06;

export type ArenaVisualPhase = "idle" | "countdown" | "running" | "crashed" | "results";

/**
 * Server-fed visual input. Crash multiplier is authoritative from the server;
 * the client must not invent one for settlement purposes.
 */
export interface ArenaVisualInput {
  phase: ArenaVisualPhase;
  /** Live display multiplier in hundredths (100 = 1.00x). Cosmetic until server confirms. */
  multiplierBp: number;
  /**
   * Server crash point in hundredths when known.
   * Required to drive the crash shoot-away; ignored for payouts here.
   */
  crashMultiplierBp: number | null;
  /** Elapsed ms in RUNNING (server clock). */
  elapsedMs: number;
  /** Seconds since crash for shoot-away (client clock OK once phase is crashed). */
  crashElapsedSec?: number;
  /**
   * Client visual clock (ms) for idle / countdown micro-motion.
   * Cosmetic only — never used for money.
   */
  visualClockMs?: number;
  reducedMotion?: boolean;
  bounceEnabled?: boolean;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface BallPose {
  position: Vec3;
  /** Euler radians. */
  rotation: Vec3;
  onStair: boolean;
  /** Fractional stair progress (for camera / recycling). */
  progress: number;
  /** Normalized bounce height 0..1 for materials / particles. */
  bounceNorm: number;
  /**
   * 0..1 descent energy from stair progress (cosmetic acceleration feel).
   * Used by camera lag / SFX volume — never by settlements.
   */
  speedNorm: number;
  /** 0..1 pulse peaking on tread impact. */
  impactNorm: number;
}

export interface ArenaFrame {
  /** Cosmetic display multiplier only. */
  displayMultiplierBp: number;
  ball: BallPose;
  cameraTarget: Vec3;
  /** Desired camera look-ahead / shake hints (visual only). */
  camera: {
    shake: number;
    fovBias: number;
    lag: number;
  };
  phase: ArenaVisualPhase;
  /** True when this frame is driven by a server crash point, not client invention. */
  crashDrivenByServer: boolean;
}

/** Map display multiplier → continuous stair progress. */
export function progressFromMultiplierBp(multiplierBp: number): number {
  const m = Math.max(1, multiplierBp / 100);
  return Math.log(m) / VISUAL_GROWTH_PER_SECOND;
}

/** Inverse: stair progress → cosmetic multiplier bp (display only). */
export function multiplierBpFromProgress(progress: number): number {
  const m = Math.exp(Math.max(0, progress) * VISUAL_GROWTH_PER_SECOND);
  return Math.max(100, Math.floor(m * 100));
}

function speedNormFromProgress(progress: number): number {
  // Soft saturation: early stairs feel deliberate, later descent feels urgent.
  return Math.min(1, progress / 18);
}

/**
 * Asymmetric hop: long hang near the lip, snappy landing for a metallic impact feel.
 */
function bounceOffset(
  progress: number,
  enabled: boolean,
  reduced: boolean,
  speedNorm: number,
): { y: number; norm: number; impact: number } {
  if (!enabled || reduced) return { y: 0, norm: 0, impact: 0 };
  const frac = progress - Math.floor(progress);
  // Ease-out rise, ease-in fall → heavier landing.
  const shaped = frac < 0.55 ? Math.sin((frac / 0.55) * (Math.PI / 2)) : Math.cos(((frac - 0.55) / 0.45) * (Math.PI / 2));
  const amp = STAIR.rise * (0.48 + speedNorm * 0.22);
  const norm = Math.max(0, shaped);
  // Impact pulse near tread contact (frac ≈ 0 or ≈ 1).
  const nearLand = frac < 0.08 || frac > 0.94 ? 1 - Math.min(frac, 1 - frac) / 0.08 : 0;
  return { y: norm * amp, norm, impact: Math.max(0, Math.min(1, nearLand)) };
}

function rollRotation(progress: number, reduced: boolean, speedNorm: number): Vec3 {
  if (reduced) return { x: 0, y: 0, z: 0 };
  const distance = progress * Math.hypot(STAIR.run, STAIR.rise);
  const radius = 0.42;
  const lean = 0.05 + speedNorm * 0.12;
  return {
    x: distance / radius,
    y: progress * 0.18,
    z: Math.sin(progress * 1.7) * lean,
  };
}

/**
 * Bullet-speed shoot-away. Velocity is visual-only and must start from the
 * server crash stair locus (`crashProgress` from crashMultiplierBp).
 */
function shootAwayPose(
  crashProgress: number,
  crashElapsedSec: number,
  reduced: boolean,
  speedNorm: number,
): BallPose {
  const surface = stairSurfaceAt(crashProgress);
  if (reduced) {
    return {
      position: { x: surface.x + 2.4, y: surface.y - 1.1, z: surface.z + 0.6 },
      rotation: { x: 0.4, y: 0.2, z: 0.6 },
      onStair: false,
      progress: crashProgress,
      bounceNorm: 0,
      speedNorm,
      impactNorm: 0,
    };
  }
  const t = Math.max(0, crashElapsedSec);
  // Near-instant ramp to bullet speed, then ballistic arc (still readable on camera).
  const ramp = 1 - Math.exp(-t * 22);
  const vx = 18 + speedNorm * 6;
  const vz = 5.5 + speedNorm * 2;
  const vy0 = 7.2;
  const g = 14;
  const drift = ramp * t;
  return {
    position: {
      x: surface.x + vx * drift,
      y: surface.y + vy0 * drift - 0.5 * g * drift * drift,
      z: surface.z + vz * drift,
    },
    rotation: { x: t * 18, y: t * 9, z: t * 14 },
    onStair: false,
    progress: crashProgress,
    bounceNorm: 0,
    speedNorm: 1,
    impactNorm: t < 0.12 ? 1 - t / 0.12 : 0,
  };
}

function restPose(
  phase: ArenaVisualPhase,
  visualClockMs: number,
  reduced: boolean,
): ArenaFrame {
  const surface = stairSurfaceAt(0);
  const t = visualClockMs / 1000;
  const breathe = reduced ? 0 : Math.sin(t * 1.35) * 0.035;
  const spin = reduced ? 0 : t * 0.35;
  return {
    displayMultiplierBp: 100,
    ball: {
      position: {
        x: surface.x,
        y: surface.y + 0.42 + breathe,
        z: surface.z,
      },
      rotation: { x: spin * 0.15, y: spin, z: Math.sin(t * 0.9) * 0.04 },
      onStair: true,
      progress: 0,
      bounceNorm: Math.max(0, breathe / 0.035) * 0.15,
      speedNorm: 0,
      impactNorm: 0,
    },
    cameraTarget: { x: surface.x, y: surface.y + 1.45, z: surface.z },
    camera: { shake: 0, fovBias: 0, lag: 3.8 },
    phase,
    crashDrivenByServer: false,
  };
}

/**
 * Compute a single visual frame from server-fed inputs.
 * Does not generate crash points — if phase is crashed without a server
 * crashMultiplierBp, the ball freezes on the last display progress.
 */
export function computeArenaFrame(input: ArenaVisualInput): ArenaFrame {
  const reduced = Boolean(input.reducedMotion);
  const bounceEnabled = input.bounceEnabled !== false;
  const displayMultiplierBp = Math.max(100, Math.floor(input.multiplierBp));
  const runningProgress = progressFromMultiplierBp(displayMultiplierBp);
  const visualClockMs = input.visualClockMs ?? input.elapsedMs ?? 0;

  if (input.phase === "crashed" || input.phase === "results") {
    const crashBp = input.crashMultiplierBp;
    const crashDrivenByServer = crashBp != null && Number.isFinite(crashBp) && crashBp >= 100;
    const crashProgress = crashDrivenByServer
      ? progressFromMultiplierBp(crashBp as number)
      : runningProgress;
    const priorSpeed = speedNormFromProgress(crashProgress);
    const ball = shootAwayPose(
      crashProgress,
      input.crashElapsedSec ?? 0,
      reduced,
      priorSpeed,
    );
    const t = Math.max(0, input.crashElapsedSec ?? 0);
    return {
      displayMultiplierBp: crashDrivenByServer ? (crashBp as number) : displayMultiplierBp,
      ball,
      // Track the ball so the bullet shoot-away stays cinematic (not lost off-frame).
      cameraTarget: {
        x: ball.position.x,
        y: ball.position.y + 0.6,
        z: ball.position.z,
      },
      camera: {
        shake: t < 0.35 ? (1 - t / 0.35) * 0.55 : 0,
        fovBias: t < 0.45 ? (1 - t / 0.45) * 6 : 0,
        lag: 9.5,
      },
      phase: input.phase,
      crashDrivenByServer,
    };
  }

  if (input.phase === "idle" || input.phase === "countdown") {
    return restPose(input.phase, visualClockMs, reduced);
  }

  // running
  const speedNorm = speedNormFromProgress(runningProgress);
  const hop = bounceOffset(runningProgress, bounceEnabled, reduced, speedNorm);
  const surface = stairSurfaceAt(runningProgress);
  const ball: BallPose = {
    position: {
      x: surface.x,
      y: surface.y + 0.42 + hop.y,
      z: surface.z,
    },
    rotation: rollRotation(runningProgress, reduced, speedNorm),
    onStair: true,
    progress: runningProgress,
    bounceNorm: hop.norm,
    speedNorm,
    impactNorm: hop.impact,
  };

  return {
    displayMultiplierBp,
    ball,
    cameraTarget: {
      x: surface.x,
      y: surface.y + 1.35 + speedNorm * 0.15,
      z: surface.z + speedNorm * 0.35,
    },
    camera: {
      shake: hop.impact * (0.08 + speedNorm * 0.12),
      fovBias: speedNorm * 2.5,
      lag: 4.2 + speedNorm * 2.4,
    },
    phase: "running",
    crashDrivenByServer: false,
  };
}

/**
 * Demo helper: advance a *cosmetic* multiplier along the display curve.
 * Callers must still supply a server crash point to end the round —
 * this function never invents one.
 */
export function cosmeticMultiplierAtElapsedMs(
  elapsedMs: number,
  growthPerSecond: number = VISUAL_GROWTH_PER_SECOND,
): number {
  if (elapsedMs < 0) throw new Error("elapsedMs must be >= 0");
  const raw = Math.exp(growthPerSecond * (elapsedMs / 1000));
  return Math.max(100, Math.floor(raw * 100));
}

/**
 * Guard used in tests / demos: prove the renderer does not mint crash points.
 */
export function assertVisualOnlyContract(frame: ArenaFrame, input: ArenaVisualInput): void {
  if ((input.phase === "crashed" || input.phase === "results") && input.crashMultiplierBp == null) {
    if (frame.crashDrivenByServer) {
      throw new Error("Renderer claimed server crash without crashMultiplierBp");
    }
  }
  if (input.crashMultiplierBp != null && frame.crashDrivenByServer) {
    if (frame.displayMultiplierBp !== Math.floor(input.crashMultiplierBp)) {
      throw new Error("Crash display multiplier diverged from server crash point");
    }
  }
}
