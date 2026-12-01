"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { PerspectiveCamera } from "three";
import type { ArenaFrame, Vec3 } from "../animation.js";

export interface FollowCameraProps {
  target?: Vec3;
  getTarget?: () => Vec3;
  /** Optional live camera hints from computeArenaFrame. */
  getCameraHints?: () => ArenaFrame["camera"];
  /** Ease factor per second (overridden by hints.lag when present). */
  lag?: number;
  offset?: Vec3;
  baseFov?: number;
}

/**
 * Cinematic follow camera locked to the ball / crash locus.
 * Shake / FOV bias are visual-only and never affect money.
 */
export function FollowCamera({
  target,
  getTarget,
  getCameraHints,
  lag = 5.2,
  // Lower / closer — sells tread contacts, numbers, and massy landings.
  offset = { x: 2.15, y: 1.95, z: -3.35 },
  baseFov = 46,
}: FollowCameraProps) {
  const { camera } = useThree();
  const boot = target ?? { x: 0, y: 1.4, z: 0 };
  const current = useRef({
    x: boot.x + offset.x,
    y: boot.y + offset.y,
    z: boot.z + offset.z,
  });
  const shakePhase = useRef(0);

  useFrame((_, dt) => {
    const t = getTarget ? getTarget() : target;
    if (!t) return;
    const hints = getCameraHints?.() ?? { shake: 0, fovBias: 0, lag };
    const useLag = hints.lag > 0 ? hints.lag : lag;
    const alpha = 1 - Math.exp(-useLag * Math.min(dt, 0.05));

    // Mild pull-back as energy rises — keep the ball readable on mobile.
    const pull = 1 + Math.min(0.18, hints.fovBias / 28);
    const desired = {
      x: t.x + offset.x * pull,
      y: t.y + offset.y * pull,
      z: t.z + offset.z * pull,
    };
    current.current.x += (desired.x - current.current.x) * alpha;
    current.current.y += (desired.y - current.current.y) * alpha;
    current.current.z += (desired.z - current.current.z) * alpha;

    shakePhase.current += dt * 38;
    const shake = hints.shake;
    const sx = shake > 0 ? Math.sin(shakePhase.current * 1.7) * shake * 0.18 : 0;
    const sy = shake > 0 ? Math.cos(shakePhase.current * 2.1) * shake * 0.12 : 0;

    camera.position.set(
      current.current.x + sx,
      current.current.y + sy,
      current.current.z,
    );
    camera.lookAt(t.x, t.y + 0.45, t.z);

    const persp = camera as PerspectiveCamera;
    if (typeof persp.fov === "number") {
      const want = baseFov + hints.fovBias;
      persp.fov += (want - persp.fov) * Math.min(1, dt * 8);
      persp.updateProjectionMatrix();
    }
  });

  return null;
}
