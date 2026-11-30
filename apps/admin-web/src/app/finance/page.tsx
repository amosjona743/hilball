"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "../../lib/api";
import { useAdminAuth } from "../../lib/auth";

type FinanceSummary = {
  realMoneyEnabled: false;
  paymentsEnabled: false;
  note: string;
  demoTotals: Array<{
    currency: string;
    walletCount: number;
    availableMinor: number;
    heldMinor: number;
  }>;
  realWalletCount: number;
  recentDemoLedger: Array<{
    id: string;
    type: string;
    amountMinor: number;
    balanceAfterMinor: number;
    currency: string;
    createdAt: string;
  }>;
};

export default function AdminFinancePage() {
  const { admin, loading, hasPermission } = useAdminAuth();
  const router = useRouter();
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !admin) router.replace("/");
  }, [admin, loading, router]);

  useEffect(() => {
    if (!admin || !hasPermission("finance:read")) return;
    void (async () => {
      try {
        setSummary(await apiRequest<FinanceSummary>("/admin/finance/summary"));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load finance summary");
      }
    })();
  }, [admin, hasPermission]);

  if (loading || !admin) return null;
  if (!hasPermission("finance:read")) {
    return <p>Your role cannot read finance.</p>;
  }

  return (
    <div>
      <p style={{ letterSpacing: "0.18em", color: "#D4AF37", margin: "0 0 0.4rem" }}>FINANCE</p>
      <h1 style={{ margin: "0 0 0.75rem", fontSize: "1.75rem", fontWeight: 500 }}>DEMO finance read</h1>
      <p style={{ opacity: 0.75, marginBottom: "1.25rem", maxWidth: 640 }}>
        {summary?.note ??
          "Read-only DEMO wallet aggregates. Real-money and payment providers stay disabled."}
      </p>

      {error ? <p style={{ color: "#C45C5C" }}>{error}</p> : null}

      <div style={{ display: "grid", gap: "0.75rem", marginBottom: "1.5rem", maxWidth: 640 }}>
        <div style={statCard}>
          <p style={statLabel}>Payments</p>
          <p style={statValue}>DISABLED</p>
        </div>
        <div style={statCard}>
          <p style={statLabel}>Real-money wallets (enum only)</p>
          <p style={statValue}>{summary?.realWalletCount ?? "—"}</p>
        </div>
      </div>

      <h2 style={{ fontSize: "1.15rem", marginBottom: "0.65rem" }}>DEMO totals</h2>
      <div style={{ overflowX: "auto", marginBottom: "1.5rem" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.92rem" }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid rgba(212,175,55,0.28)" }}>
              <th style={th}>Currency</th>
              <th style={th}>Wallets</th>
              <th style={th}>Available (minor)</th>
              <th style={th}>Held (minor)</th>
            </tr>
          </thead>
          <tbody>
            {(summary?.demoTotals ?? []).map((row) => (
              <tr key={row.currency} style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <td style={td}>{row.currency}</td>
                <td style={td}>{row.walletCount}</td>
                <td style={td}>{row.availableMinor}</td>
                <td style={td}>{row.heldMinor}</td>
              </tr>
            ))}
            {summary && summary.demoTotals.length === 0 ? (
              <tr>
                <td style={td} colSpan={4}>
                  No DEMO wallets yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <h2 style={{ fontSize: "1.15rem", marginBottom: "0.65rem" }}>Recent DEMO ledger</h2>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.92rem" }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid rgba(212,175,55,0.28)" }}>
              <th style={th}>Type</th>
              <th style={th}>Amount</th>
              <th style={th}>Balance after</th>
              <th style={th}>When</th>
            </tr>
          </thead>
          <tbody>
            {(summary?.recentDemoLedger ?? []).map((row) => (
              <tr key={row.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <td style={td}>{row.type}</td>
                <td style={td}>
                  {row.amountMinor} {row.currency}
                </td>
                <td style={td}>{row.balanceAfterMinor}</td>
                <td style={td}>{new Date(row.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const th: React.CSSProperties = { padding: "0.55rem 0.4rem", fontWeight: 600 };
const td: React.CSSProperties = { padding: "0.55rem 0.4rem" };
const statCard: React.CSSProperties = {
  border: "1px solid rgba(212,175,55,0.28)",
  borderRadius: 12,
  padding: "0.9rem 1rem",
  background: "#10151E",
};
const statLabel: React.CSSProperties = { margin: "0 0 0.25rem", opacity: 0.65, fontSize: "0.85rem" };
const statValue: React.CSSProperties = { margin: 0, color: "#D4AF37", fontSize: "1.2rem" };
