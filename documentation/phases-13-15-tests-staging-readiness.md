# Phases 13–15 — Tests, staging docs, readiness

## Delivered

1. **Expanded automated tests**
   - Package tests: configuration, wallet-ledger edges, security redaction/JWT expiry, validation stake helpers, shared-types gates
   - API tests: product gates + bet/cash-out stubs assert real money off
   - Cross-package suites under `tests/` (`unit`, `integration`, `security`) via `@hilball/test-suites`
2. **Security notes** — `documentation/security-notes.md`
3. **Deployment / staging docs** — `infrastructure/deployment/README.md`, `staging.md`
4. **Production readiness checklist** — `documentation/production-readiness-checklist.md` (explicitly not ready for real money)
5. **Outstanding external approvals** — `documentation/outstanding-external-approvals.md`

## Non-claims

HILBALL remains **demo-only**. Nothing in this phase certifies RNG, licences, payments, or production real-money operation.
