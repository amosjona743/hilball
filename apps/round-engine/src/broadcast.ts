import type { MultiplierTickMessage, RoundLifecycleMessage } from "@hilball/shared-types";

/**
 * Multiplier tick / lifecycle broadcast interface.
 * Phase 8: API WS gateway subscribes to Redis `hilball:rounds` (see ROUNDS_REDIS_CHANNEL).
 */
export interface RoundBroadcast {
  publishTick(message: MultiplierTickMessage): Promise<void>;
  publishLifecycle(message: RoundLifecycleMessage): Promise<void>;
}

export class InMemoryRoundBroadcast implements RoundBroadcast {
  readonly ticks: MultiplierTickMessage[] = [];
  readonly lifecycle: RoundLifecycleMessage[] = [];

  async publishTick(message: MultiplierTickMessage): Promise<void> {
    this.ticks.push(message);
  }

  async publishLifecycle(message: RoundLifecycleMessage): Promise<void> {
    this.lifecycle.push(message);
  }
}

/**
 * Redis pub/sub stub. Publishes JSON to channel `hilball:rounds` when a client is provided.
 * Without Redis, messages are only logged — never blocks round authority.
 */
export class RedisRoundBroadcast implements RoundBroadcast {
  constructor(
    private readonly publish: (channel: string, payload: string) => Promise<unknown>,
    private readonly channel = "hilball:rounds",
  ) {}

  async publishTick(message: MultiplierTickMessage): Promise<void> {
    await this.safePublish(message);
  }

  async publishLifecycle(message: RoundLifecycleMessage): Promise<void> {
    await this.safePublish(message);
  }

  private async safePublish(message: MultiplierTickMessage | RoundLifecycleMessage): Promise<void> {
    try {
      await this.publish(this.channel, JSON.stringify(message));
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn("[round-engine] broadcast publish failed", err);
    }
  }
}
