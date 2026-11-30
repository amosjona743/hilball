# HILBALL deployment & staging

**Audience:** engineers deploying the **demo** stack.  
**Real money remains disabled.** Staging readiness ≠ real-money production readiness.

## Environments

| Environment | Purpose | Real money |
|-------------|---------|------------|
| Local | Developer Compose / `pnpm dev:*` | Off |
| Staging | Shared demo for QA / stakeholders | Off (must stay off) |
| Production (future) | Public demo or licensed product | Off until approvals documented |

## Local (reference)

See [../docker/README.md](../docker/README.md).

```bash
cp .env.example .env
pnpm install
pnpm -r --filter "./packages/**" run build
docker compose -f infrastructure/docker/docker-compose.yml up --build
```

## Staging topology (target)

Recommended services (separate hosts or containers):

1. **Postgres 16** — primary datastore; automated backups
2. **Redis 7** — sessions / pub-sub / future rate limits
3. **api** — NestJS (`apps/api`); health on `/health`
4. **round-engine** — writes rounds + proofs; needs same DB
5. **settlement-worker** — DEMO-only; queue consumer later
6. **player-web** — Next.js on public staging hostname
7. **admin-web** — Next.js; restrict access

Compose today only boots Postgres + Redis + API. Staging should add round-engine and frontends explicitly (container images or platform services).

## Staging configuration

Copy `.env.example` → staging secret store. Required differences from local:

| Variable | Staging expectation |
|----------|---------------------|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Managed Postgres URL (strong password) |
| `REDIS_URL` | Managed Redis URL |
| `JWT_ACCESS_SECRET` | Long random secret (never the example value) |
| `COOKIE_SECURE` | `true` |
| `PLAYER_WEB_ORIGIN` | Staging player origin (HTTPS) |
| `NEXT_PUBLIC_API_URL` | Staging API origin (HTTPS) |
| `DEMO_PLAY_ENABLED` | `true` |
| `REAL_MONEY_ENABLED` | **`false`** (ignored by code; keep false for clarity) |

### Migrations

```bash
pnpm db:generate
pnpm db:migrate:deploy
```

Apply migrations before starting API / round-engine that depend on schema.

### Smoke checks

```bash
curl -fsS "$API_URL/health"
curl -fsS "$API_URL/product-gates"   # expect realMoneyEnabled: false
curl -fsS "$API_URL/rounds/math-config"
curl -fsS "$API_URL/rounds/current"
```

Register a demo user via player-web and confirm login. Do **not** exercise REAL wallet modes.

## CI / release

GitHub Actions (`.github/workflows/ci.yml`) runs install → package build → Prisma generate → typecheck → tests on `main` and `cursor/**` branches. Merge only when CI is green.

Suggested staging promote flow:

1. PR to `main` with green CI
2. Tag or deploy commit SHA to staging
3. Run smoke checks above
4. Record blockers in the readiness checklist (docs)

## Monitoring (stub)

`infrastructure/monitoring/` is reserved for metrics / alerts (uptime on `/health`, error rates, round-engine lag). Wire tooling before treating staging as continuously attended.

## Blockers / non-goals

- No claim of uptime SLAs or multi-region failover yet
- No real-money payment rails
- No production licence go-live from this document alone
