---
status: current
last_verified: 2026-12-26
verified_at_commit: 0e03c6b
source_files:
  - src/types/catalog.ts
  - src/data/fish-catalog.ts
  - src/entities/fish.ts
  - src/entities/fish.test.ts
  - src/entities/index.ts
  - src/systems/fish-steering.ts
  - src/systems/fish-steering.test.ts
  - src/systems/fish-wag.ts
  - src/systems/fish-wag.test.ts
  - src/systems/fish-feeding.ts
  - src/systems/fish-feeding.test.ts
  - src/systems/index.ts
  - src/entities/food-pellets.ts
  - src/entities/food-pellets.test.ts
  - src/main.ts
  - src/world/feed-target.ts
  - src/world/feed-target.test.ts
  - src/core/entity.ts
  - src/core/render-loop.ts
---

# Fish Behaviour

This spec records the implemented Phase 2 fish foundation, autonomous
swimming, sinusoidal wag, reduced-motion presentation rules, and tap-to-feed
interaction. Hunger visuals and the night/sleep presentation remain separate
Phase 2 issues.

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

## Sinusoidal wag and reduced motion

- Each procedural fish applies a sinusoidal angle to its existing tail and
  body transforms every update. The tail uses the full angle and the body uses
  a small 0.14 multiplier, creating a visible connected wag without a rig or
  per-frame mesh allocation.
- Wag amplitude is proportional to instantaneous speed, from zero while
  stationary to 0.28 radians at the catalog maximum speed. Frequency ranges
  from 1.8 to 5.2 cycles per second as speed rises, so faster swimming visibly
  wags faster. The elapsed phase is a scalar owned by `FishEntity`.
- `main.ts` creates one live `prefers-reduced-motion: reduce` media query and
  passes it to both prototype fish. Fish listen for its `change` event and do
  not need to be rebuilt when the preference changes.
- Reduced motion scales movement speed to 0.65, wag frequency to 0.65 of its
  normal value, and wag amplitude to 0.35 of its normal value. Fish keep
  swimming inside the same safe volume; this is a calmer presentation, never
  a health, hunger, or progress penalty.
- `FishEntity.dispose()` removes the media-query listener before releasing
  shared mesh resources. Disposal is idempotent and later updates remain
  no-ops.

## Tap-to-feed

- `GestureArbiter` remains in `view` mode for the prototype. A recognised tap
  calls the composition-root feed handler; a drag is still owned by
  `OrbitControls` and never drops food.
- The tap ray is intersected with the interior centre plane `z = 0`. The
  front-glass hit is never used as depth. The intersection's x/z are clamped
  to `[-SAFE_HALF_WIDTH, SAFE_HALF_WIDTH]` and
  `[-SAFE_HALF_DEPTH, SAFE_HALF_DEPTH]`, and every drop starts at the water
  surface `y = TANK_HEIGHT`.
- `FoodPelletPool` owns 18 reusable pellet meshes and 24 reusable
  heart/star-shaped celebration meshes. One tap requests three pellets;
  a full pool drops fewer or none. Pellets sink at `0.42` world units per
  second and release at the safe floor `SAFE_FLOOR_Y`; eating also releases
  the pellet. The pool never creates meshes during `drop()` or `update()`.
- Pure feeding rules select the nearest active, unclaimed pellet within 3.5
  world units. A pellet stores one claimant ID, so another fish cannot claim
  it. The claimant steers toward the live pellet position and eats at a 0.72
  world-unit 3D radius. A successful eat increments the fish's positive
  feed count, clears its hunger cue, wakes it, and emits one pooled
  celebration when capacity is available.
- The fish feed API (`setSleeping`, `setFeedingPellet`, `completeFeeding`)
  is presentation-ready for the later night/hunger features; no health,
  death, sickness, timer punishment, or persistence is introduced.
- `FoodPelletPool.dispose()` is idempotent, clears fish targets, releases its
  shared geometries/materials, and removes its group. It is registered before
  `TankScene` so pagehide disposal releases the pool before scene teardown.

## Deferred Phase 2 rules

The hunger cue (#41) and sleeping presentation/night trigger (#42) are not
implemented yet. The feed API wakes a fish and resets its positive hunger
cue state so those later features can drive the behavior without changing
feeding rules.
