import { Module } from "@nestjs/common";
import { AdminController } from "./admin.controller";
import { AdminJwtGuard } from "./admin-jwt.guard";
import { AdminRolesGuard } from "./admin-roles.guard";
import { AdminService } from "./admin.service";

@Module({
  controllers: [AdminController],
  providers: [AdminService, AdminJwtGuard, AdminRolesGuard],
  exports: [AdminService, AdminJwtGuard, AdminRolesGuard],
})
export class AdminModule {}
