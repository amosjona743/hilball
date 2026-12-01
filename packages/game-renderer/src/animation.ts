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
   * Optional stair progress override (virtual / local visual demos).
   * When set, wins over multiplier→progress mapping. Never used for money.
   */
  stairProgress?: number;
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

const BALL_RADIUS = 0.72;

/**
 * Progress-driven contact ballistics (visual only).
 * Flat tread roll → lip leave → gravity fall → hard metallic land + short settle bounce.
 * No continuous sine hop — that read as toy motion.
 */
function bounceOffset(
  progress: number,
  enabled: boolean,
  reduced: boolean,
  speedNorm: number,
): { y: number; norm: number; impact: number } {
  if (!enabled || reduced) return { y: 0, norm: 0, impact: 0 };
  const frac = progress - Math.floor(progress);
  const flat = STAIR.flatFrac;
  const landWindow = 0.07;

  // Fresh contact: brief compress into the tread, then a short massy rebound.
  if (frac < landWindow) {
    const u = frac / landWindow;
    if (u < 0.32) {
      const c = u / 0.32;
      const sink = -STAIR.rise * 0.035 * Math.sin(c * Math.PI);
      return { y: sink, norm: 0, impact: 1 - c * 0.35 };
    }
    const r = (u - 0.32) / 0.68;
    const amp = STAIR.rise * (0.14 + speedNorm * 0.1);
    // Ease-out rise, hard ease-in fall — heavy metal sphere.
    const shaped = r < 0.4 ? 1 - (1 - r / 0.4) ** 2 : 1 - ((r - 0.4) / 0.6) ** 2;
    return {
      y: Math.max(0, shaped) * amp,
      norm: Math.max(0, shaped),
      impact: Math.max(0, 1 - r * 1.4),
    };
  }

  // Solid roll across the tread — ball stays planted.
  if (frac <= flat) {
    return { y: 0, norm: 0, impact: 0 };
  }

  // Airborne after the nosing: slow tip-off, accelerating gravity fall.
  const t = (frac - flat) / (1 - flat);
  const apexAt = 0.22;
  const amp = STAIR.rise * (0.42 + speedNorm * 0.38);
  let height: number;
  if (t < apexAt) {
    const u = t / apexAt;
    // Ease-out leave (ball rolls off edge with lingering contact feel).
    height = 1 - (1 - u) ** 3;
  } else {
    const u = (t - apexAt) / (1 - apexAt);
    // Accelerating fall onto the next tread.
    height = 1 - u * u;
  }
  const nearLand = t > 0.82 ? (t - 0.82) / 0.18 : 0;
  return {
    y: Math.max(0, height) * amp,
    norm: Math.max(0, height),
    impact: Math.max(0, Math.min(1, nearLand)),
  };
}

/** No-slip roll matching path length along +X descent; bank only while airborne. */
function rollRotation(
  progress: number,
  reduced: boolean,
  speedNorm: number,
  bounceNorm: number,
): Vec3 {
  if (reduced) return { x: 0, y: 0, z: 0 };
  const distance = progress * Math.hypot(STAIR.run, STAIR.rise);
  // Roll around Z because travel is primarily along +X in the side view.
  const roll = -distance / BALL_RADIUS;
  const yaw = progress * 0.03;
  const bank = bounceNorm > 0.05 ? bounceNorm * (0.08 + speedNorm * 0.1) : 0;
  return { x: bank, y: yaw, z: roll };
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
  // Sudden downward/right acceleration matching reference disappear (UL→LR).
  const ramp = 1 - Math.exp(-t * 18);
  const vx = 22 + speedNorm * 8;
  const vy0 = -2.5;
  const g = 28;
  const drift = ramp * t;
  return {
    position: {
      x: surface.x + vx * drift,
      y: surface.y + vy0 * drift - 0.5 * g * drift * drift,
      z: surface.z,
    },
    rotation: { x: t * 10, y: t * 8, z: t * 22 },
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
        y: surface.y + BALL_RADIUS + breathe,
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
  const mappedProgress = progressFromMultiplierBp(displayMultiplierBp);
  const runningProgress =
    typeof input.stairProgress === "number" && Number.isFinite(input.stairProgress)
      ? Math.max(0, input.stairProgress)
      : mappedProgress;
  const visualClockMs = input.visualClockMs ?? input.elapsedMs ?? 0;

  if (input.phase === "crashed" || input.phase === "results") {
    const crashBp = input.crashMultiplierBp;
    const crashDrivenByServer = crashBp != null && Number.isFinite(crashBp) && crashBp >= 100;
    const crashProgress =
      typeof input.stairProgress === "number" && Number.isFinite(input.stairProgress)
        ? Math.max(0, input.stairProgress)
        : crashDrivenByServer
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
      // Keep stairs in frame during disappear — lag behind the bullet shoot-away.
      cameraTarget: {
        x: ball.position.x - Math.min(6, t * 8),
        y: ball.position.y + 0.6 + Math.min(2, t * 1.5),
        z: ball.position.z,
      },
      camera: {
        shake: t < 0.35 ? (1 - t / 0.35) * 0.55 : 0,
        fovBias: t < 0.45 ? (1 - t / 0.45) * 4 : 0,
        lag: 3.2,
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
      y: surface.y + BALL_RADIUS + hop.y,
      z: surface.z,
    },
    rotation: rollRotation(runningProgress, reduced, speedNorm, hop.norm),
    onStair: hop.norm < 0.55,
    progress: runningProgress,
    bounceNorm: hop.norm,
    speedNorm,
    impactNorm: hop.impact,
  };

  return {
    displayMultiplierBp,
    ball,
    // Side-facing ortho tracks the ball with a slight lead down the flight.
    cameraTarget: {
      x: surface.x + 0.35 + speedNorm * 0.4,
      y: surface.y + 1.05 + speedNorm * 0.15,
      z: surface.z,
    },
    camera: {
      shake: hop.impact * (0.14 + speedNorm * 0.18),
      fovBias: speedNorm * 3.2 + hop.impact * 1.5,
      lag: 5.2 + speedNorm * 2.8,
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
