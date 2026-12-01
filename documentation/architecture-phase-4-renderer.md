# Phase 4 architecture — Game renderer & player arena

## Goal

Client-only 3D arena: PBR gold ball on a **fixed** endless staircase, camera follow, bounce/roll, and crash shoot-away synced to a **server crash point**. Animation never decides money. Real-money remains disabled.

## Packages / apps

| Component | Role |
|-----------|------|
| `@hilball/game-renderer` | Visual math (`computeArenaFrame`), quality / reduced-motion, R3F scene (`ArenaCanvas`), optional procedural `ArenaSfx` |
| `@hilball/player-web` `/play` | Phase 5–6 `PlayScreen` mounts Phase 4 `ArenaCanvas` via `ArenaMount` (SFX toggle, taller arena) |
| `@hilball/player-web` `/arena` | Visual-only harness (`ArenaDemo`) for crash camera QA — not a wager path |

## Authority boundary

```
Server (Phase 3+): crashMultiplierBp, round phase, settlements
        ↓ fed as ArenaVisualInput
Client renderer: ball pose, camera, materials (cosmetic only)
```

- `crashDrivenByServer` is true only when `crashMultiplierBp` is provided.
- Unit tests call `assertVisualOnlyContract` to lock this invariant.
- `/play` feeds live (or last-known) round status / multiplier / crash bp into `ArenaVisualInput`.

## Adaptive quality

Tiers `low` | `medium` | `high` adjust DPR, shadows, stair window, antialias, bounce, particles.
`prefers-reduced-motion: reduce` disables bounce/particles/shadows/SFX and snaps crash pose.
Optional SFX is off until the player enables it (user-gesture unlock for AudioContext).

## Out of scope (later phases)

- Dual betting panels (Phase 5–6)
- Live WS multiplier ticks (Phase 8)
- Wallet settlement (Phase 7)
