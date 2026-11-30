import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { HealthController } from "./health/health.controller";
import { HealthService } from "./health/health.service";
import { NotificationsModule } from "./notifications/notifications.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ProductGatesController } from "./product-gates/product-gates.controller";
import { RoundsModule } from "./rounds/rounds.module";

@Module({
  imports: [PrismaModule, NotificationsModule, AuthModule, RoundsModule],
  controllers: [HealthController, ProductGatesController],
  providers: [HealthService],
})
export class AppModule {}
