"use client";

import { useCallback, useMemo, useRef } from "react";
import dynamic from "next/dynamic";
import {
  ARENA_MOUNT_ATTR,
  ARENA_MOUNT_ID,
  type ArenaVisualInput,
  type ArenaVisualPhase,
} from "@hilball/game-renderer";
import { RoundStatus } from "@hilball/shared-types";
import { formatMultiplierBp } from "../../lib/format";

const ArenaCanvas = dynamic(
  () => import("@hilball/game-renderer/react").then((m) => m.ArenaCanvas),
  {
    ssr: false,
    loading: () => <div className="hb-arena__mount hb-arena__mount--loading" aria-hidden />,
  },
);

function phaseFromStatus(status: RoundStatus | null): ArenaVisualPhase {
  if (!status) return "idle";
  switch (status) {
    case RoundStatus.BETTING_OPEN:
    case RoundStatus.BETTING_CLOSED:
      return "countdown";
    case RoundStatus.RUNNING:
      return "running";
    case RoundStatus.CRASHED:
    case RoundStatus.SETTLEMENT:
      return "crashed";
    case RoundStatus.RESULTS:
    case RoundStatus.SETTLED:
      return "results";
    default:
      return "idle";
  }
}

/**
 * Stable mount point for the Phase 4 3D renderer inside the Phase 5–6 play shell.
 * Visual only — server owns outcomes and money.
 */
export function ArenaMount({
  roundId,
  status,
  displayMultiplierBp,
  crashMultiplierBp,
  startedAt,
  crashedAt,
  soundEnabled = false,
  onToggleSound,
}: {
  roundId: string | null;
  status: RoundStatus | null;
  displayMultiplierBp: number;
  crashMultiplierBp: number | null;
  startedAt: string | null;
  crashedAt: string | null;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
}) {
  const crashStartedMs = useRef<number | null>(null);
  const phase = phaseFromStatus(status);

  if (phase === "crashed" || phase === "results") {
    if (crashStartedMs.current == null) {
      crashStartedMs.current = crashedAt ? Date.parse(crashedAt) : Date.now();
    }
  } else {
    crashStartedMs.current = null;
  }

  const getInput = useCallback((): ArenaVisualInput => {
    const now = Date.now();
    const startedMs = startedAt ? Date.parse(startedAt) : null;
    const elapsedMs =
      startedMs != null && Number.isFinite(startedMs) ? Math.max(0, now - startedMs) : 0;
    const crashElapsedSec =
      crashStartedMs.current != null
        ? Math.max(0, (now - crashStartedMs.current) / 1000)
        : 0;

    return {
      phase,
      multiplierBp: displayMultiplierBp,
      crashMultiplierBp:
        phase === "crashed" || phase === "results" ? crashMultiplierBp : null,
      elapsedMs,
      crashElapsedSec,
      visualClockMs: now,
      bounceEnabled: true,
    };
  }, [phase, displayMultiplierBp, crashMultiplierBp, startedAt]);

  const note = useMemo(() => {
    if (!roundId) return "Arena ready · waiting for round";
    return "Visual only · server owns outcomes";
  }, [roundId]);

  return (
    <section className="hb-arena" aria-label="Game arena">
      <div className="hb-arena__hud">
        <span className="hb-arena__status" data-phase={status ?? "NO_ROUND"}>
          {status ?? "NO ROUND"}
        </span>
        <strong className="hb-arena__mult" aria-live="polite">
          {formatMultiplierBp(displayMultiplierBp)}
        </strong>
        <span className="hb-arena__note">{note}</span>
      </div>
      {onToggleSound ? (
        <button
          type="button"
          className="hb-arena__sfx"
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? "Mute arena sound effects" : "Enable arena sound effects"}
          onClick={onToggleSound}
        >
          {soundEnabled ? "SFX on" : "SFX off"}
        </button>
      ) : null}
      <div
        id={ARENA_MOUNT_ID}
        className="hb-arena__mount"
        {...{ [ARENA_MOUNT_ATTR]: "r3f" }}
      >
        <ArenaCanvas
          getInput={getInput}
          soundEnabled={soundEnabled}
          style={{ minHeight: "100%", height: "100%" }}
        />
      </div>
    </section>
  );
}
