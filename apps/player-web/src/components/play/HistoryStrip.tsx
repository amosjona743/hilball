"use client";

import type { RoundPublic } from "@hilball/shared-types";
import { formatMultiplierBp } from "../../lib/format";

function toneForCrash(bp: number | null): "low" | "mid" | "high" {
  if (bp == null) return "low";
  if (bp < 200) return "low";
  if (bp < 1000) return "mid";
  return "high";
}

export function HistoryStrip({ rounds }: { rounds: RoundPublic[] }) {
  if (rounds.length === 0) {
    return (
      <div className="hb-history" aria-label="Crash history">
        <span className="hb-history__empty">Waiting for round history…</span>
      </div>
    );
  }

  return (
    <div className="hb-history" aria-label="Crash history">
      <ul className="hb-history__list">
        {rounds.map((round) => {
          const bp = round.crashMultiplierBp;
          return (
            <li key={round.id} className={`hb-history__chip hb-history__chip--${toneForCrash(bp)}`}>
              {formatMultiplierBp(bp)}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
