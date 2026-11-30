"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useAdminAuth } from "../lib/auth";

export default function AdminHomePage() {
  const { admin, loading, login, hasPermission } = useAdminAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) return null;

  if (!admin) {
    async function onSubmit(event: FormEvent) {
      event.preventDefault();
      setSubmitting(true);
      setError(null);
      try {
        await login(email, password);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Login failed");
      } finally {
        setSubmitting(false);
      }
    }

    return (
      <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "2rem" }}>
        <form
          onSubmit={onSubmit}
          style={{
            width: "100%",
            maxWidth: 400,
            border: "1px solid rgba(212,175,55,0.28)",
            background: "#10151E",
            borderRadius: 12,
            padding: "1.5rem",
          }}
        >
          <p style={{ letterSpacing: "0.22em", color: "#D4AF37", margin: "0 0 0.5rem" }}>HILBALL</p>
          <h1 style={{ margin: "0 0 0.5rem", fontSize: "1.6rem", fontWeight: 500 }}>Admin sign in</h1>
          <p style={{ margin: "0 0 1.25rem", opacity: 0.7, fontSize: "0.92rem" }}>
            Separate admin identities with RBAC. Real-money and payments stay disabled.
          </p>
          <label style={labelStyle}>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={inputStyle}
            />
          </label>
          <label style={labelStyle}>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={inputStyle}
            />
          </label>
          {error ? <p style={{ color: "#C45C5C", margin: "0 0 0.75rem" }}>{error}</p> : null}
          <button type="submit" disabled={submitting} style={buttonStyle}>
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <div>
      <p style={{ letterSpacing: "0.18em", color: "#D4AF37", margin: "0 0 0.4rem" }}>OVERVIEW</p>
      <h1 style={{ margin: "0 0 0.5rem", fontSize: "1.85rem", fontWeight: 500 }}>
        Welcome{admin.displayName ? `, ${admin.displayName}` : ""}
      </h1>
      <p style={{ opacity: 0.75, maxWidth: 560, marginBottom: "1.5rem" }}>
        Role <strong>{admin.role}</strong>. This shell exposes rounds, DEMO finance read, and
        responsible-gaming snapshots. Payment rails and real-money remain off.
      </p>
      <div style={{ display: "grid", gap: "0.75rem", maxWidth: 520 }}>
        {hasPermission("rounds:read") ? (
          <Link href="/rounds" style={cardLink}>
            Rounds — inspect lifecycle and pause new rounds
          </Link>
        ) : null}
        {hasPermission("finance:read") ? (
          <Link href="/finance" style={cardLink}>
            Finance — DEMO ledger aggregates only
          </Link>
        ) : null}
        {hasPermission("compliance:read") ? (
          <Link href="/compliance" style={cardLink}>
            Compliance — RG / self-exclusion snapshot
          </Link>
        ) : null}
      </div>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: "grid",
  gap: "0.35rem",
  marginBottom: "0.85rem",
  fontSize: "0.9rem",
};

const inputStyle: React.CSSProperties = {
  background: "#080B10",
  border: "1px solid rgba(212,175,55,0.28)",
  borderRadius: 8,
  padding: "0.7rem 0.8rem",
  color: "#F5F5F5",
};

const buttonStyle: React.CSSProperties = {
  width: "100%",
  marginTop: "0.35rem",
  padding: "0.75rem 1rem",
  borderRadius: 8,
  border: "1px solid #D4AF37",
  background: "linear-gradient(180deg, #e0c15a 0%, #D4AF37 100%)",
  color: "#120e05",
  fontWeight: 700,
  cursor: "pointer",
};

const cardLink: React.CSSProperties = {
  display: "block",
  padding: "0.95rem 1rem",
  borderRadius: 10,
  border: "1px solid rgba(212,175,55,0.28)",
  background: "rgba(16,21,30,0.9)",
  textDecoration: "none",
};
