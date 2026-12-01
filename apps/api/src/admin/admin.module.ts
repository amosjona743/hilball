import { Module } from "@nestjs/common";
import { AccountsModule } from "../accounts/accounts.module";
import { AuditModule } from "../audit/audit.module";
import { HealthService } from "../health/health.service";
import { LedgerModule } from "../ledger/ledger.module";
import { SettlementModule } from "../settlement/settlement.module";
import { SupportModule } from "../support/support.module";
import { AdminController } from "./admin.controller";
import { AdminJwtGuard } from "./admin-jwt.guard";
import { AdminRolesGuard } from "./admin-roles.guard";
import { AdminService } from "./admin.service";

@Module({
  imports: [AccountsModule, AuditModule, LedgerModule, SupportModule, SettlementModule],
  controllers: [AdminController],
  providers: [AdminService, AdminJwtGuard, AdminRolesGuard, HealthService],
  exports: [AdminService, AdminJwtGuard, AdminRolesGuard],
})
export class AdminModule {}
