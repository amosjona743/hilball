import { loadConfig } from "@hilball/configuration";
import { WalletMode } from "@hilball/shared-types";
import { assertDemoOnly } from "@hilball/wallet-ledger";

/**
 * Settlement worker stub.
 * Demo wallets only. Real-money settlement is intentionally blocked.
 */
function main() {
  const config = loadConfig();
  assertDemoOnly(WalletMode.DEMO);

  // eslint-disable-next-line no-console
  console.log(
    JSON.stringify({
      service: "settlement-worker",
      realMoneyEnabled: config.realMoneyEnabled,
      demoPlayEnabled: config.demoPlayEnabled,
      message: "Settlement worker scaffold ready (no queue consumer yet).",
    }),
  );
}

main();
