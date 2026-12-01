import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module";
import { SupportService } from "./support.service";

/**
 * Support tickets service boundary.
 * Ticket actions never mutate balances, round outcomes, or payment state.
 */
@Module({
  imports: [AuditModule],
  providers: [SupportService],
  exports: [SupportService],
})
export class SupportModule {}
