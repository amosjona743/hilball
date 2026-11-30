# Real-money policy (Phase 1)

HILBALL Phase 1 is a **demo / free-play scaffold**.

## Rules

1. `realMoneyEnabled` is hard-disabled in API product gates and configuration loaders.
2. `WalletMode.REAL` exists in the database enum for forward compatibility only.
3. Wallet ledger helpers throw if called with a non-DEMO wallet.
4. Settlement worker asserts DEMO mode on boot.
5. Do not claim production-ready real-money capability.

## Before enabling real money (future)

Documented completion is required for:

- Applicable gambling / gaming licences
- Independent game mathematics / RNG certification where required
- Payment / wallet provider approvals
- Separate production wallet isolation reviews

Until then, only DEMO play paths may be exercised.
