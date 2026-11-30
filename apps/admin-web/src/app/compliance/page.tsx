"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "../../lib/api";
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
  const { admin, loading, hasPermission } = useAdminAuth();
  const router = useRouter();
  const [rows, setRows] = useState<RgRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !admin) router.replace("/");
  }, [admin, loading, router]);

  useEffect(() => {
    if (!admin || !hasPermission("compliance:read")) return;
    void (async () => {
      try {
        setRows(await apiRequest<RgRow[]>("/admin/compliance/rg?limit=50"));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load compliance snapshot");
      }
    })();
  }, [admin, hasPermission]);

  if (loading || !admin) return null;
  if (!hasPermission("compliance:read")) {
    return <p>Your role cannot read compliance data.</p>;
  }

  return (
    <div>
      <p style={{ letterSpacing: "0.18em", color: "#D4AF37", margin: "0 0 0.4rem" }}>COMPLIANCE</p>
      <h1 style={{ margin: "0 0 0.75rem", fontSize: "1.75rem", fontWeight: 500 }}>
        Responsible gaming
      </h1>
      <p style={{ opacity: 0.75, marginBottom: "1.25rem", maxWidth: 640 }}>
        Read-only snapshot of player limits, cool-offs, and self-exclusions. Players manage their own
        settings in player-web.
      </p>
      {error ? <p style={{ color: "#C45C5C" }}>{error}</p> : null}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid rgba(212,175,55,0.28)" }}>
              <th style={th}>Player</th>
              <th style={th}>Status</th>
              <th style={th}>Blocked</th>
              <th style={th}>Daily loss lim.</th>
              <th style={th}>Updated</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.userId} style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <td style={td}>
                  <div>{row.email}</div>
                  <div style={{ opacity: 0.55, fontSize: "0.8rem" }}>
                    {row.isDemoAccount ? "DEMO" : "REAL(gated)"}
                  </div>
                </td>
                <td style={td}>{row.selfExclusionStatus}</td>
                <td style={td}>{row.playBlocked ? "yes" : "no"}</td>
                <td style={td}>{row.dailyLossLimitMinor ?? "—"}</td>
                <td style={td}>{new Date(row.updatedAt).toLocaleString()}</td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td style={td} colSpan={5}>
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

const th: React.CSSProperties = { padding: "0.55rem 0.4rem", fontWeight: 600 };
const td: React.CSSProperties = { padding: "0.55rem 0.4rem", verticalAlign: "top" };
