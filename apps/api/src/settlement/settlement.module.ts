import { Module } from "@nestjs/common";
import { SettlementContractsService } from "./settlement.contracts";

/**
 * Settlement contracts boundary for the API process.
 * Actual settlement runs in apps/settlement-worker; admins cannot pick winners
 * or alter active round crash outcomes through this module.
 */
@Module({
  providers: [SettlementContractsService],
  exports: [SettlementContractsService],
})
export class SettlementModule {}
