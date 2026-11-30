import { Module } from "@nestjs/common";
import { AdminModule } from "./admin/admin.module";
import { AuthModule } from "./auth/auth.module";
import { HealthController } from "./health/health.controller";
import { HealthService } from "./health/health.service";
import { HistoryModule } from "./history/history.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { PaymentsModule } from "./payments/payments.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ProductGatesController } from "./product-gates/product-gates.controller";
import { RgModule } from "./rg/rg.module";
import { RoundsModule } from "./rounds/rounds.module";

@Module({
  imports: [
    PrismaModule,
    NotificationsModule,
    AuthModule,
    RoundsModule,
    HistoryModule,
    AdminModule,
    RgModule,
    PaymentsModule,
  ],
  controllers: [HealthController, ProductGatesController],
  providers: [HealthService],
})
export class AppModule {}
