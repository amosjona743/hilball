import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SelfExclusionStatus } from "@hilball/shared-types";
import { toPublic } from "./rg.service";

describe("RG toPublic", () => {
  const base = {
    dailyLossLimitMinor: 1000,
    weeklyLossLimitMinor: null,
    monthlyLossLimitMinor: null,
    sessionLimitMinutes: 60,
    coolOffUntil: null as Date | null,
    selfExcludedUntil: null as Date | null,
    selfExclusionStatus: "NONE" as const,
    updatedAt: new Date("2026-03-01T00:00:00.000Z"),
  };

  it("reports playBlocked during cool-off", () => {
    const now = new Date("2026-03-01T12:00:00.000Z");
    const pub = toPublic(
      {
        ...base,
        coolOffUntil: new Date("2026-03-01T18:00:00.000Z"),
        selfExclusionStatus: "COOL_OFF",
      },
      now,
    );
    assert.equal(pub.playBlocked, true);
    assert.equal(pub.selfExclusionStatus, SelfExclusionStatus.COOL_OFF);
  });

  it("clears playBlocked after cool-off expires", () => {
    const now = new Date("2026-03-02T00:00:00.000Z");
    const pub = toPublic(
      {
        ...base,
        coolOffUntil: new Date("2026-03-01T18:00:00.000Z"),
        selfExclusionStatus: "COOL_OFF",
      },
      now,
    );
    assert.equal(pub.playBlocked, false);
    assert.equal(pub.selfExclusionStatus, SelfExclusionStatus.NONE);
  });

  it("blocks during self-exclusion", () => {
    const now = new Date("2026-03-01T12:00:00.000Z");
    const pub = toPublic(
      {
        ...base,
        selfExcludedUntil: new Date("2026-04-01T00:00:00.000Z"),
        selfExclusionStatus: "SELF_EXCLUDED",
      },
      now,
    );
    assert.equal(pub.playBlocked, true);
    assert.equal(pub.selfExclusionStatus, SelfExclusionStatus.SELF_EXCLUDED);
  });
});
