import { Controller, Get } from "@nestjs/common";
import type { ProductGates } from "@hilball/shared-types";

/**
 * Product gates — real-money remains hard-disabled in Phase 1.
 */
@Controller("product-gates")
export class ProductGatesController {
  @Get()
  getGates(): ProductGates {
    return {
      realMoneyEnabled: false,
      demoPlayEnabled: true,
      paymentsEnabled: false,
    };
  }
}
