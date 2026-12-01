"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { RequireAdmin } from "../../components/RequireAdmin";
import { useAdminAuth } from "../../lib/auth";

type FinanceSummary = {
  realMoneyEnabled: false;
  paymentsEnabled: false;
  note: string;
  ggrDefinition: string;
  demoTotals: Array<{
    currency: string;
    walletCount: number;
    availableMinor: number;
    heldMinor: number;
  }>;
  realWalletCount: number;
  report: {
    demoStakeMinor: number;
    demoPayoutMinor: number;
    demoGgrMinor: number;
    realGgrMinor: null;
    demoBetCount: number;
    demoCashOutCount: number;
    ggrDefinition: string;
  };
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
  return (
    <RequireAdmin permission="finance:read">
      <FinanceBody />
    </RequireAdmin>
  );
}

function FinanceBody() {
  const { admin } = useAdminAuth();
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!admin) return;
    void (async () => {
      try {
        setSummary(await apiRequest<FinanceSummary>("/admin/finance/summary"));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load finance summary");
      }
    })();
  }, [admin]);

  const report = summary?.report;

  return (
    <div>
      <p className="hb-page-eyebrow">FINANCIAL REPORTS</p>
      <h1 className="hb-page-title">Stakes, payouts, GGR</h1>
      <p className="hb-page-lead">
        {summary?.ggrDefinition ??
          "DEMO GGR = sum(DEMO bet stakeMinor) − sum(DEMO cash-out payoutMinor). Real-money GGR is not activated."}
      </p>
      {error ? <p className="hb-error">{error}</p> : null}

      <div className="hb-stat-grid">
        <div className="hb-card">
          <p className="hb-stat-label">Payments</p>
          <p className="hb-stat-value">DISABLED</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">DEMO stakes</p>
          <p className="hb-stat-value">{report?.demoStakeMinor ?? 0}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">DEMO payouts</p>
          <p className="hb-stat-value">{report?.demoPayoutMinor ?? 0}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">DEMO GGR</p>
          <p className="hb-stat-value">{report?.demoGgrMinor ?? 0}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Real GGR</p>
          <p className="hb-stat-value">null / not activated</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">DEMO bets / cash-outs</p>
          <p className="hb-stat-value">
            {report?.demoBetCount ?? 0} / {report?.demoCashOutCount ?? 0}
          </p>
        </div>
      </div>

      <h2 style={{ fontSize: "1.15rem", marginBottom: "0.65rem" }}>DEMO wallet totals</h2>
      <div style={{ overflowX: "auto", marginBottom: "1.5rem" }}>
        <table>
          <thead>
            <tr>
              <th>Currency</th>
              <th>Wallets</th>
              <th>Available (minor)</th>
              <th>Held (minor)</th>
            </tr>
          </thead>
          <tbody>
            {(summary?.demoTotals ?? []).map((row) => (
              <tr key={row.currency}>
                <td>{row.currency}</td>
                <td>{row.walletCount}</td>
                <td>{row.availableMinor}</td>
                <td>{row.heldMinor}</td>
              </tr>
            ))}
            {summary && summary.demoTotals.length === 0 ? (
              <tr>
                <td colSpan={4} className="hb-empty">
                  No DEMO wallets yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <h2 style={{ fontSize: "1.15rem", marginBottom: "0.65rem" }}>Recent DEMO ledger</h2>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Amount</th>
              <th>Balance after</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody>
            {(summary?.recentDemoLedger ?? []).map((row) => (
              <tr key={row.id}>
                <td>{row.type}</td>
                <td>
                  {row.amountMinor} {row.currency}
                </td>
                <td>{row.balanceAfterMinor}</td>
                <td>{new Date(row.createdAt).toLocaleString()}</td>
              </tr>
            ))}
            {summary && summary.recentDemoLedger.length === 0 ? (
              <tr>
                <td colSpan={4} className="hb-empty">
                  No DEMO ledger entries yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
