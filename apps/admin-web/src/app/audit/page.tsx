"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { RequireAdmin } from "../../components/RequireAdmin";
import { useAdminAuth } from "../../lib/auth";

type AuditRow = {
  id: string;
  action: string;
  userId: string | null;
  entityType: string | null;
  entityId: string | null;
  payload: unknown;
  createdAt: string;
};

export default function AdminAuditPage() {
  return (
    <RequireAdmin permission="audit:read">
      <AuditBody />
    </RequireAdmin>
  );
}

function AuditBody() {
  const { admin } = useAdminAuth();
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!admin) return;
    void (async () => {
      try {
        setRows(await apiRequest<AuditRow[]>("/admin/audit?limit=100"));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load audit log");
      }
    })();
  }, [admin]);

  return (
    <div>
      <p className="hb-page-eyebrow">SECURITY / AUDIT</p>
      <h1 className="hb-page-title">Audit logs</h1>
      <p className="hb-page-lead">
        Append-only operational events. Admins can read history here; they cannot rewrite or delete
        entries through the console.
      </p>
      {error ? <p className="hb-error">{error}</p> : null}
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Action</th>
              <th>Entity</th>
              <th>Payload</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.action}</td>
                <td>
                  {row.entityType ?? "—"}
                  {row.entityId ? ` / ${row.entityId}` : ""}
                </td>
                <td style={{ maxWidth: 360, wordBreak: "break-word", fontSize: "0.85rem" }}>
                  {row.payload ? JSON.stringify(row.payload) : "—"}
                </td>
                <td>{new Date(row.createdAt).toLocaleString()}</td>
              </tr>
            ))}
            {rows.length === 0 && !error ? (
              <tr>
                <td colSpan={4} className="hb-empty">
                  No audit events yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
