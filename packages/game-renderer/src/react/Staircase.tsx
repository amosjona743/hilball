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
  /** Extra gold lip rails (medium+). */
  detailLips?: boolean;
}

/**
 * Fixed staircase: steps never move in world space; we only redraw the window
 * around the ball so the descent reads as endless.
 */
export function Staircase({
  progress = 0,
  getProgress,
  stairCount = STAIR.visibleCount,
  detailLips = true,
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

  const lipCount = detailLips ? Math.min(steps.length, 12) : Math.min(steps.length, 6);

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
            metalness={0.62}
            roughness={0.38}
            emissive={ARENA_BRAND.gold}
            emissiveIntensity={0.02}
            envMapIntensity={0.55}
          />
        </mesh>
      ))}
      {steps.slice(0, lipCount).map((step) => (
        <mesh
          key={`lip-${step.index}`}
          position={[
            step.position.x,
            step.position.y + STAIR.rise * 0.52,
            step.position.z + STAIR.depth * 0.48,
          ]}
        >
          <boxGeometry args={[STAIR.width * 0.98, 0.035, 0.045]} />
          <meshStandardMaterial
            color={ARENA_BRAND.gold}
            metalness={0.95}
            roughness={0.22}
            emissive={ARENA_BRAND.gold}
            emissiveIntensity={0.28}
            envMapIntensity={1.1}
          />
        </mesh>
      ))}
      {/* Side rails — thin reflective accents for depth without clutter. */}
      {detailLips
        ? steps.slice(0, Math.min(steps.length, 10)).map((step) => (
            <group key={`rails-${step.index}`}>
              <mesh
                position={[
                  step.position.x - STAIR.width * 0.48,
                  step.position.y + STAIR.rise * 0.15,
                  step.position.z,
                ]}
              >
                <boxGeometry args={[0.04, STAIR.rise * 0.7, STAIR.depth * 0.92]} />
                <meshStandardMaterial
                  color={ARENA_BRAND.goldDeep}
                  metalness={0.9}
                  roughness={0.28}
                  emissive={ARENA_BRAND.gold}
                  emissiveIntensity={0.08}
                />
              </mesh>
              <mesh
                position={[
                  step.position.x + STAIR.width * 0.48,
                  step.position.y + STAIR.rise * 0.15,
                  step.position.z,
                ]}
              >
                <boxGeometry args={[0.04, STAIR.rise * 0.7, STAIR.depth * 0.92]} />
                <meshStandardMaterial
                  color={ARENA_BRAND.goldDeep}
                  metalness={0.9}
                  roughness={0.28}
                  emissive={ARENA_BRAND.gold}
                  emissiveIntensity={0.08}
                />
              </mesh>
            </group>
          ))
        : null}
    </group>
  );
}
