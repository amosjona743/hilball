# Monitoring (placeholder)

Phases 13–15 reserve this directory for staging/production observability.

Suggested first signals (not yet wired):

- API `GET /health` uptime and DB degraded state
- Round-engine process heartbeat / last round timestamp
- Auth error and rate-limit counters
- Zero tolerance alerts if any config ever reports `realMoneyEnabled: true` before approvals

Until tooling is chosen, use staging smoke checks in [../deployment/staging.md](../deployment/staging.md).
