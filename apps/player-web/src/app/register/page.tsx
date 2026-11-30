"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { AuthShell, buttonStyle, fieldStyle, labelStyle } from "../../components/AuthShell";
import { apiPost, type AuthResponse } from "../../lib/api";
import { saveSession } from "../../lib/session";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(null);
    setLoading(true);
    try {
      const result = await apiPost<AuthResponse>("/auth/register", {
        email,
        password,
        displayName: displayName || undefined,
        jurisdiction: jurisdiction || undefined,
        dateOfBirth: dateOfBirth || undefined,
        isDemoAccount: true,
      });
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
      setOk(`Welcome, ${result.user.displayName ?? result.user.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Create account" subtitle="Demo wallets only — isolated from real money.">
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
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={fieldStyle}
          />
        </div>
        <div>
          <label htmlFor="displayName" style={labelStyle}>
            Display name (optional)
          </label>
          <input
            id="displayName"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            style={fieldStyle}
          />
        </div>
        <div>
          <label htmlFor="jurisdiction" style={labelStyle}>
            Jurisdiction (optional, e.g. UG)
          </label>
          <input
            id="jurisdiction"
            type="text"
            value={jurisdiction}
            onChange={(e) => setJurisdiction(e.target.value)}
            style={fieldStyle}
          />
        </div>
        <div>
          <label htmlFor="dateOfBirth" style={labelStyle}>
            Date of birth (optional)
          </label>
          <input
            id="dateOfBirth"
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            style={fieldStyle}
          />
        </div>
        {error ? <p style={{ color: "var(--hb-danger)", margin: 0, fontSize: "0.9rem" }}>{error}</p> : null}
        {ok ? <p style={{ color: "var(--hb-gold)", margin: 0, fontSize: "0.9rem" }}>{ok}</p> : null}
        <button type="submit" disabled={loading} style={buttonStyle}>
          {loading ? "Creating…" : "Register"}
        </button>
      </form>
      <p style={{ margin: "1rem 0 0", fontSize: "0.9rem", textAlign: "center" }}>
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </AuthShell>
  );
}
