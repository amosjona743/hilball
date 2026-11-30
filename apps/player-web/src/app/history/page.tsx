"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { AuthShell } from "../../components/AuthShell";
import { API_URL } from "../../lib/api";

type BetRow = {
  id: string;
  roundId: string;
  panelIndex: number;
  stakeMinor: number;
  status: string;
  cashOutMultiplierBp: number | null;
  payoutMinor: number | null;
  roundCrashMultiplierBp: number | null;
  createdAt: string;
};

type LedgerRow = {
  id: string;
  type: string;
  amountMinor: number;
  balanceAfterMinor: number;
  currency: string;
  createdAt: string;
};

const TOKEN_KEY = "hilball_player_access";

export default function HistoryPage() {
  const [token, setToken] = useState<string>("");
  const [bets, setBets] = useState<BetRow[]>([]);
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(TOKEN_KEY);
    if (stored) setToken(stored);
  }, []);

  async function loadHistory(accessToken: string) {
    setError(null);
    try {
      const headers = { Authorization: `Bearer ${accessToken}` };
      const [betsRes, ledgerRes] = await Promise.all([
        fetch(`${API_URL}/history/bets?limit=30`, { headers, credentials: "include" }),
        fetch(`${API_URL}/history/ledger?limit=30`, { headers, credentials: "include" }),
      ]);
      if (!betsRes.ok || !ledgerRes.ok) {
        throw new Error("Could not load history — sign in and paste a valid access token.");
      }
      setBets((await betsRes.json()) as BetRow[]);
      setLedger((await ledgerRes.json()) as LedgerRow[]);
      window.localStorage.setItem(TOKEN_KEY, accessToken);
      setLoaded(true);
    } catch (err) {
      setLoaded(false);
      setError(err instanceof Error ? err.message : "Failed to load history");
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await loadHistory(token.trim());
  }

  useEffect(() => {
    if (token) void loadHistory(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthShell
      title="Play history"
      subtitle="Your DEMO bets and ledger entries. Real-money stays disabled."
    >
      <form onSubmit={onSubmit} style={{ display: "grid", gap: "0.75rem", marginBottom: "1.25rem" }}>
        <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.9rem" }}>
          Access token
          <input
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste Bearer access token from login"
            style={inputStyle}
          />
        </label>
        <button type="submit" style={buttonStyle}>
          Load history
        </button>
      </form>

      <p style={{ fontSize: "0.85rem", opacity: 0.7, marginTop: 0 }}>
        <Link href="/login">Sign in</Link> · <Link href="/responsible-gaming">Responsible gaming</Link>
      </p>

      {error ? <p style={{ color: "#C45C5C" }}>{error}</p> : null}

      {loaded ? (
        <>
          <h2 style={{ fontSize: "1.05rem", marginBottom: "0.5rem" }}>Bets</h2>
          <ul style={listStyle}>
            {bets.length === 0 ? <li style={{ opacity: 0.7 }}>No bets yet.</li> : null}
            {bets.map((bet) => (
              <li key={bet.id} style={itemStyle}>
                <div>
                  Panel {bet.panelIndex + 1} · {bet.status} · stake {bet.stakeMinor}
                </div>
                <div style={{ opacity: 0.7, fontSize: "0.85rem" }}>
                  crash{" "}
                  {bet.roundCrashMultiplierBp != null
                    ? `${(bet.roundCrashMultiplierBp / 100).toFixed(2)}x`
                    : "—"}
                  {bet.payoutMinor != null ? ` · payout ${bet.payoutMinor}` : ""}
                  {" · "}
                  {new Date(bet.createdAt).toLocaleString()}
                </div>
              </li>
            ))}
          </ul>

          <h2 style={{ fontSize: "1.05rem", margin: "1.25rem 0 0.5rem" }}>Ledger</h2>
          <ul style={listStyle}>
            {ledger.length === 0 ? <li style={{ opacity: 0.7 }}>No ledger entries yet.</li> : null}
            {ledger.map((row) => (
              <li key={row.id} style={itemStyle}>
                <div>
                  {row.type} · {row.amountMinor} {row.currency}
                </div>
                <div style={{ opacity: 0.7, fontSize: "0.85rem" }}>
                  balance {row.balanceAfterMinor} · {new Date(row.createdAt).toLocaleString()}
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </AuthShell>
  );
}

const inputStyle: React.CSSProperties = {
  background: "var(--hb-bg)",
  border: "1px solid var(--hb-border)",
  borderRadius: 8,
  padding: "0.7rem 0.8rem",
  color: "var(--hb-text, #F5F5F5)",
};

const buttonStyle: React.CSSProperties = {
  border: "1px solid var(--hb-gold)",
  background: "linear-gradient(180deg, #e0c15a 0%, var(--hb-gold) 100%)",
  color: "#120e05",
  borderRadius: 8,
  padding: "0.75rem 1rem",
  fontWeight: 700,
  cursor: "pointer",
};

const listStyle: React.CSSProperties = {
  listStyle: "none",
  margin: 0,
  padding: 0,
  display: "grid",
  gap: "0.55rem",
};

const itemStyle: React.CSSProperties = {
  border: "1px solid var(--hb-border)",
  borderRadius: 8,
  padding: "0.7rem 0.8rem",
  background: "rgba(8,11,16,0.45)",
};
