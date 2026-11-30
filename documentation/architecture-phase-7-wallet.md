# Phase 7 architecture — Wallet ledger & settlement

## Packages / services

| Component | Role |
|-----------|------|
| `@hilball/wallet-ledger` | Double-entry journal helpers, balance mutators, idempotent ledger engine (integer minor units) |
| `@hilball/settlement-worker` | Polls settleable rounds; posts win/loss/refund journals; marks bets + rounds settled |

## Money rules

- All amounts are **integer minor units** (no floating-point money).
- Demo wallets only — `WalletMode.REAL` is rejected by ledger helpers and worker boot.
- `realMoneyEnabled` stays `false`.

## Double-entry accounts (logical)

| Account | Meaning |
|---------|---------|
| `available` | Player spendable balance |
| `held` | Funds reserved for open bets |
| `house` | Demo clearing account (not a real-money liability) |

Every posting balances: `sum(debits) === sum(credits)`.

### Operations

| Op | Journal | Idempotency key |
|----|---------|-----------------|
| Reserve bet | Dr available / Cr held | `bet:{id}:hold` |
| Cancel reserve | Dr held / Cr available | `bet:{id}:cancel` |
| Win payout | Dr held / Cr house; Dr house / Cr available (full payout) | `bet:{id}:win` |
| Loss forfeit | Dr held / Cr house | `bet:{id}:loss` |
| Demo top-up | Dr house / Cr available | `wallet:{id}:demo-top-up:{nonce}` |

Replaying a key returns the prior result without mutating balances again.

## Settlement worker flow

1. Load rounds in `CRASHED` / `SETTLEMENT` / unsettled `RESULTS` / `CANCELLED` with open bets.
2. For each bet:
   - `CASHED_OUT` → idempotent win credit using `cash_outs.payoutMinor`
   - `OPEN` on live crash path → forfeit hold, mark `LOST`
   - `OPEN` on `CANCELLED` → release hold, mark `REFUNDED`
3. Mark round `SETTLED` (cancelled rounds stay `CANCELLED`).
4. Safe to re-run — ledger uniqueness on `idempotencyKey` prevents double pay.

Round-engine still advances `SETTLEMENT → RESULTS` without waiting; the worker is re-entrant on `RESULTS` until wallets are settled.

## Persistence

- `wallets.availableMinor` / `heldMinor` — integer balances
- `ledger_entries` — signed available impact, `balanceAfterMinor`, unique `idempotencyKey`, journal lines in metadata
- No schema migration required for Phase 7 (uses existing Phase 1 tables)

## Real money

Blocked at config load, ledger `assertDemoOnly`, and worker startup. Do not enable until licences, certification, and provider approvals are documented.
