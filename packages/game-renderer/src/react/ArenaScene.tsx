"use client";

import { useMemo, useRef } from "react";
import { Environment, ContactShadows } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { Group, PointLight } from "three";
import { ARENA_BRAND } from "../brand.js";
import {
  computeArenaFrame,
  type ArenaFrame,
  type ArenaVisualInput,
  type BallPose,
} from "../animation.js";
import type { QualitySettings } from "../quality.js";
import { GoldenBall } from "./GoldenBall.js";
import { Staircase } from "./Staircase.js";
import { FollowCamera } from "./FollowCamera.js";
import { ImpactSparks } from "./ImpactSparks.js";

/** Soft contact blob that tracks the ball so shadows never occlude lower stairs. */
function BallContactShadow({ getPose }: { getPose: () => BallPose }) {
  const ref = useRef<Group>(null);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const p = getPose();
    g.position.set(p.position.x, p.position.y - 0.42, p.position.z);
  });
  return (
    <group ref={ref}>
      <ContactShadows opacity={0.5} scale={10} blur={2.4} far={4} position={[0, 0, 0]} color="#000000" />
    </group>
  );
}

export interface ArenaSceneProps {
  /** Optional static frame (stories / tests). */
  frame?: ArenaFrame;
  /** Polled each R3F frame when live. */
  getInput?: () => ArenaVisualInput;
  quality: QualitySettings;
  onFrame?: (frame: ArenaFrame, quality: QualitySettings) => void;
}

export function ArenaScene({ frame, getInput, quality, onFrame }: ArenaSceneProps) {
  const fogColor = useMemo(() => ARENA_BRAND.fog, []);
  const frameRef = useRef<ArenaFrame>(
    frame ??
      computeArenaFrame({
        phase: "idle",
        multiplierBp: 100,
        crashMultiplierBp: null,
        elapsedMs: 0,
      }),
  );
  const lastHudMs = useRef(0);
  const lightRef = useRef<PointLight | null>(null);
  const rimRef = useRef<PointLight | null>(null);

  useFrame(() => {
    if (getInput) {
      const raw = getInput();
      frameRef.current = computeArenaFrame({
        ...raw,
        bounceEnabled: quality.bounceEnabled && raw.bounceEnabled !== false,
        visualClockMs: raw.visualClockMs ?? performance.now(),
      });
    } else if (frame) {
      frameRef.current = frame;
    }
    const f = frameRef.current;
    const ball = f.ball.position;
    if (lightRef.current) {
      lightRef.current.position.set(ball.x, ball.y + 2.4, ball.z);
      lightRef.current.intensity = 0.7 + f.ball.bounceNorm * 0.55 + f.ball.impactNorm * 0.35;
    }
    if (rimRef.current) {
      rimRef.current.position.set(ball.x - 2.2, ball.y + 1.2, ball.z + 1.4);
      rimRef.current.intensity = 0.35 + f.ball.speedNorm * 0.25;
    }
    const now = performance.now();
    if (onFrame && now - lastHudMs.current > 50) {
      lastHudMs.current = now;
      onFrame(f, quality);
    }
  });

  const initial = frameRef.current;
  const premiumBall = quality.tier !== "low";
  const envPreset = quality.tier === "high" ? "warehouse" : "city";

  return (
    <>
      <color attach="background" args={[ARENA_BRAND.background]} />
      <fog attach="fog" args={[fogColor, 14, 55]} />
      <ambientLight intensity={0.22 * quality.envIntensity} />
      <hemisphereLight
        args={[ARENA_BRAND.goldSoft, ARENA_BRAND.background, 0.28 * quality.envIntensity]}
      />
      <directionalLight
        castShadow={quality.shadows}
        position={[7, 12, -5]}
        intensity={1.55 * quality.envIntensity}
        color={ARENA_BRAND.goldSoft}
        shadow-mapSize-width={quality.tier === "high" ? 2048 : 1024}
        shadow-mapSize-height={quality.tier === "high" ? 2048 : 1024}
        shadow-bias={-0.0002}
      />
      <directionalLight position={[-5, 4, 6]} intensity={0.35 * quality.envIntensity} color="#6a7a9a" />
      <pointLight
        ref={(node) => {
          lightRef.current = node;
        }}
        position={[initial.ball.position.x, initial.ball.position.y + 2.4, initial.ball.position.z]}
        intensity={0.7}
        color={ARENA_BRAND.gold}
        distance={14}
        decay={2}
      />
      <pointLight
        ref={(node) => {
          rimRef.current = node;
        }}
        position={[initial.ball.position.x - 2.2, initial.ball.position.y + 1.2, initial.ball.position.z + 1.4]}
        intensity={0.35}
        color={ARENA_BRAND.goldSoft}
        distance={10}
        decay={2}
      />
      {quality.tier !== "low" ? (
        <Environment preset={envPreset} environmentIntensity={0.55 * quality.envIntensity} />
      ) : null}
      <Staircase
        progress={initial.ball.progress}
        getProgress={() => frameRef.current.ball.progress}
        stairCount={quality.stairCount}
        detailLips={quality.tier !== "low"}
      />
      <GoldenBall
        pose={initial.ball}
        getPose={() => frameRef.current.ball}
        glow={quality.tier !== "low"}
        premium={premiumBall}
      />
      {quality.particles ? <ImpactSparks getPose={() => frameRef.current.ball} /> : null}
      {quality.shadows ? <BallContactShadow getPose={() => frameRef.current.ball} /> : null}
      <FollowCamera
        target={initial.cameraTarget}
        getTarget={() => frameRef.current.cameraTarget}
        getCameraHints={() => frameRef.current.camera}
      />
    </>
  );
}
