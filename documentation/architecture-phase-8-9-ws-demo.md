# Phase 8–9 architecture — WebSocket sync + FREE DEMO

## Goals

1. **Phase 8 — Multiplayer WS sync:** Authenticated WebSocket round sync with reconnect restore.
2. **Phase 9 — FREE DEMO:** Isolated `WalletMode.DEMO` / VIRTUAL CREDITS path and a playable demo loop.
3. **Real money:** Remains **disabled**.

## Components

| Piece | Role |
|-------|------|
| `round-engine` | Publishes ticks + lifecycle JSON to Redis channel `hilball:rounds` |
| API `RealtimeModule` | Subscribes to Redis → `RoundEventBus` → WS clients; DEMO auto cash-out + loss settlement |
| API `RoundSyncGateway` | `ws://…/rounds/sync?access_token=<JWT>`; sends `hello` + `round_snapshot` on connect / `{type:"restore"}` |
| API `WalletModule` | `GET /wallet/demo`, `POST /wallet/demo/top-up` — DEMO only |
| API `BetsModule` | `POST /bets`, `POST /bets/:id/cashout`, `GET /bets/mine` — DEMO only |
| `player-web` `/play` | Minimal playable demo loop (WS + place/cash-out + virtual credits) |

## Reconnect restore

On connect (and on client `restore`), the gateway builds:

- current public round (seed hidden until crash)
- live `multiplierBp` / `elapsedMs` when `RUNNING` (from server `startedAt` + math config — **not** client animation)
- caller's open DEMO bets
- DEMO wallet balance
- `realMoneyEnabled: false`

## Isolation rules

- Bets and wallet mutations require demo play enabled and refuse non-DEMO wallets / non-demo accounts.
- Welcome grant: `10_000` minor units VIRTUAL CREDITS on register (`demo_start:<userId>` ledger key).
- Cash-out multiplier is recomputed server-side; client-reported multipliers are ignored for authority.
- Crash losses forfeit DEMO holds during Redis `crashed` / `settlement` side-effects.

## Degradation

If Redis is down:

- Round engine still runs and logs broadcasts.
- API still authenticates WS and restores snapshots from Postgres.
- Live tick streaming / auto settlement side-effects pause until Redis returns.

## Player loop

1. Register / login → session tokens in localStorage → `/play`
2. WS sync + DEMO wallet
3. Place bet while `BETTING_OPEN`
4. Cash out while `RUNNING` (or auto cash-out if set)
5. Top up virtual credits as needed
