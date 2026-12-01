"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { RequireAdmin } from "../../components/RequireAdmin";
import { useAdminAuth } from "../../lib/auth";

type RoundRow = {
  id: string;
  status: string;
  crashMultiplierBp: number | null;
  createdAt: string;
};

type PauseState = {
  paused: boolean;
  updatedAt: string | null;
  reason: string | null;
};

export default function AdminRoundsPage() {
  return (
    <RequireAdmin permission="rounds:read">
      <RoundsBody />
    </RequireAdmin>
  );
}

function RoundsBody() {
  const { hasPermission } = useAdminAuth();
  const [rounds, setRounds] = useState<RoundRow[]>([]);
  const [pause, setPause] = useState<PauseState | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const [list, pauseState] = await Promise.all([
          apiRequest<RoundRow[]>("/admin/rounds?limit=30"),
          apiRequest<PauseState>("/admin/rounds/pause"),
        ]);
        setRounds(list);
        setPause(pauseState);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load rounds");
      }
    })();
  }, []);

  async function togglePause() {
    if (!pause || !hasPermission("rounds:pause")) return;
    setBusy(true);
    setError(null);
    try {
      const next = await apiRequest<PauseState>("/admin/rounds/pause", {
        method: "POST",
        body: JSON.stringify({
          paused: !pause.paused,
          reason: reason || undefined,
        }),
      });
      setPause(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pause update failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="hb-page-eyebrow">ROUNDS</p>
      <h1 className="hb-page-title">Round records & pause</h1>
      <p className="hb-page-lead">
        Pause stops the engine from opening new rounds. In-flight rounds still finish. Admins cannot
        pick winners or rewrite active round results.
      </p>

      <section className="hb-card" style={{ marginBottom: "1.25rem" }}>
        <p style={{ margin: "0 0 0.5rem" }}>
          Status:{" "}
          <strong style={{ color: pause?.paused ? "var(--hb-lose)" : "var(--hb-accent)" }}>
            {pause?.paused ? "PAUSED" : "RUNNING"}
          </strong>
        </p>
        {pause?.reason ? (
          <p style={{ margin: "0 0 0.75rem", color: "var(--hb-muted)" }}>Reason: {pause.reason}</p>
        ) : null}
        {hasPermission("rounds:pause") ? (
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional reason"
              className="hb-input"
              style={{ flex: 1, minWidth: 180 }}
            />
            <button type="button" disabled={busy} onClick={() => void togglePause()} className="hb-button">
              {pause?.paused ? "Resume rounds" : "Pause rounds"}
            </button>
          </div>
        ) : (
          <p className="hb-empty">Your role cannot pause rounds.</p>
        )}
      </section>

      {error ? <p className="hb-error">{error}</p> : null}

      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Round</th>
              <th>Status</th>
              <th>Crash</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {rounds.map((round) => (
              <tr key={round.id}>
                <td>{round.id}</td>
                <td>{round.status}</td>
                <td>
                  {round.crashMultiplierBp != null
                    ? `${(round.crashMultiplierBp / 100).toFixed(2)}x`
                    : "—"}
                </td>
                <td>{new Date(round.createdAt).toLocaleString()}</td>
              </tr>
            ))}
            {rounds.length === 0 && !error ? (
              <tr>
                <td colSpan={4} className="hb-empty">
                  No rounds yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
