# Outstanding external approvals

HILBALL must **not** enable real-money wagering until the approvals below are obtained and filed. This list is the authoritative engineering tracker for external blockers; it is intentionally pessimistic.

Internal policy: [real-money-policy.md](./real-money-policy.md).

## Status legend

- **Outstanding** — required; not obtained
- **Not started** — no vendor / counsel engagement recorded in-repo
- **N/A pending counsel** — may not apply in every jurisdiction; confirm with legal

## Approvals

| # | Approval | Owner (external) | Status | Notes |
|---|----------|------------------|--------|-------|
| 1 | Gambling / gaming operator licence(s) for target market(s) | Licensed counsel / regulator | Outstanding | Jurisdiction list TBD with legal |
| 2 | Independent game mathematics / RNG certification | Accredited test lab | Outstanding | Draft disclosure only: `mathematics-disclosure.md` |
| 3 | Payment service provider (PSP) / wallet onboarding | PSP compliance | Outstanding | Provider abstraction stays DISABLED |
| 4 | KYC / identity verification vendor approval | IDV vendor + compliance | Outstanding | Profile fields exist; enforcement not live |
| 5 | Responsible gaming / self-exclusion scheme membership (if required) | Local scheme / regulator | Outstanding / N/A pending counsel | |
| 6 | Data protection / privacy impact assessment where required | DPO / counsel | Outstanding | |
| 7 | Penetration test + remediation acceptance | Independent security firm | Outstanding | See `security-notes.md` engineering list |
| 8 | Bank / treasury / settlement account approvals | Banking partner | Outstanding | Real-money only |
| 9 | App store / platform policy review (if distributing installs) | Platform review | N/A pending counsel | Web-first today |
| 10 | Tax / reporting registration for wagering revenues | Finance / counsel | Outstanding | |

## Explicit non-claims

- Passing CI does **not** satisfy any row above.
- Demo wallets, staging deploys, and internal checklists do **not** equal regulatory approval.
- `REAL_MONEY_ENABLED` in env files cannot turn real money on; code hard-disables the gate.

## When an approval lands

1. Store the certificate / licence reference outside the public repo if sensitive; link an ID here.
2. Update this table (date, reference, counsel contact).
3. Only after **all required** rows for the launch jurisdiction are complete, open a dedicated, audited change to product gates — never as a drive-by flag flip.
