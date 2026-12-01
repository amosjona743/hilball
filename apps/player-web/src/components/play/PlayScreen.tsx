"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import {
  PanelBetPhase,
  RoundStatus,
  type BetPanelIndex,
  type RoundPublic,
} from "@hilball/shared-types";
import { validatePlaceBetInput } from "@hilball/validation";
import {
  createInitialPanel,
  panelReducer,
  type PanelAction,
} from "../../lib/betting/panel-state";
import { displayMultiplierBpAtElapsed } from "../../lib/display-curve";
import { previewPayoutMinor } from "../../lib/format";
import {
  cashOutRequest,
  fetchCurrentRound,
  fetchRoundHistory,
  placeBetRequest,
} from "../../lib/rounds-api";
import { ActivityTabs } from "./ActivityTabs";
import { ArenaMount } from "./ArenaMount";
import { BetPanel } from "./BetPanel";
import { BottomNav } from "./BottomNav";
import { HistoryStrip } from "./HistoryStrip";
import { PlayHeader } from "./PlayHeader";
import "../../app/play.css";

type PanelsState = [ReturnType<typeof createInitialPanel>, ReturnType<typeof createInitialPanel>];

type DualAction = { panelIndex: BetPanelIndex; action: PanelAction };

function dualReducer(state: PanelsState, event: DualAction): PanelsState {
  if (event.panelIndex === 0) {
    return [panelReducer(state[0], event.action), state[1]];
  }
  return [state[0], panelReducer(state[1], event.action)];
}

const DEMO_BALANCE_KEY = "hilball_demo_balance_minor";
const DEFAULT_DEMO_BALANCE = 100_000; // 1,000.00 demo credits

function readDemoBalance(): number {
  if (typeof window === "undefined") return DEFAULT_DEMO_BALANCE;
  const raw = window.sessionStorage.getItem(DEMO_BALANCE_KEY);
  const n = raw ? Number(raw) : DEFAULT_DEMO_BALANCE;
  return Number.isInteger(n) && n >= 0 ? n : DEFAULT_DEMO_BALANCE;
}

function writeDemoBalance(n: number) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(DEMO_BALANCE_KEY, String(n));
}

export function PlayScreen() {
  const [panels, dispatchDual] = useReducer(dualReducer, undefined, (): PanelsState => [
    createInitialPanel(0),
    createInitialPanel(1),
  ]);
  const [round, setRound] = useState<RoundPublic | null>(null);
  const [history, setHistory] = useState<RoundPublic[]>([]);
  const [displayMultiplierBp, setDisplayMultiplierBp] = useState(100);
  const [balanceMinor, setBalanceMinor] = useState(DEFAULT_DEMO_BALANCE);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const cashingRef = useRef<Set<BetPanelIndex>>(new Set());
  const panelsRef = useRef(panels);
  panelsRef.current = panels;
  const balanceRef = useRef(balanceMinor);
  balanceRef.current = balanceMinor;
  const displayBpRef = useRef(displayMultiplierBp);
  displayBpRef.current = displayMultiplierBp;

  useEffect(() => {
    setBalanceMinor(readDemoBalance());
    const name = window.sessionStorage.getItem("hilball_display_name");
    setDisplayName(name);
    const sfx = window.sessionStorage.getItem("hilball_sfx_enabled");
    setSoundEnabled(sfx === "1");
  }, []);

  const refreshRounds = useCallback(async () => {
    try {
      const [current, hist] = await Promise.all([
        fetchCurrentRound(),
        fetchRoundHistory(24),
      ]);
      setRound(current);
      setHistory(hist);
    } catch {
      // API may be offline during local UI work — keep last known state.
    }
  }, []);

  useEffect(() => {
    void refreshRounds();
    const id = window.setInterval(() => void refreshRounds(), 2000);
    return () => window.clearInterval(id);
  }, [refreshRounds]);

  // Cosmetic multiplier while RUNNING (never settles money).
  useEffect(() => {
    if (!round || round.status !== RoundStatus.RUNNING || !round.startedAt) {
      if (round?.crashMultiplierBp != null && round.status !== RoundStatus.RUNNING) {
        setDisplayMultiplierBp(round.crashMultiplierBp);
      } else if (!round || round.status === RoundStatus.BETTING_OPEN) {
        setDisplayMultiplierBp(100);
      }
      return;
    }
    const started = Date.parse(round.startedAt);
    const tick = () => {
      const elapsed = Math.max(0, Date.now() - started);
      setDisplayMultiplierBp(displayMultiplierBpAtElapsed(elapsed));
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [round]);

  // Mark open stub bets lost when the round crashes.
  useEffect(() => {
    if (!round) return;
    if (
      round.status === RoundStatus.CRASHED ||
      round.status === RoundStatus.SETTLEMENT ||
      round.status === RoundStatus.RESULTS
    ) {
      for (const panel of panelsRef.current) {
        if (panel.phase === PanelBetPhase.OPEN || panel.phase === PanelBetPhase.CASHING_OUT) {
          cashingRef.current.delete(panel.panelIndex);
          dispatchDual({ panelIndex: panel.panelIndex, action: { type: "MARK_LOST" } });
        }
      }
    }
  }, [round]);

  const handleCashOut = useCallback(async (panelIndex: BetPanelIndex, observedBp?: number) => {
    const panel = panelsRef.current[panelIndex];
    if (!panel.betId || panel.phase !== PanelBetPhase.OPEN) return;
    if (cashingRef.current.has(panelIndex)) return;
    cashingRef.current.add(panelIndex);
    const multiplierBp = observedBp ?? displayBpRef.current;
    dispatchDual({ panelIndex, action: { type: "CASH_OUT_PENDING" } });
    const result = await cashOutRequest(panel.betId, multiplierBp);
    if (result.ok) {
      const nextBal = balanceRef.current + result.data.payoutMinor;
      setBalanceMinor(nextBal);
      writeDemoBalance(nextBal);
      dispatchDual({
        panelIndex,
        action: {
          type: "CASH_OUT_OK",
          multiplierBp: result.data.multiplierBp,
          payoutMinor: result.data.payoutMinor,
        },
      });
      cashingRef.current.delete(panelIndex);
      return;
    }
    if (result.stub) {
      const payoutMinor = previewPayoutMinor(panel.stakeMinor, Math.max(100, multiplierBp));
      const nextBal = balanceRef.current + payoutMinor;
      setBalanceMinor(nextBal);
      writeDemoBalance(nextBal);
      dispatchDual({
        panelIndex,
        action: {
          type: "CASH_OUT_OK",
          multiplierBp,
          payoutMinor,
          stubPreview: true,
        },
      });
      setBanner(
        "Cash-out API is stubbed (501) — local preview only. Server remains authoritative later.",
      );
      cashingRef.current.delete(panelIndex);
      return;
    }
    cashingRef.current.delete(panelIndex);
    dispatchDual({
      panelIndex,
      action: { type: "PLACE_REJECTED", error: result.message },
    });
  }, []);

  // Auto cash-out preview for OPEN panels (client-side stub only).
  useEffect(() => {
    if (!round || round.status !== RoundStatus.RUNNING) return;
    for (const panel of panelsRef.current) {
      if (
        panel.phase === PanelBetPhase.OPEN &&
        panel.autoCashOutBp != null &&
        displayMultiplierBp >= panel.autoCashOutBp
      ) {
        void handleCashOut(panel.panelIndex, displayMultiplierBp);
      }
    }
  }, [displayMultiplierBp, round, handleCashOut]);

  const bettingOpen = round?.status === RoundStatus.BETTING_OPEN;
  const running = round?.status === RoundStatus.RUNNING;

  async function handlePlace(panelIndex: BetPanelIndex) {
    const panel = panels[panelIndex];
    if (!round) {
      dispatchDual({
        panelIndex,
        action: { type: "PLACE_REJECTED", error: "No live round — start the round-engine." },
      });
      return;
    }
    const validated = validatePlaceBetInput({
      roundId: round.id,
      panelIndex,
      stakeMinor: panel.stakeMinor,
      autoCashOutBp: panel.autoCashOutBp,
      idempotencyKey: `panel-${panelIndex}-${Date.now()}`,
    });
    if (!validated.ok) {
      dispatchDual({
        panelIndex,
        action: { type: "PLACE_REJECTED", error: validated.errors.join("; ") },
      });
      return;
    }
    if (balanceMinor < panel.stakeMinor) {
      dispatchDual({
        panelIndex,
        action: { type: "PLACE_REJECTED", error: "Insufficient demo credits." },
      });
      return;
    }

    dispatchDual({ panelIndex, action: { type: "PLACE_PENDING" } });
    const result = await placeBetRequest(validated.value);
    if (result.ok) {
      const nextBal = balanceMinor - panel.stakeMinor;
      setBalanceMinor(nextBal);
      writeDemoBalance(nextBal);
      dispatchDual({
        panelIndex,
        action: { type: "PLACE_OK", betId: result.data.betId },
      });
      setBanner(null);
      return;
    }
    if (result.stub) {
      // Local preview against HTTP 501 stubs — not a wallet ledger hold.
      const betId = `stub-${panelIndex}-${Date.now()}`;
      const nextBal = balanceMinor - panel.stakeMinor;
      setBalanceMinor(nextBal);
      writeDemoBalance(nextBal);
      dispatchDual({
        panelIndex,
        action: { type: "PLACE_OK", betId, stubPreview: true },
      });
      setBanner("Betting API is stubbed (501) — local preview only. Real-money disabled.");
      return;
    }
    dispatchDual({
      panelIndex,
      action: { type: "PLACE_REJECTED", error: result.message },
    });
  }

  return (
    <div className="hb-play">
      <PlayHeader balanceMinor={balanceMinor} displayName={displayName} />
      {banner ? <p className="hb-play__banner">{banner}</p> : null}
      <HistoryStrip rounds={history} />
      <ArenaMount
        roundId={round?.id ?? null}
        status={round?.status ?? null}
        displayMultiplierBp={displayMultiplierBp}
        crashMultiplierBp={round?.crashMultiplierBp ?? null}
        startedAt={round?.startedAt ?? null}
        crashedAt={round?.crashedAt ?? null}
        soundEnabled={soundEnabled}
        onToggleSound={() => {
          setSoundEnabled((prev) => {
            const next = !prev;
            window.sessionStorage.setItem("hilball_sfx_enabled", next ? "1" : "0");
            return next;
          });
        }}
      />
      <div className="hb-play__bets">
        <BetPanel
          panel={panels[0]}
          roundBettingOpen={Boolean(bettingOpen)}
          roundRunning={Boolean(running)}
          dispatch={(action) => dispatchDual({ panelIndex: 0, action })}
          onPlace={() => void handlePlace(0)}
          onCashOut={() => void handleCashOut(0)}
        />
        <BetPanel
          panel={panels[1]}
          roundBettingOpen={Boolean(bettingOpen)}
          roundRunning={Boolean(running)}
          dispatch={(action) => dispatchDual({ panelIndex: 1, action })}
          onPlace={() => void handlePlace(1)}
          onCashOut={() => void handleCashOut(1)}
        />
      </div>
      <ActivityTabs panels={panels} />
      <BottomNav />
    </div>
  );
}
