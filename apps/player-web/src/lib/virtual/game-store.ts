"use client";

import { create } from "zustand";
import {
  VIRTUAL_BET_SECONDS,
  VIRTUAL_COUNT_SECONDS,
  VIRTUAL_DEFAULT_BALANCE,
  VIRTUAL_END_SECONDS,
  VIRTUAL_GROWTH,
  VIRTUAL_STAKE_MIN,
  type VirtualBetPanel,
  type VirtualGameSnapshot,
  type VirtualPhase,
} from "./types";

function freshPanels(): [VirtualBetPanel, VirtualBetPanel] {
  return [
    { stake: 1000, state: 0, target: null, autoEnabled: false, paid: 0 },
    { stake: 2000, state: 0, target: null, autoEnabled: false, paid: 0 },
  ];
}

function randomCrashPoint(): { stop: number; acc: number } {
  const a = new Uint32Array(2);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(a);
  } else {
    a[0] = Math.floor(Math.random() * 0xffffffff);
    a[1] = Math.floor(Math.random() * 0xffffffff);
  }
  const r0 = a[0] ?? 0;
  const r1 = a[1] ?? 0;
  const stop = Math.max(1, Math.min(100, Math.floor(95 / ((r0 + 0.5) / 4294967296)) / 100));
  const acc = 1 + (r1 % 10);
  return { stop, acc };
}

interface InternalState {
  balance: number;
  phase: VirtualPhase;
  phaseStartedAt: number;
  round: number;
  multiplier: number;
  crashAt: number;
  stairProgress: number;
  accelBias: number;
  history: number[];
  panels: [VirtualBetPanel, VirtualBetPanel];
  soundEnabled: boolean;
}

function snapshot(s: InternalState, now: number): VirtualGameSnapshot {
  const elapsed = Math.max(0, (now - s.phaseStartedAt) / 1000);
  let countdownSec = 0;
  if (s.phase === "bet") countdownSec = Math.max(0, Math.ceil(VIRTUAL_BET_SECONDS - elapsed));
  if (s.phase === "count") countdownSec = Math.max(0, Math.ceil(VIRTUAL_COUNT_SECONDS - elapsed));
  return {
    balance: s.balance,
    phase: s.phase,
    round: s.round,
    multiplier: s.multiplier,
    crashAt: s.crashAt,
    stairProgress: s.stairProgress,
    history: s.history,
    panels: [
      { ...s.panels[0] },
      { ...s.panels[1] },
    ],
    phaseElapsedSec: elapsed,
    countdownSec,
    soundEnabled: s.soundEnabled,
  };
}

function collect(
  panels: [VirtualBetPanel, VirtualBetPanel],
  balance: number,
  index: 0 | 1,
  mult: number,
  crashAt: number,
): { panels: [VirtualBetPanel, VirtualBetPanel]; balance: number } {
  const b = panels[index];
  if (b.state !== 1 || mult >= crashAt) {
    return { panels, balance };
  }
  const paid = Math.floor(b.stake * mult);
  const next: VirtualBetPanel = { ...b, state: 2, paid };
  const nextPanels: [VirtualBetPanel, VirtualBetPanel] =
    index === 0 ? [next, panels[1]] : [panels[0], next];
  return { panels: nextPanels, balance: balance + paid };
}

interface VirtualGameStore extends InternalState {
  getSnapshot: (now?: number) => VirtualGameSnapshot;
  tick: (now: number) => void;
  setStake: (index: 0 | 1, stake: number) => void;
  nudgeStake: (index: 0 | 1, delta: number) => void;
  setAuto: (index: 0 | 1, enabled: boolean, target: number) => void;
  placeOrCancel: (index: 0 | 1) => void;
  cashOut: (index: 0 | 1) => void;
  resetDemo: () => void;
  toggleSound: () => void;
}

const initial = (): InternalState => {
  const { stop, acc } = randomCrashPoint();
  return {
    balance: VIRTUAL_DEFAULT_BALANCE,
    phase: "bet",
    phaseStartedAt: typeof performance !== "undefined" ? performance.now() : Date.now(),
    round: 1,
    multiplier: 1,
    crashAt: stop,
    stairProgress: 0,
    accelBias: acc,
    history: [],
    panels: freshPanels(),
    soundEnabled: false,
  };
};

export const useVirtualGame = create<VirtualGameStore>((set, get) => ({
  ...initial(),

  getSnapshot: (now = performance.now()) => snapshot(get(), now),

  tick: (now: number) => {
    const s = get();
    const t = Math.max(0, (now - s.phaseStartedAt) / 1000);

    if (s.phase === "bet" && t >= VIRTUAL_BET_SECONDS) {
      const { stop, acc } = randomCrashPoint();
      set({
        phase: "count",
        phaseStartedAt: now,
        crashAt: stop,
        accelBias: acc,
        multiplier: 1,
        stairProgress: 0,
      });
      return;
    }

    if (s.phase === "count" && t >= VIRTUAL_COUNT_SECONDS) {
      set({
        phase: "run",
        phaseStartedAt: now,
        multiplier: 1,
        stairProgress: 0,
      });
      return;
    }

    if (s.phase === "run") {
      let m = Math.exp(VIRTUAL_GROWTH * t);
      const dist = t * 1.35 + Math.max(0, t - s.accelBias / 1.35) ** 2 * 0.4;
      let panels = s.panels;
      let balance = s.balance;

      for (const i of [0, 1] as const) {
        const b = panels[i];
        if (b.state === 1 && b.target != null && m >= b.target && b.target < s.crashAt) {
          const r = collect(panels, balance, i, b.target, s.crashAt);
          panels = r.panels;
          balance = r.balance;
        }
      }

      if (m >= s.crashAt) {
        m = s.crashAt;
        const lost: [VirtualBetPanel, VirtualBetPanel] = [
          panels[0].state === 1 ? { ...panels[0], state: 3 } : panels[0],
          panels[1].state === 1 ? { ...panels[1], state: 3 } : panels[1],
        ];
        set({
          phase: "end",
          phaseStartedAt: now,
          multiplier: m,
          stairProgress: dist,
          panels: lost,
          balance,
          history: [m, ...s.history].slice(0, 12),
        });
        return;
      }

      set({
        multiplier: m,
        stairProgress: dist,
        panels,
        balance,
      });
      return;
    }

    if (s.phase === "end" && t >= VIRTUAL_END_SECONDS) {
      set({
        phase: "bet",
        phaseStartedAt: now,
        round: s.round + 1,
        multiplier: 1,
        stairProgress: 0,
        panels: [
          { ...s.panels[0], state: 0, paid: 0, target: s.panels[0].autoEnabled ? s.panels[0].target : null },
          { ...s.panels[1], state: 0, paid: 0, target: s.panels[1].autoEnabled ? s.panels[1].target : null },
        ],
      });
    }
  },

  setStake: (index, stake) => {
    const s = get();
    if (s.phase !== "bet" || s.panels[index].state !== 0) return;
    const next = Math.max(VIRTUAL_STAKE_MIN, Math.floor(stake));
    const panels: [VirtualBetPanel, VirtualBetPanel] = [...s.panels] as [
      VirtualBetPanel,
      VirtualBetPanel,
    ];
    panels[index] = { ...panels[index], stake: next };
    set({ panels });
  },

  nudgeStake: (index, delta) => {
    const s = get();
    if (s.phase !== "bet" || s.panels[index].state !== 0) return;
    const next = Math.max(VIRTUAL_STAKE_MIN, s.panels[index].stake + delta);
    const panels: [VirtualBetPanel, VirtualBetPanel] = [...s.panels] as [
      VirtualBetPanel,
      VirtualBetPanel,
    ];
    panels[index] = { ...panels[index], stake: next };
    set({ panels });
  },

  setAuto: (index, enabled, target) => {
    const s = get();
    if (s.phase !== "bet" || s.panels[index].state !== 0) return;
    const panels: [VirtualBetPanel, VirtualBetPanel] = [...s.panels] as [
      VirtualBetPanel,
      VirtualBetPanel,
    ];
    panels[index] = {
      ...panels[index],
      autoEnabled: enabled,
      target: enabled ? Math.max(1.01, target) : null,
    };
    set({ panels });
  },

  placeOrCancel: (index) => {
    const s = get();
    if (s.phase !== "bet") return;
    const elapsed = (performance.now() - s.phaseStartedAt) / 1000;
    if (elapsed >= VIRTUAL_BET_SECONDS) return;

    const b = s.panels[index];
    if (b.state === 1) {
      const panels: [VirtualBetPanel, VirtualBetPanel] = [...s.panels] as [
        VirtualBetPanel,
        VirtualBetPanel,
      ];
      panels[index] = { ...b, state: 0 };
      set({ panels, balance: s.balance + b.stake });
      return;
    }
    if (b.state !== 0) return;

    const stake = Math.floor(b.stake);
    if (!Number.isFinite(stake) || stake < VIRTUAL_STAKE_MIN || stake > s.balance) return;
    if (b.autoEnabled && (b.target == null || !Number.isFinite(b.target) || b.target < 1.01)) {
      return;
    }

    const panels: [VirtualBetPanel, VirtualBetPanel] = [...s.panels] as [
      VirtualBetPanel,
      VirtualBetPanel,
    ];
    panels[index] = {
      ...b,
      stake,
      state: 1,
      target: b.autoEnabled ? b.target : null,
      paid: 0,
    };
    set({ panels, balance: s.balance - stake });
  },

  cashOut: (index) => {
    const s = get();
    if (s.phase !== "run") return;
    const r = collect(s.panels, s.balance, index, s.multiplier, s.crashAt);
    set({ panels: r.panels, balance: r.balance });
  },

  resetDemo: () => {
    const { stop, acc } = randomCrashPoint();
    set({
      balance: VIRTUAL_DEFAULT_BALANCE,
      phase: "bet",
      phaseStartedAt: performance.now(),
      round: 1,
      multiplier: 1,
      crashAt: stop,
      stairProgress: 0,
      accelBias: acc,
      history: [],
      panels: freshPanels(),
    });
  },

  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
}));

