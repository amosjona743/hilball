"use client";

import { useState } from "react";
import { PanelBetPhase, type PanelBetView } from "@hilball/shared-types";
import { formatMinorUnits, formatMultiplierBp } from "../../lib/format";

type TabId = "all" | "mine" | "top";

export function ActivityTabs({ panels }: { panels: PanelBetView[] }) {
  const [tab, setTab] = useState<TabId>("mine");
  const mine = panels.filter((p) => p.betId != null || p.phase !== PanelBetPhase.IDLE);

  return (
    <section className="hb-activity" aria-label="Round activity">
      <div className="hb-activity__tabs" role="tablist">
        {(
          [
            ["all", "All"],
            ["mine", "My bets"],
            ["top", "Top"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "hb-activity__tab hb-activity__tab--active" : "hb-activity__tab"}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="hb-activity__body" role="tabpanel">
        {tab === "mine" ? (
          mine.length === 0 ? (
            <p className="hb-activity__empty">No bets this round yet.</p>
          ) : (
            <ul className="hb-activity__list">
              {mine.map((p) => (
                <li key={p.panelIndex}>
                  <span>Bet {p.panelIndex + 1}</span>
                  <span>{formatMinorUnits(p.stakeMinor)}</span>
                  <span>{p.phase}</span>
                  {p.cashOutMultiplierBp != null ? (
                    <span>{formatMultiplierBp(p.cashOutMultiplierBp)}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          )
        ) : tab === "all" ? (
          <p className="hb-activity__empty">
            Live multiplayer feed arrives with authenticated WS (Phase 8). No fake activity.
          </p>
        ) : (
          <p className="hb-activity__empty">Top wins feed ships with history / multiplayer phases.</p>
        )}
      </div>
    </section>
  );
}
