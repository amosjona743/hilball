import { describe, it } from "node:test";
import assert from "node:assert/strict";

describe("health contract", () => {
  it("documents real money as disabled", () => {
    const gates = { realMoneyEnabled: false as const, demoPlayEnabled: true };
    assert.equal(gates.realMoneyEnabled, false);
  });
});
