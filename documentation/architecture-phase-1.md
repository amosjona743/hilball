# Phase 1 architecture notes

## Authority

- Server owns round outcomes, cash-outs, and wallet settlements.
- Client `game-renderer` animation is cosmetic and never decides money.

## Money

- All monetary fields are integer **minor units**.
- Ledger entries are signed integers with idempotency keys.

## Services

| Service | Role in Phase 1 |
|---------|-----------------|
| `api` | NestJS HTTP skeleton, health, Prisma models |
| `round-engine` | Crash-point sampling stub |
| `settlement-worker` | Demo settlement gate stub |
| `player-web` / `admin-web` | Next.js scaffolds |

## Data stores

- PostgreSQL: users, wallets, ledger, rounds, bets, cash-outs, configs, audit logs
- Redis: reserved for later round fan-out / presence (Compose service present)
