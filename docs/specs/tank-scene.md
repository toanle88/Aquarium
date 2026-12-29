---
status: current
last_verified: 2026-12-29
verified_at_commit: 7c37410
source_files:
  - src/core/constants.ts
  - src/world/tank-scene.ts
  - src/world/tank-scene.test.ts
  - src/world/lighting.ts
  - src/world/lighting.test.ts
  - src/world/camera.ts
  - src/world/camera.test.ts
  - src/world/gestures.ts
  - src/world/gestures.test.ts
  - src/world/atmosphere.ts
  - src/world/atmosphere.test.ts
  - src/world/index.ts
  - src/main.ts
---

# Tank Scene

Present truth for the Phase 1 tank environment (issues #20/#21/#22/#23/#24/#26). The
executable forms are `TankScene` in `src/world/tank-scene.ts`, the
lighting rig in `src/world/lighting.ts`, gesture arbitration in
`src/world/gestures.ts`, and atmosphere in `src/world/atmosphere.ts`; `src/main.ts`
is only the composition root (renderer, loop, resize, visibility) and
adds the scene/camera the world layer builds. Sized from the shared
constants in `src/core/constants.ts` — never magic numbers per file.

## Geometry (from tank constants)

- **Glass box:** translucent (`opacity 0.13`, plain transparent
  `MeshPhysicalMaterial` — no transmission, for iPad GPU cost), sized
  `TANK_WIDTH × TANK_HEIGHT × TANK_DEPTH`, centred at
  `y = TANK_HEIGHT / 2`, plus edge lines so the box reads clearly.
- **Plinth:** wooden base trim under the tank (`TANK_WIDTH + 0.8` wide,
  top at `y = 0`) over a slightly wider darker base slab.
- **Water surface:** plane at `y = TANK_HEIGHT` (the tank top; the
  concept's above-water rim is mockup styling, not adopted).
- **Sand floor:** box whose top face is exactly `y = TANK_FLOOR_Y` (0) —
  the plane Phase 4 decorations raycast onto. Texture is procedural:
  a seeded 256 × 256 `DataTexture` speckle (generated at boot, no asset
  file, no DOM canvas), repeated 4 × 4.

## Backgrounds (no visible edges)

Two enclosing `BackSide` volumes with vertex-colour gradients, so no
backdrop edge can appear at any camera azimuth:

- **Outside:** a radius-60 sphere, warm cream (top) → warm peach
  (bottom) — the room backdrop. `scene.background` is the same warm
  colour as a fallback beyond the sphere.
- **Inside:** a box just inside the glass, teal (light at the surface →
  deep at the floor). Front faces are culled, so looking through the
  glass shows the far inner walls.

## Camera: kid-proof constrained rig (#22)

- **Rig:** `TankCameraRig` in `src/world/camera.ts` attaches
  `OrbitControls` to the `TankScene` camera and the canvas in
  `main.ts` and registers as an `Entity`, so `controls.update()`
  (damping) runs every frame before render. `TankScene.camera` on its
  own stays a plain front starting view outside the glass; the rig
  reframes it on construction. The canvas also keeps
  `touch-action: none` (`src/style.css`), so tablet panning/scrolling
  the page is impossible.
- **Target & arc:** target is the water-volume centre
  `(0, TANK_HEIGHT / 2, 0)`; `enablePan: false`. Azimuth is limited to
  ±60° from the front (+z) — the camera can never go behind the tank —
  and polar to 55°–90° from +y, so it never goes near top-down and
  never below the centre height (cannot flip under the tank). Start
  view: azimuth 0°, polar 82°.
- **Outside-glass minimum (direction-aware):** each frame the rig sets
  `minDistance` to the distance from the target to where the current
  camera ray exits the glass box, plus `CAMERA_GLASS_MARGIN` (0.6 =
  `SAFE_MARGIN`), and re-asserts it after `controls.update()`, so no
  rendered frame can be inside the glass. A scalar bound cannot give
  this guarantee (a corner ray is still inside the box at distance 5,
  below the ≈6.55 corner distance). Examples of the enforced minimum:
  straight ahead 3.6, at the start view 3.63, at azimuth ±60°/polar
  82° 6.43.
- **Framing:** `fitCameraDistance(aspect, fov, azimuth, polar)`
  projects the visual tank box (glass plus plinth/base trim) into the
  frustum and returns the smallest distance fitting it whole, ×1.12
  headroom for the Phase 3 HUD. Landscape is height-limited (whole
  tank), portrait is width-limited. Examples at fov 50° from the start
  view: 16:9 fits at ≈13.0 (max zoom-out ≈18.9), 3:4 portrait at
  ≈21.9 (max ≈31.8); `maxDistance` is always the finite
  1.45 × fit value. Resizing to a narrower aspect pushes the camera
  out along its current direction to the new fit distance.
  `maxDistance` derives from the start-view fit, so at far arc
  extremes (azimuth ±60°, polar 55°) the whole-tank fit needs ≈19.7
  in landscape against a max of ≈18.9 — the tank corners may crop
  slightly there at full zoom-out; the guaranteed fit is the start
  view (and every orientation's own fit distance, per above).
- **Reduced motion:** damping is disabled when
  `prefers-reduced-motion: reduce` matches, live-updated on change
  (the rig subscribes to the query `main.ts` supplies; no query means
  the one-shot `initialReducedMotion` flag).
- **Lifecycle:** `dispose()` is idempotent — it unsubscribes the media
  query and disposes the controls (all canvas/document listeners);
  `update()` after dispose is a no-op. The loop's `pagehide` disposal
  in `main.ts` tears it down with the tank scene.

## Gesture arbitration: tap-vs-drag rule (#23)

- **Rule (pure classifier):** `classifyPointerGesture` in
  `src/world/gestures.ts` decides one press from its start/end position
  and time plus the active-pointer count. Within both inclusive
  thresholds it is a `tap`: `TAP_MAX_DISTANCE_PX` = 16 CSS px of
  press-to-release drift and `TAP_MAX_DURATION_MS` = 600 ms — sized for
  young children (sloppier/slower than adult taps, yet well under the
  48px touch target). Drift beyond 16px is a `drag` (however long it
  took); holding beyond 600ms without that drift is `none` (a
  long-press, neither tap nor drag). Multi-pointer, non-finite, and
  negative-duration samples are never a tap. Both thresholds are
  overridable (invalid overrides fall back to the defaults).
- **Mode rule:** `GestureArbiter.setMode` switches between `view`
  (default: `OrbitControls` enabled — drag orbits/zooms and a
  sub-threshold tap is still recognised on release) and `interact`
  (`controls.enabled = false` — Phase 2 tap-to-feed and Phase 4 decor
  taps/drags reach gameplay listeners with zero camera movement).
  Switching mode cancels any in-progress press so a tap can never be
  emitted in the new mode from a press started in the old one.
- **Arbiter behaviour:** `GestureArbiter` observes `pointerdown`/`up`/
  `cancel` on the canvas and emits recognised taps via `onTap` (release
  position, duration, drift distance). A second pointer (pinch/second
  finger) or `pointercancel` cancels the pending tap permanently;
  non-primary-button presses never start one. It never calls
  `preventDefault`/`stopPropagation`, so `OrbitControls` (pinch-zoom in
  `view` mode) and future gameplay listeners keep receiving every event.
  Wired in `main.ts` against the camera rig's controls in `view` mode;
  no tap consumer exists yet (Phase 2 subscribes).
- **Lifecycle:** event-driven only (not a loop `Entity`, no per-frame
  work). `dispose()` is idempotent, removes its three listeners, and
  re-enables the controls if it had disabled them; calls after dispose
  are no-ops.

## Lighting rig & shadow policy (#21)

- **Rig:** `TankLightingRig` in `src/world/lighting.ts` — warm ambient
  fill plus a warm top-down directional key at `(2, TANK_HEIGHT + 4, 3)`
  aimed at the tank centre `(0, TANK_FLOOR_Y, 0)`. Exposed two ways,
  both in the scene graph: `TankScene.lighting` (the rig, with
  `ambient`/`key`/`mode`/`setMode`) and `TankScene.lights` (the rig's
  group, kept for #20 callers). Day preset values are the #20 look
  (ambient `0xfff2df` @ 1.1, key `0xffe9c4` @ 1.6).
- **Night dimming (Phase 3, #59):** `setMode('night')` applies the dim
  cool preset (ambient `0x8fa8d8` @ 0.35, key `0xaac4ff` @ 0.45);
  `setMode('day')` restores. The Day/Night toggle now drives the rig
  from `main.ts` (`applyTheme`, applied with the saved theme before
  the first frame and on every store `theme` change) together with
  the fish sleeping state — the rig itself still owns only the
  presets, no rewiring was needed.
- **Shadow policy: no shadow maps.** Every light ships with
  `castShadow = false`, and `applyPreset` re-asserts it even for custom
  presets — shadow maps cost a second render pass plus memory, against
  the 60 FPS mid-range-iPad target, and the flat friendly look does not
  need them. If fish/decor later need grounding, prefer cheap blob
  shadows (radial-gradient sprites); revisit only with measured 60 FPS
  evidence on a mid-range iPad.

## Atmosphere: bubbles and sand caustics (#24)

- **Bubbles:** `TankAtmosphere` owns a fixed pool of 24 low-poly bubble meshes
  using one shared geometry and material. Each bubble rises within the safe
  water bounds and wraps to a deterministic lower position at the surface;
  `update(dt)` only mutates existing bubble state and mesh positions, with no
  per-frame mesh or array allocations.
- **Caustics:** a 128 × 128 procedural `DataTexture` drives one transparent,
  additive plane at `y = TANK_FLOOR_Y + 0.006`, exactly the tank floor footprint.
  Only this plane receives the moving pattern; the glass, water gradient,
  water surface, backdrop, and plinth are not modified by the effect. Texture
  offsets advance in the render loop without allocating vectors or textures.
- **Reduced motion:** `prefers-reduced-motion: reduce` hides the bubbles and
  freezes the caustics at their current frame. A live media-query change
  toggles the existing pool/texture behavior without rebuilding the entity.
  When no query is supplied, normal motion is the default.
- **Lifecycle:** `TankScene` delegates its `update(dt)` to the atmosphere and
  disposes it before scene traversal. `TankAtmosphere.dispose()` is idempotent,
  removes the media-query listener, releases shared GPU resources, removes its
  group, and makes later updates no-ops.

## Lifecycle

`TankScene` implements `Entity`: `update(dt)` delegates pooled atmosphere
animation (#24), and `dispose()`
is idempotent — it disposes every geometry/material/texture under the
scene via `disposeObject3D` **while still attached** (detaching first
would skip the traversal), then removes the group, lights, and room
backdrop. Registered on the render loop in `main.ts`, so `pagehide`
teardown releases everything.

Not yet true (later issues): fish/decor inside the tank (Phases
2/4), save-state load of tank contents (Phase 3), HUD (Phase 3).
