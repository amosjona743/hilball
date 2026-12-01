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
    g.position.set(p.position.x, p.position.y - 0.72, p.position.z);
  });
  return (
    <group ref={ref}>
      <ContactShadows opacity={0.28} scale={4.5} blur={2.8} far={2.2} position={[0, 0, 0]} color="#000000" />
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
      lightRef.current.intensity = 0.7 + f.ball.bounceNorm * 0.45 + f.ball.impactNorm * 0.3;
    }
    if (rimRef.current) {
      rimRef.current.position.set(ball.x - 1.8, ball.y + 1.4, ball.z + 2.2);
      rimRef.current.intensity = 0.35 + f.ball.speedNorm * 0.22;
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
      <color attach="background" args={[ARENA_BRAND.skyTop]} />
      <fog attach="fog" args={[fogColor, 22, 48]} />
      <ambientLight intensity={0.55 * quality.envIntensity} />
      <hemisphereLight
        args={[ARENA_BRAND.skyTop, ARENA_BRAND.skyBottom, 0.72 * quality.envIntensity]}
      />
      {/* Key light from upper-left — matches reference gradient / stone tops. */}
      <directionalLight
        castShadow={quality.shadows}
        position={[-6, 16, 12]}
        intensity={1.55 * quality.envIntensity}
        color="#e8eef4"
        shadow-mapSize-width={quality.tier === "high" ? 2048 : 1024}
        shadow-mapSize-height={quality.tier === "high" ? 2048 : 1024}
        shadow-bias={-0.00018}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[10, 8, 2]} intensity={0.48 * quality.envIntensity} color="#6a7f96" />
      <directionalLight position={[2, 4, -8]} intensity={0.28 * quality.envIntensity} color="#c4b07a" />
      <pointLight
        ref={(node) => {
          lightRef.current = node;
        }}
        position={[initial.ball.position.x, initial.ball.position.y + 2.4, initial.ball.position.z]}
        intensity={0.7}
        color={ARENA_BRAND.gold}
        distance={16}
        decay={2}
      />
      <pointLight
        ref={(node) => {
          rimRef.current = node;
        }}
        position={[
          initial.ball.position.x - 1.8,
          initial.ball.position.y + 1.4,
          initial.ball.position.z + 2.2,
        ]}
        intensity={0.35}
        color={ARENA_BRAND.goldSoft}
        distance={12}
        decay={2}
      />
      {quality.tier !== "low" ? (
        <Environment preset={envPreset} environmentIntensity={0.48 * quality.envIntensity} />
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
