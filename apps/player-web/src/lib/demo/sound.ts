import { isSoundMuted } from "./storage";

let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

function beep(freq: number, dur = 0.08, type: OscillatorType = "sine", gain = 0.04): void {
  if (isSoundMuted()) return;
  const audio = ac();
  if (!audio) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(g);
  g.connect(audio.destination);
  osc.start(now);
  osc.stop(now + dur);
}

export function sfxTick(): void {
  beep(660, 0.05, "triangle", 0.03);
}

export function sfxPlace(): void {
  beep(520, 0.09, "square", 0.035);
}

export function sfxCashOut(): void {
  beep(880, 0.12, "sine", 0.05);
  setTimeout(() => beep(1175, 0.1, "sine", 0.04), 70);
}

export function sfxCrash(): void {
  beep(140, 0.25, "sawtooth", 0.045);
}

export function sfxWin(): void {
  beep(740, 0.1, "sine", 0.05);
  setTimeout(() => beep(990, 0.12, "sine", 0.045), 90);
}

/** Resume audio context after a user gesture. */
export async function unlockAudio(): Promise<void> {
  const audio = ac();
  if (audio && audio.state === "suspended") {
    await audio.resume();
  }
}
