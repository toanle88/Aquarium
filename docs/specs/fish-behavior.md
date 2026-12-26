---
status: current
last_verified: 2026-12-26
verified_at_commit: 9779348
source_files:
  - src/types/catalog.ts
  - src/data/fish-catalog.ts
  - src/entities/fish.ts
  - src/entities/fish.test.ts
  - src/entities/index.ts
  - src/systems/fish-steering.ts
  - src/systems/fish-steering.test.ts
  - src/systems/index.ts
  - src/main.ts
  - src/core/entity.ts
  - src/core/render-loop.ts
---

# Fish Behaviour

This spec records the implemented Phase 2 fish foundation and autonomous
swimming rules. Feeding, wagging, hunger, and sleeping rules are added by
their own Phase 2 issues and will extend this domain spec when they land.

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
before the tank's remaining scene resources. `update(dt)` advances a numeric
steering state through the pure rules in `src/systems/fish-steering.ts`, then
applies the resulting position and smooth heading to the fish group. The two
prototype spawns begin apart from one another and remain code-created; Phase 3
starter-tank loading must replace this path rather than duplicate it.

## Autonomous swimming

- Each catalog entry carries a maximum speed, maximum turn rate, and
  conservative half-extents for its procedural silhouette. Current tuning is
  1.7 world units/second and 2.4 radians/second for the Clownfish, and 1.5
  world units/second and 2.8 radians/second for the Neon Tetra.
- `getFishMovementBounds()` derives centre-position limits from the shared
  safe constants, subtracting the fish's scaled body extent on x, y, and z.
  Fish positions are therefore bounded by the actual usable volume, not just
  by their centre point.
- Fish select random in-bounds wander targets and reselect when they arrive or
  after 8 seconds. The target is selected once and held in mutable steering
  state; random sampling does not run every frame.
- Steering blends toward the target and adds soft avoidance near each bound.
  It caps speed, limits heading changes to the catalog turn rate, and applies
  a hard clamp after integration. If a clamp is needed, outward velocity on
  that axis is removed.
- The render loop supplies `dt` in seconds capped at 0.05; the pure system
  defensively applies the same clamp for direct callers. Its hot path uses
  scalar state only. `FishEntity` owns reusable vectors/quaternions for
  position and facing, so the update loop creates no per-frame objects.
- The prototype has no schooling or fish-to-fish separation behavior. Fish
  simply wander independently, which is the chosen Phase 2 policy.

## Deferred Phase 2 rules

Sinusoidal wag and reduced-motion fish presentation (#39), feeding/pellet
pooling (#40), hunger cue (#41), and sleeping presentation (#42) are not
implemented yet and must update this spec when delivered.
