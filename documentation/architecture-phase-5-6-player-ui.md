# Phase 5–6 architecture — Mobile play UI & dual betting panels

## Scope

- Mobile-first `/play` screen in `@hilball/player-web`
- Two **independent** betting panels (Bet 1 / Bet 2) under one live round
- Wire to existing rounds API reads + bet/cash-out **stubs** (HTTP 501) with a clear local preview fallback
- Stable **arena mount point** for Phase 4’s 3D renderer (`#hilball-arena-root`)
- Real-money remains **disabled**

## Layout (top → bottom)

1. Header — HILBALL brand, DEMO badge, demo credits, real-money-off gate
2. History strip — recent crash multipliers from `GET /rounds/history`
3. Arena — HUD multiplier + `#hilball-arena-root` (`data-hilball-arena`) via `@hilball/game-renderer` stub mount
4. Dual bet panels — Manual/Auto, stake (minor units), auto cash-out, place / cash out
5. Activity tabs — All / My bets / Top (multiplayer feeds deferred to Phase 8; no fake activity)
6. Bottom nav — Play / History / Wallet / Account

## Independence rules

- Each panel has its own reducer state (`panelIndex` 0 | 1)
- Stake, mode, auto cash-out, and lifecycle (`IDLE` → `OPEN` → `CASHED_OUT` / `LOST`) do not share mutable fields
- Placing on Bet 1 never mutates Bet 2 (and vice versa)

## API wiring

| Call | Behavior in this phase |
|------|------------------------|
| `GET /rounds/current` | Poll ~2s for status / timestamps |
| `GET /rounds/history` | History strip |
| `POST /rounds/bets` | Prefer real response; on **501** open local stub preview bet |
| `POST /rounds/bets/:id/cashout` | Prefer real response; on **501** preview payout with integer minor math |

Local stub preview adjusts session-stored **demo credits only**. It is **not** a wallet-ledger hold and must not be treated as settled money. Banner copy states the stub clearly.

## Arena coordination (Phase 4)

Constants exported from `@hilball/game-renderer`:

- `ARENA_MOUNT_ID = "hilball-arena-root"`
- `ARENA_MOUNT_ATTR = "data-hilball-arena"`
- `mountArenaStub(root, options)` — replaceable placeholder

Phase 4 may mount Three.js into the same element without requiring UI changes. UI does **not** block on the 3D scene.

## Money & authority

- Stakes and balances are integer **minor units**
- Display multiplier during `RUNNING` is cosmetic (`displayMultiplierBpAtElapsed`)
- Server remains authoritative for crash, cash-out, and settlement when those APIs go live
- `ProductGates.realMoneyEnabled` stays `false`

## Packages touched

- `@hilball/shared-types` — panel / place-bet DTOs
- `@hilball/validation` — `validatePlaceBetInput`
- `@hilball/game-renderer` — arena mount contract + stub
- `@hilball/player-web` — `/play` UI
