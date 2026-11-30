# HILBALL

**One Ball. Endless Momentum.**

Mobile-first real-time multiplayer crash game platform. Phase 1 delivers the modular monorepo scaffold, database foundation, and local Docker Compose boot for Postgres + Redis + API.

## Status

- **Demo play:** enabled (scaffold)
- **Real money:** **disabled** — not production-ready; requires licences, certification, and provider approvals before any real-money path is turned on
- Financial amounts use **integer minor units** (no floating-point money)

## Monorepo layout

```
apps/
  player-web/          # Next.js player client (stub)
  admin-web/           # Next.js admin console (stub)
  api/                 # NestJS API + Prisma + /health
  round-engine/        # Round lifecycle service stub
  settlement-worker/   # Settlement worker stub
packages/
  game-math/           # Crash math helpers
  game-renderer/       # Client render stub
  wallet-ledger/       # Demo wallet / ledger helpers
  shared-types/        # Shared TS types
  ui/                  # Design token stub
  validation/
  security/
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

Other stubs:

```bash
pnpm dev:player
pnpm dev:admin
pnpm dev:round-engine
pnpm dev:settlement
```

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

## Real-money policy

See [documentation/real-money-policy.md](documentation/real-money-policy.md). Demo wallets are isolated; `WalletMode.REAL` must not be enabled in Phase 1.

## License

Proprietary — all rights reserved.
