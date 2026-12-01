"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { ARENA_BRAND } from "../brand.js";
import {
  STAIR,
  stairPitchRad,
  stairSlopeLength,
  stepDisplayNumber,
  stairStepCenter,
  visibleStairTransforms,
} from "../stairs.js";

const stepNumberTextureCache = new Map<number, CanvasTexture>();

/** Gold-on-dark step numeral, cached per index for the recycled stair window. */
function getStepNumberTexture(stepNumber: number): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cached = stepNumberTextureCache.get(stepNumber);
  if (cached) return cached;

  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  // Soft plate behind the numeral for contrast on dark stone.
  ctx.fillStyle = "rgba(8, 11, 16, 0.55)";
  ctx.fillRect(12, 30, 104, 68);
  ctx.strokeStyle = "rgba(212, 175, 55, 0.55)";
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 30, 104, 68);

  ctx.fillStyle = ARENA_BRAND.gold;
  ctx.font = `bold ${stepNumber >= 100 ? 42 : stepNumber >= 10 ? 52 : 64}px "Segoe UI", "Helvetica Neue", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.65)";
  ctx.shadowBlur = 6;
  ctx.fillText(String(stepNumber), size / 2, size / 2 + 2);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  stepNumberTextureCache.set(stepNumber, tex);
  return tex;
}

export interface StaircaseProps {
  /** Fractional stair progress used to recycle the fixed endless window. */
  progress?: number;
  getProgress?: () => number;
  stairCount?: number;
  /** Extra architectural detail (rails, stringers, wear maps). */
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

  cctx.fillStyle = "#141922";
  cctx.fillRect(0, 0, size, size);
  rctx.fillStyle = "#9a9a9a";
  rctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 5200; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 1 + Math.random() * 2.4;
    const h = 1 + Math.random() * 2.4;
    const shade = 12 + Math.floor(Math.random() * 38);
    const cool = shade + Math.floor(Math.random() * 10);
    cctx.fillStyle = `rgba(${shade}, ${shade + 4}, ${cool}, ${0.05 + Math.random() * 0.12})`;
    cctx.fillRect(x, y, w, h);
    const rv = 90 + Math.floor(Math.random() * 90);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, y, w, h);
  }

  // Soft wear streaks near tread edges.
  for (let i = 0; i < 40; i += 1) {
    const y = 8 + Math.random() * (size - 16);
    cctx.strokeStyle = `rgba(70, 78, 92, ${0.08 + Math.random() * 0.1})`;
    cctx.lineWidth = 1 + Math.random() * 2;
    cctx.beginPath();
    cctx.moveTo(0, y);
    cctx.lineTo(size, y + (Math.random() - 0.5) * 6);
    cctx.stroke();
  }

  // Sparse brass flecks — black/gold identity without neon.
  for (let i = 0; i < 90; i += 1) {
    cctx.fillStyle = `rgba(180, 150, 60, ${0.04 + Math.random() * 0.07})`;
    cctx.fillRect(Math.random() * size, Math.random() * size, 1, 1);
  }

  const map = new CanvasTexture(color);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(2.2, 1.1);
  map.anisotropy = 4;

  const roughnessMap = new CanvasTexture(rough);
  roughnessMap.wrapS = roughnessMap.wrapT = RepeatWrapping;
  roughnessMap.repeat.set(2.2, 1.1);
  roughnessMap.anisotropy = 4;

  return { map, roughnessMap };
}

/**
 * Fixed staircase: steps never move in world space; we only redraw the window
 * around the ball so the descent reads as endless.
 *
 * Visuals: stone tread + riser, brass nosing, continuous stringers, handrails.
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
    const props = {
      color: ARENA_BRAND.stair,
      map: maps?.map,
      roughnessMap: maps?.roughnessMap,
      metalness: 0.18,
      roughness: 0.62,
      envMapIntensity: 0.45,
      clearcoat: 0.22,
      clearcoatRoughness: 0.55,
    };
    return props;
  }, [maps]);

  const riserMaterial = useMemo(
    () => ({
      color: ARENA_BRAND.stairEdge,
      metalness: 0.12,
      roughness: 0.78,
      envMapIntensity: 0.28,
    }),
    [],
  );

  const brassMaterial = useMemo(
    () => ({
      color: ARENA_BRAND.stairMetal,
      metalness: 0.92,
      roughness: 0.34,
      envMapIntensity: 0.95,
      emissive: ARENA_BRAND.goldDeep,
      emissiveIntensity: 0.045,
    }),
    [],
  );

  const stringerMaterial = useMemo(
    () => ({
      color: ARENA_BRAND.stairEdge,
      metalness: 0.35,
      roughness: 0.55,
      envMapIntensity: 0.4,
    }),
    [],
  );

  const pitch = stairPitchRad();
  const windowStart = steps[0]?.index ?? 0;
  const windowEnd = steps[steps.length - 1]?.index ?? 0;
  const spanSteps = Math.max(1, windowEnd - windowStart + 1);
  const slopeLen = stairSlopeLength(spanSteps);
  const mid = stairStepCenter(windowStart + (spanSteps - 1) / 2);
  // Stringer sits along the outer edge, aligned to the descent slope.
  const stringerY = mid.y - STAIR.rise * 0.15;
  const stringerZ = mid.z;
  const railDetail = detailLips;
  const postEvery = 2;

  return (
    <group>
      {steps.map((step) => {
        const { x, y, z } = step.position;
        const treadTop = y + STAIR.rise * 0.5;
        const treadY = treadTop - STAIR.treadThickness * 0.5;
        const treadZ = z + STAIR.nosing * 0.35;
        const riserZ = z - STAIR.depth * 0.5 + STAIR.riserThickness * 0.5;
        return (
          <group key={step.index}>
            {/* Tread slab with front nosing overhang. */}
            <mesh position={[x, treadY, treadZ]} castShadow receiveShadow>
              <boxGeometry
                args={[STAIR.width, STAIR.treadThickness, STAIR.depth + STAIR.nosing]}
              />
              <meshPhysicalMaterial {...treadMaterial} />
            </mesh>
            {/* Vertical riser under the back of the tread. */}
            <mesh position={[x, y, riserZ]} castShadow receiveShadow>
              <boxGeometry args={[STAIR.width * 0.995, STAIR.rise, STAIR.riserThickness]} />
              <meshStandardMaterial {...riserMaterial} />
            </mesh>
            {/* Thin solid body so the step reads as masonry, not a floating plank. */}
            <mesh position={[x, y - STAIR.rise * 0.05, z]} receiveShadow>
              <boxGeometry args={[STAIR.width * 0.96, STAIR.rise * 0.78, STAIR.depth * 0.92]} />
              <meshStandardMaterial
                color={ARENA_BRAND.stairEdge}
                metalness={0.08}
                roughness={0.88}
                envMapIntensity={0.2}
              />
            </mesh>
            {/* Soft brass nosing — architectural, not neon. */}
            <mesh
              position={[x, treadTop + 0.006, z + STAIR.depth * 0.5 + STAIR.nosing * 0.15]}
              castShadow
            >
              <boxGeometry args={[STAIR.width * 0.985, 0.022, 0.048]} />
              <meshStandardMaterial {...brassMaterial} />
            </mesh>
            {/* Subtle edge wear strip on the tread surface. */}
            <mesh position={[x, treadTop + 0.002, z + STAIR.depth * 0.18]} receiveShadow>
              <boxGeometry args={[STAIR.width * 0.9, 0.004, STAIR.depth * 0.55]} />
              <meshStandardMaterial
                color={ARENA_BRAND.stairWear}
                metalness={0.22}
                roughness={0.48}
                transparent
                opacity={0.35}
                envMapIntensity={0.3}
              />
            </mesh>
            {/* Visible step number — coherent with descent index (1 at top). */}
            <mesh
              position={[x - STAIR.width * 0.28, treadTop + 0.014, z - STAIR.depth * 0.08]}
              rotation={[-Math.PI / 2, 0, 0]}
              renderOrder={2}
            >
              <planeGeometry args={[0.62, 0.62]} />
              <meshBasicMaterial
                map={getStepNumberTexture(stepDisplayNumber(step.index)) ?? undefined}
                color={ARENA_BRAND.gold}
                transparent
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
            {/* Riser numeral for readability when looking up the flight. */}
            <mesh
              position={[x + STAIR.width * 0.28, y + STAIR.rise * 0.05, riserZ + STAIR.riserThickness * 0.55]}
              rotation={[0, 0, 0]}
              renderOrder={2}
            >
              <planeGeometry args={[0.42, 0.32]} />
              <meshBasicMaterial
                map={getStepNumberTexture(stepDisplayNumber(step.index)) ?? undefined}
                color={ARENA_BRAND.gold}
                transparent
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}

      {/* Continuous side stringers — reads as real architecture. */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={`stringer-${side}-${windowStart}`}
          position={[side * (STAIR.width * 0.5 + STAIR.stringerThickness * 0.35), stringerY, stringerZ]}
          rotation={[pitch, 0, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[STAIR.stringerThickness, STAIR.rise * 1.35, slopeLen * 1.02]} />
          <meshStandardMaterial {...stringerMaterial} />
        </mesh>
      ))}

      {/* Handrails + posts (medium+). */}
      {railDetail
        ? ([-1, 1] as const).map((side) => (
            <group key={`rail-side-${side}-${windowStart}`}>
              <mesh
                position={[
                  side * (STAIR.width * 0.5 - 0.08),
                  stringerY + STAIR.railHeight * 0.55,
                  stringerZ,
                ]}
                rotation={[pitch, 0, 0]}
                castShadow
              >
                <boxGeometry args={[0.045, 0.045, slopeLen * 1.01]} />
                <meshStandardMaterial {...brassMaterial} />
              </mesh>
              {/* Lower secondary rail for depth. */}
              <mesh
                position={[
                  side * (STAIR.width * 0.5 - 0.08),
                  stringerY + STAIR.railHeight * 0.28,
                  stringerZ,
                ]}
                rotation={[pitch, 0, 0]}
              >
                <boxGeometry args={[0.028, 0.028, slopeLen * 1.01]} />
                <meshStandardMaterial
                  color={ARENA_BRAND.goldDeep}
                  metalness={0.88}
                  roughness={0.4}
                  envMapIntensity={0.7}
                />
              </mesh>
            </group>
          ))
        : null}

      {railDetail
        ? steps
            .filter((_, i) => i % postEvery === 0)
            .slice(0, Math.ceil(steps.length / postEvery))
            .map((step) => {
              const surfaceY = step.position.y + STAIR.rise * 0.5;
              return (
                <group key={`posts-${step.index}`}>
                  {([-1, 1] as const).map((side) => (
                    <mesh
                      key={side}
                      position={[
                        side * (STAIR.width * 0.5 - 0.08),
                        surfaceY + STAIR.railHeight * 0.5,
                        step.position.z + STAIR.depth * 0.05,
                      ]}
                      castShadow
                    >
                      <cylinderGeometry args={[0.02, 0.024, STAIR.railHeight, 8]} />
                      <meshStandardMaterial {...brassMaterial} />
                    </mesh>
                  ))}
                </group>
              );
            })
        : null}
    </group>
  );
}
