"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { AuthShell, buttonStyle, fieldStyle, labelStyle } from "../../components/AuthShell";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setMsg("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setMsg("Passwords do not match.");
      return;
    }
    setMsg("Password reset API is not connected in this build. UI flow is ready for wiring.");
  }

  return (
    <AuthShell title="Reset password" subtitle="Choose a new password when a reset link is valid.">
      <form onSubmit={onSubmit} style={{ display: "grid", gap: "0.9rem" }}>
        <div>
          <label htmlFor="password" style={labelStyle}>
            New password
          </label>
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={fieldStyle}
          />
        </div>
        <div>
          <label htmlFor="confirm" style={labelStyle}>
            Confirm password
          </label>
          <input
            id="confirm"
            type="password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            style={fieldStyle}
          />
        </div>
        {msg ? <p style={{ color: "var(--hb-accent)", margin: 0, fontSize: "0.9rem" }}>{msg}</p> : null}
        <button type="submit" style={buttonStyle}>
          Update password
        </button>
      </form>
      <p style={{ margin: "1rem 0 0", fontSize: "0.9rem", textAlign: "center" }}>
        <Link href="/login">Back to sign in</Link>
      </p>
    </AuthShell>
  );
}
