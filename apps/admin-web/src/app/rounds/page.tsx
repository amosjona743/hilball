"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "../../lib/api";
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
  const { admin, loading, hasPermission } = useAdminAuth();
  const router = useRouter();
  const [rounds, setRounds] = useState<RoundRow[]>([]);
  const [pause, setPause] = useState<PauseState | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !admin) router.replace("/");
  }, [admin, loading, router]);

  useEffect(() => {
    if (!admin || !hasPermission("rounds:read")) return;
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
  }, [admin, hasPermission]);

  if (loading || !admin) return null;
  if (!hasPermission("rounds:read")) {
    return <p>Your role cannot read rounds.</p>;
  }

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
      <p style={{ letterSpacing: "0.18em", color: "#D4AF37", margin: "0 0 0.4rem" }}>ROUNDS</p>
      <h1 style={{ margin: "0 0 0.75rem", fontSize: "1.75rem", fontWeight: 500 }}>Round control</h1>
      <p style={{ opacity: 0.75, marginBottom: "1.25rem" }}>
        Pause stops the engine from opening new rounds. In-flight rounds still finish. Outcomes stay
        server-authoritative.
      </p>

      <section
        style={{
          border: "1px solid rgba(212,175,55,0.28)",
          borderRadius: 12,
          padding: "1rem",
          marginBottom: "1.25rem",
          background: "#10151E",
        }}
      >
        <p style={{ margin: "0 0 0.5rem" }}>
          Status:{" "}
          <strong style={{ color: pause?.paused ? "#C45C5C" : "#D4AF37" }}>
            {pause?.paused ? "PAUSED" : "RUNNING"}
          </strong>
        </p>
        {pause?.reason ? <p style={{ margin: "0 0 0.75rem", opacity: 0.7 }}>Reason: {pause.reason}</p> : null}
        {hasPermission("rounds:pause") ? (
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional reason"
              style={{
                flex: 1,
                minWidth: 180,
                background: "#080B10",
                border: "1px solid rgba(212,175,55,0.28)",
                borderRadius: 8,
                padding: "0.55rem 0.7rem",
                color: "#F5F5F5",
              }}
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => void togglePause()}
              style={{
                border: "1px solid #D4AF37",
                background: "transparent",
                color: "#D4AF37",
                borderRadius: 8,
                padding: "0.55rem 0.9rem",
                cursor: "pointer",
              }}
            >
              {pause?.paused ? "Resume rounds" : "Pause rounds"}
            </button>
          </div>
        ) : (
          <p style={{ opacity: 0.65, margin: 0 }}>Your role cannot pause rounds.</p>
        )}
      </section>

      {error ? <p style={{ color: "#C45C5C" }}>{error}</p> : null}

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.92rem" }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid rgba(212,175,55,0.28)" }}>
              <th style={th}>Round</th>
              <th style={th}>Status</th>
              <th style={th}>Crash</th>
              <th style={th}>Created</th>
            </tr>
          </thead>
          <tbody>
            {rounds.map((round) => (
              <tr key={round.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <td style={td}>{round.id}</td>
                <td style={td}>{round.status}</td>
                <td style={td}>
                  {round.crashMultiplierBp != null
                    ? `${(round.crashMultiplierBp / 100).toFixed(2)}x`
                    : "—"}
                </td>
                <td style={td}>{new Date(round.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const th: React.CSSProperties = { padding: "0.55rem 0.4rem", fontWeight: 600 };
const td: React.CSSProperties = { padding: "0.55rem 0.4rem", verticalAlign: "top" };
