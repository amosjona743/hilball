# Architecture — Phase 10–12 (history, admin RBAC, RG, payments disabled)

## Goals

- Player bet + ledger history for authenticated DEMO accounts
- Separate `admin-web` console with role-based access control
- Responsible gaming limits, cool-off, and self-exclusion
- Payment provider abstraction that stays **DISABLED** with real-money

## Surfaces

| Surface | Notes |
|---------|-------|
| `GET /history/bets` · `GET /history/ledger` | Player JWT required |
| `POST /admin/auth/login` · `GET /admin/auth/me` | Separate `AdminUser` identities |
| `GET /admin/rounds` · `POST /admin/rounds/pause` | RBAC `rounds:read` / `rounds:pause` |
| `GET /admin/finance/summary` | RBAC `finance:read`, DEMO-only |
| `GET /admin/compliance/rg` | RBAC `compliance:read` |
| `GET/PATCH /responsible-gaming*` | Player voluntary limits + exclusion |
| `GET /payments/status` · `POST /payments/intents` | Always disabled / 403 |

## Admin RBAC

Roles: `SUPER_ADMIN`, `OPERATIONS`, `FINANCE_READ`, `COMPLIANCE`, `SUPPORT_READ`.

Admin JWTs use `kind: "admin"` and are rejected by the player JWT verifier (and vice versa).

Bootstrap: set `ADMIN_BOOTSTRAP_EMAIL` + `ADMIN_BOOTSTRAP_PASSWORD` in non-production to create the first `SUPER_ADMIN` when none exist.

## Round pause

Admin writes `GameConfig` key `rounds.paused`. The round-engine polls this flag and waits before opening a new round; in-flight rounds still complete.

## Payments

Package `@hilball/payments` exposes `getPaymentProvider()` → `DisabledPaymentProvider`. Product gates report `paymentsEnabled: false`. Attempted intents are audited as `PAYMENT_ATTEMPT_BLOCKED`.

## Real money

Still disabled. See [real-money-policy.md](./real-money-policy.md).
