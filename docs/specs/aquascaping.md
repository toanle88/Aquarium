---
status: current
last_verified: 2027-01-01
verified_at_commit: 7accd7d
source_files:
  - src/types/catalog.ts
  - src/data/decor-catalog.ts
  - src/systems/decor-sway.ts
  - src/systems/decor-placement.ts
  - src/entities/decor.ts
  - src/main.ts
---

# Aquascaping — Decor Catalog, Live Decor & Placement Rules (#73, #74)

Present truth for the Phase 4 decor catalog, live decor entities
(issue #73), and pure placement rules (issue #74), part of #71. The
save/inventory contract this builds on (v2 `decorInventory`, starter
grant, `TankStore` decor mutators) is [`save-data.md`](./save-data.md)
(#72); the placement controller, decorate UI, and decor audio land
in #75–#77 and extend this spec then. The live Happy Tank formula
the placement count feeds is specified in [`economy.md`](./economy.md).

## Catalog: the initial five

`DECOR_DEFS` in `src/data/decor-catalog.ts` holds exactly five real
catalog entries (not temporary entity constants), with the stable ids
the #72 starter inventory and saved decorations already reference:

| id | layer | style | priceCoins | collisionRadius | height | sway |
| --- | --- | --- | --- | --- | --- | --- |
| `pebble-cluster` | foreground | `pebble` | 25 | 0.6 | 0.5 | — |
| `moss-rock` | midground | `rock` | 60 | 0.9 | 1.0 | — |
| `driftwood` | midground | `driftwood` | 80 | 1.0 | 0.75 | — |
| `grass-tuft` | foreground | `grass` | 30 | 0.42 | 0.85 | 0.13 rad @ 0.55 Hz |
| `stem-plant` | background | `stem` | 45 | 0.45 | 2.3 | 0.09 rad @ 0.40 Hz |

- All three ROADMAP §3.3 layers are covered (2 foreground, 2 midground,
  1 background). `defaultScale` is 1 for every item.
- `priceCoins` values are provisional and **not charged in Phase 4**
  (no shop yet; Phase 5 spending, like the fish prices in
  `src/data/fish-catalog.ts`).
- `collisionRadius` is the circular floor footprint radius at scale 1
  (placement rules scale it, #74); `height` is the rendered height at
  scale 1, recorded for builders and future fish-avoidance decisions.

`DecorDef` (`src/types/catalog.ts`) carries every builder input —
`meshStyle`, `primaryColor`, `secondaryColor`, `height`, and the
optional `sway` profile — so entity classes hard-code no catalog
values. `getDecorDef(id)` is the by-id lookup for systems/UI.

## Procedural meshes (no `.glb`)

Decision (#73): **procedural primitives only**, per the Phase 2/3
fish/pearl precedent. The five silhouettes are simple low-poly
assemblies (flattened spheres, dodecahedra, cylinders, cones) built by
`DecorMeshFactory` from the def, so there are no model loads, no
`createAssetLoading()` path, and the ≤512 KiB budget in
[`../standards/threejs.md`](../standards/threejs.md) is met trivially.
A future hero piece may revisit `.glb` (then only via
`createAssetLoading()` with a primitive placeholder).

## Mesh factory & lifecycle

- `DecorMeshFactory` (`src/entities/decor.ts`) mirrors
  `FishMeshFactory`: geometries are shared per `meshStyle`, materials
  per colour pair, both reference-counted. A handle's `release()` drops
  its references and disposes a shared resource only when the last
  live decor using it is gone — storing one of two rocks never
  disposes geometry the other still uses.
- `DecorEntity` implements the `Entity` contract (`update(dt)` /
  idempotent `dispose()`, update-after-dispose is a no-op, removes its
  mesh from its parent and its reduced-motion listener on dispose).
  It exposes `definition`, `id`, applied `scale`, `object`, and
  `currentSwayAngle`. Invalid (non-finite/non-positive) `scale` falls
  back to `defaultScale`, matching `FishEntity`.

## Grounding: blob shadows, no shadow maps

Every decor carries one cheap blob shadow — a shared radial-gradient
`DataTexture` on a unit circle, transparent and depth-write-off, at
`y = TANK_FLOOR_Y + 0.02` (above the sand caustics plane), radius
`collisionRadius × 1.3` at scale 1 — instead of footprint-only
marking. This follows the shadow policy in
[`tank-scene.md`](./tank-scene.md): no shadow maps anywhere; blob
shadows are the preferred grounding.

## Sway, reduced motion & night mode

- Plants (`grass-tuft`, `stem-plant`) sway around a floor-level pivot
  with a pure `sin` policy in `src/systems/decor-sway.ts` (Vitest
  covered): primary rotation on Z plus a 0.35× counter-sway on X, no
  per-frame allocations. A per-instance phase offset (golden-angle
  steps for save-spawned plants) keeps plants from moving in lockstep.
  Static items (rocks, driftwood) never sway.
- **Reduced motion (`prefers-reduced-motion: reduce`): dampened, not
  frozen** — amplitude ×0.35 and frequency ×0.65, exactly the fish-wag
  factors (`fish-wag.ts`). Plants are placed objects, unlike the
  ambient bubbles/caustics that hide/freeze; they keep swaying gently.
  A live media-query change updates the policy without rebuilding the
  entity, as with fish.
- **Night mode:** sway continues unchanged at night. The Night Lamp
  lighting preset alone carries the bedtime look (decor is lit by the
  same rig lights as everything else); decor has no sleeping state and
  night is never a penalty. (Fish slow/sleep at night per
  [`fish-behavior.md`](./fish-behavior.md); the water current does not
  stop.)

## Spawning from save

`createDecorEntitiesFromSave` (`src/entities/decor.ts`) mirrors
`createFishEntitiesFromSave` (#56):

- `type` resolves through `DECOR_DEFS`; `id`, floor `position`,
  `rotationY`, and `scale` carry over.
- Unknown `type` ids are **skipped for spawning** and reported in
  `skippedTypes`; the saved records stay untouched in the store
  snapshot — skipping is spawn-only, never a crash or a dropped save.
- Invalid `scale` falls back to `defaultScale`; non-finite `x`/`z`
  fall back to 0; **`y` is always pinned to `TANK_FLOOR_Y`** by the
  entity, so a saved decor can never float.

`main.ts` spawns saved decor before the first frame (next to the
save-loaded fish, unknown types likewise retained in the save),
attaches it under the tank object, and registers the entities on the
render loop before the tank so `pagehide` disposal releases their
factory handles before the tank scene traverses its remaining
resources. The starter tank is inventory-only (`decorations: []`,
#72), so nothing appears until the player places decor (#75).

## Placement rules — pure `systems/decor-placement.ts` (#74)

All placement validity is pure math in `src/systems/decor-placement.ts`
(Vitest-covered; the #75 controller and the `TankStore` mutators
consume it). Scaled quantities always use
`collisionRadius × effectiveScale`, where an explicit positive finite
`scale` wins and invalid scales fall back to `defaultScale` (then 1)
— the same fallback `DecorEntity` applies on spawn.

- **Floor bounds:** the centre region is the safe rect shrunk by the
  scaled radius on every side — `x ∈ ±(SAFE_HALF_WIDTH − r)`,
  `z ∈ ±(SAFE_HALF_DEPTH − r)` with `SAFE_HALF_WIDTH = 4.4`,
  `SAFE_HALF_DEPTH = 2.4` (10×6 tank, 0.6 safe margin). A footprint
  inside that region lies entirely within the safe rect and can
  never cross the glass. Numeric centre limits at scale 1:
  `pebble-cluster` ±3.8/±1.8, `moss-rock` ±3.5/±1.5, `driftwood`
  ±3.4/±1.4, `grass-tuft` ±3.98/±1.98, `stem-plant` ±3.95/±1.95.
  `clampDecorPosition` pins `y` to `TANK_FLOOR_Y` and writes into a
  caller-supplied out object (the #75 drag path stays
  allocation-free); non-finite axes fall back to the centre.
  Oversized items (scaled radius beyond a safe half extent) clamp
  their centre to 0 but have **no valid position anywhere** —
  validity fails closed. Validity is an x/z footprint test (`y`
  must merely be finite); `clampDecorPosition` and entity spawning
  pin `y` to the floor, so saved decor can never float.
- **Overlap:** circular, between scaled radii; centre distance
  exactly equal to the sum of radii (touching) is valid. The item
  being moved excludes itself by `id`. An unknown candidate `type`
  is invalid; an unknown-type *existing* record is inert — retained
  in the save (#73) but it spawns no mesh, blocks no placement, and
  grants no Happy Tank bonus. Unusable radii or non-finite positions
  fail closed (counted as overlapping) in the pairwise rule.
- **Rotation:** one step everywhere — `DECOR_ROTATION_STEP_RADIANS
  = π/4` (45°) for preview and placed items alike, superseding the
  old 45°/90° split. `normalizeDecorRotationY` maps saved values
  into `[0, 2π)` (already-canonical values pass through bit-exact;
  non-finite → 0), `rotateDecorY` adds whole steps (fractional
  counts truncate, never snaps an arbitrary saved angle), and
  `TankStore` place/move persist only normalised values.
- **Inventory transitions:** pure functions over `DecorInventory` —
  `canPlaceDecorFromInventory` (owned key, safe-integer count ≥ 1;
  inherited/forbidden keys never count) and
  `decorInventoryAfterPlacing`/`decorInventoryAfterStoring`, which
  return a **new** inventory or `null` and never mutate the input.
  `TankStore.placeDecoration`/`storeDecoration` (#72) consume these
  directly, preserving their behaviour: place decrements, store
  increments (missing key starts at 1), no destroy/delete.
- **Wiring:** `main.ts` passes `isValidDecorPlacement` into the #72
  `validateDecorPlacement` hook, so place **and** move are gated by
  bounds + overlap with the store never trusting the UI layer. The
  same confirmed-placed count drives the live Happy Tank multiplier
  ([`economy.md`](./economy.md)): `min(3, 1 + 0.25 × placed)`, read
  by `PearlPool` through a cached getter and shown on the HUD meter.

## Not yet true (later Phase 4 issues)

Floor raycasting and the tap/drag ghost controller (#75), the decorate
UI/tray (#76), decor audio (#77), and the Phase 4 verification gate
(#78). Fish-vs-decor pass-through vs height-aware avoidance is decided
in #75 (the `height` field above is what makes it possible).
