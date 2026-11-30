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
}

export interface ArenaFrame {
  /** Cosmetic display multiplier only. */
  displayMultiplierBp: number;
  ball: BallPose;
  cameraTarget: Vec3;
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

function bounceOffset(progress: number, enabled: boolean, reduced: boolean): { y: number; norm: number } {
  if (!enabled || reduced) return { y: 0, norm: 0 };
  const frac = progress - Math.floor(progress);
  // Parabolic hop within each step.
  const hop = Math.sin(frac * Math.PI);
  return { y: hop * STAIR.rise * 0.55, norm: hop };
}

function rollRotation(progress: number, reduced: boolean): Vec3 {
  if (reduced) return { x: 0, y: 0, z: 0 };
  const distance = progress * Math.hypot(STAIR.run, STAIR.rise);
  const radius = 0.42;
  return { x: distance / radius, y: progress * 0.15, z: Math.sin(progress) * 0.08 };
}

function shootAwayPose(
  crashProgress: number,
  crashElapsedSec: number,
  reduced: boolean,
): BallPose {
  const surface = stairSurfaceAt(crashProgress);
  if (reduced) {
    return {
      position: { x: surface.x + 1.6, y: surface.y - 0.8, z: surface.z + 0.4 },
      rotation: { x: 0.4, y: 0.2, z: 0.6 },
      onStair: false,
      progress: crashProgress,
      bounceNorm: 0,
    };
  }
  const t = Math.max(0, crashElapsedSec);
  const vx = 3.2;
  const vz = 1.1;
  const vy0 = 2.4;
  const g = 9.8;
  return {
    position: {
      x: surface.x + vx * t,
      y: surface.y + vy0 * t - 0.5 * g * t * t,
      z: surface.z + vz * t,
    },
    rotation: { x: t * 8, y: t * 3, z: t * 5 },
    onStair: false,
    progress: crashProgress,
    bounceNorm: 0,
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

  if (input.phase === "crashed" || input.phase === "results") {
    const crashBp = input.crashMultiplierBp;
    const crashDrivenByServer = crashBp != null && Number.isFinite(crashBp) && crashBp >= 100;
    const crashProgress = crashDrivenByServer
      ? progressFromMultiplierBp(crashBp as number)
      : runningProgress;
    const ball = shootAwayPose(crashProgress, input.crashElapsedSec ?? 0, reduced);
    const cam = stairSurfaceAt(crashProgress);
    return {
      displayMultiplierBp: crashDrivenByServer ? (crashBp as number) : displayMultiplierBp,
      ball,
      cameraTarget: { x: cam.x, y: cam.y + 1.2, z: cam.z },
      phase: input.phase,
      crashDrivenByServer,
    };
  }

  if (input.phase === "idle" || input.phase === "countdown") {
    const surface = stairSurfaceAt(0);
    return {
      displayMultiplierBp: 100,
      ball: {
        position: { x: surface.x, y: surface.y + 0.42, z: surface.z },
        rotation: { x: 0, y: 0, z: 0 },
        onStair: true,
        progress: 0,
        bounceNorm: 0,
      },
      cameraTarget: { x: surface.x, y: surface.y + 1.4, z: surface.z },
      phase: input.phase,
      crashDrivenByServer: false,
    };
  }

  // running
  const hop = bounceOffset(runningProgress, bounceEnabled, reduced);
  const surface = stairSurfaceAt(runningProgress);
  const ball: BallPose = {
    position: {
      x: surface.x,
      y: surface.y + 0.42 + hop.y,
      z: surface.z,
    },
    rotation: rollRotation(runningProgress, reduced),
    onStair: true,
    progress: runningProgress,
    bounceNorm: hop.norm,
  };

  return {
    displayMultiplierBp,
    ball,
    cameraTarget: { x: surface.x, y: surface.y + 1.35, z: surface.z },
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
