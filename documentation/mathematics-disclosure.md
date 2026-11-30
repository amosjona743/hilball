# HILBALL mathematics disclosure (draft)

**Status:** Phase 3 draft — not a formal certification report.  
**Config version:** `math-v1`  
**Algorithm id:** `hilball-crash-v1`  
**Real money:** disabled

## Authority

Crash outcomes are generated **only on the server** inside `@hilball/game-math` / `round-engine`. Client animation (`game-renderer`) is cosmetic and never decides money, cash-outs, or crash points.

Outcomes are **independent of player identity and stake**. There is no per-player secret manipulation path.

## Parameters (`math-v1`)

| Parameter | Value | Notes |
|-----------|-------|--------|
| House edge | 100 bps (1%) | Probability-mass edge in the crash formula |
| Target RTP | 9900 bps (~99%) | `RTP ≈ 10_000 − houseEdgeBps` |
| Min multiplier | 1.00x (`100`) | Hundredths fixed-point |
| Max multiplier | 10_000.00x (`1_000_000`) | Hard clamp |
| Display growth | `exp(0.06 · t)` | Cosmetic tick curve only |

Money uses **integer minor units**. Payout rounding:

```
payoutMinor = floor(stakeMinor × multiplierBp / 100)
```

## Crash sampling

1. Draw a CSPRNG server seed: 32 bytes from `crypto.randomBytes`, hex-encoded.
2. Commit publicly: `serverSeedHash = SHA-256(serverSeed)` (hex).
3. Derive `U ∈ [0, 1)` from the first 52 bits of `SHA-256(serverSeed)`.
4. Let `e = houseEdgeBps / 10_000`.
5. `raw = (1 − e) / (1 − U)` (∞ if `1 − U` underflows).
6. `crashBp = clamp(floor(raw × 100), minBp, maxBp)`.

The commitment hash is published while betting is open. The plaintext seed is **revealed after crash** so anyone can replay `sampleCrashOutcome` / `verifyCrashOutcome`.

## Survival property (informal)

For multipliers `x ≥ 1` (before the max clamp), under the continuous model:

`P(crash > x) ≈ (1 − e) / x`

Unit tests include a statistical smoke check on this relationship. Formal lab certification is out of scope for this draft.

## Round lifecycle timings

| Phase | Duration |
|-------|----------|
| `BETTING_OPEN` | ≥ 15 seconds |
| `BETTING_CLOSED` | 3 seconds |
| `RUNNING` | until crash (server clock) |
| `CRASHED` → `SETTLEMENT` | immediate phase marks |
| `RESULTS` | 5 seconds |
| Next round | new unique round id |

## Verification

Given a revealed proof `{ serverSeed, serverSeedHash, crashMultiplierBp, mathConfigVersion }`:

1. Check `SHA-256(serverSeed) === serverSeedHash`.
2. Recompute crash with `getMathConfig(mathConfigVersion)`.
3. Compare recomputed `crashMultiplierBp`.

API: `GET /rounds/math-config`, `GET /rounds/history`, `GET /rounds/:id`.
