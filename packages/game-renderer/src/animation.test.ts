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
