# HILBALL security notes (Phases 13–15)

**Scope:** Engineering security posture for the current **demo / free-play** stack.  
**Not a penetration-test report. Not a claim that the product is ready for real-money wagering.**

## Threat model (current)

| Asset | Risk if compromised | Current mitigation |
|-------|---------------------|--------------------|
| JWT access secret | Session forgery | Env-loaded secret; production requires explicit `JWT_ACCESS_SECRET`; short TTL (~15m) |
| Refresh / verify tokens | Account takeover | Opaque tokens hashed (SHA-256) at rest; not stored plaintext |
| Passwords | Credential stuffing | bcrypt (cost 12); basic password policy in `@hilball/validation` |
| Round outcome seeds | Outcome prediction / unfair cash-outs | Server-only CSPRNG; public hash commitment before reveal; verify helpers |
| Wallet balances | Fake credits / double spend | Integer minor units; DEMO-only ledger helpers; REAL mode throws |
| Auth endpoints | Brute force | In-memory rate limit guard (Phase 2); staging must replace with shared limiter |
| Logs / errors | Secret leakage | `redactSecrets` helper for sensitive keys |

## Hard product gates

1. `loadConfig().realMoneyEnabled` is **always** `false` (env cannot turn it on).
2. `GET /product-gates` returns `realMoneyEnabled: false`.
3. Registration rejects `isDemoAccount: false`.
4. `@hilball/wallet-ledger` rejects `WalletMode.REAL`.
5. Settlement worker asserts DEMO on boot.
6. Bet / cash-out HTTP paths remain stubs (`501`) until later phases wire demo settlement.

## Auth session model

- Short-lived HS256 JWT access tokens (`sub`, `email`, `sid`, `isDemoAccount`).
- Opaque refresh tokens in `sessions` (hashed).
- Prefer httpOnly cookies for browser clients; Bearer access for API clients.
- Set `COOKIE_SECURE=true` (and HTTPS) on any shared / staging / production host.

## Data handling

- Financial amounts are **integer minor units** only — never floats.
- Demo wallets are isolated from any future REAL wallet rows.
- Do not log raw passwords, JWT secrets, refresh tokens, or full `DATABASE_URL` credentials.

## Staging / production hardening checklist (engineering)

- [ ] Rotate all secrets away from `.env.example` defaults
- [ ] TLS termination in front of API and web apps
- [ ] Shared rate limiting (Redis) for auth and bet endpoints
- [ ] Dependabot / lockfile review process
- [ ] Restrict admin-web network exposure (VPN or SSO later)
- [ ] Backup + restore drill for Postgres
- [ ] Structured audit logging for auth, wallet, and admin actions
- [ ] Independent security review before any real-money gate change

## Out of scope until approvals

Payment card / wallet provider PCI scope, KYC/IDV integrations, geo-blocking enforcement, and formal RNG certification are tracked in [outstanding-external-approvals.md](./outstanding-external-approvals.md). Do not interpret demo security controls as regulatory compliance.
