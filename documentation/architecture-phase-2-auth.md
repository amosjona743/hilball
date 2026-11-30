# Phase 2 architecture — Auth & player accounts

## Session model

HILBALL uses **short-lived JWT access tokens** (HS256, ~15 minutes) plus **opaque refresh tokens**.

| Piece | Storage | Lifetime |
|-------|---------|----------|
| Access JWT | Client (`Authorization: Bearer` and/or `hilball_access` httpOnly cookie) | ~15 minutes |
| Refresh token | Client (`hilball_refresh` httpOnly cookie or JSON body); **SHA-256 hash** in `sessions` | Configurable (`SESSION_TTL_DAYS`, default 14) |

Refresh tokens are rotated on each `/auth/refresh`. Logout and password reset revoke sessions.

## Password hashing

Passwords are hashed with **bcrypt** (`bcryptjs`, cost factor 12). Raw passwords are never logged or stored.

## Email / SMS stubs

- `EmailProvider` + `ConsoleEmailProvider` — verification and password-reset messages go to an in-memory outbox and stdout (no SMTP yet).
- `SmsProvider` + `StubSmsProvider` — phone verification interface only.

## Compliance profile (data only)

`User.dateOfBirth` and `User.jurisdiction` are stored for future age/geo gates. Phase 2 documents gates via `GET /auth/compliance-gates` but does **not** enforce KYC/IDV or jurisdiction blocks. Real-money remains disabled regardless.

## Demo isolation

New registrations create `isDemoAccount: true` users and a `WalletMode.DEMO` wallet. Creating `isDemoAccount: false` is rejected while real-money is gated off.

## OpenAPI

Interactive docs: `GET /docs` (Swagger UI).
