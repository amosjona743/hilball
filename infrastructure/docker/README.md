# HILBALL local Docker

Compose stack for Phase 1 local development:

- PostgreSQL 16
- Redis 7
- API (NestJS) with Prisma migrate deploy on boot

## Boot

From the repository root:

```bash
cp .env.example .env
docker compose -f infrastructure/docker/docker-compose.yml up --build
```

API health: `GET http://localhost:3001/health`

## Notes

- Real-money is disabled (`REAL_MONEY_ENABLED=false`).
- Amounts in the database are integer minor units.
