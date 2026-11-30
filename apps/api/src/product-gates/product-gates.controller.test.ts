import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ProductGatesController } from "./product-gates.controller";

describe("ProductGatesController", () => {
  it("always reports realMoneyEnabled false", () => {
    const controller = new ProductGatesController();
    const gates = controller.getGates();
    assert.equal(gates.realMoneyEnabled, false);
    assert.equal(gates.demoPlayEnabled, true);
  });
});
