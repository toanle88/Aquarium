# Changelog

All notable changes to Little Reef are documented here, following
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) once the first
release is tagged; until then everything lands under `Unreleased`.

## [Unreleased]

- Complete the Phase 3 documentation sweep (issue #62): re-verified
  the living Phase 3 specs ([`economy.md`](./docs/specs/economy.md),
  [`hud.md`](./docs/specs/hud.md), [`audio.md`](./docs/specs/audio.md),
  [`save-data.md`](./docs/specs/save-data.md),
  [`fish-behavior.md`](./docs/specs/fish-behavior.md),
  [`tank-scene.md`](./docs/specs/tank-scene.md),
  [`render-loop.md`](./docs/specs/render-loop.md)) and the
  [`web-audio.md`](./docs/standards/web-audio.md) standard against
  the integrated #56–#61 code, repaired their
  `verified_at_commit`/index metadata (pre-merge hashes were not
  ancestors of the merged tree), refreshed the
  [`docs/README.md`](./docs/README.md) index, and ticked the Phase 3
  Docs box in [`ROADMAP.md`](./ROADMAP.md). Docs-only; no runtime
  changes.
- Complete the Phase 3 definition-of-done verification gate (issue #61):
  integrated the completed #59 bedtime/night-mode and #60 Web Audio
  branches, mapped every definition-of-done criterion to automated
  pure-logic evidence (268 tests, including a new sleeping-fish pearl
  generation test), served the production build via `vite preview`,
  and recorded owner-confirmed manual browser/device checks.
  Verification record:
  [`docs/features/phase3-verification.md`](./docs/features/phase3-verification.md).
- Complete the Phase 2 fish-behavior documentation sweep (#44): re-verified
  the living [`docs/specs/fish-behavior.md`](./docs/specs/fish-behavior.md)
  against the #37–#42 code (procedural meshes, real `FishDef` entries,
  2 prototype fish, centre-plane tap target, 45 s hunger cue at 0.55×,
  0.4 sleeping activity factor, reduced-motion policy), updated its
  `docs/README.md` index row, marked `entities/`/`systems/` implemented
  in [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md), and refreshed the
  Phase 2 wiring note in
  [`docs/specs/render-loop.md`](./docs/specs/render-loop.md). Docs-only;
  no runtime changes.
- Complete the Phase 2 Living Fish Prototype definition-of-done
  verification gate (issue #43): automated pure-logic coverage (including a
  long-run steering containment soak and celebration-pool cap test), agent
  browser checks, and owner-confirmed iPad/manual checks plus the
  Milestone 1 playtest pass. Verification record:
  [`docs/features/phase2-verification.md`](./docs/features/phase2-verification.md).
- Complete the Phase 1 foundation definition-of-done verification gate (issue
  #25); automated and user-confirmed manual checks pass.

### Added

- Added pure decor placement rules and the live Happy Tank multiplier
  (#74, Phase 4): floor-bounds clamping shrunk by each item's scaled
  collision radius, circular overlap (touching = valid, moved item
  excludes itself), a single 45° rotation step with saved `rotationY`
  normalised to `[0, 2π)`, and pure inventory transitions consumed by
  the `TankStore` mutators — all in `src/systems/decor-placement.ts`,
  wired as the store's placement validator in `main.ts`. The Happy
  Tank multiplier is now `min(3, 1 + 0.25 × confirmed placed
  decorations)` (`src/systems/economy.ts`), read live by `PearlPool`
  and the HUD meter; fractional generation/pool clamp unchanged. See
  [`docs/specs/aquascaping.md`](./docs/specs/aquascaping.md) and
  [`docs/specs/economy.md`](./docs/specs/economy.md).
- Added the Phase 4 decor catalog and live decor entities (#73):
  `DECOR_DEFS` now holds the initial five items (`pebble-cluster`,
  `moss-rock`, `driftwood`, `grass-tuft`, `stem-plant`) across all
  three aquascaping layers with provisional prices, collision radii,
  and procedural mesh builders driven by extended `DecorDef` fields.
  `DecorEntity` instances are built by a shared reference-counted
  `DecorMeshFactory`, grounded by blob shadows, with sinusoidal plant
  sway (per-instance phase, dampened under reduced motion, unchanged
  at night) and spawned from `SavedDecoration` on load (unknown types
  skipped but retained, `y` pinned to the floor). See
  [`docs/specs/aquascaping.md`](./docs/specs/aquascaping.md).
- Added bedtime/night mode (#59, Phase 3): the HUD Day/Night toggle now
  dims the tank to the Night Lamp preset and puts every loaded fish to
  sleep from the same persisted `theme` (`applyTheme` in `main.ts`,
  applied before the first frame so a night tank never flashes day),
  and shows a gentle bedtime message (`aria-live="polite"`, dismissed
  on return to day). The temporary `?night` dev trigger is removed.
  Sleeping fish still wake to feed and generate pearls. See
  [`docs/specs/hud.md`](./docs/specs/hud.md).
- Added procedural Web Audio sound effects with audible persisted
  mute (#60, Phase 3): a new `src/audio/` layer — pure recorded
  event-map specs + tap-spam `SoundGate` in `sound-events.ts`, and
  the lazy gesture-only `TankAudio` engine in `tank-audio.ts` (no
  context on load, created/resumed only on the first user gesture,
  suspended on tab-hide, disposed on `pagehide`). Sounds: water plop
  on feed drop, happy chime on eat, soft pop on pearl collect
  (tap or auto-collect), quiet tap on HUD toggles — all procedural,
  no audio files. The persisted save `muted` presets and immediately
  drives the master gain (no dangling voices). Entities never import
  audio (eat arrives via a `FoodPelletPool.onEat` callback). See
  [`docs/specs/audio.md`](./docs/specs/audio.md) and the new
  [`docs/standards/web-audio.md`](./docs/standards/web-audio.md).

- Added the minimal icon HUD (#58, Phase 3): `TankHud` DOM overlay in
  `src/ui/` — coin/pearl counters and Happy Tank meter (×1 no-decor
  baseline, 1 of 3 hearts) from `TankStore` events, Day/Night + Mute
  toggles persisted via store mutators, and a bottom dock whose Feed
  toggle switches `GestureArbiter` between `interact` (camera locked
  off while feeding) and `view`, with Shop/Decorate as disabled
  placeholders. Kid-proof targets/ARIA, inline SVG only, no per-change
  `aria-live`. Night-scene effects (#59) and audio (#60) landed with
  this Phase 3 gate. See
  [`docs/specs/hud.md`](./docs/specs/hud.md).

- Added the idle pearl economy (#57, Phase 3): fish generate pearl
  bubbles from `FishDef.earnRatePerMinute` (pure fractional-credit rules
  in `src/systems/economy.ts`, Happy Tank ×1 no-decor baseline) shown by
  a fixed 12-pearl pool (`src/entities/pearls.ts`). Tapping a pearl
  collects it before any food drops; ignored pearls auto-collect after
  12 s. Each pearl banks +1 via `TankStore.addPearls`; coins unchanged
  this phase. No accrual while the tab is hidden/offline, and sleeping
  fish still generate. See
  [`docs/specs/economy.md`](./docs/specs/economy.md).

- Wired the save/store into the game (#56, Phase 3): `TankStore` in
  `src/state/` loads the tank with explicit outcomes (`loaded` /
  starter-`seeded` on a first-ever load / corrupt- or future-version
  fallback with writes blocked until explicit new play, so preserved
  saves are never auto-overwritten), auto-saves immediately on
  currency/`theme`/`muted` changes, dirty-only every ~30 s, and on
  tab-hide/`pagehide` before loop disposal — fail-soft throughout.
  `main.ts` now spawns fish from the loaded save (unknown species
  skipped for spawning but retained in the save) instead of the
  code-spawned Phase 2 prototypes, and `FoodPelletPool` is rebuilt
  from the loaded fish. See [`docs/specs/save-data.md`](./docs/specs/save-data.md).

- Added the fish-side night/sleeping state (#42): sleeping fish drift at
  a 0.4 activity factor (speed and wag), show a pooled in-world "Zzz"
  sprite, respect reduced motion, and wake to feed without ever being
  slowed while seeking food. Exercised via a temporary `?night` dev
  trigger pairing the Night Lamp preset; the Phase 3 Day/Night toggle,
  bedtime message, and persisted `theme` replace it.

- Added the prototype hunger cue (#41): after 45 seconds unfed a fish
  swims slower (0.55× wander speed, never slowed while seeking food) and
  shows a pooled in-world food-bubble sprite; eating resets it. The cue
  is in-memory only and positive-only — persisting fed state remains
  Phase 3 save work.

- Added tap-to-feed prototype interaction (#40): taps raycast against the
  interior tank centre plane and clamp food to safe bounds, while pooled
  pellets sink, are claimed and eaten by nearby fish, and emit pooled
  heart/star celebrations. Feeding wakes fish and resets positive feed state;
  camera drags never feed.

- Added speed-responsive sinusoidal tail/body wag for the two Phase 2
  prototype fish (#39). Wag cadence follows swim speed, and the live
  `prefers-reduced-motion` preference measurably calms both wag and movement
  without stopping the fish or affecting progress.

- Added autonomous swimming for the two Phase 2 prototype fish (#38): pure
  Vitest-covered steering with reselected wander targets, speed/turn limits,
  soft wall avoidance, body-aware safe-volume bounds, hard clamping, and
  smooth facing in the live fish entities. Fish do not school in this phase.

- Added the Phase 2 fish foundation (#37): stable Clownfish and Neon Tetra
  catalog entries, two procedural rounded prototype fish with expressive eyes,
  catalog-backed `FishEntity` lifecycle/resource ownership, and code-spawned
  render-loop wiring. Steering and interaction behaviors remain in the linked
  Phase 2 sub-issues.

- Completed the Phase 1 tank-scene documentation sweep (#26): the living
  spec/index, implemented `world/` architecture map, render-loop wiring note,
  and roadmap completion state now describe the current tank-scene modules.
- Pooled underwater atmosphere in `src/world/atmosphere.ts` (`TankAtmosphere`):
  24 reusable rising bubble meshes and a procedural sand-only caustics
  `DataTexture`, with no per-frame allocations. Both effects respect the live
  `prefers-reduced-motion` query (bubbles hide and caustics freeze), and the
  entity disposes its GPU resources/listener through `TankScene`. (#24)
- Gesture arbitration in `src/world/gestures.ts` (`GestureArbiter` +
  pure `classifyPointerGesture`, spec in
  [`docs/specs/tank-scene.md`](./docs/specs/tank-scene.md)): the
  tap-vs-drag rule decided before Phase 2/4 taps exist — a
  single-pointer press within 16 CSS px drift and 600 ms is a tap,
  farther is a drag, longer is a long-press; `view` mode leaves
  `OrbitControls` enabled while `interact` mode disables it so
  tap-to-feed/decor gestures are never swallowed by the camera; a
  second pointer, `pointercancel`, or a mode switch cancels a pending
  tap. Wired in `main.ts` (default `view` mode, no tap consumer yet). (#23)
- Kid-proof camera rig in `src/world/camera.ts` (`TankCameraRig`, spec in
  [`docs/specs/tank-scene.md`](./docs/specs/tank-scene.md)): constrained
  `OrbitControls` targeting the water-volume centre — azimuth ±60°,
  polar 55°–90° (never behind/under the tank), pan off, damping per
  frame (off under `prefers-reduced-motion`), a direction-aware
  minimum distance (glass-exit distance + 0.6 margin, re-asserted
  every frame) that keeps the camera outside the glass at every
  allowed angle, and aspect framing from the tank constants (whole
  tank in landscape, fit-by-width in portrait, 1.12 HUD headroom,
  finite `maxDistance` = 1.45 × fit). (#22)
- Lighting rig in `src/world/lighting.ts` (`TankLightingRig`, spec in
  [`docs/specs/tank-scene.md`](./docs/specs/tank-scene.md)): warm
  top-down day key + ambient fill (the #20 look), exposed as
  `TankScene.lighting` with day/night presets via `setMode` so Phase 3's
  Night Lamp toggle needs no rewiring. Shadow policy decided up front:
  no shadow maps (iPad cost); blob shadows preferred if grounding is
  needed later. (#21)
- Tank scene in `src/world/` (`src/world/tank-scene.ts`, spec in
  [`docs/specs/tank-scene.md`](./docs/specs/tank-scene.md)): translucent
  glass box on a plinth, water surface at `y = TANK_HEIGHT`, procedural
  speckled sand at `y = 0`, warm room backdrop outside and teal water
  gradient inside (both enclosing volumes), starting camera and warm
  day lights moved out of `main.ts`; the Phase 0 demo entity was
  removed. Constrained camera (#22) and bubbles/caustics (#24) follow.
  (#20)
- Asset pipeline, accessibility/privacy standards, deploy target, and
  Phase 0 concept decisions (`src/core/asset-loading.ts` `LoadingManager`
  failure fallback, [`docs/standards/threejs.md`](./docs/standards/threejs.md)
  budgets/naming/compression, [`docs/standards/dom-ui.md`](./docs/standards/dom-ui.md)
  a11y/privacy rules, GitHub Pages deploy with Vite `base: '/Aquarium/'`,
  decisions recorded in
  [`docs/specs/concept-decisions.md`](./docs/specs/concept-decisions.md):
  English icon-first UI, Coins+Pearls with no real-money purchases, all
  concept-only features deferred to candidate Phase 6). (#9)
- Render loop + `Entity` lifecycle contract (`src/core/render-loop.ts`,
  `src/core/entity.ts`, `src/core/webgl.ts`, spec in
  [`docs/specs/render-loop.md`](./docs/specs/render-loop.md)): clamped
  delta (max 0.05s), resize with `pixelRatio` capped at 2, pause on
  tab-hide, friendly WebGL2 fallback with support matrix, demo entity
  proving leak-free `update(dt)`/`dispose()`, and hot-loop performance
  rules in [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md). (#7)
- Save-data contract (`src/state/save-data.ts`, spec in
  [`docs/specs/save-data.md`](./docs/specs/save-data.md)): schema
  versioning with a step-by-step migration chain, corrupt-save fallback
  to a fresh tank, validation rules, the `localStorage` key, and
  `crypto.randomUUID()` ID generation. Runtime auto-save wiring lands
  in Phase 3. (#6)
- Modular `src/` folder structure (`core/`, `entities/`, `systems/`,
  `world/`, `data/`, `state/`, `ui/`, `types/`, `assets/`) with compiling
  placeholders, the `src/assets/` vs `public/` convention, shared tank
  constants in `src/core/constants.ts`, and core types (`SaveData`,
  `FishDef`, `DecorDef`) in `src/types/`. (#4)
- Architecture rules in [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md):
  folder map (current vs. planned), dependency direction between layers
  (`types/`/`data/` depend on nothing; `entities/`/`systems/` depend on
  `core/`; `state/` emits events entities/UI subscribe to; entities never
  import DOM UI), a "where does a new file belong" guide, and a save
  schema summary. (#5)
- This `CHANGELOG.md`, seeded with an `Unreleased` section. (#5)
- Vite + TypeScript + Three.js scaffold: minimal entry point rendering an
  empty Three.js canvas with a capped `pixelRatio`, `resize` handling,
  and a WebGL-unavailable fallback message. (#2)
- Toolchain pinning (Node via `.nvmrc`/`engines`, pnpm only with
  committed `pnpm-lock.yaml`), strict TypeScript with the `@/` path
  alias, ESLint (flat config) + Prettier, and VS Code extension
  recommendations. (#3)
- CI: GitHub Actions workflow running `pnpm lint`, `pnpm typecheck`,
  `pnpm test`, and `pnpm build` on pull requests; Vitest for pure logic
  only (no unit tests for Three.js rendering). (#8)

[Unreleased]: https://github.com/toanle88/Aquarium/commits/main
