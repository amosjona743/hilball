"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { RequireAdmin } from "../../components/RequireAdmin";
import { useAdminAuth } from "../../lib/auth";

type Settings = {
  realMoneyEnabled: false;
  paymentsEnabled: false;
  demoPlayEnabled: true;
  roundsPaused: {
    paused: boolean;
    updatedAt: string | null;
    reason: string | null;
  };
  authorizedKeys: string[];
  forbidden: {
    pickWinners: boolean;
    alterActiveRoundResults: boolean;
    silentBalanceMutation: boolean;
  };
  note: string;
};

export default function AdminSettingsPage() {
  return (
    <RequireAdmin permission="settings:read">
      <SettingsBody />
    </RequireAdmin>
  );
}

function SettingsBody() {
  const { admin, hasPermission } = useAdminAuth();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setSettings(await apiRequest<Settings>("/admin/settings"));
  }

  useEffect(() => {
    if (!admin) return;
    void (async () => {
      try {
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load settings");
      }
    })();
  }, [admin]);

  async function togglePause() {
    if (!settings || !hasPermission("settings:write")) return;
    setBusy(true);
    setError(null);
    try {
      setSettings(
        await apiRequest<Settings>("/admin/settings", {
          method: "PATCH",
          body: JSON.stringify({
            roundsPaused: {
              paused: !settings.roundsPaused.paused,
              reason: reason || undefined,
            },
          }),
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Settings update failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="hb-page-eyebrow">SETTINGS</p>
      <h1 className="hb-page-title">Authorized operational settings</h1>
      <p className="hb-page-lead">
        {settings?.note ??
          "Only authorized operational settings are editable. Crash outcomes and balances cannot be silently changed from admin."}
      </p>
      {error ? <p className="hb-error">{error}</p> : null}

      <div className="hb-stat-grid">
        <div className="hb-card">
          <p className="hb-stat-label">Real money</p>
          <p className="hb-stat-value">DISABLED</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Payments</p>
          <p className="hb-stat-value">DISABLED</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Demo play</p>
          <p className="hb-stat-value">{settings?.demoPlayEnabled ? "ON" : "—"}</p>
        </div>
        <div className="hb-card">
          <p className="hb-stat-label">Pick winners</p>
          <p className="hb-stat-value">FORBIDDEN</p>
        </div>
      </div>

      <section className="hb-card" style={{ marginBottom: "1rem" }}>
        <p style={{ margin: "0 0 0.5rem" }}>
          Rounds pause:{" "}
          <strong style={{ color: settings?.roundsPaused.paused ? "var(--hb-lose)" : "var(--hb-accent)" }}>
            {settings?.roundsPaused.paused ? "PAUSED" : "RUNNING"}
          </strong>
        </p>
        {settings?.roundsPaused.reason ? (
          <p style={{ color: "var(--hb-muted)" }}>Reason: {settings.roundsPaused.reason}</p>
        ) : null}
        {hasPermission("settings:write") ? (
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
            <input
              className="hb-input"
              style={{ maxWidth: 280 }}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional reason"
            />
            <button type="button" className="hb-button" disabled={busy} onClick={() => void togglePause()}>
              {settings?.roundsPaused.paused ? "Resume rounds" : "Pause new rounds"}
            </button>
          </div>
        ) : (
          <p className="hb-empty">Your role cannot write settings.</p>
        )}
      </section>

      <div className="hb-card">
        <p style={{ marginTop: 0, color: "var(--hb-accent)" }}>Authorized keys</p>
        <ul>
          {(settings?.authorizedKeys ?? []).map((key) => (
            <li key={key}>{key}</li>
          ))}
        </ul>
        <p style={{ color: "var(--hb-muted)" }}>
          Forbidden: pick winners / alter active round results / silent balance mutation.
        </p>
      </div>
    </div>
  );
}
