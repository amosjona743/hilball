import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { RgController } from "./rg.controller";
import { RgService } from "./rg.service";

@Module({
  imports: [AuthModule],
  controllers: [RgController],
  providers: [RgService],
  exports: [RgService],
})
export class RgModule {}
