"use client";

import { useMemo } from "react";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { ARENA_BRAND } from "../brand.js";
import {
  STAIR,
  fixedStairTransforms,
  stairPitchRad,
  stairSlopeLength,
  stairStepCenter,
} from "../stairs.js";

export interface StaircaseProps {
  /**
   * @deprecated Ignored. Stairs are stationary; progress must not move meshes.
   */
  progress?: number;
  /**
   * @deprecated Ignored. Stairs are stationary; progress must not move meshes.
   */
  getProgress?: () => number;
  /** Fixed step count built once in world space (no recycling). */
  stairCount?: number;
  /** Extra architectural detail (stringers / fill). Numbers are never shown. */
  detailLips?: boolean;
}

function createStoneMaps(): { map: CanvasTexture; roughnessMap: CanvasTexture } | null {
  if (typeof document === "undefined") return null;
  const size = 256;
  const color = document.createElement("canvas");
  color.width = color.height = size;
  const rough = document.createElement("canvas");
  rough.width = rough.height = size;
  const cctx = color.getContext("2d");
  const rctx = rough.getContext("2d");
  if (!cctx || !rctx) return null;

  cctx.fillStyle = "#9aa7b4";
  cctx.fillRect(0, 0, size, size);
  rctx.fillStyle = "#b0b0b0";
  rctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1800; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const shade = 140 + Math.floor(Math.random() * 40);
    cctx.fillStyle = `rgba(${shade}, ${shade + 4}, ${shade + 10}, ${0.04 + Math.random() * 0.08})`;
    cctx.fillRect(x, y, 1.5, 1.5);
    const rv = 100 + Math.floor(Math.random() * 80);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, y, 1.5, 1.5);
  }

  const map = new CanvasTexture(color);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(2.0, 1.0);
  map.anisotropy = 4;

  const roughnessMap = new CanvasTexture(rough);
  roughnessMap.wrapS = roughnessMap.wrapT = RepeatWrapping;
  roughnessMap.repeat.set(2.0, 1.0);
  roughnessMap.anisotropy = 4;

  return { map, roughnessMap };
}

/**
 * Grey-stone staircase fixed in world space.
 * Meshes are built once and never translate/rotate/recycle with the ball.
 * Only the ball and orthographic tracking camera may move.
 */
export function Staircase({
  stairCount = STAIR.visibleCount,
  detailLips = true,
}: StaircaseProps) {
  const steps = useMemo(() => fixedStairTransforms(stairCount), [stairCount]);
  const maps = useMemo(() => createStoneMaps(), []);

  const treadMaterial = useMemo(() => {
    return {
      color: ARENA_BRAND.stair,
      map: maps?.map,
      roughnessMap: maps?.roughnessMap,
      metalness: 0.04,
      roughness: 0.78,
      envMapIntensity: 0.22,
    };
  }, [maps]);

  const riserMaterial = useMemo(
    () => ({
      color: ARENA_BRAND.stairEdge,
      metalness: 0.06,
      roughness: 0.82,
      envMapIntensity: 0.22,
    }),
    [],
  );

  const fillMaterial = useMemo(
    () => ({
      color: ARENA_BRAND.stairFill,
      metalness: 0.04,
      roughness: 0.9,
      envMapIntensity: 0.15,
    }),
    [],
  );

  const stringerMaterial = useMemo(
    () => ({
      color: ARENA_BRAND.stairEdge,
      metalness: 0.1,
      roughness: 0.7,
      envMapIntensity: 0.25,
    }),
    [],
  );

  const pitch = stairPitchRad();
  const spanSteps = Math.max(1, steps.length);
  const slopeLen = stairSlopeLength(spanSteps);
  const mid = stairStepCenter((spanSteps - 1) / 2);
  const stringerY = mid.y - STAIR.rise * 0.15;
  const stringerX = mid.x;

  return (
    <group>
      {steps.map((step) => {
        const { x, y, z } = step.position;
        const treadTop = y + STAIR.rise * 0.5;
        const treadY = treadTop - STAIR.treadThickness * 0.5;
        const treadX = x + STAIR.nosing * 0.35;
        const riserX = x - STAIR.depth * 0.5 + STAIR.riserThickness * 0.5;
        return (
          <group key={step.index}>
            <mesh position={[x + STAIR.depth * 0.15, y - STAIR.rise * 0.85, z]} receiveShadow>
              <boxGeometry args={[STAIR.depth * 1.35, STAIR.rise * 2.4, STAIR.width * 0.98]} />
              <meshStandardMaterial {...fillMaterial} />
            </mesh>
            <mesh position={[treadX, treadY, z]} castShadow receiveShadow>
              <boxGeometry
                args={[STAIR.depth + STAIR.nosing, STAIR.treadThickness, STAIR.width]}
              />
              <meshStandardMaterial {...treadMaterial} />
            </mesh>
            <mesh position={[riserX, y, z]} castShadow receiveShadow>
              <boxGeometry args={[STAIR.riserThickness, STAIR.rise, STAIR.width * 0.995]} />
              <meshStandardMaterial {...riserMaterial} />
            </mesh>
            {detailLips ? (
              <mesh position={[x + STAIR.depth * 0.22, treadTop + 0.002, z]} receiveShadow>
                <boxGeometry args={[STAIR.depth * 0.55, 0.004, STAIR.width * 0.88]} />
                <meshStandardMaterial
                  color={ARENA_BRAND.stairWear}
                  metalness={0.12}
                  roughness={0.55}
                  transparent
                  opacity={0.28}
                  envMapIntensity={0.2}
                />
              </mesh>
            ) : null}
          </group>
        );
      })}

      {([-1, 1] as const).map((side) => (
        <mesh
          key={`stringer-${side}`}
          position={[
            stringerX,
            stringerY,
            side * (STAIR.width * 0.5 + STAIR.stringerThickness * 0.35),
          ]}
          rotation={[0, 0, -pitch]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[slopeLen * 1.02, STAIR.rise * 1.35, STAIR.stringerThickness]} />
          <meshStandardMaterial {...stringerMaterial} />
        </mesh>
      ))}
    </group>
  );
}
