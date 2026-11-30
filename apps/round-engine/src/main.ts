import { loadConfig } from "@hilball/configuration";
import { sampleCrashPointBp } from "@hilball/game-math";
import { RoundStatus } from "@hilball/shared-types";

/**
 * Round engine stub.
 * Owns round lifecycle placeholders; real Redis / WS fan-out comes later.
 * Client animation never decides money.
 */
function main() {
  const config = loadConfig();
  const crashBp = sampleCrashPointBp(Date.now());

  // eslint-disable-next-line no-console
  console.log(
    JSON.stringify({
      service: "round-engine",
      status: RoundStatus.WAITING,
      sampleCrashBp: crashBp,
      realMoneyEnabled: config.realMoneyEnabled,
      redisUrlConfigured: Boolean(config.redisUrl),
    }),
  );
}

main();
