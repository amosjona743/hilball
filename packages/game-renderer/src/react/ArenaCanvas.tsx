"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Canvas } from "@react-three/fiber";
import type { ArenaVisualInput, ArenaFrame } from "../animation.js";
import {
  prefersReducedMotion,
  resolveQuality,
  type QualitySettings,
  type QualityTier,
} from "../quality.js";
import { ARENA_BRAND } from "../brand.js";
import { ArenaScene } from "./ArenaScene.js";

export interface ArenaCanvasProps {
  /**
   * Static/controlled input. Prefer `getInput` for high-frequency ticks
   * so React does not re-render every animation frame.
   */
  input?: ArenaVisualInput;
  /** Polled each R3F frame. Wins over `input` when provided. */
  getInput?: () => ArenaVisualInput;
  /** Force a quality tier; otherwise adaptive. */
  qualityTier?: QualityTier;
  className?: string;
  style?: CSSProperties;
  /** Optional overlay rendered above the canvas (HUD). */
  overlay?: ReactNode;
  /** Throttled visual-frame callback for HUD / contract asserts. */
  onFrame?: (frame: ArenaFrame, quality: QualitySettings) => void;
}

/**
 * WebGL arena host. Animation is driven exclusively by server-fed inputs
 * (multiplier / crash / phase) — never by local RNG for money.
 */
export function ArenaCanvas({
  input,
  getInput,
  qualityTier,
  className,
  style,
  overlay,
  onFrame,
}: ArenaCanvasProps) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const quality = useMemo(() => {
    const nav = typeof navigator !== "undefined" ? navigator : undefined;
    return resolveQuality({
      tier: qualityTier,
      reducedMotion,
      deviceMemoryGb: (nav as Navigator & { deviceMemory?: number })?.deviceMemory,
      hardwareConcurrency: nav?.hardwareConcurrency,
      saveData: (nav as Navigator & { connection?: { saveData?: boolean } })?.connection?.saveData,
      width: typeof window !== "undefined" ? window.innerWidth : 1280,
    });
  }, [qualityTier, reducedMotion]);

  const resolveInput = (): ArenaVisualInput => {
    const raw =
      getInput?.() ??
      input ?? {
        phase: "idle" as const,
        multiplierBp: 100,
        crashMultiplierBp: null,
        elapsedMs: 0,
      };
    return {
      ...raw,
      reducedMotion: reducedMotion || Boolean(raw.reducedMotion),
    };
  };

  const shellStyle: CSSProperties = {
    position: "relative",
    width: "100%",
    height: "100%",
    minHeight: 280,
    background: ARENA_BRAND.background,
    overflow: "hidden",
    ...style,
  };

  return (
    <div className={className} style={shellStyle} data-hilball-arena="true">
      <Canvas
        dpr={[1, quality.dprMax]}
        gl={{ antialias: quality.antialias, alpha: false, powerPreference: "high-performance" }}
        shadows={quality.shadows}
        camera={{ fov: 42, near: 0.1, far: 120, position: [3, 3, -5] }}
        style={{ width: "100%", height: "100%", display: "block" }}
      >
        <ArenaScene
          getInput={resolveInput}
          quality={quality}
          onFrame={(frame, q) => onFrameRef.current?.(frame, q)}
        />
      </Canvas>
      {overlay ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {overlay}
        </div>
      ) : null}
      <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
        prefers-reduced-motion: {prefersReducedMotion() ? "reduce" : "no-preference"}; quality:{" "}
        {quality.tier}
      </span>
    </div>
  );
}
