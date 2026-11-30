# HILBALL

**One Ball. Endless Momentum.**

Mobile-first real-time multiplayer crash game platform. Phases 1–3 cover auth, rounds, and crash math; Phase 4 adds the client 3D golden-ball arena (visual only); Phase 5–6 adds the mobile play screen and dual betting panels; Phase 7 adds an idempotent demo wallet ledger and settlement worker; Phases 8–9 add authenticated WebSocket round sync and an isolated FREE DEMO / VIRTUAL CREDITS API path; Phases 10–12 add player history, admin RBAC, responsible gaming, and a disabled payment abstraction; Phases 13–15 add expanded tests plus staging/security/readiness documentation. **Not real-money ready.**

## Status

- **Demo play:** enabled (accounts + isolated DEMO wallets + `/play` + WS sync)
- **Real money:** **disabled** — not production-ready; requires licences, certification, and provider approvals before any real-money path is turned on
- **Payments:** **disabled** — `@hilball/payments` always uses `DisabledPaymentProvider`
- Financial amounts use **integer minor units** (no floating-point money)
- Round outcomes are **server-authoritative**; client animation never decides money
- Live sync: authenticated WS `/rounds/sync` with reconnect restore
- Staging/readiness docs exist; external approvals remain outstanding

## Monorepo layout

```
apps/
  player-web/          # Next.js player client (auth, /play dual bets + 3D arena, history, RG)
  admin-web/           # Next.js admin console (RBAC shell)
  api/                 # NestJS API + auth + rounds + DEMO wallet/bets + WS + admin + RG
  round-engine/        # Round lifecycle + Redis broadcast (honors pause)
  settlement-worker/   # Idempotent demo settlement worker
packages/
  game-math/           # CSPRNG crash math, RTP, verify helpers
  game-renderer/       # R3F gold ball + staircase (visual only)
  wallet-ledger/       # Double-entry demo ledger + DemoWalletPort
  payments/            # Payment provider abstraction (DISABLED)
  shared-types/        # Shared TS types (WS + wallet DTOs)
  ui/                  # Design token stub (black/gold)
  validation/          # Auth + stake + demo bet + RG validators
  security/            # Password hashing, JWT (player + admin), tokens
  configuration/
infrastructure/
  docker/              # Compose: Postgres, Redis, API
  deployment/          # Staging deploy + runbook
  monitoring/          # Observability placeholder
tests/                 # Cross-package unit / integration / security suites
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

Settlement worker (demo ledger; needs migrated Postgres):

```bash
pnpm dev:settlement
```

Player web (auth + play + history + RG UI):

```bash
pnpm dev:player
```

Admin web (RBAC shell on :3002):

```bash
pnpm dev:admin
```

Open http://localhost:3000 — register / login, then `/play` for the 3D arena + dual bets, plus history / responsible-gaming.  
Open http://localhost:3002 — admin login (bootstrap via `ADMIN_BOOTSTRAP_*` in non-prod).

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
| `pnpm test` | Run package/app tests + `tests/` suites |
| `pnpm build` | Build all packages/apps with a build script |
| `pnpm db:migrate` | Prisma migrate (dev) |
| `pnpm db:migrate:deploy` | Prisma migrate deploy |

## API

- `GET /health` — liveness + DB check; reports `realMoneyEnabled: false`
- `GET /product-gates` — product gates (`realMoneyEnabled` / `paymentsEnabled` hard-coded `false`)
- `GET /rounds/current` — live round (public; seed hidden until crash)
- `GET /rounds/history` — recent results with revealed proofs
- `GET /rounds/math-config` — RTP / house-edge disclosure snapshot
- `GET /rounds/:id` — single round
- `WS /rounds/sync?access_token=` — authenticated round sync + `round_snapshot` restore
- `GET /wallet/demo` · `POST /wallet/demo/top-up` — VIRTUAL CREDITS only
- `POST /bets` · `POST /bets/:id/cashout` · `GET /bets/mine` — DEMO only
- `GET /history/bets` · `GET /history/ledger` — authenticated player history
- `GET/PATCH /responsible-gaming*` — limits + cool-off / self-exclusion
- `GET /payments/status` · `POST /payments/intents` — payment abstraction (**disabled**)
- `/admin/*` — separate admin auth, rounds pause, DEMO finance read, RG snapshot
- Auth routes — see Phase 2 docs
- `GET /docs` — OpenAPI UI

Mathematics draft: [documentation/mathematics-disclosure.md](documentation/mathematics-disclosure.md).  
Phase 3 notes: [documentation/architecture-phase-3-rounds.md](documentation/architecture-phase-3-rounds.md).  
Phase 4 renderer: [documentation/architecture-phase-4-renderer.md](documentation/architecture-phase-4-renderer.md).  
Phase 5–6 play UI: [documentation/architecture-phase-5-6-player-ui.md](documentation/architecture-phase-5-6-player-ui.md).  
Phase 7 notes: [documentation/architecture-phase-7-wallet.md](documentation/architecture-phase-7-wallet.md).  
Phase 8–9 WS + FREE DEMO: [documentation/architecture-phase-8-9-ws-demo.md](documentation/architecture-phase-8-9-ws-demo.md).  
Phase 10–12 notes: [documentation/architecture-phase-10-12-admin-rg.md](documentation/architecture-phase-10-12-admin-rg.md).  
Phases 13–15: [documentation/phases-13-15-tests-staging-readiness.md](documentation/phases-13-15-tests-staging-readiness.md).

## Docs — security, staging, readiness

| Doc | Purpose |
|-----|---------|
| [documentation/security-notes.md](documentation/security-notes.md) | Engineering security notes (not a pentest) |
| [infrastructure/deployment/README.md](infrastructure/deployment/README.md) | Staging / deploy overview |
| [infrastructure/deployment/staging.md](infrastructure/deployment/staging.md) | Staging runbook + smoke checks |
| [documentation/production-readiness-checklist.md](documentation/production-readiness-checklist.md) | Demo vs real-money readiness (real money: not ready) |
| [documentation/outstanding-external-approvals.md](documentation/outstanding-external-approvals.md) | Licences, certs, PSP, KYC blockers |
| [tests/README.md](tests/README.md) | Automated suite layout |

## Real-money policy

See [documentation/real-money-policy.md](documentation/real-money-policy.md). Demo wallets are isolated; `WalletMode.REAL` must not be enabled. **Do not claim real-money production readiness.**

## License

Proprietary — all rights reserved.
