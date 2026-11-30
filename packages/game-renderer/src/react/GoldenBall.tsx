"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Mesh } from "three";
import { ARENA_BRAND } from "../brand.js";
import type { BallPose } from "../animation.js";

export interface GoldenBallProps {
  /** Static pose (tests / reduced setups). */
  pose?: BallPose;
  /** Live pose polled each frame. Wins when provided. */
  getPose?: () => BallPose;
  /** Soft emissive pulse while airborne on a bounce. */
  glow?: boolean;
}

/**
 * PBR gold sphere. Material only — pose is supplied by the visual animation layer.
 */
export function GoldenBall({ pose, getPose, glow = true }: GoldenBallProps) {
  const ref = useRef<Mesh>(null);
  const materialKey = useMemo(() => "hilball-gold-pbr", []);
  const emissiveRef = useRef(0.18);

  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const p = getPose ? getPose() : pose;
    if (!p) return;
    mesh.position.set(p.position.x, p.position.y, p.position.z);
    mesh.rotation.set(p.rotation.x, p.rotation.y, p.rotation.z);
    const next = glow ? 0.18 + p.bounceNorm * 0.35 : 0.08;
    if (Math.abs(next - emissiveRef.current) > 0.01) {
      emissiveRef.current = next;
      const mat = mesh.material as { emissiveIntensity?: number };
      if (mat && "emissiveIntensity" in mat) mat.emissiveIntensity = next;
    }
  });

  return (
    <mesh ref={ref} castShadow receiveShadow>
      <sphereGeometry args={[0.42, 48, 48]} />
      <meshStandardMaterial
        key={materialKey}
        color={ARENA_BRAND.gold}
        metalness={0.92}
        roughness={0.22}
        emissive={ARENA_BRAND.goldDeep}
        emissiveIntensity={0.18}
        envMapIntensity={1.15}
      />
    </mesh>
  );
}
