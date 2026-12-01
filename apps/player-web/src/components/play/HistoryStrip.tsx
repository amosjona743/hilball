"use client";

import { formatMultiplier } from "../../lib/format";

function tone(x: number): "low" | "mid" | "high" {
  if (x < 2) return "low";
  if (x < 10) return "mid";
  return "high";
}

export function HistoryStrip({ hist }: { hist: number[] }) {
  if (hist.length === 0) {
    return (
      <div className="hb-history" aria-label="Crash history">
        <span className="hb-history__empty">No round history yet</span>
      </div>
    );
  }

  return (
    <div className="hb-history" aria-label="Crash history">
      <ul className="hb-history__list">
        {hist.map((x, i) => (
          <li key={`${x}-${i}`} className={`hb-history__chip hb-history__chip--${tone(x)}`}>
            {formatMultiplier(x)}
          </li>
        ))}
      </ul>
    </div>
  );
}
