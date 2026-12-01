import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertVisualOnlyContract,
  computeArenaFrame,
  cosmeticMultiplierAtElapsedMs,
  progressFromMultiplierBp,
} from "./animation.js";

describe("game-renderer animation (visual only)", () => {
  it("maps higher multipliers to farther stair progress", () => {
    const a = progressFromMultiplierBp(100);
    const b = progressFromMultiplierBp(200);
    const c = progressFromMultiplierBp(500);
    assert.equal(a, 0);
    assert.ok(b > a);
    assert.ok(c > b);
  });

  it("keeps the ball on stairs while running", () => {
    const frame = computeArenaFrame({
      phase: "running",
      multiplierBp: 185,
      crashMultiplierBp: null,
      elapsedMs: 10_000,
      bounceEnabled: true,
    });
    assert.equal(frame.phase, "running");
    assert.equal(frame.crashDrivenByServer, false);
    assert.equal(frame.ball.onStair, true);
    assert.ok(frame.ball.position.y < 1);
    assert.ok(frame.ball.speedNorm >= 0 && frame.ball.speedNorm <= 1);
    assert.ok(frame.camera.lag > 0);
  });

  it("adds bounce energy and impact pulses while descending", () => {
    const midHop = computeArenaFrame({
      phase: "running",
      multiplierBp: 160,
      crashMultiplierBp: null,
      elapsedMs: 5_000,
      bounceEnabled: true,
    });
    assert.ok(midHop.ball.bounceNorm >= 0);
    assert.ok(midHop.ball.impactNorm >= 0 && midHop.ball.impactNorm <= 1);
  });

  it("plants the ball on the tread mid-roll (no floaty sine hop)", () => {
    // Pick a multiplier whose fractional progress sits mid-flat on a tread.
    let planted = false;
    for (let bp = 110; bp < 400; bp += 1) {
      const frame = computeArenaFrame({
        phase: "running",
        multiplierBp: bp,
        crashMultiplierBp: null,
        elapsedMs: 1_000,
        bounceEnabled: true,
      });
      const frac = frame.ball.progress - Math.floor(frame.ball.progress);
      if (frac > 0.15 && frac < 0.5) {
        assert.equal(frame.ball.bounceNorm, 0);
        assert.equal(frame.ball.onStair, true);
        planted = true;
        break;
      }
    }
    assert.equal(planted, true);
  });

  it("goes airborne after the tread lip before the next landing", () => {
    let airborne = false;
    for (let bp = 110; bp < 800; bp += 1) {
      const frame = computeArenaFrame({
        phase: "running",
        multiplierBp: bp,
        crashMultiplierBp: null,
        elapsedMs: 1_000,
        bounceEnabled: true,
      });
      const frac = frame.ball.progress - Math.floor(frame.ball.progress);
      if (frac > 0.72 && frac < 0.9) {
        assert.ok(frame.ball.bounceNorm > 0.15);
        airborne = true;
        break;
      }
    }
    assert.equal(airborne, true);
  });

  it("does not invent a server crash when crashMultiplierBp is missing", () => {
    const input = {
      phase: "crashed" as const,
      multiplierBp: 250,
      crashMultiplierBp: null,
      elapsedMs: 12_000,
      crashElapsedSec: 0.5,
    };
    const frame = computeArenaFrame(input);
    assert.equal(frame.crashDrivenByServer, false);
    assertVisualOnlyContract(frame, input);
  });

  it("syncs crash shoot-away to the server crash point", () => {
    const crashBp = 320;
    const input = {
      phase: "crashed" as const,
      multiplierBp: 320,
      crashMultiplierBp: crashBp,
      elapsedMs: 20_000,
      crashElapsedSec: 0.8,
      reducedMotion: false,
    };
    const frame = computeArenaFrame(input);
    assert.equal(frame.crashDrivenByServer, true);
    assert.equal(frame.displayMultiplierBp, crashBp);
    assert.equal(frame.ball.onStair, false);
    assert.ok(frame.ball.position.x > 0);
    assertVisualOnlyContract(frame, input);
  });

  it("uses bullet-speed displacement on crash (visual only)", () => {
    const early = computeArenaFrame({
      phase: "crashed",
      multiplierBp: 250,
      crashMultiplierBp: 250,
      elapsedMs: 12_000,
      crashElapsedSec: 0.15,
      reducedMotion: false,
    });
    const later = computeArenaFrame({
      phase: "crashed",
      multiplierBp: 250,
      crashMultiplierBp: 250,
      elapsedMs: 12_000,
      crashElapsedSec: 0.4,
      reducedMotion: false,
    });
    assert.ok(early.ball.position.x > 2);
    assert.ok(later.ball.position.x > early.ball.position.x);
    assert.ok(early.camera.shake > 0 || early.camera.fovBias > 0);
  });

  it("honors reduced motion by snapping crash without hop energy", () => {
    const running = computeArenaFrame({
      phase: "running",
      multiplierBp: 220,
      crashMultiplierBp: null,
      elapsedMs: 8_000,
      reducedMotion: true,
      bounceEnabled: true,
    });
    assert.equal(running.ball.bounceNorm, 0);

    const crashed = computeArenaFrame({
      phase: "crashed",
      multiplierBp: 220,
      crashMultiplierBp: 220,
      elapsedMs: 8_000,
      crashElapsedSec: 1,
      reducedMotion: true,
    });
    assert.equal(crashed.ball.onStair, false);
    assert.equal(crashed.ball.rotation.x, 0.4);
  });

  it("cosmetic elapsed helper never returns below 1.00x", () => {
    assert.equal(cosmeticMultiplierAtElapsedMs(0), 100);
    assert.ok(cosmeticMultiplierAtElapsedMs(5_000) > 100);
  });
});
