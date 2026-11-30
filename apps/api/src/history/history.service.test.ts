import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { HistoryService } from "./history.service";

describe("HistoryService mapping", () => {
  it("maps bet rows with optional cash-out", async () => {
    const prisma = {
      bet: {
        findMany: async () => [
          {
            id: "bet_1",
            roundId: "rnd_1",
            panelIndex: 0,
            stakeMinor: 500,
            status: "CASHED_OUT",
            autoCashOutBp: 200,
            createdAt: new Date("2026-03-01T12:00:00.000Z"),
            cashOuts: [{ multiplierBp: 185, payoutMinor: 925 }],
            round: { crashMultiplierBp: 250, status: "RESULTS" },
            wallet: { mode: "DEMO" },
          },
          {
            id: "bet_2",
            roundId: "rnd_2",
            panelIndex: 1,
            stakeMinor: 100,
            status: "LOST",
            autoCashOutBp: null,
            createdAt: new Date("2026-03-01T12:05:00.000Z"),
            cashOuts: [],
            round: { crashMultiplierBp: 110, status: "RESULTS" },
            wallet: { mode: "DEMO" },
          },
        ],
      },
      ledgerEntry: { findMany: async () => [] },
    };

    const service = new HistoryService(prisma as never);
    const rows = await service.getBetHistory("user_1", 10);
    assert.equal(rows.length, 2);
    assert.equal(rows[0]?.payoutMinor, 925);
    assert.equal(rows[0]?.cashOutMultiplierBp, 185);
    assert.equal(rows[1]?.payoutMinor, null);
    assert.equal(rows[1]?.walletMode, "DEMO");
  });
});
