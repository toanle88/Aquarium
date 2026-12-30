---
status: current
last_verified: 2026-12-30
verified_at_commit: f884bcd
source_files:
  - src/core/render-loop.ts
  - src/state/tank-store.ts
  - src/core/render-loop.test.ts
  - src/core/entity.ts
  - src/core/entity.test.ts
  - src/core/webgl.ts
  - src/world/tank-scene.ts
  - src/world/atmosphere.ts
  - src/world/camera.ts
  - src/world/gestures.ts
  - src/main.ts
  - src/entities/fish.ts
  - src/entities/food-pellets.ts
  - src/world/feed-target.ts
  - src/systems/fish-steering.ts
---

# Render Loop & Entity Lifecycle

Present truth for the frame loop every other system builds on
(issue #7, Phase 0). The executable forms are `src/core/render-loop.ts`,
the `Entity` contract in `src/core/entity.ts`, and WebGL detection in
`src/core/webgl.ts`; `src/main.ts` is the composition root that wires
them together. Performance rules live in
[`docs/ARCHITECTURE.md`](../ARCHITECTURE.md) ("Performance rules").

## Frame loop

- One `requestAnimationFrame` loop (`RenderLoop.start()`) drives every
  registered `Entity.update(dt)` in registration order, then calls the
  frame callback (rendering in `main.ts`). The next frame is scheduled
  before entities update, so `pause()`/`dispose()` from inside an
  update cleanly cancels it.
- `dt` is **seconds, clamped to `MAX_DELTA_SECONDS` (0.05s)** via
  `clampDeltaSeconds`: a stalled tab steps the simulation at most 50ms
  instead of lurching. Non-finite or negative deltas become 0. The
  first frame after start/resume has `dt = 0` (clock reset, no spike).
- The hot loop allocates nothing per frame: loop state (timestamps,
  bound callbacks) lives on the instance. Entities must likewise reuse
  temp objects instead of allocating in `update()`.

## Resize & pixel ratio

- `applyResize(renderer, camera, width, height, devicePixelRatio)`
  updates camera aspect, then sets renderer size with
  `updateStyle = false` (layout is CSS-driven via `#aquarium`).
- `pixelRatio` is always capped: `cappedPixelRatio` =
  `Math.min(devicePixelRatio, 2)` (`MAX_PIXEL_RATIO`), for the 60 FPS
  iPad target. Degenerate sizes/DPRs fall back to 1 so aspect can never
  become NaN/Infinity.

## Tab visibility (pause)

- The loop attaches to `document` (`attachVisibility`): on
  `visibilitychange` with the tab hidden it pauses — pending RAF is
  cancelled and no entity updates or renders run. On visible it
  resumes with the clock reset (first `dt = 0`).
- `dispose()` detaches the visibility listener; `removeEventListener`
  is always paired with `addEventListener`.

## Entity contract

- `Entity` (`src/core/entity.ts`): `update(dt)` (dt already clamped,
  `0 <= dt <= 0.05`) and `dispose()`.
- `dispose()` must release everything the entity owns — geometries,
  materials, textures, listeners, timers — and remove its meshes from
  the scene graph. It must be **idempotent**, and `update()` after
  `dispose()` must be a no-op. `disposeObject3D(root)` traverses a
  subtree disposing geometries, materials (incl. arrays), and any
  textures referenced by materials.
- `RenderLoop.dispose()` disposes each registered entity exactly once
  and cancels RAF; an entity added to an already-disposed loop is
  disposed immediately (never leaked). `removeEntity()` unregisters
  **without** disposing — ownership stays with the caller.
- The tank scene (`src/world/tank-scene.ts`, #20) is the first real
  entity on the loop after the Phase 0 demo placeholder was removed:
  its `update()` is a no-op (animations arrive with #24) and `dispose()`
  releases every geometry/material/texture under the scene.
  `main.ts` disposes the loop on `pagehide` so unmount leaks nothing.

## WebGL fallback & support matrix

- Requirement: **WebGL2** (current Three.js needs it). Detection is a
  runtime probe (`isWebGL2Available()` tries `getContext('webgl2')`),
  never user-agent sniffing; any failure — no WebGL2, creation throws —
  shows the friendly fallback (`WEBGL_FALLBACK_MESSAGE`, `role="alert"`)
  instead of crashing. No error details are shown to kids/parents.

| Browser / platform | Target | Without WebGL2 |
| --- | --- | --- |
| Chrome / Edge (desktop & Android), recent of each major | Supported | n/a |
| Firefox (desktop & Android), recent | Supported | n/a |
| Safari on macOS, 15+ | Supported | Fallback message |
| Safari on iOS / iPadOS, 15+ | Supported (primary tablet target) | Fallback message |
| Any browser without WebGL2 (older Safari/iPadOS, legacy WebGL1-only) | Not supported | Friendly fallback message |

This is a *target* matrix: the runtime probe above is the source of
truth for any given device, and the fallback keeps unsupported devices
calm rather than broken.

## Wiring (Phase 1+)

The composition root in `src/main.ts` creates the `TankScene`, loads the tank
through `TankStore` (#56 — starter-seeded on a first-ever load, corrupt/
future saves preserved in memory; see [`save-data.md`](./save-data.md)),
spawns live fish from the loaded save via `createFishEntitiesFromSave`
(replacing the Phase 2 code-spawned prototypes), constructs its
camera/gesture wiring, and registers fish before the scene on this loop.
Each fish's `update(dt)` advances
the pure autonomous steering rules from `systems/fish-steering.ts` (#38) using
the loop's clamped seconds, then applies the result to its mesh. The scene's
`update(dt)` delegates the pooled bubbles/caustics atmosphere (#24); on
`pagehide`, the composition root flushes the store's pending auto-save
**before** disposing the loop (then disposes the store), and the loop
disposes fish handles before the scene's remaining
world-owned GPU resources. Camera controls (#22) are updated by their own rig.
`FoodPelletPool` is built from the loaded fish and
registered after the fish and before `TankScene` so it can
assign next-frame seek targets, sink pellets, resolve eating, and animate
pooled celebrations without per-frame allocations. Frequent particles and
pellets are fixed-cap pools. Registration order on the loop is therefore:
loaded fish → `FoodPelletPool` → `TankScene` → camera rig. The store's
~30 s periodic auto-save is a plain timer (dirty-only), not a loop entity,
and its `visibilitychange`-hidden flush listener is registered before the
loop's pause listener so the save always lands first.

The completed Phase 2 behavior (see
[`fish-behavior.md`](./fish-behavior.md)) runs inside those updates:
each fish's `update(dt)` applies steering, speed-responsive wag, the
hunger cue, and the sleeping activity scale from the pure `systems/`
rules. Tap-to-feed is event-driven, not a loop entity: `main.ts` wires
`GestureArbiter`'s tap callback through `FeedTapTargetCalculator`
(interior centre plane `z = 0`, clamped to safe bounds, spawn at
`y = TANK_HEIGHT`) into `FoodPelletPool.drop(...)`; a drag still orbits
the camera and never feeds. Bedtime/night mode (#59) is event-driven
in `main.ts`, not a loop entity: the persisted `theme` is applied
(light preset + `FishEntity.setSleeping`) before the loop starts and
re-applied on store theme changes, so no per-frame night work exists
and a night tank never flashes day first. The temporary `?night` URL
trigger is removed.
