"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { ARENA_BRAND } from "../brand.js";
import {
  STAIR,
  stairPitchRad,
  stairSlopeLength,
  stairStepCenter,
  visibleStairTransforms,
} from "../stairs.js";

export interface StaircaseProps {
  /** Fractional stair progress used to recycle the fixed endless window. */
  progress?: number;
  getProgress?: () => number;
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

  cctx.fillStyle = "#8a97a4";
  cctx.fillRect(0, 0, size, size);
  rctx.fillStyle = "#a0a0a0";
  rctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4800; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 1 + Math.random() * 2.6;
    const h = 1 + Math.random() * 2.6;
    const shade = 120 + Math.floor(Math.random() * 55);
    cctx.fillStyle = `rgba(${shade}, ${shade + 6}, ${shade + 12}, ${0.06 + Math.random() * 0.14})`;
    cctx.fillRect(x, y, w, h);
    const rv = 80 + Math.floor(Math.random() * 100);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, y, w, h);
  }

  for (let i = 0; i < 36; i += 1) {
    const y = 8 + Math.random() * (size - 16);
    cctx.strokeStyle = `rgba(70, 82, 96, ${0.08 + Math.random() * 0.12})`;
    cctx.lineWidth = 1 + Math.random() * 2;
    cctx.beginPath();
    cctx.moveTo(0, y);
    cctx.lineTo(size, y + (Math.random() - 0.5) * 6);
    cctx.stroke();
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
 * Fixed grey-stone staircase. Steps never move in world space; only the
 * recycled window around the ball updates. No numbers, rails, or brass trim.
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

  const maps = useMemo(() => createStoneMaps(), []);

  const treadMaterial = useMemo(() => {
    return {
      color: ARENA_BRAND.stair,
      map: maps?.map,
      roughnessMap: maps?.roughnessMap,
      metalness: 0.08,
      roughness: 0.72,
      envMapIntensity: 0.35,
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
  const windowStart = steps[0]?.index ?? 0;
  const windowEnd = steps[steps.length - 1]?.index ?? 0;
  const spanSteps = Math.max(1, windowEnd - windowStart + 1);
  const slopeLen = stairSlopeLength(spanSteps);
  const mid = stairStepCenter(windowStart + (spanSteps - 1) / 2);
  const stringerY = mid.y - STAIR.rise * 0.15;
  const stringerX = mid.x;

  return (
    <group>
      {steps.map((step) => {
        const { x, y, z } = step.position;
        const treadTop = y + STAIR.rise * 0.5;
        const treadY = treadTop - STAIR.treadThickness * 0.5;
        // Nosing overhangs toward +X (descent direction).
        const treadX = x + STAIR.nosing * 0.35;
        const riserX = x - STAIR.depth * 0.5 + STAIR.riserThickness * 0.5;
        return (
          <group key={step.index}>
            {/* Solid masonry body under the tread (reference fill / cliff). */}
            <mesh position={[x + STAIR.depth * 0.15, y - STAIR.rise * 0.85, z]} receiveShadow>
              <boxGeometry args={[STAIR.depth * 1.35, STAIR.rise * 2.4, STAIR.width * 0.98]} />
              <meshStandardMaterial {...fillMaterial} />
            </mesh>
            {/* Tread slab. */}
            <mesh position={[treadX, treadY, z]} castShadow receiveShadow>
              <boxGeometry
                args={[STAIR.depth + STAIR.nosing, STAIR.treadThickness, STAIR.width]}
              />
              <meshStandardMaterial {...treadMaterial} />
            </mesh>
            {/* Vertical riser. */}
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

      {/* Side stringers along the descent slope (stone, not brass). */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={`stringer-${side}-${windowStart}`}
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
