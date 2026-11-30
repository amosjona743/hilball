import { Module } from "@nestjs/common";
import { BetsModule } from "../bets/bets.module";
import { RoundsModule } from "../rounds/rounds.module";
import { WalletModule } from "../wallet/wallet.module";
import { RedisRoundSubscriber } from "./redis-round-subscriber";
import { RoundEventBus } from "./round-event-bus";
import { RoundSyncGateway } from "./round-sync.gateway";

@Module({
  imports: [RoundsModule, BetsModule, WalletModule],
  providers: [RoundEventBus, RedisRoundSubscriber, RoundSyncGateway],
  exports: [RoundEventBus, RedisRoundSubscriber],
})
export class RealtimeModule {}
