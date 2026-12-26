---
status: current
last_verified: 2026-12-26
verified_at_commit: f372e91
source_files:
  - src/types/catalog.ts
  - src/data/fish-catalog.ts
  - src/entities/fish.ts
  - src/entities/fish.test.ts
  - src/entities/index.ts
  - src/main.ts
  - src/core/entity.ts
  - src/core/render-loop.ts
---

# Fish Behaviour

This spec records the implemented Phase 2 fish foundation. Steering, feeding,
wagging, hunger, and sleeping rules are added by their own Phase 2 issues and
will extend this domain spec when they land.

## Catalog and prototype policy

- Fish definitions are static `FishDef` values in `src/data/fish-catalog.ts`;
  live entities hold a reference to a definition and do not embed species,
  price, earn-rate, size, or visual-colour values.
- The prototype uses real catalog entries with stable species IDs
  `clownfish` and `neon-tetra`. Their positive coin prices and earn rates are
  provisional until the Phase 5 economy/shop pass; they are not real-money
  purchase values.
- The first prototype spawns exactly two code-created fish: one entity for
  each catalog entry. They are not read from or written to `SaveData`; Phase 3
  starter-tank loading must replace this code-spawn path rather than duplicate
  its fish.

## Mesh decision

The prototype uses procedural Three.js primitives, not `.glb` assets. This is
the preferred path for the first playable fish and avoids a model download or
fallback path while the silhouettes are still being tuned. The two catalog
entries select distinct `round` and `slender` styles. Each style has a rounded
body, an accent tail, and two large eye/pupil pairs; catalog colours and scale
are applied by the entity factory.

The `FishMeshFactory` shares geometry by mesh style and materials by colour
variant. Each `FishEntity` holds one reference to the shared resources. Its
idempotent `dispose()` releases that reference and removes the group; the
factory disposes a shared resource only when its final reference is released.

## Runtime lifecycle

`FishEntity` implements the core `Entity` contract. The composition root adds
both prototype fish to the tank group and registers them with the render loop
before registering `TankScene`, so pagehide teardown disposes fish handles
before the tank's remaining scene resources. `update(dt)` is intentionally
stationary until issue #38 supplies autonomous steering; the fish are already
live entities and visible in the tank.

## Deferred Phase 2 rules

Autonomous movement and safe-volume bounds (#38), sinusoidal wag and reduced
motion (#39), feeding/pellet pooling (#40), hunger cue (#41), and sleeping
presentation (#42) are not implemented by this foundation and must update this
spec when delivered.
