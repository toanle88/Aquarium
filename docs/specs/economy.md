---
status: current
last_verified: 2026-12-30
verified_at_commit: 51b1805
source_files:
  - src/systems/economy.ts
  - src/systems/economy.test.ts
  - src/entities/pearls.ts
  - src/entities/pearls.test.ts
  - src/main.ts
---

# Economy — Pearls & the Idle Loop

Present truth for pearl generation and collection (issue #57, Phase 3).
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
- **Happy Tank multiplier is ×1** (`HAPPY_TANK_BASE_MULTIPLIER`) — the
  no-decorations baseline. Phase 4 connects decoration count to it;
  until then decorations do not exist and nothing else raises it.
- Starter tank check: clownfish (2/min) + neon tetra (1/min) = 3/min,
  so the first pearl appears after ≈20 s of open-tab play, then one
  every ≈20 s.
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
coin spending (Phase 5), decoration-driven multiplier (Phase 4),
per-fish stats and tank levels (candidate Phase 6).
