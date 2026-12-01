import { Module } from "@nestjs/common";
import { LedgerService } from "./ledger.service";

/**
 * Ledger service boundary — idempotent DEMO posts via @hilball/wallet-ledger
 * and read-only operational records for admin. No silent balance mutation API.
 */
@Module({
  providers: [LedgerService],
  exports: [LedgerService],
})
export class LedgerModule {}
