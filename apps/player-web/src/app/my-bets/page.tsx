"use client";

import { useEffect, useMemo, useState } from "react";
import { PageShell, Panel, Field, inputStyle } from "../../components/shell/PageShell";
import { getDemoBets, getDemoMode } from "../../lib/demo/storage";
import type { DemoBetRecord, DemoMode } from "../../lib/demo/types";
import { formatCredits, formatMultiplier } from "../../lib/format";

type Filter = "ALL" | "CASHED_OUT" | "LOST" | "OPEN" | "CANCELLED";

export default function MyBetsPage() {
  const [mode, setMode] = useState<DemoMode>("DEMO");
  const [bets, setBets] = useState<DemoBetRecord[]>([]);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [panel, setPanel] = useState<"ALL" | "0" | "1">("ALL");

  useEffect(() => {
    setMode(getDemoMode());
    setBets(getDemoBets());
  }, []);

  const rows = useMemo(() => {
    return bets.filter((b) => {
      if (b.mode !== "DEMO") return false;
      if (filter !== "ALL" && b.result !== filter) return false;
      if (panel !== "ALL" && String(b.panel) !== panel) return false;
      return true;
    });
  }, [bets, filter, panel]);

  return (
    <PageShell title="My Bets" subtitle="Demo bets only. Real-money bet history stays empty while wagering is disabled.">
      <Panel>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem" }}>
          <Field label="Result">
            <select style={inputStyle} value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
              <option value="ALL">All</option>
              <option value="CASHED_OUT">Cashed out</option>
              <option value="LOST">Lost</option>
              <option value="OPEN">Open</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </Field>
          <Field label="Panel">
            <select style={inputStyle} value={panel} onChange={(e) => setPanel(e.target.value as "ALL" | "0" | "1")}>
              <option value="ALL">All</option>
              <option value="0">Bet 1</option>
              <option value="1">Bet 2</option>
            </select>
          </Field>
        </div>
      </Panel>

      <Panel>
        {mode !== "DEMO" ? (
          <p style={{ margin: 0, color: "var(--hb-muted)" }}>Switch to DEMO on Play to record virtual bets.</p>
        ) : rows.length === 0 ? (
          <p style={{ margin: 0, color: "var(--hb-muted)" }}>No demo bets match these filters.</p>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.45rem" }}>
            {rows.map((b) => (
              <li
                key={b.id}
                style={{
                  padding: "0.6rem",
                  borderRadius: 8,
                  background: "var(--hb-input)",
                  border: "1px solid var(--hb-border)",
                  fontSize: "0.88rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <strong>
                    Round {b.round} · Bet {b.panel + 1}
                  </strong>
                  <span>{b.result}</span>
                </div>
                <div style={{ color: "var(--hb-muted)", marginTop: 4 }}>
                  Stake {formatCredits(b.stake)}
                  {b.multiplier != null ? ` · ${formatMultiplier(b.multiplier)}` : ""}
                  {b.payout != null ? ` · payout ${formatCredits(b.payout)}` : ""}
                  <br />
                  {new Date(b.at).toLocaleString()}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </PageShell>
  );
}
