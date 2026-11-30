"use client";

import { useMemo, useRef } from "react";
import { Environment, ContactShadows } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { ARENA_BRAND } from "../brand.js";
import { computeArenaFrame, type ArenaFrame, type ArenaVisualInput } from "../animation.js";
import type { QualitySettings } from "../quality.js";
import { GoldenBall } from "./GoldenBall.js";
import { Staircase } from "./Staircase.js";
import { FollowCamera } from "./FollowCamera.js";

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
  const lightRef = useRef<{ intensity: number } | null>(null);

  useFrame(() => {
    if (getInput) {
      const raw = getInput();
      frameRef.current = computeArenaFrame({
        ...raw,
        bounceEnabled: quality.bounceEnabled && raw.bounceEnabled !== false,
      });
    } else if (frame) {
      frameRef.current = frame;
    }
    const f = frameRef.current;
    if (lightRef.current) {
      lightRef.current.intensity = 0.55 + f.ball.bounceNorm * 0.4;
    }
    const now = performance.now();
    if (onFrame && now - lastHudMs.current > 80) {
      lastHudMs.current = now;
      onFrame(f, quality);
    }
  });

  const initial = frameRef.current;

  return (
    <>
      <color attach="background" args={[ARENA_BRAND.background]} />
      <fog attach="fog" args={[fogColor, 8, 42]} />
      <ambientLight intensity={0.35 * quality.envIntensity} />
      <directionalLight
        castShadow={quality.shadows}
        position={[6, 10, -4]}
        intensity={1.35 * quality.envIntensity}
        color={ARENA_BRAND.goldSoft}
        shadow-mapSize-width={quality.tier === "high" ? 2048 : 1024}
        shadow-mapSize-height={quality.tier === "high" ? 2048 : 1024}
      />
      <pointLight
        ref={(node) => {
          lightRef.current = node;
        }}
        position={[initial.ball.position.x, initial.ball.position.y + 2.5, initial.ball.position.z]}
        intensity={0.55}
        color={ARENA_BRAND.gold}
        distance={12}
      />
      {quality.tier !== "low" ? <Environment preset="city" environmentIntensity={0.35} /> : null}
      <Staircase
        progress={initial.ball.progress}
        getProgress={() => frameRef.current.ball.progress}
        stairCount={quality.stairCount}
      />
      <GoldenBall
        pose={initial.ball}
        getPose={() => frameRef.current.ball}
        glow={quality.tier !== "low"}
      />
      {quality.shadows ? (
        <ContactShadows opacity={0.45} scale={18} blur={2.4} far={8} position={[0, -0.2, 0]} />
      ) : null}
      <FollowCamera
        target={initial.cameraTarget}
        getTarget={() => frameRef.current.cameraTarget}
      />
    </>
  );
}
