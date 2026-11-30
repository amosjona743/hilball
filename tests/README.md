# HILBALL test suites

Automated coverage for Phases 13–15. These suites **do not** certify the platform for real-money play.

| Directory | Purpose |
|-----------|---------|
| `unit/` | Cross-package unit checks (money integers, payouts, enums) |
| `integration/` | Product-gate contracts across configuration, auth validation, wallets, math |
| `security/` | Real-money hard gates and secret-handling checks |
| `end-to-end/` | Reserved for browser / API e2e (not yet wired) |
| `load/` | Reserved for load / soak tooling (not yet wired) |

Package-local tests also live next to source under `packages/*` and `apps/*`.

## Run

From the repository root (after `pnpm install` and package builds as in CI):

```bash
pnpm test
```

Or only the cross-package suites:

```bash
pnpm --filter @hilball/test-suites test
```
