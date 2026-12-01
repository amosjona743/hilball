"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { RequireAdmin } from "../../components/RequireAdmin";
import { useAdminAuth } from "../../lib/auth";

type KycRow = {
  id: string;
  email: string;
  isDemoAccount: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  kycStatus: string;
  kycNotes: string | null;
  kycUpdatedAt: string | null;
};

const STATUSES = [
  "NOT_STARTED",
  "PENDING_REVIEW",
  "VERIFIED",
  "REJECTED",
  "NOT_REQUIRED_DEMO",
] as const;

export default function AdminKycPage() {
  return (
    <RequireAdmin permission="kyc:read">
      <KycBody />
    </RequireAdmin>
  );
}

function KycBody() {
  const { admin, hasPermission } = useAdminAuth();
  const [rows, setRows] = useState<KycRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    setRows(await apiRequest<KycRow[]>("/admin/kyc?limit=100"));
  }

  useEffect(() => {
    if (!admin) return;
    void (async () => {
      try {
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load KYC");
      }
    })();
  }, [admin]);

  async function updateStatus(userId: string, status: string) {
    if (!hasPermission("kyc:write")) return;
    setBusyId(userId);
    setError(null);
    try {
      await apiRequest(`/admin/kyc/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          notes: "Admin status note — does not activate real-money play.",
        }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "KYC update failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <p className="hb-page-eyebrow">KYC / VERIFICATION</p>
      <h1 className="hb-page-title">Identity verification status</h1>
      <p className="hb-page-lead">
        Vendor IDV is not activated. Status notes are operational only and never enable real-money
        deposits, withdrawals, or wagering. Email/phone verification flags come from the account
        record.
      </p>
      {error ? <p className="hb-error">{error}</p> : null}
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Player</th>
              <th>Email / phone</th>
              <th>KYC status</th>
              <th>Notes</th>
              <th>Updated</th>
              {hasPermission("kyc:write") ? <th>Action</th> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <div>{row.email}</div>
                  <div style={{ color: "var(--hb-muted)", fontSize: "0.8rem" }}>
                    {row.isDemoAccount ? "DEMO" : "REAL(gated)"}
                  </div>
                </td>
                <td>
                  {row.emailVerified ? "email ✓" : "email —"} /{" "}
                  {row.phoneVerified ? "phone ✓" : "phone —"}
                </td>
                <td>{row.kycStatus}</td>
                <td>{row.kycNotes ?? "—"}</td>
                <td>{row.kycUpdatedAt ? new Date(row.kycUpdatedAt).toLocaleString() : "—"}</td>
                {hasPermission("kyc:write") ? (
                  <td>
                    <select
                      className="hb-input"
                      disabled={busyId === row.id}
                      value={row.kycStatus}
                      onChange={(e) => void updateStatus(row.id, e.target.value)}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                ) : null}
              </tr>
            ))}
            {rows.length === 0 && !error ? (
              <tr>
                <td colSpan={6} className="hb-empty">
                  No KYC rows yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
