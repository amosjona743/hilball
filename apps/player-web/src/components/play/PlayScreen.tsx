"use client";

/**
 * Professional play shell around the approved Canvas reference.
 * Arena visuals: /hilball-reference.html?embed=1 (draw/physics untouched).
 * Demo wallet/bets/history are local and never mix with real-money paths.
 */
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import Link from "next/link";
import "../../app/play.css";
import { PlayHeader } from "./PlayHeader";
import { BottomNav } from "./BottomNav";
import { HistoryStrip } from "./HistoryStrip";
import { ActivityTabs } from "./ActivityTabs";
import { ArenaFrame } from "./ArenaFrame";
import { BetPanel } from "./BetPanel";
import {
  asPhase,
  emptyArenaState,
  isArenaState,
  normalizeBets,
  postToArena,
} from "../../lib/demo/bridge";
import {
  clearDemoLedger,
  getDemoBets,
  getDemoMode,
  isSecondPanelOpen,
  isSoundMuted,
  makeId,
  pushDemoRound,
  pushDemoTx,
  setDemoBalance,
  setDemoMode,
  setSecondPanelOpen,
  setSoundMuted,
  upsertDemoBet,
} from "../../lib/demo/storage";
import { sfxCashOut, sfxCrash, sfxPlace, sfxTick, sfxWin, unlockAudio } from "../../lib/demo/sound";
import type { DemoArenaState, DemoBetRecord, DemoMode } from "../../lib/demo/types";
import { createInitialPanel, panelReducer, type PanelUiState } from "../../lib/betting/panel-state";
import { getStoredUser } from "../../lib/session";

export function PlayScreen() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [arena, setArena] = useState<DemoArenaState>(emptyArenaState);
  const [mode, setMode] = useState<DemoMode>("DEMO");
  const [muted, setMuted] = useState(false);
  const [secondOpen, setSecondOpen] = useState(true);
  const [betHistory, setBetHistory] = useState<DemoBetRecord[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [fairOpen, setFairOpen] = useState(false);
  const [panel0, dispatch0] = useReducer(panelReducer, undefined, () => createInitialPanel(0));
  const [panel1, dispatch1] = useReducer(panelReducer, undefined, () => createInitialPanel(1));
  const prevPhase = useRef(arena.phase);
  const prevBetStates = useRef<[number, number]>([0, 0]);
  const lastTickSecond = useRef<number>(-1);
  const recordedRound = useRef<number | null>(null);

  useEffect(() => {
    setMode(getDemoMode());
    setMuted(isSoundMuted());
    setSecondOpen(isSecondPanelOpen());
    setBetHistory(getDemoBets());
  }, []);

  useEffect(() => {
    function onMessage(ev: MessageEvent) {
      if (ev.origin !== window.location.origin) return;
      if (!isArenaState(ev.data)) return;
      const next: DemoArenaState = {
        balance: Number(ev.data.balance) || 0,
        phase: asPhase(ev.data.phase),
        m: Number(ev.data.m) || 1,
        stop: Number(ev.data.stop) || 1,
        round: Number(ev.data.round) || 1,
        dist: Number(ev.data.dist) || 0,
        hist: Array.isArray(ev.data.hist) ? ev.data.hist.map(Number) : [],
        bets: normalizeBets(ev.data.bets),
        t: Number(ev.data.t) || 0,
      };
      setArena(next);
      setDemoBalance(next.balance);
      const b0 = next.bets[0] ?? { stake: 1000, state: 0 as const, target: null, paid: null };
      const b1 = next.bets[1] ?? { stake: 2000, state: 0 as const, target: null, paid: null };
      dispatch0({
        type: "SYNC_FROM_ARENA",
        state: b0.state,
        paid: b0.paid,
        stake: b0.stake || panel0.stakeMinor,
      });
      dispatch1({
        type: "SYNC_FROM_ARENA",
        state: b1.state,
        paid: b1.paid,
        stake: b1.stake || panel1.stakeMinor,
      });
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const phase = arena.phase;
    if (phase === "bet" || phase === "count") {
      const sec = Math.ceil((phase === "bet" ? 15 : 3) - arena.t);
      if (sec !== lastTickSecond.current && sec > 0 && sec <= (phase === "bet" ? 5 : 3)) {
        sfxTick();
        lastTickSecond.current = sec;
      }
    } else {
      lastTickSecond.current = -1;
    }

    if (prevPhase.current !== "end" && phase === "end") {
      sfxCrash();
      if (recordedRound.current !== arena.round) {
        recordedRound.current = arena.round;
        pushDemoRound({
          id: makeId("round"),
          round: arena.round,
          crashAt: arena.stop,
          at: new Date().toISOString(),
          mode: "DEMO",
        });
        arena.bets.forEach((b, i) => {
          if (b.state === 0) return;
          const panel = (i === 0 ? 0 : 1) as 0 | 1;
          if (b.state === 2) {
            const rec: DemoBetRecord = {
              id: makeId("bet"),
              at: new Date().toISOString(),
              round: arena.round,
              panel,
              stake: b.stake,
              result: "CASHED_OUT",
              multiplier: b.paid != null && b.stake ? b.paid / b.stake : null,
              payout: b.paid,
              mode: "DEMO",
            };
            setBetHistory(upsertDemoBet(rec));
            pushDemoTx({
              id: makeId("tx"),
              at: rec.at,
              type: "CASH_OUT",
              amount: b.paid ?? 0,
              balanceAfter: arena.balance,
              note: `Bet ${panel + 1} cash-out`,
              round: arena.round,
              panel,
            });
            sfxWin();
          } else if (b.state === 3) {
            const rec: DemoBetRecord = {
              id: makeId("bet"),
              at: new Date().toISOString(),
              round: arena.round,
              panel,
              stake: b.stake,
              result: "LOST",
              multiplier: arena.stop,
              payout: 0,
              mode: "DEMO",
            };
            setBetHistory(upsertDemoBet(rec));
            pushDemoTx({
              id: makeId("tx"),
              at: rec.at,
              type: "LOSS",
              amount: -b.stake,
              balanceAfter: arena.balance,
              note: `Bet ${panel + 1} lost`,
              round: arena.round,
              panel,
            });
          }
        });
      }
    }
    prevPhase.current = phase;
  }, [arena]);

  useEffect(() => {
    const curr: [number, number] = [arena.bets[0]?.state ?? 0, arena.bets[1]?.state ?? 0];
    curr.forEach((state, i) => {
      if (prevBetStates.current[i] !== 2 && state === 2) sfxCashOut();
    });
    prevBetStates.current = curr;
  }, [arena.bets]);

  const arenaWin = () => iframeRef.current?.contentWindow;

  const place = useCallback(
    (panel: PanelUiState, dispatch: typeof dispatch0) => {
      if (mode !== "DEMO") {
        dispatch({ type: "PLACE_REJECTED", error: "Real-money wagering is unavailable." });
        return;
      }
      void unlockAudio();
      const auto = panel.mode === "AUTO" || panel.autoEnabled;
      const target =
        auto && panel.autoCashOutBp != null ? panel.autoCashOutBp / 100 : null;
      postToArena(arenaWin(), {
        source: "hilball-shell",
        type: "place",
        panel: panel.panelIndex,
        stake: panel.stakeMinor,
        auto: Boolean(target),
        target,
      });
      dispatch({ type: "PLACE_PENDING" });
      sfxPlace();
      pushDemoTx({
        id: makeId("tx"),
        at: new Date().toISOString(),
        type: "BET_PLACE",
        amount: -panel.stakeMinor,
        balanceAfter: Math.max(0, arena.balance - panel.stakeMinor),
        note: `Placed bet ${panel.panelIndex + 1}`,
        round: arena.round,
        panel: panel.panelIndex,
      });
    },
    [arena.balance, arena.round, mode],
  );

  const cancel = useCallback(
    (panel: PanelUiState) => {
      postToArena(arenaWin(), { source: "hilball-shell", type: "cancel", panel: panel.panelIndex });
      pushDemoTx({
        id: makeId("tx"),
        at: new Date().toISOString(),
        type: "BET_CANCEL",
        amount: panel.stakeMinor,
        balanceAfter: arena.balance + panel.stakeMinor,
        note: `Cancelled bet ${panel.panelIndex + 1}`,
        round: arena.round,
        panel: panel.panelIndex,
      });
    },
    [arena.balance, arena.round],
  );

  const cashOut = useCallback((panel: PanelUiState) => {
    postToArena(arenaWin(), { source: "hilball-shell", type: "cashout", panel: panel.panelIndex });
  }, []);

  function doReset() {
    clearDemoLedger();
    setBetHistory([]);
    recordedRound.current = null;
    setDemoBalance(100_000);
    postToArena(arenaWin(), { source: "hilball-shell", type: "reset" });
    pushDemoTx({
      id: makeId("tx"),
      at: new Date().toISOString(),
      type: "RESET",
      amount: 100_000,
      balanceAfter: 100_000,
      note: "Demo reset to 100,000 credits",
      round: 1,
    });
    setConfirmReset(false);
  }

  const realBlocked = mode === "REAL";
  const bettingOpen = mode === "DEMO" && arena.phase === "bet" && arena.t < 15;
  const running = mode === "DEMO" && arena.phase === "run";
  const user = typeof window !== "undefined" ? getStoredUser() : null;

  return (
    <div className="hb-shell">
      <PlayHeader
        mode={mode}
        balance={arena.balance}
        soundMuted={muted}
        displayName={user?.displayName || user?.email}
        menuOpen={menuOpen}
        onMenuOpenChange={setMenuOpen}
        onToggleSound={() => {
          const next = !muted;
          setMuted(next);
          setSoundMuted(next);
          void unlockAudio();
        }}
        onResetDemo={() => {
          setMenuOpen(false);
          setConfirmReset(true);
        }}
        onToggleMode={() => {
          const next: DemoMode = mode === "DEMO" ? "REAL" : "DEMO";
          setMode(next);
          setDemoMode(next);
        }}
      />

      {realBlocked ? (
        <p className="hb-banner">
          Real-money wagering is currently unavailable. Demo credits and real balances never mix.{" "}
          <button type="button" className="hb-icon-btn" style={{ width: "auto", padding: "0.2rem 0.5rem" }} onClick={() => { setMode("DEMO"); setDemoMode("DEMO"); }}>
            Back to DEMO
          </button>
        </p>
      ) : (
        <p className="hb-banner">FREE DEMO — virtual credits only. Animation does not predict real outcomes.</p>
      )}

      <div className="hb-body">
        <ActivityTabs liveBets={arena.bets} history={betHistory} mode={mode} />
        <div className="hb-game">
          <HistoryStrip hist={arena.hist} />
          <ArenaFrame
            ref={iframeRef}
            phase={arena.phase}
            multiplier={arena.m}
            round={arena.round}
            elapsed={arena.t}
            soundMuted={muted}
            onToggleSound={() => {
              const next = !muted;
              setMuted(next);
              setSoundMuted(next);
            }}
            onOpenInfo={() => setInfoOpen(true)}
            onOpenFairness={() => setFairOpen(true)}
          />
          <div className={secondOpen ? "hb-bets" : "hb-bets hb-bets--single"}>
            <BetPanel
              panel={panel0}
              roundBettingOpen={bettingOpen}
              roundRunning={running}
              liveMultiplier={arena.m}
              dispatch={dispatch0}
              onPlace={() => place(panel0, dispatch0)}
              onCancel={() => cancel(panel0)}
              onCashOut={() => cashOut(panel0)}
              realBlocked={realBlocked}
            />
            {secondOpen ? (
              <BetPanel
                panel={panel1}
                roundBettingOpen={bettingOpen}
                roundRunning={running}
                liveMultiplier={arena.m}
                dispatch={dispatch1}
                onPlace={() => place(panel1, dispatch1)}
                onCancel={() => cancel(panel1)}
                onCashOut={() => cashOut(panel1)}
                onCollapse={() => {
                  setSecondOpen(false);
                  setSecondPanelOpen(false);
                }}
                realBlocked={realBlocked}
              />
            ) : (
              <button
                type="button"
                className="hb-bets__add"
                onClick={() => {
                  setSecondOpen(true);
                  setSecondPanelOpen(true);
                }}
              >
                + Add Second Bet
              </button>
            )}
          </div>
        </div>
      </div>

      <BottomNav />

      {confirmReset ? (
        <div className="hb-modal" role="dialog" aria-modal="true" aria-labelledby="reset-title">
          <div className="hb-modal__card">
            <h2 id="reset-title">Reset demo?</h2>
            <p>Balance returns to 100,000 virtual credits. Demo bets, rounds, and transactions on this device are cleared.</p>
            <div className="hb-modal__actions">
              <button type="button" className="ghost" onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
              <button type="button" className="primary" onClick={doReset}>
                Reset
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {infoOpen ? (
        <div className="hb-modal" role="dialog" aria-modal="true">
          <div className="hb-modal__card">
            <h2>How to play</h2>
            <p>
              Place one or two independent demo bets during the 15s betting window. Cash out before the ball disappears to
              collect virtual credits. Full guide: <Link href="/how-to-play">How to Play</Link>.
            </p>
            <div className="hb-modal__actions">
              <button type="button" className="primary" onClick={() => setInfoOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {fairOpen ? (
        <div className="hb-modal" role="dialog" aria-modal="true">
          <div className="hb-modal__card">
            <h2>Fairness</h2>
            <p>
              This FREE DEMO uses a local visual prototype for entertainment. Server-seeded provably-fair rounds ship with
              the live backend. Details: <Link href="/fairness">Fairness</Link>.
            </p>
            <div className="hb-modal__actions">
              <button type="button" className="primary" onClick={() => setFairOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
