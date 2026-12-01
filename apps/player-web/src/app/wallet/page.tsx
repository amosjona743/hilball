"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageShell, Panel, PrimaryButton, GhostButton } from "../../components/shell/PageShell";
import { getDemoBalance, getDemoMode, getDemoTxs } from "../../lib/demo/storage";
import type { DemoMode, DemoTx } from "../../lib/demo/types";
import { formatCredits } from "../../lib/format";

export default function WalletPage() {
  const [mode, setMode] = useState<DemoMode>("DEMO");
  const [txs, setTxs] = useState<DemoTx[]>([]);
  const [balance, setBalance] = useState(100_000);

  useEffect(() => {
    setMode(getDemoMode());
    setTxs(getDemoTxs());
    setBalance(getDemoBalance());
  }, []);

  return (
    <PageShell title="Wallet" subtitle="Demo credits are local to this device. Real-money wallet stays unavailable.">
      <Panel>
        <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", alignItems: "baseline" }}>
          <div>
            <div style={{ color: "var(--hb-muted)", fontSize: "0.75rem", letterSpacing: "0.08em" }}>MODE</div>
            <strong style={{ color: mode === "DEMO" ? "var(--hb-accent)" : "var(--hb-muted)" }}>{mode}</strong>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ color: "var(--hb-muted)", fontSize: "0.75rem" }}>Available</div>
            <strong style={{ fontSize: "1.35rem" }}>
              {mode === "DEMO" ? formatCredits(balance) : "—"}
            </strong>
          </div>
        </div>
        <p style={{ color: "var(--hb-muted)", fontSize: "0.85rem", margin: "0.75rem 0 0" }}>
          Demo balance syncs from the Play arena on this device. Demo and Real records never mix.
        </p>
      </Panel>

      <div style={{ display: "grid", gap: "0.5rem", gridTemplateColumns: "1fr 1fr", marginBottom: "0.75rem" }}>
        <Link href="/deposit">
          <PrimaryButton type="button">Deposit</PrimaryButton>
        </Link>
        <Link href="/withdraw">
          <GhostButton type="button">Withdraw</GhostButton>
        </Link>
      </div>

      <Panel>
        <h2 style={{ margin: "0 0 0.6rem", fontSize: "1rem" }}>Demo transactions</h2>
        {mode !== "DEMO" ? (
          <p style={{ margin: 0, color: "var(--hb-muted)" }}>Real ledger is empty while wagering is disabled.</p>
        ) : txs.length === 0 ? (
          <p style={{ margin: 0, color: "var(--hb-muted)" }}>No demo transactions yet.</p>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.45rem" }}>
            {txs.slice(0, 40).map((tx) => (
              <li
                key={tx.id}
                style={{
                  padding: "0.55rem 0.6rem",
                  borderRadius: 8,
                  background: "var(--hb-input)",
                  border: "1px solid var(--hb-border)",
                  fontSize: "0.85rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                  <strong>{tx.type}</strong>
                  <span style={{ color: tx.amount >= 0 ? "var(--hb-win)" : "var(--hb-lose)" }}>
                    {tx.amount >= 0 ? "+" : ""}
                    {formatCredits(tx.amount)}
                  </span>
                </div>
                <div style={{ color: "var(--hb-muted)", fontSize: "0.75rem", marginTop: 2 }}>
                  {tx.note} · bal {formatCredits(tx.balanceAfter)} · {new Date(tx.at).toLocaleString()}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </PageShell>
  );
}
