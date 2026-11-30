import { Module } from "@nestjs/common";
import { HealthController } from "./health/health.controller";
import { HealthService } from "./health/health.service";
import { PrismaModule } from "./prisma/prisma.module";
import { ProductGatesController } from "./product-gates/product-gates.controller";

@Module({
  imports: [PrismaModule],
  controllers: [HealthController, ProductGatesController],
  providers: [HealthService],
})
export class AppModule {}
