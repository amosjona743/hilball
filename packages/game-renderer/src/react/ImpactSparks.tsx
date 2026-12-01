"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ARENA_BRAND } from "../brand.js";
import type { BallPose } from "../animation.js";

export interface ImpactSparksProps {
  getPose: () => BallPose;
  enabled?: boolean;
}

/**
 * Brief gold spark burst on tread impacts. Cosmetic only.
 */
export function ImpactSparks({ getPose, enabled = true }: ImpactSparksProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const lifeRef = useRef(0);
  const originRef = useRef(new THREE.Vector3());

  const { positions, velocities } = useMemo(() => {
    const count = 28;
    const pos = new Float32Array(count * 3);
    const vels: THREE.Vector3[] = [];
    for (let i = 0; i < count; i += 1) {
      vels.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 2.4,
          Math.random() * 2.2 + 0.4,
          (Math.random() - 0.5) * 2.4,
        ),
      );
    }
    return { positions: pos, velocities: vels };
  }, []);

  useFrame((_, dt) => {
    const points = pointsRef.current;
    if (!enabled || !points) return;
    const pose = getPose();
    const positionAttr = points.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
    if (!positionAttr) return;

    if (pose.impactNorm > 0.75 && lifeRef.current <= 0.05) {
      lifeRef.current = 0.45;
      originRef.current.set(pose.position.x, pose.position.y - 0.3, pose.position.z);
      for (let i = 0; i < velocities.length; i += 1) {
        const vel = velocities[i]!;
        vel.set(
          (Math.random() - 0.5) * (2.2 + pose.speedNorm),
          Math.random() * 2.4 + 0.5,
          (Math.random() - 0.5) * (2.2 + pose.speedNorm),
        );
        positions[i * 3] = originRef.current.x;
        positions[i * 3 + 1] = originRef.current.y;
        positions[i * 3 + 2] = originRef.current.z;
      }
      positionAttr.needsUpdate = true;
    }

    if (lifeRef.current <= 0) {
      points.visible = false;
      return;
    }

    lifeRef.current = Math.max(0, lifeRef.current - dt);
    points.visible = true;
    const g = 6.5;
    for (let i = 0; i < velocities.length; i += 1) {
      const vel = velocities[i]!;
      vel.y -= g * dt;
      positions[i * 3] = (positions[i * 3] ?? 0) + vel.x * dt;
      positions[i * 3 + 1] = (positions[i * 3 + 1] ?? 0) + vel.y * dt;
      positions[i * 3 + 2] = (positions[i * 3 + 2] ?? 0) + vel.z * dt;
    }
    positionAttr.needsUpdate = true;
    const mat = points.material as THREE.PointsMaterial;
    mat.opacity = Math.min(1, lifeRef.current * 2.2) * 0.9;
  });

  return (
    <points ref={pointsRef} visible={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color={ARENA_BRAND.goldSoft}
        size={0.09}
        transparent
        opacity={0.85}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}
