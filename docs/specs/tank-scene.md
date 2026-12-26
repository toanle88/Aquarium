---
status: current
last_verified: 2026-12-26
verified_at_commit: f8b5265
source_files:
  - src/world/tank-scene.ts
  - src/world/index.ts
  - src/main.ts
  - src/core/constants.ts
---

# Tank Scene

Present truth for the static tank environment (issue #20, Phase 1). The
executable form is `TankScene` in `src/world/tank-scene.ts`; `src/main.ts`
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

## Camera & lights (starting point, refined by #21/#22)

- Camera: plain front starting view at
  `(0, TANK_HEIGHT / 2 + 0.4, TANK_DEPTH / 2 + 8)` looking at the tank
  centre — safely outside the glass. Constrained `OrbitControls`,
  framing fit rules, and HUD margins are issue #22.
- Lights: warm ambient + top-down directional key, exposed as
  `TankScene.lights` so the Phase 3 night rig (#21) can dim them without
  rewiring. **No shadows** (castShadow off) — shadow maps are costly on
  iPad; #21 records the final policy.

## Lifecycle

`TankScene` implements `Entity`: `update()` is a deliberate no-op (the
tank animates only when bubbles/caustics land in #24), and `dispose()`
is idempotent — it disposes every geometry/material/texture under the
scene via `disposeObject3D` **while still attached** (detaching first
would skip the traversal), then removes the group, lights, and room
backdrop. Registered on the render loop in `main.ts`, so `pagehide`
teardown releases everything.

Not yet true (later issues): fish/decor inside the tank (#24+ / Phases
2/4), save-state load of tank contents (Phase 3), HUD (Phase 3).
