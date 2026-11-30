import { loadConfig } from "@hilball/configuration";
import { ROUNDS_PAUSED_CONFIG_KEY, ROUNDS_REDIS_CHANNEL } from "@hilball/shared-types";
import { PrismaClient } from "@prisma/client";
import { Redis } from "ioredis";
import { InMemoryRoundBroadcast, RedisRoundBroadcast } from "./broadcast.js";
import { RoundEngine } from "./engine.js";
import { PrismaRoundStore } from "./prisma-store.js";
import { PRODUCTION_TIMING } from "./timing.js";

/**
 * Round engine entrypoint.
 * Owns round lifecycle; client animation never decides money.
 * Publishes ticks/lifecycle to Redis `hilball:rounds` for Phase 8 WS gateway.
 * Real-money remains disabled via configuration gates.
 * Honors admin `rounds.paused` GameConfig before opening new rounds.
 */
async function main() {
  const config = loadConfig();
  if (config.realMoneyEnabled) {
    throw new Error("refusing to start: realMoneyEnabled must stay false");
  }
  if (config.paymentsEnabled) {
    throw new Error("refusing to start: paymentsEnabled must stay false");
  }

  const prisma = new PrismaClient({ datasources: { db: { url: config.databaseUrl } } });
  await prisma.$connect();

  const memory = new InMemoryRoundBroadcast();

  let redis: Redis | null = null;
  let redisPublish: (channel: string, payload: string) => Promise<unknown> = async (
    channel,
    payload,
  ) => {
    // eslint-disable-next-line no-console
    console.log(JSON.stringify({ channel, payload: JSON.parse(payload), transport: "stdout-fallback" }));
  };

  try {
    redis = new Redis(config.redisUrl, {
      maxRetriesPerRequest: 1,
      lazyConnect: true,
      enableReadyCheck: true,
    });
    redis.on("error", (err) => {
      // eslint-disable-next-line no-console
      console.warn("[round-engine] redis error", err.message);
    });
    await redis.connect();
    const client = redis;
    redisPublish = async (channel, payload) => client.publish(channel, payload);
    // eslint-disable-next-line no-console
    console.log(JSON.stringify({ service: "round-engine", redis: "connected", channel: ROUNDS_REDIS_CHANNEL }));
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn(
      "[round-engine] Redis unavailable — broadcasting to stdout only",
      err instanceof Error ? err.message : err,
    );
    if (redis) {
      redis.disconnect();
      redis = null;
    }
  }

  const redisStub = new RedisRoundBroadcast(redisPublish, ROUNDS_REDIS_CHANNEL);

  const broadcast = {
    async publishTick(message: Parameters<InMemoryRoundBroadcast["publishTick"]>[0]) {
      await memory.publishTick(message);
      await redisStub.publishTick(message);
    },
    async publishLifecycle(message: Parameters<InMemoryRoundBroadcast["publishLifecycle"]>[0]) {
      await memory.publishLifecycle(message);
      await redisStub.publishLifecycle(message);
    },
  };

  const engine = new RoundEngine({
    store: new PrismaRoundStore(prisma),
    broadcast,
    timing: PRODUCTION_TIMING,
    isPaused: async () => {
      const row = await prisma.gameConfig.findUnique({
        where: { key: ROUNDS_PAUSED_CONFIG_KEY },
      });
      if (!row?.value || typeof row.value !== "object") return false;
      return (row.value as { paused?: unknown }).paused === true;
    },
  });

  const shutdown = async () => {
    engine.stop();
    if (redis) {
      try {
        await redis.quit();
      } catch {
        redis.disconnect();
      }
    }
    await prisma.$disconnect();
  };
  process.on("SIGINT", () => {
    void shutdown().finally(() => process.exit(0));
  });
  process.on("SIGTERM", () => {
    void shutdown().finally(() => process.exit(0));
  });

  // eslint-disable-next-line no-console
  console.log(
    JSON.stringify({
      service: "round-engine",
      realMoneyEnabled: config.realMoneyEnabled,
      redisUrlConfigured: Boolean(config.redisUrl),
      redisConnected: Boolean(redis),
      channel: ROUNDS_REDIS_CHANNEL,
      timing: PRODUCTION_TIMING,
    }),
  );

  await engine.run();
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
