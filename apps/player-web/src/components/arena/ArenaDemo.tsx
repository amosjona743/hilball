"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import dynamic from "next/dynamic";
import {
  assertVisualOnlyContract,
  cosmeticMultiplierAtElapsedMs,
  type ArenaFrame,
  type ArenaVisualInput,
  type ArenaVisualPhase,
} from "@hilball/game-renderer";
import { tokens } from "@hilball/ui";

const ArenaCanvas = dynamic(
  () => import("@hilball/game-renderer/react").then((m) => m.ArenaCanvas),
  { ssr: false, loading: () => <ArenaFallback /> },
);

/** Simulated server crash options for the visual demo (never used as money authority). */
const DEMO_SERVER_CRASH_OPTIONS_BP = [150, 200, 275, 350, 500] as const;

function ArenaFallback() {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        minHeight: 320,
        display: "grid",
        placeItems: "center",
        background: tokens.color.bg,
        color: tokens.color.muted,
        fontFamily: "var(--hb-font-body)",
      }}
    >
      Loading arena…
    </div>
  );
}

function formatMultiplier(bp: number): string {
  return `${(bp / 100).toFixed(2)}x`;
}

type LiveState = {
  phase: ArenaVisualPhase;
  serverCrashBp: number;
  runningStartedAt: number | null;
  crashStartedAt: number | null;
};

export function ArenaDemo() {
  const live = useRef<LiveState>({
    phase: "idle",
    serverCrashBp: DEMO_SERVER_CRASH_OPTIONS_BP[2],
    runningStartedAt: null,
    crashStartedAt: null,
  });

  const [phase, setPhase] = useState<ArenaVisualPhase>("idle");
  const [serverCrashBp, setServerCrashBp] = useState<number>(DEMO_SERVER_CRASH_OPTIONS_BP[2]);
  const [hudMultiplierBp, setHudMultiplierBp] = useState(100);
  const [qualityLabel, setQualityLabel] = useState("medium");
  const [crashDrivenByServer, setCrashDrivenByServer] = useState(false);
  const [runEpoch, setRunEpoch] = useState(0);

  // Keep ref in sync with controlled crash selector / phase for the canvas poller.
  useEffect(() => {
    live.current.serverCrashBp = serverCrashBp;
  }, [serverCrashBp]);

  useEffect(() => {
    live.current.phase = phase;
  }, [phase]);

  const getInput = useCallback((): ArenaVisualInput => {
    const s = live.current;
    const now = performance.now();

    if (s.phase === "running" && s.runningStartedAt != null) {
      const elapsed = Math.max(0, now - s.runningStartedAt);
      let multiplierBp = cosmeticMultiplierAtElapsedMs(elapsed);
      if (multiplierBp >= s.serverCrashBp) {
        multiplierBp = s.serverCrashBp;
        if (s.crashStartedAt == null) {
          s.crashStartedAt = now;
          s.phase = "crashed";
          // Schedule React state sync outside the rAF poll path.
          queueMicrotask(() => setPhase("crashed"));
        }
        return {
          phase: "crashed",
          multiplierBp,
          crashMultiplierBp: s.serverCrashBp,
          elapsedMs: elapsed,
          crashElapsedSec: 0,
          bounceEnabled: true,
        };
      }
      return {
        phase: "running",
        multiplierBp,
        crashMultiplierBp: null,
        elapsedMs: elapsed,
        bounceEnabled: true,
      };
    }

    if ((s.phase === "crashed" || s.phase === "results") && s.crashStartedAt != null) {
      return {
        phase: s.phase,
        multiplierBp: s.serverCrashBp,
        crashMultiplierBp: s.serverCrashBp,
        elapsedMs: s.runningStartedAt != null ? Math.max(0, s.crashStartedAt - s.runningStartedAt) : 0,
        crashElapsedSec: Math.max(0, (now - s.crashStartedAt) / 1000),
        bounceEnabled: true,
      };
    }

    return {
      phase: s.phase,
      multiplierBp: 100,
      crashMultiplierBp: null,
      elapsedMs: 0,
      bounceEnabled: true,
    };
  }, []);

  const onFrame = useCallback((frame: ArenaFrame, quality: { tier: string }) => {
    setHudMultiplierBp(frame.displayMultiplierBp);
    setQualityLabel(quality.tier);
    setCrashDrivenByServer(frame.crashDrivenByServer);
    assertVisualOnlyContract(frame, {
      phase: live.current.phase,
      multiplierBp: frame.displayMultiplierBp,
      crashMultiplierBp:
        live.current.phase === "crashed" || live.current.phase === "results"
          ? live.current.serverCrashBp
          : null,
      elapsedMs: 0,
    });
  }, []);

  const startRun = () => {
    const now = performance.now();
    live.current = {
      phase: "running",
      serverCrashBp,
      runningStartedAt: now,
      crashStartedAt: null,
    };
    setHudMultiplierBp(100);
    setCrashDrivenByServer(false);
    setPhase("running");
    setRunEpoch((n) => n + 1);
  };

  const reset = () => {
    live.current = {
      phase: "idle",
      serverCrashBp,
      runningStartedAt: null,
      crashStartedAt: null,
    };
    setHudMultiplierBp(100);
    setCrashDrivenByServer(false);
    setPhase("idle");
    setRunEpoch((n) => n + 1);
  };

  const overlay = (
    <div
      style={{
        pointerEvents: "none",
        padding: "1rem 1.1rem",
        display: "flex",
        justifyContent: "space-between",
        gap: "1rem",
        alignItems: "flex-start",
      }}
    >
      <div>
        <div
          style={{
            fontFamily: "var(--hb-font-display)",
            letterSpacing: "0.22em",
            color: tokens.color.gold,
            fontWeight: 700,
            fontSize: "0.85rem",
          }}
        >
          {tokens.brand.name}
        </div>
        <div style={{ color: tokens.color.muted, fontSize: "0.8rem", marginTop: 4 }}>
          Visual arena · not a wager
        </div>
      </div>
      <div style={{ textAlign: "right" }}>
        <div
          style={{
            fontFamily: "var(--hb-font-display)",
            fontSize: "clamp(1.6rem, 4vw, 2.4rem)",
            color: phase === "crashed" ? tokens.color.danger : tokens.color.goldSoft,
            fontWeight: 700,
            letterSpacing: "0.04em",
          }}
        >
          {formatMultiplier(hudMultiplierBp)}
        </div>
        <div style={{ color: tokens.color.muted, fontSize: "0.75rem" }}>
          {phase === "crashed"
            ? `Crashed at ${formatMultiplier(serverCrashBp)} (server point)`
            : phase === "running"
              ? "Running · cosmetic curve"
              : "Waiting"}
        </div>
      </div>
    </div>
  );

  return (
    <section style={{ display: "grid", gap: "1rem" }}>
      <div
        style={{
          border: `1px solid ${tokens.color.border}`,
          borderRadius: 12,
          overflow: "hidden",
          height: "min(62vh, 560px)",
          minHeight: 320,
          background: tokens.color.bg,
          boxShadow: "inset 0 0 0 1px rgba(212,175,55,0.08)",
        }}
      >
        <ArenaCanvas
          key={runEpoch}
          getInput={getInput}
          overlay={overlay}
          onFrame={onFrame}
          soundEnabled
        />
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.75rem",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", color: tokens.color.muted }}>
          <span style={{ fontSize: "0.85rem" }}>Simulated server crash</span>
          <select
            value={serverCrashBp}
            disabled={phase === "running"}
            onChange={(e) => setServerCrashBp(Number(e.target.value))}
            style={{
              background: tokens.color.bgElevated,
              color: tokens.color.gold,
              border: `1px solid ${tokens.color.border}`,
              borderRadius: 8,
              padding: "0.45rem 0.65rem",
              fontFamily: "var(--hb-font-body)",
            }}
          >
            {DEMO_SERVER_CRASH_OPTIONS_BP.map((bp) => (
              <option key={bp} value={bp}>
                {formatMultiplier(bp)}
              </option>
            ))}
          </select>
        </label>

        <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={startRun}
            disabled={phase === "running"}
            style={primaryBtn}
          >
            Play visual round
          </button>
          <button type="button" onClick={reset} style={ghostBtn}>
            Reset
          </button>
        </div>
      </div>

      <aside
        style={{
          padding: "0.9rem 1rem",
          borderRadius: 10,
          border: `1px solid ${tokens.color.border}`,
          background: "rgba(16,21,30,0.72)",
          color: tokens.color.muted,
          fontSize: "0.88rem",
          lineHeight: 1.45,
        }}
      >
        <strong style={{ color: tokens.color.goldSoft }}>Visual-only contract:</strong> the crash
        point is an input from the (simulated) server. This canvas never samples outcomes, never
        settles bets, and never decides money. Real-money wagering stays disabled. Quality:{" "}
        <span style={{ color: tokens.color.text }}>{qualityLabel}</span>
        {" · "}
        crashDrivenByServer={String(crashDrivenByServer)}
      </aside>
    </section>
  );
}

const primaryBtn: CSSProperties = {
  padding: "0.7rem 1.1rem",
  borderRadius: 8,
  border: "1px solid var(--hb-gold)",
  background: "linear-gradient(180deg, #e0c15a 0%, var(--hb-gold) 100%)",
  color: "#120e05",
  fontFamily: "var(--hb-font-display)",
  fontWeight: 700,
  letterSpacing: "0.04em",
  cursor: "pointer",
};

const ghostBtn: CSSProperties = {
  padding: "0.7rem 1.1rem",
  borderRadius: 8,
  border: "1px solid var(--hb-border)",
  background: "transparent",
  color: tokens.color.gold,
  fontFamily: "var(--hb-font-display)",
  fontWeight: 700,
  letterSpacing: "0.04em",
  cursor: "pointer",
};
