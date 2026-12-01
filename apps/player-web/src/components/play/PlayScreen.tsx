"use client";

import { useEffect, useState } from "react";
import { useVirtualGame } from "../../lib/virtual/game-store";
import type { VirtualGameSnapshot } from "../../lib/virtual/types";
import { ArenaMount } from "./ArenaMount";
import { BetPanel } from "./BetPanel";
import { HistoryStrip } from "./HistoryStrip";
import { PlayHeader } from "./PlayHeader";
import "../../app/play.css";

/**
 * Reference HTML rebuild of `/play`.
 * Virtual credits + local round timing only — backend / real money untouched.
 */
export function PlayScreen() {
  const tick = useVirtualGame((s) => s.tick);
  const getSnapshot = useVirtualGame((s) => s.getSnapshot);
  const setStake = useVirtualGame((s) => s.setStake);
  const nudgeStake = useVirtualGame((s) => s.nudgeStake);
  const setAuto = useVirtualGame((s) => s.setAuto);
  const placeOrCancel = useVirtualGame((s) => s.placeOrCancel);
  const cashOut = useVirtualGame((s) => s.cashOut);
  const resetDemo = useVirtualGame((s) => s.resetDemo);
  const toggleSound = useVirtualGame((s) => s.toggleSound);

  const [snap, setSnap] = useState<VirtualGameSnapshot>(() => ({
    balance: 100_000,
    phase: "bet",
    round: 1,
    multiplier: 1,
    crashAt: 2,
    stairProgress: 0,
    history: [],
    panels: [
      { stake: 1000, state: 0, target: null, autoEnabled: false, paid: 0 },
      { stake: 2000, state: 0, target: null, autoEnabled: false, paid: 0 },
    ],
    phaseElapsedSec: 0,
    countdownSec: 15,
    soundEnabled: false,
  }));

  useEffect(() => {
    let raf = 0;
    const loop = (now: number) => {
      tick(now);
      setSnap(getSnapshot(now));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [tick, getSnapshot]);

  return (
    <main className="hb-ref">
      <PlayHeader balance={snap.balance} />
      <HistoryStrip history={snap.history} />
      <ArenaMount
        phase={snap.phase}
        multiplier={snap.multiplier}
        crashAt={snap.crashAt}
        stairProgress={snap.stairProgress}
        phaseElapsedSec={snap.phaseElapsedSec}
        countdownSec={snap.countdownSec}
        round={snap.round}
        soundEnabled={snap.soundEnabled}
        onToggleSound={toggleSound}
      />
      <div className="hb-ref__bets" id="bets">
        <BetPanel
          index={0}
          panel={snap.panels[0]}
          phase={snap.phase}
          multiplier={snap.multiplier}
          onNudge={(d) => nudgeStake(0, d)}
          onStake={(n) => setStake(0, n)}
          onAuto={(en, t) => setAuto(0, en, t)}
          onAction={() =>
            snap.phase === "run" ? cashOut(0) : placeOrCancel(0)
          }
        />
        <BetPanel
          index={1}
          panel={snap.panels[1]}
          phase={snap.phase}
          multiplier={snap.multiplier}
          onNudge={(d) => nudgeStake(1, d)}
          onStake={(n) => setStake(1, n)}
          onAuto={(en, t) => setAuto(1, en, t)}
          onAction={() =>
            snap.phase === "run" ? cashOut(1) : placeOrCancel(1)
          }
        />
      </div>
      <footer className="hb-ref__footer">
        Local visual prototype. No real money, accounts or payments. Animation does
        not predict outcomes.{" "}
        <button type="button" className="hb-ref__reset" onClick={resetDemo}>
          Reset demo
        </button>
      </footer>
    </main>
  );
}
