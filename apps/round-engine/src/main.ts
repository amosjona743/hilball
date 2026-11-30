import { loadConfig } from "@hilball/configuration";
import { PrismaClient } from "@prisma/client";
import { InMemoryRoundBroadcast, RedisRoundBroadcast } from "./broadcast.js";
import { RoundEngine } from "./engine.js";
import { PrismaRoundStore } from "./prisma-store.js";
import { PRODUCTION_TIMING } from "./timing.js";

/**
 * Round engine entrypoint.
 * Owns round lifecycle; client animation never decides money.
 * Real-money remains disabled via configuration gates.
 */
async function main() {
  const config = loadConfig();
  if (config.realMoneyEnabled) {
    throw new Error("refusing to start: realMoneyEnabled must stay false");
  }

  const prisma = new PrismaClient({ datasources: { db: { url: config.databaseUrl } } });
  await prisma.$connect();

  const memory = new InMemoryRoundBroadcast();
  // Redis pub/sub stub for Phase 8 WS gateway — uses a no-op publisher until a client is wired.
  const redisStub = new RedisRoundBroadcast(async (channel, payload) => {
    // Mirror to stdout for local observability; replace with ioredis PUBLISH later.
    // eslint-disable-next-line no-console
    console.log(JSON.stringify({ channel, payload: JSON.parse(payload) }));
  });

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
  });

  const shutdown = async () => {
    engine.stop();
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
