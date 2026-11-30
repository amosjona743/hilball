"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { AuthShell, buttonStyle, fieldStyle, labelStyle } from "../../components/AuthShell";
import { apiPost, type AuthResponse } from "../../lib/api";
import { saveSession } from "../../lib/session";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(null);
    setLoading(true);
    try {
      const result = await apiPost<AuthResponse>("/auth/login", { email, password });
      saveSession({
        accessToken: result.tokens.accessToken,
        refreshToken: result.tokens.refreshToken,
        user: {
          id: result.user.id,
          email: result.user.email,
          displayName: result.user.displayName,
          isDemoAccount: result.user.isDemoAccount,
        },
      });
      if (typeof window !== "undefined") {
        window.location.assign("/play");
        return;
      }
      setOk(`Signed in as ${result.user.email}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Sign in" subtitle="Continue your demo play session.">
      <form onSubmit={onSubmit} style={{ display: "grid", gap: "0.9rem" }}>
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
        <div>
          <label htmlFor="password" style={labelStyle}>
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={fieldStyle}
          />
        </div>
        {error ? <p style={{ color: "var(--hb-danger)", margin: 0, fontSize: "0.9rem" }}>{error}</p> : null}
        {ok ? <p style={{ color: "var(--hb-gold)", margin: 0, fontSize: "0.9rem" }}>{ok}</p> : null}
        <button type="submit" disabled={loading} style={buttonStyle}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p style={{ margin: "1rem 0 0", fontSize: "0.9rem", textAlign: "center" }}>
        <Link href="/forgot-password">Forgot password?</Link>
        {" · "}
        <Link href="/register">Create account</Link>
      </p>
    </AuthShell>
  );
}
