import { Module } from "@nestjs/common";
import { AccountsModule } from "./accounts/accounts.module";
import { AdminModule } from "./admin/admin.module";
import { AuditModule } from "./audit/audit.module";
import { AuthModule } from "./auth/auth.module";
import { BetsModule } from "./bets/bets.module";
import { HealthController } from "./health/health.controller";
import { HealthService } from "./health/health.service";
import { HistoryModule } from "./history/history.module";
import { LedgerModule } from "./ledger/ledger.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { PaymentsModule } from "./payments/payments.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ProductGatesController } from "./product-gates/product-gates.controller";
import { RealtimeModule } from "./realtime/realtime.module";
import { RgModule } from "./rg/rg.module";
import { RoundsModule } from "./rounds/rounds.module";
import { SettlementModule } from "./settlement/settlement.module";
import { SupportModule } from "./support/support.module";
import { WalletModule } from "./wallet/wallet.module";

/**
 * Service separation (Phase 6):
 * auth, accounts, rounds, betting (bets), ledger, payments (stub), settlement (contracts),
 * history, notifications, support, RG, admin, audit — extend in place; real money stays off.
 */
@Module({
  imports: [
    PrismaModule,
    NotificationsModule,
    AuthModule,
    AccountsModule,
    RoundsModule,
    WalletModule,
    LedgerModule,
    BetsModule,
    RealtimeModule,
    HistoryModule,
    SettlementModule,
    SupportModule,
    AuditModule,
    AdminModule,
    RgModule,
    PaymentsModule,
  ],
  controllers: [HealthController, ProductGatesController],
  providers: [HealthService],
})
export class AppModule {}
