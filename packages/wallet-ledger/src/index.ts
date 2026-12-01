/**
 * Wallet / double-entry ledger for HILBALL.
 *
 * Demo wallets are fully isolated from real-money wallets.
 * Real-money paths are disabled — do not enable WalletMode.REAL
 * until licences, certification, and provider approvals are documented.
 *
 * FREE DEMO / VIRTUAL CREDITS (Phase 9) use WalletMode.DEMO only.
 * All balances and mutations use integer minor units (no floats).
 */

export {
  assertDemoOnly,
  applyHold,
  releaseHold,
  creditWin,
  forfeitHold,
  creditAvailable,
  applyJournalToBalance,
  type WalletBalance,
} from "./balances.js";

export {
  assertPositiveMinor,
  assertNonNegativeMinor,
  sumMinor,
} from "./money.js";

export {
  debit,
  credit,
  assertBalanced,
  netDelta,
  betHoldPosting,
  betCancelPosting,
  betWinPosting,
  betLossPosting,
  demoTopUpPosting,
  type LedgerAccount,
  type JournalLine,
  type JournalPosting,
} from "./journal.js";

export {
  betHoldKey,
  betCancelKey,
  betWinKey,
  betLossKey,
  legacyBetWinKey,
  legacyBetLossKey,
  demoTopUpKey,
  roundSettlementKey,
} from "./keys.js";

export {
  IdempotentLedger,
  InMemoryLedgerStore,
  draftDemoTopUp,
  type LedgerStore,
  type LedgerPostResult,
  type PostedLedgerEntry,
} from "./ledger.js";

export {
  DEMO_VIRTUAL_CREDITS_MINOR,
  applyDemoTopUp,
  toWalletPublic,
  type DemoWalletPort,
} from "./demo-port.js";
