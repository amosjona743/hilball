# Architecture — Phase 6 (admin console + backend service separation)

## Goals

- Expand `admin-web` into a protected operations console (overview, users, KYC, records, finance/GGR, support, RG, health, audit, settings).
- Make Nest API service boundaries explicit: auth, accounts, rounds, betting, ledger, payments stub, settlement contracts, history, notifications, support, RG, admin, audit.
- Keep real-money deposits, withdrawals, and wagering **disabled** with honest unavailable / not-activated states.
- Admins cannot pick winners, alter active round results, or silently mutate balances.

## Service map

| Boundary | Location | Notes |
|----------|----------|-------|
| auth | `apps/api/src/auth` | Player sessions (existing) |
| accounts | `apps/api/src/accounts` | Admin user / KYC reads + status notes |
| rounds | `apps/api/src/rounds` + `apps/round-engine` | Server-authoritative lifecycle |
| betting | `apps/api/src/bets` | DEMO bets only |
| ledger | `apps/api/src/ledger` + `@hilball/wallet-ledger` | Atomic + idempotent DEMO posts; admin reads |
| payments | `apps/api/src/payments` + `@hilball/payments` | Stub / disabled provider |
| settlement | `apps/api/src/settlement` contracts + `apps/settlement-worker` | Worker settles; admin cannot rewrite outcomes |
| history | `apps/api/src/history` | Player history |
| notifications | `apps/api/src/notifications` | Email/SMS providers |
| support | `apps/api/src/support` | Tickets (no money mutation) |
| RG | `apps/api/src/rg` | Player limits / exclusion |
| admin | `apps/api/src/admin` + `apps/admin-web` | RBAC console |
| audit | `apps/api/src/audit` | Append-only logs |

## GGR definition

`DEMO GGR = sum(DEMO bet stakeMinor) − sum(DEMO cash-out payoutMinor)`.

Real-money GGR is always `null` / not activated while payments and real wagering stay off.

## Admin hard denies

- No crash multiplier / seed writes from admin settings.
- No silent balance adjustments from admin settings.
- Round pause only affects opening **new** rounds.

## WS / timing contracts

Exposed via `GET /admin/health` and `GET /admin/settings`: betting 15s, countdown 3s, results 5s, channel `hilball:rounds`, path `/rounds/sync`.
