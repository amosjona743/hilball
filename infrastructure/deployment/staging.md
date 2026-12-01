# Staging runbook (demo)

Companion to [README.md](./README.md). Keep this short and operational.

## Preconditions

- [ ] Secrets rotated (JWT, DB, Redis)
- [ ] TLS certificates valid for API + player-web (+ admin-web if exposed)
- [ ] `REAL_MONEY_ENABLED=false` in the secret store
- [ ] Migrations applied (`pnpm db:migrate:deploy`)
- [ ] CI green on the deployed SHA

## Boot order

1. Postgres healthy
2. Redis healthy
3. Run migrations
4. Start `api`
5. Start `round-engine`
6. Start `settlement-worker` (DEMO assert on boot)
7. Start `player-web` / `admin-web`

## Verify

| Check | Expect |
|-------|--------|
| `GET /health` | `status` ok/degraded; `details.realMoneyEnabled === false` |
| `GET /product-gates` | `realMoneyEnabled: false`, `paymentsEnabled: false` |
| `GET /rounds/math-config` | `math-v1`, `realMoneyEnabled: false` |
| Auth register/login | Demo account only (`isDemoAccount: true`) |
| `POST /bets` · `POST /bets/:id/cashout` | DEMO only; server-authoritative multiplier |
| `WS /rounds/sync?access_token=` | `hello` + `round_snapshot` (+ ticks when Redis up) |
| `POST /payments/intents` | `403` payments disabled |
| Admin bootstrap | `ADMIN_BOOTSTRAP_*` creates first `SUPER_ADMIN` in non-prod |

### Local smoke notes

- Compose boots Postgres + Redis + API; run `round-engine`, `settlement-worker`, `player-web`, and `admin-web` via `pnpm dev:*` (or extend Compose) for a full FREE DEMO loop.
- If Docker is unavailable, Option B in the root README (local Postgres/Redis + `pnpm dev:*`) is equivalent for demo smoke.
- API and settlement-worker must share `@hilball/wallet-ledger` idempotency keys (`bet:<id>:win` / `bet:<id>:loss`) so cash-out and crash settlement never double-release holds.

## Rollback

1. Redeploy previous known-good image/SHA
2. Do **not** reverse-migrate unless a forward fix is impossible
3. Confirm `/product-gates` still reports real money off

## Incident notes

- Prefer pausing new deploys over flipping any real-money flag
- Capture API logs with secrets redacted (`redactSecrets`)
- Round fairness issues: preserve `round_outcome_proofs` rows for verification
