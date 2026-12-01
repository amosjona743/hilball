"use client";

import { useCallback } from "react";
import dynamic from "next/dynamic";
import {
  ARENA_MOUNT_ATTR,
  ARENA_MOUNT_ID,
  type ArenaVisualInput,
  type ArenaVisualPhase,
} from "@hilball/game-renderer";
import type { VirtualPhase } from "../../lib/virtual/types";

const ArenaCanvas = dynamic(
  () => import("@hilball/game-renderer/react").then((m) => m.ArenaCanvas),
  {
    ssr: false,
    loading: () => <div className="hb-ref__arena-mount" aria-hidden />,
  },
);

function mapPhase(phase: VirtualPhase): ArenaVisualPhase {
  switch (phase) {
    case "bet":
      return "idle";
    case "count":
      return "countdown";
    case "run":
      return "running";
    case "end":
      return "crashed";
    default:
      return "idle";
  }
}

const STATUS: Record<VirtualPhase, string> = {
  bet: "PLACE YOUR BETS",
  count: "GET READY",
  run: "BALL IN MOTION",
  end: "BALL GONE",
};

/**
 * Reference-layout arena host. Visual only — virtual loop owns local timing;
 * never settles real money.
 */
export function ArenaMount({
  phase,
  multiplier,
  crashAt,
  stairProgress,
  phaseElapsedSec,
  countdownSec,
  round,
  soundEnabled,
  onToggleSound,
}: {
  phase: VirtualPhase;
  multiplier: number;
  crashAt: number;
  stairProgress: number;
  phaseElapsedSec: number;
  countdownSec: number;
  round: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
}) {
  const visualPhase = mapPhase(phase);

  const getInput = useCallback((): ArenaVisualInput => {
    const bp = Math.max(100, Math.floor(multiplier * 100));
    const crashBp = Math.max(100, Math.floor(crashAt * 100));
    return {
      phase: visualPhase,
      multiplierBp: bp,
      crashMultiplierBp: visualPhase === "crashed" ? crashBp : null,
      elapsedMs: phase === "run" ? phaseElapsedSec * 1000 : 0,
      crashElapsedSec: phase === "end" ? phaseElapsedSec : 0,
      stairProgress:
        phase === "run" || phase === "end" ? stairProgress : 0,
      visualClockMs: performance.now(),
      bounceEnabled: true,
    };
  }, [visualPhase, multiplier, crashAt, phase, phaseElapsedSec, stairProgress]);

  const showMult = phase === "run" || phase === "end";
  const multText = showMult
    ? `${multiplier.toFixed(2)}×`
    : `${countdownSec}s`;

  return (
    <section className="hb-ref__arena" aria-label="Game arena">
      <div className="hb-ref__overlay">
        <small className="hb-ref__status">{STATUS[phase]}</small>
        <div
          className={
            phase === "end" ? "hb-ref__mult hb-ref__mult--crash" : "hb-ref__mult"
          }
          aria-live="polite"
        >
          {multText}
        </div>
        <small className="hb-ref__round">ROUND #{round}</small>
      </div>
      <button
        type="button"
        className="hb-ref__sfx"
        aria-pressed={soundEnabled}
        onClick={onToggleSound}
      >
        {soundEnabled ? "SFX on" : "SFX off"}
      </button>
      <div
        id={ARENA_MOUNT_ID}
        className="hb-ref__arena-mount"
        {...{ [ARENA_MOUNT_ATTR]: "r3f" }}
      >
        <ArenaCanvas
          getInput={getInput}
          soundEnabled={soundEnabled}
          style={{ minHeight: "100%", height: "100%", background: "transparent" }}
        />
      </div>
    </section>
  );
}
