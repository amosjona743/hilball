"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { PageShell, Panel, PrimaryButton, GhostButton, Field, inputStyle } from "../../components/shell/PageShell";
import { API_URL } from "../../lib/api";
import { getAccessToken } from "../../lib/session";

type RgSettings = {
  dailyStakeLimitMinor: number | null;
  weeklyStakeLimitMinor: number | null;
  monthlyLossLimitMinor: number | null;
  sessionLimitMinutes: number | null;
  coolOffUntil: string | null;
  selfExcludedUntil: string | null;
  selfExclusionStatus: string;
  playBlocked: boolean;
  updatedAt: string;
};

export default function ResponsibleGamingPage() {
  const [settings, setSettings] = useState<RgSettings | null>(null);
  const [daily, setDaily] = useState("");
  const [sessionMinutes, setSessionMinutes] = useState("");
  const [coolOffHours, setCoolOffHours] = useState("24");
  const [excludeDays, setExcludeDays] = useState("30");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const token = getAccessToken();
    if (token) void load(token);
  }, []);

  async function load(accessToken: string) {
    setError(null);
    try {
      const res = await fetch(`${API_URL}/responsible-gaming`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        credentials: "include",
      });
      if (!res.ok) throw new Error("Could not load RG settings — sign in if the API is available.");
      const data = (await res.json()) as RgSettings;
      setSettings(data);
      setDaily(data.dailyStakeLimitMinor != null ? String(data.dailyStakeLimitMinor / 100) : "");
      setSessionMinutes(data.sessionLimitMinutes != null ? String(data.sessionLimitMinutes) : "");
    } catch (err) {
      setSettings(null);
      setError(err instanceof Error ? err.message : "Failed to load");
    }
  }

  async function patch(body: Record<string, unknown>) {
    const token = getAccessToken();
    if (!token) {
      setError("Sign in required to save RG limits to the API.");
      return;
    }
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`${API_URL}/responsible-gaming`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Update failed");
      setSettings((await res.json()) as RgSettings);
      setMessage("Saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  }

  function onSaveLimits(e: FormEvent) {
    e.preventDefault();
    void patch({
      dailyStakeLimitMinor: daily.trim() ? Math.round(Number(daily) * 100) : null,
      sessionLimitMinutes: sessionMinutes.trim() ? Number(sessionMinutes) : null,
    });
  }

  return (
    <PageShell
      title="Responsible Gaming"
      subtitle="Tools to keep play healthy. Demo credits are still not real money."
    >
      <Panel>
        <p style={{ marginTop: 0, color: "var(--hb-muted)", fontSize: "0.9rem", lineHeight: 1.5 }}>
          If play stops being fun, take a break. Real-money wagering is disabled on this platform build. Local FREE DEMO
          credits have no cash value.
        </p>
        <p style={{ marginBottom: 0, fontSize: "0.9rem" }}>
          <Link href="/support">Contact support</Link> · <Link href="/legal">Legal drafts</Link>
        </p>
      </Panel>

      <Panel>
        <h2 style={{ marginTop: 0, fontSize: "1rem" }}>API limits (when signed in)</h2>
        {error ? <p style={{ color: "var(--hb-lose)", fontSize: "0.88rem" }}>{error}</p> : null}
        {message ? <p style={{ color: "var(--hb-accent)", fontSize: "0.88rem" }}>{message}</p> : null}
        {settings ? (
          <p style={{ color: "var(--hb-muted)", fontSize: "0.85rem" }}>
            Status: {settings.selfExclusionStatus}
            {settings.playBlocked ? " · play blocked" : ""}
            {settings.coolOffUntil ? ` · cool-off until ${new Date(settings.coolOffUntil).toLocaleString()}` : ""}
          </p>
        ) : (
          <p style={{ color: "var(--hb-muted)", fontSize: "0.85rem" }}>
            No API settings loaded. You can still use the forms below once signed in.
          </p>
        )}
        <form onSubmit={onSaveLimits}>
          <Field label="Daily stake limit (major units)">
            <input style={inputStyle} value={daily} onChange={(e) => setDaily(e.target.value)} />
          </Field>
          <Field label="Session limit (minutes)">
            <input style={inputStyle} value={sessionMinutes} onChange={(e) => setSessionMinutes(e.target.value)} />
          </Field>
          <PrimaryButton type="submit">Save limits</PrimaryButton>
        </form>
      </Panel>

      <Panel>
        <Field label="Cool-off hours">
          <input style={inputStyle} value={coolOffHours} onChange={(e) => setCoolOffHours(e.target.value)} />
        </Field>
        <GhostButton
          type="button"
          onClick={() => void patch({ coolOffHours: Number(coolOffHours) || 24 })}
          style={{ marginBottom: "0.75rem" }}
        >
          Start cool-off
        </GhostButton>
        <Field label="Self-exclusion days">
          <input style={inputStyle} value={excludeDays} onChange={(e) => setExcludeDays(e.target.value)} />
        </Field>
        <GhostButton
          type="button"
          onClick={() => void patch({ selfExclusionDays: Number(excludeDays) || 30 })}
        >
          Start self-exclusion
        </GhostButton>
      </Panel>
    </PageShell>
  );
}
