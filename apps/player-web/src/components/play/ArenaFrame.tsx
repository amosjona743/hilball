"use client";

import { forwardRef } from "react";
import { Expand, Info, Scale, Volume2, VolumeX } from "lucide-react";
import { formatMultiplier } from "../../lib/format";
import { statusForPhase, type DemoPhase } from "../../lib/demo/types";

export const ArenaFrame = forwardRef<
  HTMLIFrameElement,
  {
    phase: DemoPhase;
    multiplier: number;
    round: number;
    elapsed: number;
    soundMuted: boolean;
    onToggleSound: () => void;
    onOpenInfo: () => void;
    onOpenFairness: () => void;
  }
>(function ArenaFrame(
  { phase, multiplier, round, elapsed, soundMuted, onToggleSound, onOpenInfo, onOpenFairness },
  ref,
) {
  const showCountdown = phase === "bet" || phase === "count";
  const countdown = Math.max(0, Math.ceil((phase === "bet" ? 15 : 3) - elapsed));
  const status = statusForPhase(phase, elapsed);

  function toggleFullscreen() {
    const el = document.documentElement;
    if (!document.fullscreenElement) {
      void el.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  }

  return (
    <div className="hb-arena-wrap">
      <iframe
        ref={ref}
        className="hb-arena-frame"
        src="/hilball-reference.html?embed=1"
        title="HILBALL arena (approved Canvas)"
        allow="autoplay; fullscreen"
      />
      <div className="hb-arena-hud" aria-live="polite">
        <div className="hb-arena-hud__top">
          <div>
            <div className="hb-arena-hud__status">{status}</div>
            <div className="hb-arena-hud__round">Round #{round}</div>
          </div>
        </div>
        <div className="hb-arena-hud__tools">
          <button
            type="button"
            className="hb-icon-btn"
            aria-label={soundMuted ? "Unmute" : "Mute"}
            onClick={onToggleSound}
          >
            {soundMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
          <button type="button" className="hb-icon-btn" aria-label="Fullscreen" onClick={toggleFullscreen}>
            <Expand size={14} />
          </button>
          <button type="button" className="hb-icon-btn" aria-label="How to play" onClick={onOpenInfo}>
            <Info size={14} />
          </button>
          <button type="button" className="hb-icon-btn" aria-label="Fairness" onClick={onOpenFairness}>
            <Scale size={14} />
          </button>
        </div>
        {showCountdown ? (
          <div className="hb-arena-hud__countdown">{countdown}s</div>
        ) : (
          <div className="hb-arena-hud__mult" data-phase={phase}>
            {formatMultiplier(multiplier)}
          </div>
        )}
      </div>
    </div>
  );
});
