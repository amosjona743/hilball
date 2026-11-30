import { Module } from "@nestjs/common";
import { AdminModule } from "./admin/admin.module";
import { AuthModule } from "./auth/auth.module";
import { BetsModule } from "./bets/bets.module";
import { HealthController } from "./health/health.controller";
import { HealthService } from "./health/health.service";
import { HistoryModule } from "./history/history.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { PaymentsModule } from "./payments/payments.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ProductGatesController } from "./product-gates/product-gates.controller";
import { RealtimeModule } from "./realtime/realtime.module";
import { RgModule } from "./rg/rg.module";
import { RoundsModule } from "./rounds/rounds.module";
import { WalletModule } from "./wallet/wallet.module";

@Module({
  imports: [
    PrismaModule,
    NotificationsModule,
    AuthModule,
    RoundsModule,
    WalletModule,
    BetsModule,
    RealtimeModule,
    HistoryModule,
    AdminModule,
    RgModule,
    PaymentsModule,
  ],
  controllers: [HealthController, ProductGatesController],
  providers: [HealthService],
})
export class AppModule {}
