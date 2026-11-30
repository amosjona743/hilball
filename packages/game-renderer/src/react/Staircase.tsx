"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { ARENA_BRAND } from "../brand.js";
import { STAIR, visibleStairTransforms } from "../stairs.js";

export interface StaircaseProps {
  /** Fractional stair progress used to recycle the fixed endless window. */
  progress?: number;
  getProgress?: () => number;
  stairCount?: number;
}

/**
 * Fixed staircase: steps never move in world space; we only redraw the window
 * around the ball so the descent reads as endless.
 */
export function Staircase({
  progress = 0,
  getProgress,
  stairCount = STAIR.visibleCount,
}: StaircaseProps) {
  const lastCenter = useRef(-1);
  const [version, setVersion] = useState(0);

  useFrame(() => {
    const p = getProgress ? getProgress() : progress;
    const center = Math.max(0, Math.floor(p));
    if (center !== lastCenter.current) {
      lastCenter.current = center;
      setVersion((v) => v + 1);
    }
  });

  const steps = useMemo(() => {
    const p = lastCenter.current < 0 ? progress : lastCenter.current;
    return visibleStairTransforms(p, stairCount);
    // version bumps when the window should recycle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, stairCount]);

  return (
    <group>
      {steps.map((step) => (
        <mesh
          key={step.index}
          position={[step.position.x, step.position.y, step.position.z]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[STAIR.width, STAIR.rise, STAIR.depth]} />
          <meshStandardMaterial
            color={step.index % 2 === 0 ? ARENA_BRAND.stair : ARENA_BRAND.stairEdge}
            metalness={0.35}
            roughness={0.55}
            emissive={ARENA_BRAND.gold}
            emissiveIntensity={0.015}
          />
        </mesh>
      ))}
      {steps.slice(0, 8).map((step) => (
        <mesh
          key={`lip-${step.index}`}
          position={[
            step.position.x,
            step.position.y + STAIR.rise * 0.52,
            step.position.z + STAIR.depth * 0.48,
          ]}
        >
          <boxGeometry args={[STAIR.width * 0.98, 0.03, 0.04]} />
          <meshStandardMaterial
            color={ARENA_BRAND.gold}
            metalness={0.85}
            roughness={0.3}
            emissive={ARENA_BRAND.gold}
            emissiveIntensity={0.2}
          />
        </mesh>
      ))}
    </group>
  );
}
