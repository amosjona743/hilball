"use client";

import { useEffect, useState } from "react";
import { PageShell, Panel } from "../../components/shell/PageShell";
import { getDemoRounds } from "../../lib/demo/storage";
import type { DemoRoundRecord } from "../../lib/demo/types";
import { formatMultiplier } from "../../lib/format";

export default function RoundsPage() {
  const [rounds, setRounds] = useState<DemoRoundRecord[]>([]);

  useEffect(() => {
    setRounds(getDemoRounds());
  }, []);

  return (
    <PageShell title="Round History" subtitle="Local demo crash points from this device. No fabricated global feed.">
      <Panel>
        {rounds.length === 0 ? (
          <p style={{ margin: 0, color: "var(--hb-muted)" }}>No completed demo rounds yet. Play a few rounds first.</p>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.4rem" }}>
            {rounds.map((r) => (
              <li
                key={r.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "0.75rem",
                  padding: "0.55rem 0.6rem",
                  borderRadius: 8,
                  background: "var(--hb-input)",
                  border: "1px solid var(--hb-border)",
                  fontSize: "0.88rem",
                }}
              >
                <span>Round #{r.round}</span>
                <strong style={{ color: r.crashAt < 2 ? "var(--hb-history-low)" : r.crashAt < 10 ? "var(--hb-history-mid)" : "var(--hb-history-high)" }}>
                  {formatMultiplier(r.crashAt)}
                </strong>
                <span style={{ color: "var(--hb-muted)", fontSize: "0.75rem" }}>
                  {new Date(r.at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </PageShell>
  );
}
