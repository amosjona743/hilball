import { loadConfig } from "@hilball/configuration";
import { WalletMode } from "@hilball/shared-types";
import { IdempotentLedger, assertDemoOnly } from "@hilball/wallet-ledger";
import { PrismaClient } from "@prisma/client";
import { PrismaLedgerStore } from "./prisma-ledger.js";
import { PrismaSettlementStore } from "./prisma-store.js";
import { settlePendingRounds } from "./settle.js";

const POLL_MS = Number(process.env.SETTLEMENT_POLL_MS ?? 2_000);
const BATCH_SIZE = Number(process.env.SETTLEMENT_BATCH_SIZE ?? 20);

/**
 * Settlement worker — demo wallets only.
 * Polls for rounds needing ledger settlement and posts idempotent
 * double-entry journal entries in integer minor units.
 * Real-money settlement is intentionally blocked.
 */
async function main() {
  const config = loadConfig();
  if (config.realMoneyEnabled) {
    throw new Error("refusing to start: realMoneyEnabled must stay false");
  }
  assertDemoOnly(WalletMode.DEMO);

  const prisma = new PrismaClient({ datasources: { db: { url: config.databaseUrl } } });
  await prisma.$connect();

  const ledger = new IdempotentLedger(new PrismaLedgerStore(prisma));
  const store = new PrismaSettlementStore(prisma);

  let stopped = false;
  const shutdown = async () => {
    stopped = true;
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
      service: "settlement-worker",
      realMoneyEnabled: config.realMoneyEnabled,
      demoPlayEnabled: config.demoPlayEnabled,
      pollMs: POLL_MS,
      batchSize: BATCH_SIZE,
      message: "Settlement worker ready (idempotent demo ledger).",
    }),
  );

  while (!stopped) {
    try {
      const reports = await settlePendingRounds(ledger, store, BATCH_SIZE);
      if (reports.length > 0) {
        // eslint-disable-next-line no-console
        console.log(
          JSON.stringify({
            event: "settlement_batch",
            count: reports.length,
            rounds: reports.map((r) => ({
              roundId: r.roundId,
              statusAfter: r.statusAfter,
              bets: r.bets.length,
            })),
          }),
        );
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(
        JSON.stringify({
          event: "settlement_error",
          error: err instanceof Error ? err.message : String(err),
        }),
      );
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
