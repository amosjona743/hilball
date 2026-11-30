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
| `GET /product-gates` | `realMoneyEnabled: false` |
| `GET /rounds/math-config` | `math-v1`, `realMoneyEnabled: false` |
| Auth register/login | Demo account only |
| `POST /rounds/bets` | `501` until betting ships |

## Rollback

1. Redeploy previous known-good image/SHA
2. Do **not** reverse-migrate unless a forward fix is impossible
3. Confirm `/product-gates` still reports real money off

## Incident notes

- Prefer pausing new deploys over flipping any real-money flag
- Capture API logs with secrets redacted (`redactSecrets`)
- Round fairness issues: preserve `round_outcome_proofs` rows for verification
