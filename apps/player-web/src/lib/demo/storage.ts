import {
  DEMO_START_CREDITS,
  type DemoBetRecord,
  type DemoMode,
  type DemoRoundRecord,
  type DemoTx,
} from "./types";

const KEYS = {
  mode: "hilball_demo_mode",
  txs: "hilball_demo_txs",
  bets: "hilball_demo_bets",
  rounds: "hilball_demo_rounds",
  sound: "hilball_sfx_muted",
  reducedMotion: "hilball_reduced_motion",
  lang: "hilball_lang",
  secondPanel: "hilball_second_panel",
  balance: "hilball_demo_balance",
} as const;

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function getDemoMode(): DemoMode {
  if (typeof window === "undefined") return "DEMO";
  const v = window.localStorage.getItem(KEYS.mode);
  return v === "REAL" ? "REAL" : "DEMO";
}

export function setDemoMode(mode: DemoMode): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEYS.mode, mode);
}

export function getDemoTxs(): DemoTx[] {
  return readJson<DemoTx[]>(KEYS.txs, []);
}

export function pushDemoTx(tx: DemoTx): DemoTx[] {
  const next = [tx, ...getDemoTxs()].slice(0, 200);
  writeJson(KEYS.txs, next);
  return next;
}

export function clearDemoLedger(): void {
  writeJson(KEYS.txs, []);
  writeJson(KEYS.bets, []);
  writeJson(KEYS.rounds, []);
}

export function getDemoBets(): DemoBetRecord[] {
  return readJson<DemoBetRecord[]>(KEYS.bets, []);
}

export function upsertDemoBet(record: DemoBetRecord): DemoBetRecord[] {
  const prev = getDemoBets().filter((b) => b.id !== record.id);
  const next = [record, ...prev].slice(0, 200);
  writeJson(KEYS.bets, next);
  return next;
}

export function getDemoRounds(): DemoRoundRecord[] {
  return readJson<DemoRoundRecord[]>(KEYS.rounds, []);
}

export function pushDemoRound(record: DemoRoundRecord): DemoRoundRecord[] {
  const next = [record, ...getDemoRounds().filter((r) => r.id !== record.id)].slice(0, 100);
  writeJson(KEYS.rounds, next);
  return next;
}

export function isSoundMuted(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(KEYS.sound) === "1";
}

export function setSoundMuted(muted: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEYS.sound, muted ? "1" : "0");
}

export function isReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(KEYS.reducedMotion) === "1";
}

export function setReducedMotion(on: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEYS.reducedMotion, on ? "1" : "0");
}

export function getLang(): "EN" | "SW" | "LG" {
  if (typeof window === "undefined") return "EN";
  const v = window.localStorage.getItem(KEYS.lang);
  if (v === "SW" || v === "LG") return v;
  return "EN";
}

export function setLang(lang: "EN" | "SW" | "LG"): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEYS.lang, lang);
}

export function isSecondPanelOpen(): boolean {
  if (typeof window === "undefined") return true;
  const v = window.localStorage.getItem(KEYS.secondPanel);
  return v !== "0";
}

export function setSecondPanelOpen(open: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEYS.secondPanel, open ? "1" : "0");
}

export function getDemoBalance(): number {
  if (typeof window === "undefined") return DEMO_START_CREDITS;
  const raw = window.localStorage.getItem(KEYS.balance);
  const n = raw == null ? DEMO_START_CREDITS : Number(raw);
  return Number.isFinite(n) ? n : DEMO_START_CREDITS;
}

export function setDemoBalance(balance: number): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEYS.balance, String(Math.floor(balance)));
}

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export { DEMO_START_CREDITS };
