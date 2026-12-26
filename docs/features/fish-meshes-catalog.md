---
status: done
feature: fish-meshes-catalog
roadmap_ref: Phase 2, GitHub #37 (parent #36)
last_verified: 2026-12-26
verified_at_commit: 9740290
source_files:
  - src/types/catalog.ts
  - src/data/fish-catalog.ts
  - src/data/index.ts
  - src/entities/fish.ts
  - src/entities/fish.test.ts
  - src/entities/index.ts
  - src/main.ts
  - src/world/tank-scene.ts
  - src/core/render-loop.ts
  - docs/specs/fish-behavior.md

# Feature: Fish meshes & catalog

## Goal

Put the first two stylized fish species into the static catalog and render
exactly two live prototype fish entities in the tank. The fish use procedural
rounded meshes with expressive eyes, share GPU resources where possible, and
follow the existing `Entity` lifecycle so page teardown is leak-free.

## Acceptance criteria

- [ ] REQ-1: Two stable, real `FishDef` entries exist in `src/data/` with
  provisional non-real-money price/earn values and visual definition data;
  runtime fish reference those definitions rather than hard-coding species
  values.
- [ ] REQ-2: The runtime contains exactly two prototype fish instances, one
  for each catalog entry, using one procedural mesh style per entry with
  rounded proportions and large expressive eyes.
- [ ] REQ-3: Each fish is an `Entity` with idempotent `dispose()` and no-op
  `update()` after disposal; shared geometries/materials are released only
  after the final owning fish is disposed.
- [ ] REQ-4: The two fish are wired into the render loop and tank scene without
  duplicating the Phase 3 save-loader path; their movement remains owned by
  the separate steering issue (#38).
- NFRs: No runtime external assets or CDN loads; no per-frame allocations;
  compatible with the existing pixel-ratio, WebGL fallback, and pagehide
  teardown rules.

Out of scope: autonomous steering, tail wag, feeding/pellets, hunger cues,
sleeping/night presentation, HUD, persistence, audio, and playtest verification
(issues #38–#44).

## Context

- Baseline commit (`P1_BASE`): `9740290`
- Branch / PR / issue: `feat/fish-meshes-catalog` / #37 / parent #36

## Plan

### Phase 1: Prototype fish foundation — catalog, meshes, and wiring

- [x] `P1-T1` Add stable real fish definitions and a procedural fish entity
  with shared mesh resources — deliverable: `src/types/catalog.ts`,
  `src/data/fish-catalog.ts`, `src/entities/fish.ts`, related tests and
  exports; verify: targeted Vitest tests plus typecheck; commit:
  `feat(fish): add catalog-backed procedural fish entities [P1-T1]`
- [x] `P1-T2` Spawn exactly two prototypes and register them with tank teardown
  — deliverable: `src/main.ts`, `src/world/tank-scene.ts`, related tests;
  verify: targeted tests plus manual source/diff inspection; commit:
  `feat(fish): wire two prototype fish into the tank [P1-T2]`
- [x] `P1-T3` Record the implemented fish contract and roadmap/documentation
  state — deliverable: `docs/specs/fish-behavior.md`, `docs/README.md`,
  `docs/ARCHITECTURE.md`, `docs/specs/render-loop.md`, `CHANGELOG.md`,
  `ROADMAP.md`, and this plan; verify: link/frontmatter/diff checks; commit:
  `docs(fish): document prototype mesh and catalog decisions [P1-T3]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-26 | Use procedural primitives and real catalog entries with stable `clownfish` and `neon-tetra` IDs. | Procedural meshes are the issue's preferred path and real IDs are needed by Phase 3 starter-tank saves. | P1-T1/P1-T2; fish behavior spec records the decision. |

## Spec updates

- [x] `docs/specs/fish-behavior.md` created/updated for the implemented mesh,
  catalog, instance-count, and lifecycle behavior; metadata bumped.

## Quality gates

### Cycle 1 (before rework)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | NEEDS MANUAL CHECK | The first chained gate command stopped at the formatter failure before the requirement audit was recorded. |
| 2. Test Quality Check | NEEDS MANUAL CHECK | Not reached in the first chained command because formatting failed first. |
| 3. Standard Quality Check | FAIL | `pnpm format` failed for `src/entities/fish.test.ts` and `src/entities/index.ts`. |
| 4. Security Review | NEEDS MANUAL CHECK | Not reached in the first cycle. |
| 5. Code Review | NEEDS MANUAL CHECK | Not reached in the first cycle; prototype catalog expansion risk was addressed by P1-R2. |

### Cycle 2 (after P1-R1/P1-R2 rework)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | `ROADMAP.md` mesh/catalog item is ticked; `docs/specs/fish-behavior.md` records procedural primitives, stable real IDs, exactly two entities, shared-resource lifecycle, and code-only spawning. `src/entities/fish.test.ts` verifies catalog count/IDs/styles, mesh parts, shared disposal, and prototype count. |
| 2. Test Quality Check | PASS | `pnpm test` passed: 11 files, 134 tests. New fish tests contain assertions for catalog values, mesh composition, reference-counted disposal/idempotence, and exactly two prototypes; no skipped tests or network dependence. |
| 3. Standard Quality Check | PASS | `pnpm format`, `pnpm lint`, `pnpm typecheck`, and `pnpm build` all exited 0; build completed successfully. pnpm reported the environment is Node v22.22.1 while the manifest targets >=24, an environment warning rather than a code failure. |
| 4. Security Review | PASS | No new dependencies, network loads, trackers, external fonts/CDNs, secrets, persistence writes, DOM injection, or unsafe deserialization. Procedural meshes use static catalog values only. |
| 5. Code Review | PASS | Phase diff reviewed for entity ownership, idempotent disposal, render-loop ordering, no per-frame allocations, and catalog/entity separation. P1-R2 pins prototype selection so future catalog expansion does not change the two-fish starter spawn. No blocking issues found. |

## Rework tasks

- [x] `P1-R1` Format the fish entity exports and tests; verify: `pnpm format`;
  commit: `fix(fish): format fish foundation files [P1-R1]`
- [x] `P1-R2` Keep the two prototype species stable when the catalog expands;
  verify: fish tests, typecheck, and full phase gates; commit:
  `fix(fish): pin prototype spawn species [P1-R2]`

## Completion

- Status: done
- Key commits: `d54f524` (P1-T1), `b8729e1` (P1-T2), `de81b4b` (P1-T3), `ff83ba2` (rework plan), `7a86ecc` (P1-R1), `f372e91` (P1-R2)
- Domain spec(s): `docs/specs/fish-behavior.md`
- Follow-ups: steering and other Phase 2 fish behavior remain in issues #38–#42.
