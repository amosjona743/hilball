# HILBALL

**One Ball. Endless Momentum.**

Mobile-first real-time multiplayer crash game platform. Phase 3 adds server-authoritative round lifecycle and auditable crash mathematics on top of Phase 1–2 auth + monorepo foundations.

## Status

- **Demo play:** enabled (accounts + demo wallets)
- **Real money:** **disabled** — not production-ready; requires licences, certification, and provider approvals before any real-money path is turned on
- Financial amounts use **integer minor units** (no floating-point money)
- Round outcomes are **server-authoritative**; client animation never decides money

## Monorepo layout

```
apps/
  player-web/          # Next.js player client (auth pages)
  admin-web/           # Next.js admin console (stub)
  api/                 # NestJS API + Prisma + auth + rounds reads
  round-engine/        # Round lifecycle state machine
  settlement-worker/   # Settlement worker stub
packages/
  game-math/           # CSPRNG crash math, RTP, verify helpers
  game-renderer/       # Client render stub
  wallet-ledger/       # Demo wallet / ledger helpers
  shared-types/        # Shared TS types
  ui/                  # Design token stub (black/gold)
  validation/          # Auth + stake validators
  security/            # Password hashing, JWT, tokens
  configuration/
infrastructure/
  docker/              # Compose: Postgres, Redis, API
```

## Prerequisites

- Node.js 20+
- [pnpm](https://pnpm.io) 10+
- Docker + Docker Compose (for Postgres/Redis/API stack)

## Quick start

```bash
cp .env.example .env
pnpm install
pnpm -r --filter "./packages/**" run build
pnpm db:generate
```

### Option A — Docker Compose (recommended)

```bash
docker compose -f infrastructure/docker/docker-compose.yml up --build
curl http://localhost:3001/health
```

### Option B — Local services

1. Start Postgres and Redis (Compose can run only those two services).
2. Apply migrations and start the API:

```bash
pnpm db:migrate:deploy
pnpm dev:api
```

Round engine (separate process; needs migrated Postgres):

```bash
pnpm dev:round-engine
```

Player web (auth UI):

```bash
pnpm dev:player
```

Open http://localhost:3000 — register / login / forgot-password.

## Try rounds locally

With the API on `:3001` (and optionally `pnpm dev:round-engine` writing rounds):

```bash
curl -s http://localhost:3001/rounds/current
curl -s 'http://localhost:3001/rounds/history?limit=10'
curl -s http://localhost:3001/rounds/math-config
```

OpenAPI: http://localhost:3001/docs

## Scripts

| Script | Purpose |
|--------|---------|
| `pnpm typecheck` | Typecheck all packages/apps |
| `pnpm test` | Run package/app unit tests |
| `pnpm build` | Build all packages/apps with a build script |
| `pnpm db:migrate` | Prisma migrate (dev) |
| `pnpm db:migrate:deploy` | Prisma migrate deploy |

## API

- `GET /health` — liveness + DB check; reports `realMoneyEnabled: false`
- `GET /product-gates` — product gates (`realMoneyEnabled` hard-coded `false`)
- `GET /rounds/current` — live round (public; seed hidden until crash)
- `GET /rounds/history` — recent results with revealed proofs
- `GET /rounds/math-config` — RTP / house-edge disclosure snapshot
- `GET /rounds/:id` — single round
- `POST /rounds/bets` · `POST /rounds/bets/:id/cashout` — **501 stubs** (later phases)
- Auth routes — see Phase 2 docs
- `GET /docs` — OpenAPI UI

Mathematics draft: [documentation/mathematics-disclosure.md](documentation/mathematics-disclosure.md).  
Phase 3 notes: [documentation/architecture-phase-3-rounds.md](documentation/architecture-phase-3-rounds.md).

## Real-money policy

See [documentation/real-money-policy.md](documentation/real-money-policy.md). Demo wallets are isolated; `WalletMode.REAL` must not be enabled.

## License

Proprietary — all rights reserved.
