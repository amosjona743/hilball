import { Module } from "@nestjs/common";
import { AuditService } from "./audit.service";

/**
 * Audit service boundary — structured append-only event reads/writes.
 * Admins cannot delete or rewrite history through this module.
 */
@Module({
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
