import type { DemoArenaState, DemoBetSnapshot, DemoPhase } from "./types";

export type ShellToArena =
  | { source: "hilball-shell"; type: "place"; panel: 0 | 1; stake: number; auto: boolean; target: number | null }
  | { source: "hilball-shell"; type: "cancel"; panel: 0 | 1 }
  | { source: "hilball-shell"; type: "cashout"; panel: 0 | 1 }
  | { source: "hilball-shell"; type: "reset" };

export type ArenaToShell = {
  source: "hilball-ref";
  type: "state";
} & DemoArenaState;

export function isArenaState(data: unknown): data is ArenaToShell {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  return d.source === "hilball-ref" && d.type === "state" && typeof d.phase === "string";
}

export function postToArena(win: Window | null | undefined, msg: ShellToArena): void {
  if (!win) return;
  win.postMessage(msg, window.location.origin);
}

export function emptyArenaState(): DemoArenaState {
  return {
    balance: 100_000,
    phase: "bet",
    m: 1,
    stop: 1,
    round: 1,
    dist: 0,
    hist: [],
    bets: [
      { stake: 1000, state: 0, target: null, paid: null },
      { stake: 2000, state: 0, target: null, paid: null },
    ],
    t: 0,
  };
}

export function normalizeBets(raw: unknown): DemoBetSnapshot[] {
  if (!Array.isArray(raw) || raw.length < 2) {
    return emptyArenaState().bets;
  }
  return [0, 1].map((i) => {
    const b = raw[i] as Partial<DemoBetSnapshot>;
    return {
      stake: Number(b.stake) || (i === 0 ? 1000 : 2000),
      state: (Number(b.state) || 0) as DemoBetSnapshot["state"],
      target: b.target == null ? null : Number(b.target),
      paid: b.paid == null ? null : Number(b.paid),
    };
  });
}

export function asPhase(v: unknown): DemoPhase {
  if (v === "bet" || v === "count" || v === "run" || v === "end") return v;
  return "bet";
}
