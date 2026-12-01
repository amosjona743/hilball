"use client";

import { useState } from "react";
import { formatCredits, formatMultiplier } from "../../lib/format";
import type { DemoBetRecord } from "../../lib/demo/types";
import type { DemoBetSnapshot } from "../../lib/demo/types";

type TabId = "all" | "mine" | "history";

const STATE_LABEL: Record<number, string> = {
  0: "Idle",
  1: "Open",
  2: "Cashed out",
  3: "Lost",
};

export function ActivityTabs({
  liveBets,
  history,
  mode,
}: {
  liveBets: DemoBetSnapshot[];
  history: DemoBetRecord[];
  mode: "DEMO" | "REAL";
}) {
  const [tab, setTab] = useState<TabId>("mine");
  const demoOnly = history.filter((h) => h.mode === "DEMO");

  return (
    <aside className="hb-activity" aria-label="Round activity">
      <div className="hb-activity__tabs" role="tablist">
        {(
          [
            ["all", "All"],
            ["mine", "My"],
            ["history", "History"],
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
        {tab === "all" ? (
          <p className="hb-activity__empty">
            Live multiplayer activity is not available. No fabricated players or bets are shown.
          </p>
        ) : null}

        {tab === "mine" ? (
          mode !== "DEMO" ? (
            <p className="hb-activity__empty">
              Real-money wagering is unavailable. Switch to DEMO to place virtual-credit bets.
            </p>
          ) : liveBets.every((b) => b.state === 0) ? (
            <p className="hb-activity__empty">No bets this round yet.</p>
          ) : (
            <ul className="hb-activity__list">
              {liveBets.map((b, i) =>
                b.state === 0 ? null : (
                  <li key={i}>
                    <span>Bet {i + 1}</span>
                    <span>{formatCredits(b.stake)}</span>
                    <span className="meta">
                      {STATE_LABEL[b.state] ?? "—"}
                      {b.paid != null ? ` · +${formatCredits(b.paid)}` : ""}
                      {b.target != null ? ` · auto ${b.target.toFixed(2)}x` : ""}
                    </span>
                  </li>
                ),
              )}
            </ul>
          )
        ) : null}

        {tab === "history" ? (
          mode !== "DEMO" ? (
            <p className="hb-activity__empty">Real bet history stays empty while wagering is disabled.</p>
          ) : demoOnly.length === 0 ? (
            <p className="hb-activity__empty">No demo bet history yet.</p>
          ) : (
            <ul className="hb-activity__list">
              {demoOnly.slice(0, 40).map((h) => (
                <li key={h.id}>
                  <span>
                    R{h.round} · Bet {h.panel + 1}
                  </span>
                  <span>{formatCredits(h.stake)}</span>
                  <span className="meta">
                    {h.result}
                    {h.multiplier != null ? ` · ${formatMultiplier(h.multiplier)}` : ""}
                    {h.payout != null ? ` · ${formatCredits(h.payout)}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )
        ) : null}
      </div>
    </aside>
  );
}
