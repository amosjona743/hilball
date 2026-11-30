# Real-money policy

HILBALL is a **demo / free-play** product until external approvals are complete.

## Rules

1. `realMoneyEnabled` is hard-disabled in API product gates and configuration loaders.
2. `paymentsEnabled` is hard-disabled; `@hilball/payments` always returns `DisabledPaymentProvider`.
3. `WalletMode.REAL` exists in the database enum for forward compatibility only.
4. Wallet ledger helpers throw if called with a non-DEMO wallet; double-entry posts are demo-only.
5. Settlement worker asserts DEMO mode on boot and refuses to start if `realMoneyEnabled` is true.
6. Auth registration rejects `isDemoAccount: false` while the gate is off; new users get DEMO wallets.
7. Admin finance reads summarize DEMO wallets only.
8. Do not claim production-ready real-money capability.

## Before enabling real money (future)

Documented completion is required for:

- Applicable gambling / gaming licences
- Independent game mathematics / RNG certification where required
- Payment / wallet provider approvals
- Separate production wallet isolation reviews

Track details in:

- [outstanding-external-approvals.md](./outstanding-external-approvals.md)
- [production-readiness-checklist.md](./production-readiness-checklist.md) (section B)
- [security-notes.md](./security-notes.md)

Until then, only DEMO play paths may be exercised. **This repository does not claim real-money readiness.**
