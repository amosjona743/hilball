# HILBALL

**One Ball. Endless Momentum.**

Mobile-first real-time multiplayer crash game platform. Phase 2 adds player registration, login, sessions, password reset, and auth screens on top of the Phase 1 monorepo scaffold.

## Status

- **Demo play:** enabled (accounts + demo wallets)
- **Real money:** **disabled** — not production-ready; requires licences, certification, and provider approvals before any real-money path is turned on
- Financial amounts use **integer minor units** (no floating-point money)

## Monorepo layout

```
apps/
  player-web/          # Next.js player client (auth pages)
  admin-web/           # Next.js admin console (stub)
  api/                 # NestJS API + Prisma + auth + /health
  round-engine/        # Round lifecycle service stub
  settlement-worker/   # Settlement worker stub
packages/
  game-math/           # Crash math helpers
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

Player web (auth UI):

```bash
pnpm dev:player
```

Open http://localhost:3000 — register / login / forgot-password.

## Try auth locally

With the API on `:3001`:

```bash
# Register
curl -s http://localhost:3001/auth/register \
  -H 'content-type: application/json' \
  -d '{"email":"demo@hilball.local","password":"securePass1","displayName":"Demo"}'

# Login
curl -s http://localhost:3001/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"demo@hilball.local","password":"securePass1"}'

# Me (replace ACCESS)
curl -s http://localhost:3001/auth/me -H "authorization: Bearer ACCESS"
```

OpenAPI: http://localhost:3001/docs

Email verification and password-reset tokens are printed by the console email stub in the API logs (no SMTP required).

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
- `POST /auth/register` — create demo account + session
- `POST /auth/login` — login
- `POST /auth/logout` — revoke session (Bearer)
- `POST /auth/refresh` — rotate refresh token
- `POST /auth/password-reset/request` · `POST /auth/password-reset/confirm`
- `POST /auth/email/verify`
- `GET /auth/me` — current profile (Bearer)
- `GET /auth/compliance-gates` — documented age/jurisdiction gates (not enforced yet)
- `GET /docs` — OpenAPI UI

Session choice: short-lived JWT access tokens + opaque refresh tokens stored hashed in `sessions`. See [documentation/architecture-phase-2-auth.md](documentation/architecture-phase-2-auth.md).

## Real-money policy

See [documentation/real-money-policy.md](documentation/real-money-policy.md). Demo wallets are isolated; `WalletMode.REAL` must not be enabled.

## License

Proprietary — all rights reserved.
