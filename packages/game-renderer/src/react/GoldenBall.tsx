"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Mesh, MeshPhysicalMaterial } from "three";
import { ARENA_BRAND } from "../brand.js";
import type { BallPose } from "../animation.js";

export interface GoldenBallProps {
  /** Static pose (tests / reduced setups). */
  pose?: BallPose;
  /** Live pose polled each frame. Wins when provided. */
  getPose?: () => BallPose;
  /** Soft emissive pulse while airborne on a bounce. */
  glow?: boolean;
  /** Higher-fidelity clearcoat / reflections (medium+ tiers). */
  premium?: boolean;
}

/**
 * Reflective metallic gold sphere. Material only — pose is supplied by the
 * visual animation layer (server-fed multiplier / crash).
 */
export function GoldenBall({ pose, getPose, glow = true, premium = true }: GoldenBallProps) {
  const ref = useRef<Mesh>(null);
  const materialKey = useMemo(() => (premium ? "hilball-gold-physical" : "hilball-gold-std"), [premium]);
  const emissiveRef = useRef(0.12);

  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const p = getPose ? getPose() : pose;
    if (!p) return;
    mesh.position.set(p.position.x, p.position.y, p.position.z);
    mesh.rotation.set(p.rotation.x, p.rotation.y, p.rotation.z);
    const next = glow ? 0.1 + p.bounceNorm * 0.28 + p.impactNorm * 0.2 : 0.06;
    if (Math.abs(next - emissiveRef.current) > 0.008) {
      emissiveRef.current = next;
      const mat = mesh.material as MeshPhysicalMaterial;
      if (mat && "emissiveIntensity" in mat) mat.emissiveIntensity = next;
    }
  });

  const segments = premium ? 64 : 32;

  return (
    <mesh ref={ref} castShadow receiveShadow>
      <sphereGeometry args={[0.42, segments, segments]} />
      {premium ? (
        <meshPhysicalMaterial
          key={materialKey}
          color={ARENA_BRAND.gold}
          metalness={1}
          roughness={0.14}
          emissive={ARENA_BRAND.goldDeep}
          emissiveIntensity={0.12}
          envMapIntensity={1.65}
          clearcoat={0.85}
          clearcoatRoughness={0.18}
          reflectivity={1}
          ior={1.5}
        />
      ) : (
        <meshStandardMaterial
          key={materialKey}
          color={ARENA_BRAND.gold}
          metalness={0.95}
          roughness={0.2}
          emissive={ARENA_BRAND.goldDeep}
          emissiveIntensity={0.12}
          envMapIntensity={1.2}
        />
      )}
    </mesh>
  );
}
