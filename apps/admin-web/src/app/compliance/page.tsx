"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { RequireAdmin } from "../../components/RequireAdmin";
import { useAdminAuth } from "../../lib/auth";

type RgRow = {
  userId: string;
  email: string;
  isDemoAccount: boolean;
  selfExclusionStatus: string;
  coolOffUntil: string | null;
  selfExcludedUntil: string | null;
  playBlocked: boolean;
  dailyLossLimitMinor: number | null;
  weeklyLossLimitMinor: number | null;
  monthlyLossLimitMinor: number | null;
  updatedAt: string;
};

export default function AdminCompliancePage() {
  return (
    <RequireAdmin permission="compliance:read">
      <ComplianceBody />
    </RequireAdmin>
  );
}

function ComplianceBody() {
  const { admin } = useAdminAuth();
  const [rows, setRows] = useState<RgRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!admin) return;
    void (async () => {
      try {
        setRows(await apiRequest<RgRow[]>("/admin/compliance/rg?limit=50"));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load compliance snapshot");
      }
    })();
  }, [admin]);

  return (
    <div>
      <p className="hb-page-eyebrow">RESPONSIBLE GAMING</p>
      <h1 className="hb-page-title">Limits & self-exclusion</h1>
      <p className="hb-page-lead">
        Read-only snapshot of player limits, cool-offs, and self-exclusions from the database.
        Players manage their own settings in player-web.
      </p>
      {error ? <p className="hb-error">{error}</p> : null}
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Player</th>
              <th>Status</th>
              <th>Blocked</th>
              <th>Daily loss lim.</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.userId}>
                <td>
                  <div>{row.email}</div>
                  <div style={{ color: "var(--hb-muted)", fontSize: "0.8rem" }}>
                    {row.isDemoAccount ? "DEMO" : "REAL(gated)"}
                  </div>
                </td>
                <td>{row.selfExclusionStatus}</td>
                <td>{row.playBlocked ? "yes" : "no"}</td>
                <td>{row.dailyLossLimitMinor ?? "—"}</td>
                <td>{new Date(row.updatedAt).toLocaleString()}</td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="hb-empty">
                  No RG settings rows yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
