# Phase 3 architecture — Round engine & game math

## Packages / services

| Component | Role |
|-----------|------|
| `@hilball/game-math` | CSPRNG seeds, crash sampling, payout floor, verify helpers, versioned `math-v1` |
| `@hilball/round-engine` | State machine + Prisma persistence + tick broadcast stub |
| `@hilball/api` `RoundsModule` | Public `current` / `history` / `math-config` reads; bet/cashout stubs (501) |

## State machine

```
BETTING_OPEN (≥15s)
  → BETTING_CLOSED (3s)
  → RUNNING (ticks until crash)
  → CRASHED (reveal seed)
  → SETTLEMENT (stub mark; wallet settle later)
  → RESULTS (5s)
  → next round (new id)
```

Crash point is sampled at round **create** and committed via `serverSeedHash` before bets close. Animation never decides outcomes.

## Persistence

- `rounds` — status, timestamps, `mathConfigVersion`, commitment hash, crash bp after crash
- `round_outcome_proofs` — algorithm, hash, seed (public only after `revealedAt`), crash bp
- `game_configs` key `mathConfig.math-v1` — disclosure snapshot JSON

## Broadcast

`RoundBroadcast` interface with `InMemoryRoundBroadcast` + `RedisRoundBroadcast` stub publishing JSON to channel `hilball:rounds`. Phase 8 attaches the WS gateway.

## Real money

`realMoneyEnabled` stays `false`. Bet/cashout HTTP stubs return `501`.
