import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { WalletModule } from "../wallet/wallet.module";
import { BetsController } from "./bets.controller";
import { BetsService } from "./bets.service";

@Module({
  imports: [AuthModule, WalletModule],
  controllers: [BetsController],
  providers: [BetsService],
  exports: [BetsService],
})
export class BetsModule {}
