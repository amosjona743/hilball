"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { AuthShell, buttonStyle, fieldStyle, labelStyle } from "../../components/AuthShell";
import { apiPost } from "../../lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"request" | "confirm">("request");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onRequest(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(null);
    setLoading(true);
    try {
      await apiPost("/auth/password-reset/request", { email });
      setOk("If that email exists, a reset token was issued (see API console stub).");
      setMode("confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  async function onConfirm(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(null);
    setLoading(true);
    try {
      await apiPost("/auth/password-reset/confirm", { token, password });
      setOk("Password updated. You can sign in with the new password.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Reset password"
      subtitle={mode === "request" ? "Request a reset token for your demo account." : "Enter the token from the email stub."}
    >
      {mode === "request" ? (
        <form onSubmit={onRequest} style={{ display: "grid", gap: "0.9rem" }}>
          <div>
            <label htmlFor="email" style={labelStyle}>
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={fieldStyle}
            />
          </div>
          {error ? <p style={{ color: "var(--hb-danger)", margin: 0, fontSize: "0.9rem" }}>{error}</p> : null}
          {ok ? <p style={{ color: "var(--hb-gold)", margin: 0, fontSize: "0.9rem" }}>{ok}</p> : null}
          <button type="submit" disabled={loading} style={buttonStyle}>
            {loading ? "Sending…" : "Send reset link"}
          </button>
        </form>
      ) : (
        <form onSubmit={onConfirm} style={{ display: "grid", gap: "0.9rem" }}>
          <div>
            <label htmlFor="token" style={labelStyle}>
              Reset token
            </label>
            <input
              id="token"
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              style={fieldStyle}
            />
          </div>
          <div>
            <label htmlFor="password" style={labelStyle}>
              New password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={fieldStyle}
            />
          </div>
          {error ? <p style={{ color: "var(--hb-danger)", margin: 0, fontSize: "0.9rem" }}>{error}</p> : null}
          {ok ? <p style={{ color: "var(--hb-gold)", margin: 0, fontSize: "0.9rem" }}>{ok}</p> : null}
          <button type="submit" disabled={loading} style={buttonStyle}>
            {loading ? "Updating…" : "Update password"}
          </button>
        </form>
      )}
      <p style={{ margin: "1rem 0 0", fontSize: "0.9rem", textAlign: "center" }}>
        <Link href="/login">Back to sign in</Link>
      </p>
    </AuthShell>
  );
}
