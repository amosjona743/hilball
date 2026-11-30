"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { Vec3 } from "../animation.js";

export interface FollowCameraProps {
  target?: Vec3;
  getTarget?: () => Vec3;
  /** Ease factor per second. */
  lag?: number;
  offset?: Vec3;
}

/**
 * Smooth follow camera locked to the ball / crash locus.
 */
export function FollowCamera({
  target,
  getTarget,
  lag = 4.5,
  offset = { x: 2.8, y: 2.6, z: -4.2 },
}: FollowCameraProps) {
  const { camera } = useThree();
  const boot = target ?? { x: 0, y: 1.4, z: 0 };
  const current = useRef({
    x: boot.x + offset.x,
    y: boot.y + offset.y,
    z: boot.z + offset.z,
  });

  useFrame((_, dt) => {
    const t = getTarget ? getTarget() : target;
    if (!t) return;
    const alpha = 1 - Math.exp(-lag * Math.min(dt, 0.05));
    const desired = {
      x: t.x + offset.x,
      y: t.y + offset.y,
      z: t.z + offset.z,
    };
    current.current.x += (desired.x - current.current.x) * alpha;
    current.current.y += (desired.y - current.current.y) * alpha;
    current.current.z += (desired.z - current.current.z) * alpha;
    camera.position.set(current.current.x, current.current.y, current.current.z);
    camera.lookAt(t.x, t.y + 0.4, t.z);
  });

  return null;
}
