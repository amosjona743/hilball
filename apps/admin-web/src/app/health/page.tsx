"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { RequireAdmin } from "../../components/RequireAdmin";
import { useAdminAuth } from "../../lib/auth";

type Health = {
  status: string;
  service: string;
  timestamp: string;
  details?: Record<string, unknown>;
  contracts?: {
    ledger: Record<string, unknown>;
    roundTiming: Record<string, unknown>;
    settlement: Record<string, unknown>;
    adminOutcomeMutation: { allowed: false; reason: string };
  };
};

export default function AdminHealthPage() {
  return (
    <RequireAdmin permission="health:read">
      <HealthBody />
    </RequireAdmin>
  );
}

function HealthBody() {
  const { admin } = useAdminAuth();
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!admin) return;
    void (async () => {
      try {
        setHealth(await apiRequest<Health>("/admin/health"));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load health");
      }
    })();
  }, [admin]);

  return (
    <div>
      <p className="hb-page-eyebrow">SYSTEM HEALTH</p>
      <h1 className="hb-page-title">Service health & contracts</h1>
      <p className="hb-page-lead">
        Live API/database probe plus WS-ready round timing and settlement contract metadata. Real
        money stays disabled.
      </p>
      {error ? <p className="hb-error">{error}</p> : null}

      <div className="hb-stat-grid">
        <div className="hb-card">
          <p className="hb-stat-label">API status</p>
          <p className="hb-stat-value">{health?.status ?? "—"}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Database</p>
          <p className="hb-stat-value">{String(health?.details?.database ?? "—")}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Real money</p>
          <p className="hb-stat-value">DISABLED</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Payments</p>
          <p className="hb-stat-value">DISABLED</p>
        </div>
      </div>

      {health?.contracts ? (
        <div className="hb-card" style={{ whiteSpace: "pre-wrap", fontSize: "0.85rem" }}>
          <p style={{ marginTop: 0, color: "var(--hb-accent)" }}>Contracts</p>
          <p style={{ color: "var(--hb-muted)" }}>{health.contracts.adminOutcomeMutation.reason}</p>
          <pre style={{ margin: 0, overflow: "auto" }}>
            {JSON.stringify(
              {
                ledger: health.contracts.ledger,
                roundTiming: health.contracts.roundTiming,
                settlement: health.contracts.settlement,
              },
              null,
              2,
            )}
          </pre>
        </div>
      ) : null}
    </div>
  );
}
