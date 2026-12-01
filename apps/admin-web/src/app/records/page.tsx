"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { RequireAdmin } from "../../components/RequireAdmin";
import { useAdminAuth } from "../../lib/auth";

type WalletRow = {
  id: string;
  userEmail: string;
  mode: string;
  currency: string;
  availableMinor: number;
  heldMinor: number;
};

type LedgerRow = {
  id: string;
  type: string;
  amountMinor: number;
  currency: string;
  walletMode: string;
  userEmail: string;
  activation: string;
  createdAt: string;
};

type BetRow = {
  id: string;
  roundId: string;
  userEmail: string;
  stakeMinor: number;
  status: string;
  walletMode: string;
  payoutMinor: number | null;
  createdAt: string;
};

type DepositView = {
  note: string;
  realDepositStatus: string;
  realWithdrawalStatus: string;
  realDepositCount: number;
  realWithdrawalCount: number;
  records: LedgerRow[];
};

export default function AdminRecordsPage() {
  return (
    <RequireAdmin permission="records:read">
      <RecordsBody />
    </RequireAdmin>
  );
}

function RecordsBody() {
  const { admin } = useAdminAuth();
  const [wallets, setWallets] = useState<WalletRow[]>([]);
  const [bets, setBets] = useState<BetRow[]>([]);
  const [deposits, setDeposits] = useState<DepositView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!admin) return;
    void (async () => {
      try {
        const [w, b, d] = await Promise.all([
          apiRequest<WalletRow[]>("/admin/records/wallets?limit=50"),
          apiRequest<BetRow[]>("/admin/records/bets?limit=50"),
          apiRequest<DepositView>("/admin/records/deposits-withdrawals?limit=50"),
        ]);
        setWallets(w);
        setBets(b);
        setDeposits(d);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load records");
      }
    })();
  }, [admin]);

  return (
    <div>
      <p className="hb-page-eyebrow">RECORDS</p>
      <h1 className="hb-page-title">Wallet / deposit / withdrawal / betting</h1>
      <p className="hb-page-lead">
        Operational records from the database. Real deposits and withdrawals show as unavailable /
        not activated — never as fake successful money transactions.
      </p>
      {error ? <p className="hb-error">{error}</p> : null}

      <div className="hb-stat-grid">
        <div className="hb-card">
          <p className="hb-stat-label">Real deposits</p>
          <p className="hb-stat-value">{deposits?.realDepositStatus ?? "unavailable"}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Real withdrawals</p>
          <p className="hb-stat-value">{deposits?.realWithdrawalStatus ?? "not_activated"}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Real deposit count</p>
          <p className="hb-stat-value">{deposits?.realDepositCount ?? 0}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Real withdrawal count</p>
          <p className="hb-stat-value">{deposits?.realWithdrawalCount ?? 0}</p>
        </div>
      </div>

      <h2 style={{ fontSize: "1.15rem" }}>Wallets</h2>
      <div style={{ overflowX: "auto", marginBottom: "1.5rem" }}>
        <table>
          <thead>
            <tr>
              <th>Player</th>
              <th>Mode</th>
              <th>Available</th>
              <th>Held</th>
            </tr>
          </thead>
          <tbody>
            {wallets.map((w) => (
              <tr key={w.id}>
                <td>{w.userEmail}</td>
                <td>{w.mode}</td>
                <td>
                  {w.availableMinor} {w.currency}
                </td>
                <td>{w.heldMinor}</td>
              </tr>
            ))}
            {wallets.length === 0 ? (
              <tr>
                <td colSpan={4} className="hb-empty">
                  No wallets yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <h2 style={{ fontSize: "1.15rem" }}>Deposit / withdrawal / DEMO top-up ledger</h2>
      <p className="hb-page-lead">{deposits?.note}</p>
      <div style={{ overflowX: "auto", marginBottom: "1.5rem" }}>
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Player</th>
              <th>Amount</th>
              <th>Activation</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody>
            {(deposits?.records ?? []).map((r) => (
              <tr key={r.id}>
                <td>{r.type}</td>
                <td>{r.userEmail}</td>
                <td>
                  {r.amountMinor} {r.currency} ({r.walletMode})
                </td>
                <td>{r.activation}</td>
                <td>{new Date(r.createdAt).toLocaleString()}</td>
              </tr>
            ))}
            {(deposits?.records.length ?? 0) === 0 ? (
              <tr>
                <td colSpan={5} className="hb-empty">
                  No deposit/withdrawal/top-up rows.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <h2 style={{ fontSize: "1.15rem" }}>Betting records</h2>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Bet</th>
              <th>Player</th>
              <th>Stake</th>
              <th>Status</th>
              <th>Payout</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody>
            {bets.map((b) => (
              <tr key={b.id}>
                <td>
                  <div>{b.id}</div>
                  <div style={{ color: "var(--hb-muted)", fontSize: "0.8rem" }}>round {b.roundId}</div>
                </td>
                <td>{b.userEmail}</td>
                <td>
                  {b.stakeMinor} ({b.walletMode})
                </td>
                <td>{b.status}</td>
                <td>{b.payoutMinor ?? "—"}</td>
                <td>{new Date(b.createdAt).toLocaleString()}</td>
              </tr>
            ))}
            {bets.length === 0 ? (
              <tr>
                <td colSpan={6} className="hb-empty">
                  No bets yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
