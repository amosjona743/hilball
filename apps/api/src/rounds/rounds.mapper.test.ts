import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { RoundStatus } from "@prisma/client";
import { toRoundPublic } from "./rounds.mapper";

describe("toRoundPublic", () => {
  const base = {
    id: "rnd_test",
    mathConfigVersion: "math-v1",
    serverSeedHash: "abc",
    bettingOpenedAt: new Date("2026-03-01T00:00:00.000Z"),
    bettingClosedAt: null,
    startedAt: null,
    crashedAt: null,
    settledAt: null,
    resultsAt: null,
    createdAt: new Date("2026-03-01T00:00:00.000Z"),
    updatedAt: new Date("2026-03-01T00:00:00.000Z"),
    crashMultiplierBp: 250,
  };

  it("hides crash multiplier and seed during BETTING_OPEN", () => {
    const dto = toRoundPublic({
      ...base,
      status: RoundStatus.BETTING_OPEN,
      proof: {
        id: "p1",
        roundId: "rnd_test",
        algorithm: "hilball-crash-v1",
        mathConfigVersion: "math-v1",
        serverSeedHash: "abc",
        serverSeed: "secret-seed",
        crashMultiplierBp: 250,
        revealedAt: null,
        createdAt: base.createdAt,
      },
    });
    assert.equal(dto.crashMultiplierBp, null);
    assert.equal(dto.proof?.serverSeed, null);
    assert.equal(dto.proof?.serverSeedHash, "abc");
  });

  it("reveals seed and crash after RESULTS with revealedAt", () => {
    const dto = toRoundPublic({
      ...base,
      status: RoundStatus.RESULTS,
      crashedAt: new Date("2026-03-01T00:01:00.000Z"),
      proof: {
        id: "p1",
        roundId: "rnd_test",
        algorithm: "hilball-crash-v1",
        mathConfigVersion: "math-v1",
        serverSeedHash: "abc",
        serverSeed: "secret-seed",
        crashMultiplierBp: 250,
        revealedAt: new Date("2026-03-01T00:01:00.000Z"),
        createdAt: base.createdAt,
      },
    });
    assert.equal(dto.crashMultiplierBp, 250);
    assert.equal(dto.proof?.serverSeed, "secret-seed");
  });
});
