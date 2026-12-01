"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { apiRequest } from "../lib/api";
import { useAdminAuth } from "../lib/auth";

type Overview = {
  realMoneyEnabled: false;
  paymentsEnabled: false;
  userCount: number;
  demoWalletCount: number;
  realWalletCount: number;
  openBetCount: number;
  roundCount: number;
  openSupportTicketCount: number;
  pendingKycCount: number;
  roundsPaused: boolean;
};

export default function AdminHomePage() {
  const { admin, loading, login, hasPermission } = useAdminAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [overview, setOverview] = useState<Overview | null>(null);

  useEffect(() => {
    if (!admin) return;
    if (
      !hasPermission("health:read") &&
      !hasPermission("users:read") &&
      !hasPermission("rounds:read") &&
      !hasPermission("finance:read")
    ) {
      return;
    }
    void (async () => {
      try {
        setOverview(await apiRequest<Overview>("/admin/overview"));
      } catch {
        setOverview(null);
      }
    })();
  }, [admin, hasPermission]);

  if (loading) return null;

  if (!admin) {
    async function onSubmit(event: FormEvent) {
      event.preventDefault();
      setSubmitting(true);
      setError(null);
      try {
        await login(email, password);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Login failed");
      } finally {
        setSubmitting(false);
      }
    }

    return (
      <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "2rem" }}>
        <form
          onSubmit={onSubmit}
          style={{
            width: "100%",
            maxWidth: 400,
            border: "1px solid var(--hb-border)",
            background: "var(--hb-panel)",
            borderRadius: 12,
            padding: "1.5rem",
          }}
        >
          <p style={{ letterSpacing: "0.22em", color: "var(--hb-accent)", margin: "0 0 0.5rem" }}>
            HILBALL
          </p>
          <h1 style={{ margin: "0 0 0.5rem", fontSize: "1.6rem", fontWeight: 600 }}>Admin sign in</h1>
          <p style={{ margin: "0 0 1.25rem", color: "var(--hb-muted)", fontSize: "0.92rem" }}>
            Separate admin identities with RBAC. Real-money deposits, withdrawals, and wagering stay
            disabled.
          </p>
          <label style={labelStyle}>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="hb-input"
            />
          </label>
          <label style={labelStyle}>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="hb-input"
            />
          </label>
          {error ? <p className="hb-error">{error}</p> : null}
          <button type="submit" disabled={submitting} className="hb-button-solid" style={{ width: "100%" }}>
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <div>
      <p className="hb-page-eyebrow">OVERVIEW</p>
      <h1 className="hb-page-title">
        Welcome{admin.displayName ? `, ${admin.displayName}` : ""}
      </h1>
      <p className="hb-page-lead">
        Role <strong>{admin.role}</strong>. Stats below come from the database when available; empty
        or zero when there is no data — never fabricated. Payments and real wagering remain off.
      </p>

      <div className="hb-stat-grid">
        <div className="hb-card">
          <p className="hb-stat-label">Players</p>
          <p className="hb-stat-value">{overview?.userCount ?? 0}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">DEMO wallets</p>
          <p className="hb-stat-value">{overview?.demoWalletCount ?? 0}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Open DEMO bets</p>
          <p className="hb-stat-value">{overview?.openBetCount ?? 0}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Rounds</p>
          <p className="hb-stat-value">{overview?.roundCount ?? 0}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Open tickets</p>
          <p className="hb-stat-value">{overview?.openSupportTicketCount ?? 0}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Pending KYC</p>
          <p className="hb-stat-value">{overview?.pendingKycCount ?? 0}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Rounds engine</p>
          <p className="hb-stat-value">{overview?.roundsPaused ? "PAUSED" : "RUNNING"}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Payments</p>
          <p className="hb-stat-value">DISABLED</p>
        </div>
      </div>

      <div style={{ display: "grid", gap: "0.65rem", maxWidth: 560 }}>
        {hasPermission("users:read") ? (
          <Link href="/users" className="hb-card" style={{ textDecoration: "none" }}>
            Users — account directory
          </Link>
        ) : null}
        {hasPermission("records:read") ? (
          <Link href="/records" className="hb-card" style={{ textDecoration: "none" }}>
            Records — wallets, ledger, bets, deposits/withdrawals
          </Link>
        ) : null}
        {hasPermission("finance:read") ? (
          <Link href="/finance" className="hb-card" style={{ textDecoration: "none" }}>
            Financial reports — DEMO stakes, payouts, GGR
          </Link>
        ) : null}
        {hasPermission("settings:read") ? (
          <Link href="/settings" className="hb-card" style={{ textDecoration: "none" }}>
            Settings — authorized operational controls only
          </Link>
        ) : null}
      </div>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: "grid",
  gap: "0.35rem",
  marginBottom: "0.85rem",
  fontSize: "0.9rem",
};
