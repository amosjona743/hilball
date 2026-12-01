"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrthographicCamera as ThreeOrtho } from "three";
import type { ArenaFrame, Vec3 } from "../animation.js";

export interface FollowCameraProps {
  target?: Vec3;
  getTarget?: () => Vec3;
  /** Optional live camera hints from computeArenaFrame. */
  getCameraHints?: () => ArenaFrame["camera"];
  /** Ease factor per second (overridden by hints.lag when present). */
  lag?: number;
  /**
   * Side-facing orthographic offset: sit on +Z looking toward the ball so
   * the X/Y descent reads upper-left → lower-right with visible depth.
   */
  offset?: Vec3;
  /** Orthographic half-height at distance 1 (scaled with frustum). */
  baseFrustum?: number;
}

/**
 * Side-facing orthographic follow camera locked to the ball.
 * Shake / frustum bias are visual-only and never affect money.
 */
export function FollowCamera({
  target,
  getTarget,
  getCameraHints,
  lag = 5.2,
  // Mildly elevated side view: tread tops readable, descent UL→LR.
  offset = { x: 5.5, y: 5.8, z: 12.5 },
  baseFrustum = 4.35,
}: FollowCameraProps) {
  const { camera, size } = useThree();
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

    const pull = 1 + Math.min(0.12, Math.abs(hints.fovBias) / 40);
    const desired = {
      x: t.x + offset.x * pull,
      y: t.y + offset.y * pull,
      z: t.z + offset.z,
    };
    current.current.x += (desired.x - current.current.x) * alpha;
    current.current.y += (desired.y - current.current.y) * alpha;
    current.current.z += (desired.z - current.current.z) * alpha;

    shakePhase.current += dt * 38;
    const shake = hints.shake;
    const sx = shake > 0 ? Math.sin(shakePhase.current * 1.7) * shake * 0.14 : 0;
    const sy = shake > 0 ? Math.cos(shakePhase.current * 2.1) * shake * 0.1 : 0;

    camera.position.set(
      current.current.x + sx,
      current.current.y + sy,
      current.current.z,
    );
    // Look slightly ahead/down the flight so tread tops stay visible.
    camera.lookAt(t.x + 1.2, t.y - 0.4, t.z);
    camera.up.set(0, 1, 0);

    if (camera instanceof ThreeOrtho) {
      const aspect = size.width / Math.max(1, size.height);
      const want = baseFrustum + hints.fovBias * 0.08;
      const next = camera.top + (want - camera.top) * Math.min(1, dt * 8);
      camera.top = next;
      camera.bottom = -next;
      camera.left = -next * aspect;
      camera.right = next * aspect;
      camera.near = 0.1;
      camera.far = 120;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
