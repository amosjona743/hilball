import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { loadConfig } from "@hilball/configuration";
import { ROUNDS_REDIS_CHANNEL, type MultiplierTickMessage, type RoundLifecycleMessage } from "@hilball/shared-types";
import { Redis } from "ioredis";
import { BetsService } from "../bets/bets.service";
import { RoundEventBus } from "./round-event-bus";

function isTick(value: unknown): value is MultiplierTickMessage {
  return (
    !!value &&
    typeof value === "object" &&
    (value as MultiplierTickMessage).type === "multiplier_tick"
  );
}

function isLifecycle(value: unknown): value is RoundLifecycleMessage {
  return (
    !!value &&
    typeof value === "object" &&
    (value as RoundLifecycleMessage).type === "round_lifecycle"
  );
}

/**
 * Subscribes to Redis `hilball:rounds` and fans out to RoundEventBus.
 * Also drives DEMO auto cash-out + lost-bet settlement on lifecycle edges.
 * Degrades gracefully when Redis is unavailable (snapshot restore still works).
 */
@Injectable()
export class RedisRoundSubscriber implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisRoundSubscriber.name);
  private subscriber: Redis | null = null;
  private readonly pendingSettlement = new Set<string>();

  constructor(
    private readonly bus: RoundEventBus,
    private readonly bets: BetsService,
  ) {}

  async onModuleInit(): Promise<void> {
    const { redisUrl } = loadConfig();
    try {
      this.subscriber = new Redis(redisUrl, {
        maxRetriesPerRequest: 1,
        enableReadyCheck: true,
        lazyConnect: true,
      });
      this.subscriber.on("error", (err) => {
        this.logger.warn(`Redis subscriber error: ${err.message}`);
      });
      await this.subscriber.connect();
      await this.subscriber.subscribe(ROUNDS_REDIS_CHANNEL);
      this.subscriber.on("message", (_channel, payload) => {
        this.handlePayload(payload);
      });
      this.logger.log(`Subscribed to ${ROUNDS_REDIS_CHANNEL}`);
    } catch (err) {
      this.logger.warn(
        `Redis unavailable — WS will restore snapshots from DB but will not stream ticks (${err instanceof Error ? err.message : err})`,
      );
      if (this.subscriber) {
        this.subscriber.disconnect();
        this.subscriber = null;
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.subscriber) {
      try {
        await this.subscriber.quit();
      } catch {
        this.subscriber.disconnect();
      }
      this.subscriber = null;
    }
  }

  /** Test / in-process injection. */
  ingest(payload: string | RoundLifecycleMessage | MultiplierTickMessage): void {
    if (typeof payload === "string") {
      this.handlePayload(payload);
      return;
    }
    this.dispatch(payload);
  }

  private handlePayload(payload: string): void {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (isTick(parsed) || isLifecycle(parsed)) {
        this.dispatch(parsed);
      }
    } catch (err) {
      this.logger.warn(`Ignoring bad round payload: ${err instanceof Error ? err.message : err}`);
    }
  }

  private dispatch(message: MultiplierTickMessage | RoundLifecycleMessage): void {
    this.bus.publish(message);
    void this.sideEffects(message);
  }

  private async sideEffects(message: MultiplierTickMessage | RoundLifecycleMessage): Promise<void> {
    try {
      if (message.type === "multiplier_tick") {
        await this.bets.autoCashOutAtMultiplier(message.roundId, message.multiplierBp);
        return;
      }
      if (
        message.event === "crashed" ||
        message.event === "settlement" ||
        message.event === "results"
      ) {
        if (this.pendingSettlement.has(message.roundId)) return;
        this.pendingSettlement.add(message.roundId);
        try {
          await this.bets.settleLostBetsForRound(message.roundId);
        } finally {
          // Keep id briefly to avoid double settlement across crashed+settlement events.
          setTimeout(() => this.pendingSettlement.delete(message.roundId), 60_000).unref?.();
        }
      }
    } catch (err) {
      this.logger.warn(`Demo settlement side-effect failed: ${err instanceof Error ? err.message : err}`);
    }
  }
}
