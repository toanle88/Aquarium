---
status: done
feature: decor-catalog-assets
roadmap_ref: Phase 4, #73 (part of #71)
last_verified: 2026-12-31
verified_at_commit: e93f1d9
source_files:
  - src/types/catalog.ts
  - src/data/decor-catalog.ts
  - src/systems/decor-sway.ts
  - src/entities/decor.ts
  - src/main.ts
---

# Feature: Decor Catalog & Assets — 5 Items, Shared Factory, Swaying Plants (#73)

## Goal

Fill `DECOR_DEFS` with the initial five decorations (2 rocks, 1 driftwood,
2 swaying plants) as procedural meshes, and build live decor as `Entity`
instances through a shared reference-counted factory, spawned from
`SavedDecoration` records exactly like save-loaded fish.

## Acceptance criteria

- [x] REQ-1: `DECOR_DEFS` holds exactly the five stable ids from #72 —
      `pebble-cluster` (foreground rock), `moss-rock` (midground rock),
      `driftwood` (midground), `grass-tuft` (foreground plant),
      `stem-plant` (background plant) — covering all three §3.3 layers,
      each with numeric `priceCoins` (provisional, not charged this
      phase), `collisionRadius`, `defaultScale`, and a `layer`.
- [x] REQ-2: `DecorDef` in `types/` gains builder inputs (mesh style,
      primary/secondary colours, height/extent, optional sway profile)
      so no catalog values are hard-coded in entity classes; procedural
      meshes only (no `.glb`, no asset loads, per Phase 2/3 precedent).
- [x] REQ-3: Live decor are `Entity` instances built by a shared,
      reference-counted `DecorMeshFactory`: disposing one of two rocks
      sharing geometry/materials must not dispose resources the other
      still uses; `dispose()` is idempotent and releases only what the
      entity owns.
- [x] REQ-4: `createDecorEntitiesFromSave` mirrors
      `createFishEntitiesFromSave`: unknown `type` ids are skipped for
      spawning (reported, and retained in the save untouched), invalid
      `scale` falls back to `defaultScale`, and `y` is pinned to
      `TANK_FLOOR_Y` so saved decor can never float.
- [x] REQ-5: Plants sway with a `sin` wave and a per-instance phase
      (pure policy in `systems/`, Vitest-covered); reduced-motion
      dampens amplitude/frequency (fish-wag factors), night mode keeps
      sway running under the dimmed lighting preset with no entity-side
      night state, and grounding is a cheap shared blob shadow (no
      shadow maps, per `docs/specs/tank-scene.md`).
- [x] REQ-6: `main.ts` spawns saved decor before the first frame and
      registers it on the render loop (disposed before the tank scene
      traversal on `pagehide`, like fish); decisions recorded in the new
      `docs/specs/aquascaping.md`, `docs/README.md`, `docs/ARCHITECTURE.md`,
      `CHANGELOG.md`, and the ROADMAP Phase 4 catalog box ticked.
- NFRs: No per-frame allocations in sway `update()`; low-poly shared
  geometries/materials (60 FPS iPad target); zero-stress calm fallbacks;
  no external assets/fonts/trackers; `localStorage`-only persistence
  (unchanged).

Out of scope: pure placement/overlap/Happy Tank rules (#74), floor
raycasting/placement controller (#75), decorate UI (#76), decor audio
(#77), Phase 4 verification playtest (#78), and the remaining
aquascaping/economy/HUD/save docs sweep (#79 — this feature creates only
`docs/specs/aquascaping.md`'s catalog/entity sections).

## Context

- Baseline commit (`P1_BASE`): `67a22db`
- Branch / PR / issue: `feat/73-decor-catalog-assets` (issue #73, part of #71)

## Plan

### Phase 1: Decor Catalog, Sway Policy, Entities & Save Spawning

- [x] `P1-T1` Extend `DecorDef` (style/colours/height/sway) and fill
      `DECOR_DEFS` with the initial five — deliverable:
      `src/types/catalog.ts`, `src/types/index.ts`,
      `src/data/decor-catalog.ts`; verify: `pnpm typecheck`, `pnpm test`;
      commit: `feat(data): add five-item decor catalog and builder fields [P1-T1]`
- [x] `P1-T2` Add pure sinusoidal decor sway policy (per-instance phase,
      reduced-motion dampening mirroring fish wag) — deliverable:
      `src/systems/decor-sway.ts`, `src/systems/decor-sway.test.ts`,
      `src/systems/index.ts`; verify: `pnpm test`, `pnpm lint`, `pnpm typecheck`;
      commit: `feat(systems): add pure decor sway policy [P1-T2]`
- [x] `P1-T3` Add `DecorMeshFactory` (reference-counted procedural
      builders + shared blob shadow) and `DecorEntity` with tests —
      deliverable: `src/entities/decor.ts`, `src/entities/decor.test.ts`,
      `src/entities/index.ts`; verify: `pnpm test`, `pnpm lint`, `pnpm typecheck`;
      commit: `feat(entities): add decor mesh factory and entity [P1-T3]`
- [x] `P1-T4` Add `createDecorEntitiesFromSave` and wire spawned decor
      into `main.ts` (loop registration before the tank) —
      deliverable: `src/entities/decor.ts`, `src/entities/decor.test.ts`,
      `src/entities/index.ts`, `src/main.ts`; verify: `pnpm test`,
      `pnpm lint`, `pnpm typecheck`, `pnpm build`;
      commit: `feat(entities): spawn saved decor on load [P1-T4]`
- [x] `P1-T5` Record decisions in `docs/specs/aquascaping.md`, update
      docs index/architecture/changelog, tick ROADMAP catalog box —
      deliverable: `docs/specs/aquascaping.md`, `docs/README.md`,
      `docs/ARCHITECTURE.md`, `CHANGELOG.md`, `ROADMAP.md`;
      verify: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`,
      `git diff --check`; commit: `docs(specs): document decor catalog and entities [P1-T5]`
- [x] `P1-R1` Rest the driftwood log/knot on the floor (Gate 5 Low
      finding: log bottom floated ~0.085 above the sand) — deliverable:
      `src/entities/decor.ts`, `src/entities/decor.test.ts`; verify:
      `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm build`;
      commit: `fix(entities): rest driftwood log on the tank floor [P1-R1]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-31 | Procedural meshes only; no `.glb` assets | Phase 2/3 precedent; five simple silhouettes need no models and stay inside the ≤512 KiB budget trivially | `P1-T1`–`P1-T5`, aquascaping spec |
| 2026-12-31 | Reduced-motion dampens (×0.35 amplitude, ×0.65 frequency, the fish-wag factors) instead of freezing plants | Consistency with fish ("keep moving, calmer"); bubbles/caustics freeze because they are ambient particles, plants are placed objects | `P1-T2`, aquascaping spec |
| 2026-12-31 | Grounding via one shared radial-gradient blob shadow per decor (footprint from `collisionRadius`), no shadow maps | `docs/specs/tank-scene.md` shadow policy prefers cheap blob shadows | `P1-T3`, aquascaping spec |
| 2026-12-31 | `P1-R1`: rested driftwood log/knot on the floor | Gate 5 Cycle 1 Low finding — log bottom floated ~0.085 above the sand at scale 1 | `P1-R1`, Cycle 2 gates |

## Spec updates

- [x] `docs/specs/aquascaping.md` created for catalog/factory/spawn/sway
      behaviour; metadata (`last_verified`, `verified_at_commit`,
      `source_files`) set; `docs/README.md` index row updated

## Quality gates

### Cycle 1 (at `65af2c7`, Gates 4/5 delegated to a read-only subagent, findings verified against the diff)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-1–REQ-6 mapped to `src/data/decor-catalog.ts`, `src/types/catalog.ts`, `src/systems/decor-sway.ts`, `src/entities/decor.ts`, `src/main.ts`, tests, and `docs/specs/aquascaping.md`; no scope creep beyond #73 (placement/UI/audio untouched). |
| 2. Test Quality Check | PASS | `pnpm test`: 26 files, 304/304 pass at `65af2c7` (13 new in `decor.test.ts`, 5 in `decor-sway.test.ts`). Catalog/layers, refcounted dispose, blob shadow, scale fallback, sway phase, reduced-motion dampening, spawn skip-unknown/invalid-scale/y-pin all asserted; deterministic, no skips. |
| 3. Standard Quality Check | PASS | `pnpm lint`, `pnpm typecheck`, `pnpm build` exit 0; Prettier clean on all 17 touched files (repo-wide `pnpm format` flags only the pre-existing untouched `opencode.json`); `git diff --check` clean. |
| 4. Security Review | PASS | Subagent audit: no new dependencies (empty `package.json`/`pnpm-lock.yaml` diff), no network/CDN/trackers/secrets, caches are `Map`s (no prototype pollution), saved `type` is a catalog lookup key only, coin prices only (no real-money prompts). No issues found. |
| 5. Code Review | PASS with Low fix | Subagent audit: refcount `release()` correct, `update()` allocation-free, loop registration order in `main.ts` correct. One Low visual defect fixed in `P1-R1`: driftwood log bottom floated ~0.085 above the floor. Other Lows recorded as follow-ups (dead factory `dispose()` inherited from fish, non-exhaustive style switch, unbounded finite scale deferred to #74 clamping, sway frequency-0 edge). |

### Cycle 2 (after `P1-R1`, at `e93f1d9`) — all five gates re-run on `67a22db..HEAD`

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-1–REQ-6 satisfied; driftwood grounding now matches the spec floor-resting claim (`decor.test.ts` asserts log bottom touches the floor). |
| 2. Test Quality Check | PASS | `pnpm test`: 26 files, 305/305 pass (added driftwood grounding test). |
| 3. Standard Quality Check | PASS | `pnpm lint`, `pnpm typecheck`, `pnpm build` exit 0; Prettier clean on all touched files; `git diff --check` clean. |
| 4. Security Review | PASS | Re-checked full diff: no dependency/lockfile changes, no secrets, network, trackers, or DOM sinks; `P1-R1` touched only mesh placement numbers + test + plan. |
| 5. Code Review | PASS | No blocking issues; remaining Lows from Cycle 1 are non-blocking follow-ups (see Completion) and match existing fish precedents. |

## Completion

- Status: done
- Key commits: `b4a6ad3` (`P1-T1`), `abe80cd` (`P1-T2`), `ab73f8d` (`P1-T3`), `273afb7` (`P1-T4`), `65af2c7` (`P1-T5`), `e93f1d9` (`P1-R1`)
- Domain spec(s): [`docs/specs/aquascaping.md`](../specs/aquascaping.md) (created in `P1-T5`)
- Follow-ups: #74 placement rules consume `collisionRadius`/`height` (and should clamp finite scale/position); #75 controller consumes `DecorEntity.object`; #78 manual kid playtest + 60 FPS check with the full starter set placed; #79 docs sweep extends the aquascaping spec. Gate 5 Cycle 1 Low notes deferred: dead `DecorMeshFactory.dispose()` (inherited from `FishMeshFactory`), non-exhaustive style switch, sway `frequencyHz = 0` constant-tilt edge (no catalog item uses 0).
