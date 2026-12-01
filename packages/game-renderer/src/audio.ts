/**
 * Optional procedural arena SFX (Web Audio).
 * Cosmetic only — never affects outcomes or money.
 */

import type { ArenaFrame, ArenaVisualPhase } from "./animation.js";

export interface ArenaSfxOptions {
  /** Master enable. Defaults off until the player opts in. */
  enabled?: boolean;
  /** Master gain 0..1. */
  volume?: number;
}

/**
 * Lightweight impact / crash / phase cues synthesized at runtime
 * so the demo needs no audio asset pipeline.
 */
export class ArenaSfx {
  enabled: boolean;
  volume: number;
  private ctx: AudioContext | null = null;
  private lastStep = -1;
  private lastPhase: ArenaVisualPhase | null = null;
  private lastBounceNorm = 0;
  private unlocked = false;

  constructor(opts: ArenaSfxOptions = {}) {
    this.enabled = opts.enabled ?? false;
    this.volume = opts.volume ?? 0.55;
  }

  /** Call from a user gesture so browsers allow AudioContext resume. */
  async unlock(): Promise<void> {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // Autoplay policies may still block; sync() no-ops until unlocked.
      }
    }
    this.unlocked = ctx.state === "running";
  }

  setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) void this.unlock();
  }

  /**
   * Drive cues from a visual frame. Safe to call at HUD throttle (~12Hz)
   * or every animation frame.
   */
  sync(frame: ArenaFrame): void {
    if (!this.enabled) {
      this.lastPhase = frame.phase;
      this.lastStep = Math.floor(frame.ball.progress);
      this.lastBounceNorm = frame.ball.bounceNorm;
      return;
    }
    const ctx = this.ensureCtx();
    if (!ctx || ctx.state !== "running") {
      this.lastPhase = frame.phase;
      this.lastStep = Math.floor(frame.ball.progress);
      this.lastBounceNorm = frame.ball.bounceNorm;
      return;
    }

    const step = Math.floor(frame.ball.progress);
    const phaseChanged = this.lastPhase !== null && this.lastPhase !== frame.phase;

    if (frame.phase === "running" && this.lastPhase === "running") {
      // Landing cue: bounceNorm resets after a hop peak, or step advances.
      const landed =
        (this.lastBounceNorm > 0.45 && frame.ball.bounceNorm < 0.12) ||
        (step > this.lastStep && frame.ball.onStair);
      if (landed) {
        this.playBounce(ctx, 0.35 + Math.min(0.45, frame.ball.speedNorm) * 0.5);
      }
    }

    if (phaseChanged && (frame.phase === "crashed" || frame.phase === "results")) {
      if (frame.crashDrivenByServer) this.playCrash(ctx);
    }

    if (phaseChanged && frame.phase === "countdown") {
      this.playTick(ctx, 880);
    }

    this.lastPhase = frame.phase;
    this.lastStep = step;
    this.lastBounceNorm = frame.ball.bounceNorm;
  }

  /** Explicit countdown tick (player-web can fire once per remaining second). */
  tick(pitchHz = 720): void {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx || ctx.state !== "running") return;
    this.playTick(ctx, pitchHz);
  }

  dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.unlocked = false;
  }

  private ensureCtx(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) this.ctx = new AC();
    if (!this.unlocked && this.ctx.state === "running") this.unlocked = true;
    return this.ctx;
  }

  private master(ctx: AudioContext): GainNode {
    const g = ctx.createGain();
    g.gain.value = Math.max(0, Math.min(1, this.volume));
    g.connect(ctx.destination);
    return g;
  }

  private playBounce(ctx: AudioContext, strength: number): void {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const out = this.master(ctx);
    osc.type = "triangle";
    osc.frequency.setValueAtTime(180 + strength * 90, t0);
    osc.frequency.exponentialRampToValueAtTime(70, t0 + 0.09);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.22 * strength, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t0);
    osc.stop(t0 + 0.12);

    // Soft metallic click layered on top.
    const noise = ctx.createBufferSource();
    const nbuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.04), ctx.sampleRate);
    const data = nbuf.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    noise.buffer = nbuf;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.08 * strength, t0);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.04);
    noise.connect(ng);
    ng.connect(out);
    noise.start(t0);
    noise.stop(t0 + 0.05);
  }

  private playCrash(ctx: AudioContext): void {
    const t0 = ctx.currentTime;
    const out = this.master(ctx);

    const whoosh = ctx.createOscillator();
    const wg = ctx.createGain();
    whoosh.type = "sawtooth";
    whoosh.frequency.setValueAtTime(140, t0);
    whoosh.frequency.exponentialRampToValueAtTime(42, t0 + 0.45);
    wg.gain.setValueAtTime(0.0001, t0);
    wg.gain.exponentialRampToValueAtTime(0.28, t0 + 0.02);
    wg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
    whoosh.connect(wg);
    wg.connect(out);
    whoosh.start(t0);
    whoosh.stop(t0 + 0.52);

    const noise = ctx.createBufferSource();
    const nbuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.35), ctx.sampleRate);
    const data = nbuf.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      const env = Math.exp(-i / (data.length * 0.22));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    noise.buffer = nbuf;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.32, t0);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1200, t0);
    filter.frequency.exponentialRampToValueAtTime(280, t0 + 0.3);
    noise.connect(filter);
    filter.connect(ng);
    ng.connect(out);
    noise.start(t0);
    noise.stop(t0 + 0.36);
  }

  private playTick(ctx: AudioContext, pitchHz: number): void {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const out = this.master(ctx);
    osc.type = "sine";
    osc.frequency.setValueAtTime(pitchHz, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.14, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t0);
    osc.stop(t0 + 0.09);
  }
}
