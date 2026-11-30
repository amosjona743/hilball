"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { AuthShell } from "../../components/AuthShell";
import { API_URL } from "../../lib/api";

type RgSettings = {
  dailyLossLimitMinor: number | null;
  weeklyLossLimitMinor: number | null;
  monthlyLossLimitMinor: number | null;
  sessionLimitMinutes: number | null;
  coolOffUntil: string | null;
  selfExcludedUntil: string | null;
  selfExclusionStatus: string;
  playBlocked: boolean;
  updatedAt: string;
};

const TOKEN_KEY = "hilball_player_access";

export default function ResponsibleGamingPage() {
  const [token, setToken] = useState("");
  const [settings, setSettings] = useState<RgSettings | null>(null);
  const [daily, setDaily] = useState("");
  const [sessionMinutes, setSessionMinutes] = useState("");
  const [coolOffHours, setCoolOffHours] = useState("24");
  const [excludeDays, setExcludeDays] = useState("30");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem(TOKEN_KEY);
    if (stored) {
      setToken(stored);
      void load(stored);
    }
  }, []);

  async function load(accessToken: string) {
    setError(null);
    const res = await fetch(`${API_URL}/responsible-gaming`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      credentials: "include",
    });
    if (!res.ok) {
      throw new Error("Could not load responsible-gaming settings");
    }
    const data = (await res.json()) as RgSettings;
    setSettings(data);
    setDaily(data.dailyLossLimitMinor?.toString() ?? "");
    setSessionMinutes(data.sessionLimitMinutes?.toString() ?? "");
    window.localStorage.setItem(TOKEN_KEY, accessToken);
  }

  async function onLoad(event: FormEvent) {
    event.preventDefault();
    try {
      await load(token.trim());
      setMessage("Settings loaded");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Load failed");
    }
  }

  async function saveLimits(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`${API_URL}/responsible-gaming/limits`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          dailyLossLimitMinor: daily === "" ? null : Number(daily),
          sessionLimitMinutes: sessionMinutes === "" ? null : Number(sessionMinutes),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update limits");
      }
      setSettings(data as RgSettings);
      setMessage("Limits updated");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  }

  async function applyExclusion(action: "cool_off" | "self_exclude") {
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`${API_URL}/responsible-gaming/self-exclusion`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          action,
          durationValue: action === "cool_off" ? Number(coolOffHours) : Number(excludeDays),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to apply exclusion");
      }
      setSettings(data as RgSettings);
      setMessage(action === "cool_off" ? "Cool-off started" : "Self-exclusion started");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Exclusion failed");
    }
  }

  return (
    <AuthShell
      title="Responsible gaming"
      subtitle="Set voluntary limits or take a break. Active cool-off / self-exclusion cannot be cleared early."
    >
      <form onSubmit={onLoad} style={{ display: "grid", gap: "0.75rem", marginBottom: "1rem" }}>
        <label style={labelStyle}>
          Access token
          <input
            value={token}
            onChange={(e) => setToken(e.target.value)}
            style={inputStyle}
            placeholder="Paste Bearer access token from login"
          />
        </label>
        <button type="submit" style={buttonStyle}>
          Load settings
        </button>
      </form>

      <p style={{ fontSize: "0.85rem", opacity: 0.7 }}>
        <Link href="/history">History</Link> · <Link href="/login">Sign in</Link>
      </p>

      {settings ? (
        <p style={{ fontSize: "0.9rem" }}>
          Status: <strong>{settings.selfExclusionStatus}</strong>
          {settings.playBlocked ? " · play blocked" : " · play allowed"}
        </p>
      ) : null}

      <form onSubmit={saveLimits} style={{ display: "grid", gap: "0.75rem", marginTop: "1rem" }}>
        <label style={labelStyle}>
          Daily loss limit (minor units)
          <input value={daily} onChange={(e) => setDaily(e.target.value)} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          Session limit (minutes)
          <input
            value={sessionMinutes}
            onChange={(e) => setSessionMinutes(e.target.value)}
            style={inputStyle}
          />
        </label>
        <button type="submit" style={buttonStyle}>
          Save limits
        </button>
      </form>

      <div style={{ display: "grid", gap: "0.75rem", marginTop: "1.25rem" }}>
        <label style={labelStyle}>
          Cool-off hours (1–72)
          <input
            value={coolOffHours}
            onChange={(e) => setCoolOffHours(e.target.value)}
            style={inputStyle}
          />
        </label>
        <button type="button" style={ghostButton} onClick={() => void applyExclusion("cool_off")}>
          Start cool-off
        </button>
        <label style={labelStyle}>
          Self-exclusion days (1–3650)
          <input
            value={excludeDays}
            onChange={(e) => setExcludeDays(e.target.value)}
            style={inputStyle}
          />
        </label>
        <button
          type="button"
          style={ghostButton}
          onClick={() => void applyExclusion("self_exclude")}
        >
          Start self-exclusion
        </button>
      </div>

      {message ? <p style={{ color: "#D4AF37" }}>{message}</p> : null}
      {error ? <p style={{ color: "#C45C5C" }}>{error}</p> : null}
    </AuthShell>
  );
}

const labelStyle: React.CSSProperties = {
  display: "grid",
  gap: "0.35rem",
  fontSize: "0.9rem",
};

const inputStyle: React.CSSProperties = {
  background: "var(--hb-bg)",
  border: "1px solid var(--hb-border)",
  borderRadius: 8,
  padding: "0.7rem 0.8rem",
  color: "var(--hb-text, #F5F5F5)",
};

const buttonStyle: React.CSSProperties = {
  border: "1px solid var(--hb-gold)",
  background: "linear-gradient(180deg, #e0c15a 0%, var(--hb-gold) 100%)",
  color: "#120e05",
  borderRadius: 8,
  padding: "0.75rem 1rem",
  fontWeight: 700,
  cursor: "pointer",
};

const ghostButton: React.CSSProperties = {
  border: "1px solid var(--hb-border)",
  background: "transparent",
  color: "var(--hb-gold)",
  borderRadius: 8,
  padding: "0.7rem 1rem",
  fontWeight: 700,
  cursor: "pointer",
};
