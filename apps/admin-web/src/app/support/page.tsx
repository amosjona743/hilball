"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { RequireAdmin } from "../../components/RequireAdmin";
import { useAdminAuth } from "../../lib/auth";

type Ticket = {
  id: string;
  userEmail: string;
  subject: string;
  category: string;
  status: string;
  assignedAdminId: string | null;
  updatedAt: string;
  messages: Array<{ id: string; body: string; authorAdminId: string | null; createdAt: string }>;
};

export default function AdminSupportPage() {
  return (
    <RequireAdmin permission="support:read">
      <SupportBody />
    </RequireAdmin>
  );
}

function SupportBody() {
  const { admin, hasPermission } = useAdminAuth();
  const [rows, setRows] = useState<Ticket[]>([]);
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const list = await apiRequest<Ticket[]>("/admin/support/tickets?limit=50");
    setRows(list);
    if (selected) {
      const next = list.find((t) => t.id === selected.id) ?? null;
      setSelected(next);
    }
  }

  useEffect(() => {
    if (!admin) return;
    void (async () => {
      try {
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load tickets");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [admin]);

  async function updateTicket(status: string) {
    if (!selected || !hasPermission("support:write")) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await apiRequest<Ticket>(`/admin/support/tickets/${selected.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          replyBody: reply.trim() || undefined,
          assignedAdminId: admin?.id,
        }),
      });
      setSelected(updated);
      setReply("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="hb-page-eyebrow">SUPPORT</p>
      <h1 className="hb-page-title">Support tickets</h1>
      <p className="hb-page-lead">
        Ticket replies never mutate balances, round outcomes, or payment state. Empty queue is shown
        honestly when there are no tickets.
      </p>
      {error ? <p className="hb-error">{error}</p> : null}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(240px, 1fr) minmax(280px, 1.2fr)",
          gap: "1rem",
        }}
      >
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Subject</th>
                <th>Status</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  style={{
                    cursor: "pointer",
                    background: selected?.id === row.id ? "rgba(245,196,81,0.08)" : undefined,
                  }}
                  onClick={() => setSelected(row)}
                >
                  <td>
                    <div>{row.subject}</div>
                    <div style={{ color: "var(--hb-muted)", fontSize: "0.8rem" }}>
                      {row.userEmail} · {row.category}
                    </div>
                  </td>
                  <td>{row.status}</td>
                  <td>{new Date(row.updatedAt).toLocaleString()}</td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="hb-empty">
                    No support tickets yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="hb-card">
          {!selected ? (
            <p className="hb-empty">Select a ticket to view messages.</p>
          ) : (
            <>
              <h2 style={{ marginTop: 0, fontSize: "1.1rem" }}>{selected.subject}</h2>
              <p style={{ color: "var(--hb-muted)", marginTop: 0 }}>
                {selected.status} · {selected.userEmail}
              </p>
              <div style={{ display: "grid", gap: "0.65rem", marginBottom: "1rem" }}>
                {selected.messages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      background: "var(--hb-input)",
                      borderRadius: 8,
                      padding: "0.65rem 0.75rem",
                    }}
                  >
                    <div style={{ color: "var(--hb-muted)", fontSize: "0.75rem", marginBottom: 4 }}>
                      {m.authorAdminId ? "Admin" : "Player"} ·{" "}
                      {new Date(m.createdAt).toLocaleString()}
                    </div>
                    <div>{m.body}</div>
                  </div>
                ))}
              </div>
              {hasPermission("support:write") ? (
                <div style={{ display: "grid", gap: "0.65rem" }}>
                  <textarea
                    className="hb-input"
                    rows={3}
                    placeholder="Optional reply"
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                  />
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="hb-button"
                      disabled={busy}
                      onClick={() => void updateTicket("IN_PROGRESS")}
                    >
                      Mark in progress
                    </button>
                    <button
                      type="button"
                      className="hb-button"
                      disabled={busy}
                      onClick={() => void updateTicket("RESOLVED")}
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      className="hb-button"
                      disabled={busy}
                      onClick={() => void updateTicket("CLOSED")}
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
