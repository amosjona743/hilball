"use client";

import { useEffect, useRef } from "react";
import {
  ARENA_MOUNT_ATTR,
  ARENA_MOUNT_ID,
  mountArenaStub,
} from "@hilball/game-renderer";
import { formatMultiplierBp } from "../../lib/format";
import type { RoundStatus } from "@hilball/shared-types";

/**
 * Stable mount point for the Phase 4 3D renderer.
 * Ships a visual stub so Phase 5–6 UI is not blocked on the arena.
 */
export function ArenaMount({
  roundId,
  status,
  displayMultiplierBp,
}: {
  roundId: string | null;
  status: RoundStatus | null;
  displayMultiplierBp: number;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const handle = mountArenaStub(root, {
      roundId,
      displayMultiplierBp,
      reducedMotion,
    });
    return () => handle.dispose();
  }, [roundId, displayMultiplierBp]);

  return (
    <section className="hb-arena" aria-label="Game arena">
      <div className="hb-arena__hud">
        <span className="hb-arena__status">{status ?? "NO ROUND"}</span>
        <strong className="hb-arena__mult" aria-live="polite">
          {formatMultiplierBp(displayMultiplierBp)}
        </strong>
        <span className="hb-arena__note">Visual only · server owns outcomes</span>
      </div>
      <div
        id={ARENA_MOUNT_ID}
        ref={rootRef}
        className="hb-arena__mount"
        {...{ [ARENA_MOUNT_ATTR]: "ready" }}
      />
    </section>
  );
}
