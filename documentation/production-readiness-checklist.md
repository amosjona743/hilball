# Production readiness checklist

**Status:** HILBALL is **not** production-ready for real-money wagering.  
This checklist tracks engineering and external gates for a future go-live. Items unchecked = **not ready**.

Use with [outstanding-external-approvals.md](./outstanding-external-approvals.md) and [real-money-policy.md](./real-money-policy.md).

## A. Demo staging readiness (engineering)

| ID | Item | Done? |
|----|------|-------|
| D1 | Monorepo builds and typechecks in CI | Partial (CI present; keep green) |
| D2 | Automated unit + security gate suites | In progress (Phases 13–15) |
| D3 | Local Docker Compose boots API + DB + Redis | Yes (Phase 1) |
| D4 | Staging deploy runbook documented | Yes (this phase) |
| D5 | Staging smoke checks documented | Yes |
| D6 | Auth (register / login / reset) usable in demo | Phase 2 |
| D7 | Server-authoritative rounds + verifiable math | Phase 3 |
| D8 | Playable demo loop (bets, cash-out, WS, UI) | Pending earlier phases 4–9 |
| D9 | Admin RBAC + pause controls | Pending phases 10–12 |
| D10 | Monitoring / alerting on staging | Not started |
| D11 | Backup + restore drill | Not started |
| D12 | Security hardening items in security-notes | Open |

**Verdict (demo):** Staging **documentation** is in place. Full playable staging demo still depends on parallel phases 4–12. **Do not market as production.**

## B. Real-money production readiness (blocked)

| ID | Item | Done? |
|----|------|-------|
| R1 | Applicable gambling / gaming licence(s) | No — external |
| R2 | Independent RNG / game math certification | No — external |
| R3 | Payment / wallet provider approvals | No — external |
| R4 | KYC / IDV + age / jurisdiction enforcement | No |
| R5 | REAL wallet isolation review + dual control | No |
| R6 | Responsible gaming limits live and tested | No |
| R7 | Formal penetration test + remediation | No |
| R8 | Product gate change reviewed and audited | No (`realMoneyEnabled` must stay false) |
| R9 | Legal / compliance sign-off recorded | No |
| R10 | Incident response + player fund reconciliation | No |

**Verdict (real money):** **Not ready.** Enabling `WalletMode.REAL` or advertising real-money play is prohibited until **all** of section B and the external approvals list are complete and documented.

## Sign-off template (future only)

When (and only when) section B is complete, record:

- Date (Africa/Kampala)
- Approver names / roles
- Licence / certification reference IDs
- Git commit SHA of the gate change
- Rollback plan

Until then, every release note should restate: **demo only — real money disabled.**
