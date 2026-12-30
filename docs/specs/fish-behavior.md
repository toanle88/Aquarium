---
status: current
last_verified: 2026-12-30
verified_at_commit: 51b1805
source_files:
  - src/core/constants.ts
  - src/types/catalog.ts
  - src/data/fish-catalog.ts
  - src/state/tank-store.ts
  - src/entities/fish.ts
  - src/entities/fish.test.ts
  - src/entities/index.ts
  - src/systems/fish-steering.ts
  - src/systems/fish-steering.test.ts
  - src/systems/fish-wag.ts
  - src/systems/fish-wag.test.ts
  - src/systems/fish-feeding.ts
  - src/systems/fish-feeding.test.ts
  - src/systems/fish-hunger.ts
  - src/systems/fish-hunger.test.ts
  - src/systems/fish-sleep.ts
  - src/systems/fish-sleep.test.ts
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
swimming, sinusoidal wag, reduced-motion presentation rules, tap-to-feed
interaction, the prototype hunger cue, the fish-side night/sleeping
state (#42), save-loaded spawning (#56), and bedtime/night mode
(#59): the Day/Night toggle drives sleeping from the persisted theme.

## Catalog and prototype policy

- Fish definitions are static `FishDef` values in `src/data/fish-catalog.ts`;
  live entities hold a reference to a definition and do not embed species,
  price, earn-rate, size, or visual-colour values.
- The prototype uses real catalog entries with stable species IDs
  `clownfish` and `neon-tetra`. Their positive coin prices and earn rates are
  provisional until the Phase 5 economy/shop pass; they are not real-money
  purchase values.
- Phase 2 spawned exactly two code-created fish (one per catalog entry).
  Since #56 the composition root spawns fish from the loaded save instead
  (see "Save-loaded spawning" below) — the code-spawn path is retained
  only as `createPrototypeFish` for Phase 2 tests and is no longer used
  by `main.ts`, so loading can never duplicate starter fish.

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
the save-loaded fish to the tank group and registers them with the render loop
before registering `TankScene`, so pagehide teardown disposes fish handles
before the tank's remaining scene resources. `update(dt)` advances a numeric
steering state through the pure rules in `src/systems/fish-steering.ts`, then
applies the resulting position and smooth heading to the fish group. Loaded
fish begin apart from one another at deterministic spawn slots (below).

## Save-loaded spawning (#56)

- `createFishEntitiesFromSave(savedFish, reducedMotionQuery?)` in
  `src/entities/fish.ts` maps each persisted `SavedFish` to a live
  `FishEntity` sharing one `FishMeshFactory`: `species` resolves
  through `FISH_DEFS`; the entity's `id` is the saved id; `displayName`
  is the saved `name` (empty names fall back to the def's display
  name); `size` is the saved `size` applied to mesh scale and
  movement bounds (non-positive/non-finite values fall back to
  `FishDef.defaultSize`).
- **Unknown species are skipped for spawning only.** A saved species
  with no catalog entry is reported in the result's
  `skippedSpecies`, spawns nothing, and never crashes the load or
  drops the save — its record stays verbatim in the `TankStore`
  snapshot, so currency/theme writes round-trip it unchanged and a
  future catalog can spawn it later.
- `happiness` is save-only in Phase 3: no entity field or mechanic
  consumes it, and it round-trips through the snapshot untouched
  (positive-only by the save contract; never a penalty).
- **Respawn semantics.** `SavedFish` carries no position and no fed
  state, so every load spawns fish at deterministic slots
  (`getSavedFishSpawnPosition`: the two Phase 2 prototype spawns
  first, then two more slots, cycling) with hunger reset — a fresh
  fish starts fed. Persisting positions/fed state would need a v2
  save migration and is out of scope (see
  [`save-data.md`](./save-data.md)).
- The starter tank seeded by `TankStore` on a first-ever load (two
  species at default size/names, persisted generated IDs) flows
  through this same mapping, and `FoodPelletPool` is rebuilt from
  the resulting fish list in `main.ts`. Reloading loads the same
  saved fish — no re-seeding, no duplicates.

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
  passes it to every spawned fish. Fish listen for its `change` event and do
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
  drives the sleeping state below: claiming/eating a pellet wakes a
  sleeping fish; no health, death, sickness, timer punishment, or
  persistence is introduced.
- `FoodPelletPool.dispose()` is idempotent, clears fish targets, releases its
  shared geometries/materials, and removes its group. It is registered before
  `TankScene` so pagehide disposal releases the pool before scene teardown.

## Hunger cue (prototype, in-memory)

- The pure rules in `src/systems/fish-hunger.ts` record the numeric
  prototype tuning: `HUNGER_INTERVAL_SECONDS = 45` seconds unfed before
  the cue appears, and `HUNGER_SLOWED_SPEED_SCALE = 0.55` for wandering
  while it shows. Both are provisional values to confirm at the
  Milestone 1 playtest. A freshly spawned fish starts fed (timer 0, no
  cue).
- `FishEntity` advances the hunger timer by the same clamped frame step
  as steering, so tab-hide/stall spikes cannot trigger the cue early.
  Eating through `completeFeeding()` resets the timer, clears the cue,
  and hides the indicator. The timer is in-memory only; persisting fed
  state is Phase 3 save work and is not introduced here.
- While hungry, wander speed is multiplied by 0.55 (further multiplied
  by the 0.65 reduced-motion scale when that preference matches). A fish
  seeking a claimed pellet is **not** slowed — it swims to food at its
  normal (reduced-motion-adjusted) speed — so the cue invites feeding
  and never traps a hungry fish away from food.
- The indicator is one `fish-hunger-indicator` sprite pooled with each
  fish: a procedural 64×64 food-bubble `DataTexture` (white thought
  bubble holding a pellet) created once at spawn, toggled visible by the
  hunger state, and counter-rotated each frame so it stays above the
  fish without per-frame allocations. `FishEntity.dispose()` releases
  its material/texture exactly once. It is in-world only — entities never
  render DOM UI.
- Reduced motion removes the indicator's gentle bob (0.07-unit amplitude
  at 0.6 Hz otherwise); the cue still shows, statically, and the fish
  keep swimming. The cue is positive-only information: no sickness,
  death, timer punishment, or lost progress is attached to it.

## Night/sleeping state (driven by the Day/Night toggle, #59)

- The pure rules in `src/systems/fish-sleep.ts` record the numeric
  prototype tuning: `SLEEPING_ACTIVITY_SCALE = 0.4`, a single activity
  factor applied to steering speed and to wag frequency/amplitude while
  a fish sleeps. It is provisional, to confirm at the Milestone 1
  playtest. `fishSleepingActivityScale` returns 1 while awake and while
  seeking a claimed pellet, and 0.4 only while sleeping without food.
- `FishEntity.setSleeping(true)` puts a fish to sleep;
  `setSleeping(false)` wakes it and the normal factors return. The
  sleep scale multiplies with the hunger and
  reduced-motion scales for steering, and is passed to `fishWagAngle`
  as its activity factor (sanitized: non-finite falls back to 1, finite
  values clamp to `[0, 1]`), so sleeping reduces both cadence and
  amplitude on top of the slower swim speed. Sleeping is presentation
  only — never a penalty, and no state is persisted.
- Sleeping fish wake to feed: `setFeedingPellet` with a claimed pellet
  and `completeFeeding` both clear `isSleeping` and hide the indicator,
  and the activity scale is 1 while seeking food, so a sleeping fish is
  never slowed away from a pellet.
- The indicator is one `fish-sleep-indicator` sprite pooled with each
  fish: a procedural 64×64 "Zzz" `DataTexture` (three growing Z glyphs)
  created once at spawn, toggled visible by the sleeping state, and
  counter-rotated each frame at 1.55 units above the fish (stacked
  above the 1.15-unit hunger cue, so both can show together) without
  per-frame allocations. `FishEntity.dispose()` releases its
  material/texture exactly once. It is in-world only — entities never
  render DOM UI.
- Reduced motion removes the indicator's gentle bob (0.07-unit
  amplitude at 0.4 Hz otherwise); the Zzz still shows, statically, and
  the fish keep drifting. Night dimming is never a punishment.
- The Phase 3 Day/Night toggle drives this state (#59): `main.ts`
  applies the persisted `theme` before the first frame and on every
  store `theme` change — `TankLightingRig.setMode(theme)` plus
  `setSleeping(theme === 'night')` on every loaded fish (see
  [`hud.md`](./hud.md)). The temporary `?night` dev trigger is
  removed; the toggle replaces it. A fish that wakes to feed at night
  stays awake until the next toggle (no auto re-sleep), and sleeping
  fish keep generating pearls (#57) — night is never a punishment.
  Sleeping itself is not persisted per-fish: the persisted `theme`
  re-derives it on load.
