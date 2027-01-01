---
status: current
last_verified: 2026-12-31
verified_at_commit: 7accd7d
source_files:
  - src/systems/economy.ts
  - src/systems/economy.test.ts
  - src/entities/pearls.ts
  - src/entities/pearls.test.ts
  - src/main.ts
---

# Economy — Pearls & the Idle Loop

Present truth for pearl generation and collection (issue #57, Phase 3;
live Happy Tank multiplier #74, Phase 4).
The executable rules are `src/systems/economy.ts` (pure, Vitest-covered);
the pooled presentation is `src/entities/pearls.ts`; `src/main.ts` wires
collection into the store. Delivery record: [`docs/features/idle-economy-pearls.md`](../features/idle-economy-pearls.md).

## Currency model

- Pearls are the collectible currency: each collected pearl bubble is
  worth exactly **+1** to the persisted pearl balance, applied through
  `TankStore.addPearls(1)` (immediate fail-soft auto-save, #56).
- Coins are the spendable balance and are **unchanged** by this phase.
  Any pearl→coin award is a Phase 5 decision — not improvised here.
  No real-money surface exists anywhere (hard invariant).

## Generation (pure rules)

- Every frame the tank earns fractional credit:
  `Σ FishDef.earnRatePerMinute × Happy Tank multiplier × dt / 60`.
  Only whole pearls spawn; fractional remainders persist in the
  economy state (no partial pearls, no rounding losses).
- **Happy Tank multiplier is live** (#74):
  `min(3, 1 + 0.25 × confirmedPlacedCount)`
  (`happyTankMultiplierForPlacedCount` in `src/systems/economy.ts`),
  never below ×1 (`HAPPY_TANK_BASE_MULTIPLIER` is the floor).
  Confirmed placed decorations are the save's `decorations` records
  with a catalog entry (unknown retained records grant no bonus,
  #73/#74); inventory and preview/ghost items never count — only a
  confirmed place changes the count, and storing a decoration
  removes only its bonus: pearls already banked are never clawed
  back (zero-stress). The ×3 cap (`HAPPY_TANK_MAX_MULTIPLIER`)
  aligns with the HUD's 3-heart meter, which rounds the multiplier
  to hearts: 0 placed → ×1 (1 heart), 2 placed → ×1.5 (2 hearts),
  6 placed → ×2.5 (3 hearts), cap reached at 8 placed.
- Starter tank check: clownfish (2/min) + neon tetra (1/min) = 3/min,
  so at the ×1 no-decorations baseline the first pearl appears after
  ≈20 s of open-tab play, then one every ≈20 s; a fully decorated
  tank at the ×3 cap earns the same fish at 9/min.
- **Live wiring (#74):** `PearlPool` reads the multiplier once per
  frame through an injected `getHappyTankMultiplier` getter (absent,
  throwing, or invalid → ×1 baseline; finite out-of-range values
  clamp into the ×1–×3 formula range). `main.ts` serves it from a
  cached scalar recomputed from the store snapshot on
  `decorations`/`new-play` events — never a per-frame `getSave()`
  clone. The HUD Happy Tank meter shows the same cached value.
- **Pool-full clamp:** while all pool slots are busy, pending credit is
  clamped to **1 pearl**. Excess credit is calmly discarded — a freed
  slot spawns at most that one pending pearl, never a burst, and credit
  can never grow unbounded invisibly. This is positive-only bonus
  tuning, never a penalty: the pool is already full of waiting pearls.
- Invalid inputs are calm no-ops: non-finite/negative earn rates or
  multipliers contribute 0, and `dt` is clamped (≤ 0.05 s) exactly like
  the feeding rules.

## Pearl pool & lifecycle (presentation)

- Fixed pool of **12** pearls (`PEARL_POOL_SIZE`), created once: every
  mesh shares one procedural sphere geometry and one pearlescent
  material (like the Phase 2 pellets) — no raster/Blender asset was
  needed, so the conditional Blender route in #57 was not taken. No
  per-frame allocations: states are plain reused records, and the tap
  raycaster/NDC vectors are instance fields written into each tap.
- A pearl spawns near a randomly chosen contributing fish (earn rate
  > 0), jittered ±0.7u horizontally / ±0.3u vertically, then clamped
  into the safe water volume inset by the pearl radius so it never
  touches glass, floor, or surface.
- Pearls **rise at 0.35 u/s**, clamped at the safe surface, and
  **auto-collect after 12 s** (`PEARL_AUTO_COLLECT_DELAY_SECONDS`) —
  the §3.4 "floats into the wallet" fallback. Under
  `prefers-reduced-motion` the rise slows to ×0.25 (live media-query
  listener, removed on dispose).
- `dispose()` frees the shared geometry/material and the listener;
  collection releases the pearl *before* notifying, so each pearl
  awards exactly once even under tap spam (and the pool cap bounds
  spam regardless).

## Collection & tap priority

- A **tap** ( `GestureArbiter` tap — a camera drag never collects)
  whose ray passes within **0.6 world units** of a pearl centre
  (`PEARL_TAP_RADIUS`, kid-proof forgiveness; nearest grazed pearl
  wins) collects that pearl for +1 and drops **no food**. `main.ts`
  checks pearls *before* tap-to-feed: hit → collect only; miss → the
  Phase 2 feeding path runs unchanged.
- Auto-collected pearls award the same +1 with no tap needed, so a
  pearl is never "lost" for ignoring it — waiting is never punished.

## Hidden tab, offline, and sleeping fish

- **No accrual while hidden or offline.** Generation advances only
  from render-loop frame `dt` (the loop pauses on tab-hide and clamps
  `dt` ≤ 0.05 s), so earnings happen only while the tank is open and
  running, and returning never mints a burst. This is deliberate and
  stated here rather than accidental.
- **Sleeping fish still generate pearls.** The pool never reads fish
  sleeping state; night dimming (Phase 3 #59) slows fish for calm, it
  never cuts income. Night is never a penalty.

## Out of scope here

HUD counters (#58), day/night application (#59), audio (#60), shop and
coin spending (Phase 5), per-fish stats and tank levels (candidate
Phase 6). (The decoration-driven multiplier landed in #74, above.)
