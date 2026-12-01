"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { RequireAdmin } from "../../components/RequireAdmin";
import { useAdminAuth } from "../../lib/auth";

type UserRow = {
  id: string;
  email: string;
  displayName: string | null;
  isDemoAccount: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  kycStatus: string;
  openBetCount: number;
  walletCount: number;
  createdAt: string;
};

export default function AdminUsersPage() {
  return (
    <RequireAdmin permission="users:read">
      <UsersBody />
    </RequireAdmin>
  );
}

function UsersBody() {
  const { admin } = useAdminAuth();
  const [rows, setRows] = useState<UserRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!admin) return;
    void (async () => {
      try {
        setRows(await apiRequest<UserRow[]>("/admin/users?limit=100"));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load users");
      }
    })();
  }, [admin]);

  return (
    <div>
      <p className="hb-page-eyebrow">USERS</p>
      <h1 className="hb-page-title">Player accounts</h1>
      <p className="hb-page-lead">
        Directory of registered players from the database. Password hashes and session secrets are
        never exposed here.
      </p>
      {error ? <p className="hb-error">{error}</p> : null}
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Email</th>
              <th>Demo</th>
              <th>Verified</th>
              <th>KYC</th>
              <th>Wallets</th>
              <th>Open bets</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <div>{row.email}</div>
                  <div style={{ color: "var(--hb-muted)", fontSize: "0.8rem" }}>
                    {row.displayName ?? row.id}
                  </div>
                </td>
                <td>{row.isDemoAccount ? "yes" : "no"}</td>
                <td>
                  email {row.emailVerified ? "✓" : "—"} / phone {row.phoneVerified ? "✓" : "—"}
                </td>
                <td>{row.kycStatus}</td>
                <td>{row.walletCount}</td>
                <td>{row.openBetCount}</td>
                <td>{new Date(row.createdAt).toLocaleString()}</td>
              </tr>
            ))}
            {rows.length === 0 && !error ? (
              <tr>
                <td colSpan={7} className="hb-empty">
                  No users yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
