"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageShell, Panel, GhostButton } from "../../components/shell/PageShell";
import { clearSession, getStoredUser, type StoredUser } from "../../lib/session";

export default function AccountPage() {
  const [user, setUser] = useState<StoredUser | null>(null);

  useEffect(() => {
    setUser(getStoredUser());
  }, []);

  return (
    <PageShell title="My Account" subtitle="Profile and session controls for the player platform.">
      <Panel>
        {user ? (
          <>
            <p style={{ margin: "0 0 0.35rem" }}>
              <strong>{user.displayName || "Player"}</strong>
            </p>
            <p style={{ margin: "0 0 0.75rem", color: "var(--hb-muted)", fontSize: "0.9rem" }}>{user.email}</p>
            <p style={{ margin: "0 0 0.75rem", fontSize: "0.85rem", color: "var(--hb-accent)" }}>
              {user.isDemoAccount ? "Demo account flag on" : "Account"}
            </p>
            <GhostButton
              type="button"
              onClick={() => {
                clearSession();
                setUser(null);
              }}
            >
              Sign out (local session)
            </GhostButton>
          </>
        ) : (
          <>
            <p style={{ marginTop: 0, color: "var(--hb-muted)" }}>
              You are playing as a local guest demo. Sign in to attach an API session when the backend is available.
            </p>
            <div style={{ display: "grid", gap: "0.45rem" }}>
              <Link href="/login" style={{ fontWeight: 700 }}>
                Sign in
              </Link>
              <Link href="/register">Create account</Link>
              <Link href="/verify">Verify email / phone (UI)</Link>
              <Link href="/two-factor">Two-factor authentication (UI)</Link>
            </div>
          </>
        )}
      </Panel>
      <Panel>
        <div style={{ display: "grid", gap: "0.45rem", fontSize: "0.92rem" }}>
          <Link href="/notifications">Notifications</Link>
          <Link href="/settings">Settings</Link>
          <Link href="/wallet">Wallet</Link>
          <Link href="/my-bets">My Bets</Link>
          <Link href="/rounds">Round History</Link>
        </div>
      </Panel>
    </PageShell>
  );
}
