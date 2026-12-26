---
status: done
feature: atmosphere
roadmap_ref: "Phase 1, https://github.com/toanle88/Aquarium/issues/24 (parent #19)"
last_verified: 2026-12-26
verified_at_commit: 28f1c6f
source_files:
  - src/world/atmosphere.ts
  - src/world/atmosphere.test.ts
  - src/world/tank-scene.ts
  - src/world/index.ts
  - src/main.ts
  - docs/specs/tank-scene.md

# Feature: Atmosphere — pooled bubbles and sand caustics (#24)

## Goal

Add a calm underwater atmosphere to the tank: a fixed pool of bubbles rises
continuously and a subtle animated caustics overlay moves across the sand. Both
effects stop animating when `prefers-reduced-motion: reduce` is active, and all
owned GPU resources and media-query listeners are released on teardown.

## Acceptance criteria

- [x] REQ-1: A pooled bubble field continuously reuses a fixed number of bubble
  meshes; bubbles rise inside the tank, wrap to a deterministic lower position
  after reaching the surface, and `update()` performs no per-frame allocations.
- [x] REQ-2: Caustics are a subtle transparent overlay positioned just above the
  sand floor, so the animated light pattern affects the sand only and does not
  alter the water, glass, backdrop, or plinth.
- [x] REQ-3: `prefers-reduced-motion: reduce` disables bubble motion/visibility
  and freezes caustics; live media-query changes apply immediately without
  rebuilding the atmosphere.
- [x] REQ-4: The atmosphere is wired into `TankScene`/the render loop, exported
  from `src/world/index.ts`, and defaults to normal motion when no media query
  is supplied.
- [x] REQ-5: `dispose()` is idempotent, removes the atmosphere group, disposes
  shared geometry/material/texture resources, and unregisters the media-query
  listener; updates after disposal are no-ops.
- [x] REQ-6: Pure motion/configuration rules have meaningful Vitest coverage;
  tests do not attempt Three.js rendering or browser GPU behavior.
- [x] REQ-7: The tank-scene living spec, docs index metadata, architecture map,
  roadmap checkbox, and `[Unreleased]` changelog entry describe the delivered
  atmosphere behavior.
- [x] NFRs: no runtime external assets or dependencies; no per-frame allocations;
  respect the 60 FPS tablet target, existing reduced-motion camera behavior,
  and GPU disposal/lifecycle invariants.

Out of scope: fish, food pellets, audio bubbles, pearl bubbles/economy, night
mode UI, and real-device/iPad performance verification (#25).

## Context

- Baseline commit (`P1_BASE` for the first phase): `4a1d75e`
- Branch / PR / issue: `codex-new-worktree` /
  https://github.com/toanle88/Aquarium/issues/24 (parent #19)

## Plan

### Phase 1: Atmosphere — pooled bubbles, caustics, and reduced motion

- [x] `P1-T1` Persist this plan — deliverable: `docs/features/atmosphere.md`;
  verify: `git diff --check`; commit: `docs(features): persist atmosphere plan [P1-T1]`
- [x] `P1-T2` Add pure atmosphere motion rules — deliverable:
  `src/world/atmosphere.ts`, `src/world/atmosphere.test.ts`; verify:
  `pnpm vitest run src/world/atmosphere.test.ts`; commit:
  `test(world): cover atmosphere motion rules [P1-T2]`
- [x] `P1-T3` Implement pooled bubble and caustics entity — deliverable:
  `src/world/atmosphere.ts`; verify: targeted tests + `pnpm typecheck`; commit:
  `feat(world): add pooled tank atmosphere [P1-T3]`
- [x] `P1-T4` Wire atmosphere into the tank composition — deliverable:
  `src/world/tank-scene.ts`, `src/world/index.ts`, `src/main.ts`; verify:
  `pnpm lint && pnpm typecheck && pnpm test && pnpm build`; commit:
  `feat(world): wire tank atmosphere into render loop [P1-T4]`
- [x] `P1-T5` Record the implemented behavior and phase completion — deliverable:
  `docs/specs/tank-scene.md`, `docs/specs/README.md`, `docs/ARCHITECTURE.md`,
  `ROADMAP.md`, `CHANGELOG.md`, this plan; verify: format/frontmatter/link
  checks plus all five gates; commit:
  `docs(specs): document tank atmosphere [P1-T5]`
- [x] `P1-R1` Refresh the `TankScene` lifecycle comment after atmosphere wiring —
  deliverable: `src/world/tank-scene.ts`; verify: `pnpm format && pnpm lint`;
  commit: `fix(world): refresh atmosphere lifecycle comment [P1-R1]`

## Decisions and changes

Log every mid-implementation change to scope, approach, or acceptance
criteria here **before or with** the commit that implements it. Requirement
changes need user confirmation.

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-26 | Use a procedural `DataTexture` caustics pattern instead of a `CanvasTexture` or external asset | Keeps the effect deterministic, dependency-free, and usable in the existing non-DOM test/tooling environment while staying inside texture budgets | REQ-2, P1-T3, tank-scene spec |
| 2026-12-26 | Implement bubbles and caustics as one `TankAtmosphere` world entity with a fixed bubble pool | Gives the render loop one lifecycle owner and makes teardown/resource disposal explicit | REQ-1/3/5, P1-T3/P1-T4 |
| 2026-12-26 | Keep pure helpers and `TankAtmosphere` in one world module; P1-T3 focuses on scene/composition wiring and lifecycle tests | The helpers and their owning entity share the same fixed-pool invariants and resource constants | P1-T2/P1-T3 task boundaries; no acceptance-criteria change |
| 2026-12-26 | Refresh the stale `TankScene` class comment after atmosphere integration | Code review found the implementation comment still described `update()` as a no-op | P1-R1; no behavior change |

## Spec updates

- [x] `docs/specs/tank-scene.md` updated for implemented behavior; metadata
  (`last_verified`, `verified_at_commit`, `source_files`) bumped.
- [x] `docs/README.md`, `docs/ARCHITECTURE.md`, `ROADMAP.md`, and
  `CHANGELOG.md` updated in the completion task.

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: build-feature SKILL.md Step 4. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | `4a1d75e..40f55c4` satisfies REQ-1 via fixed 24-mesh pool, deterministic safe-volume state and allocation-free `update`; REQ-2 via the floor-only caustics plane at `TANK_FLOOR_Y + 0.006`; REQ-3 via live reduced-motion query, hidden bubbles, and frozen texture offsets; REQ-4 via `TankScene` delegation and shared query in `main.ts`; REQ-5 via idempotent disposal/listener removal and resource cleanup; REQ-6 via `src/world/atmosphere.test.ts` (5 focused tests) plus full suite; REQ-7 via tank-scene/render-loop specs, docs index, architecture, roadmap, and changelog. No dependency, asset, UI, economy, or fish scope creep. |
| 2. Test Quality Check | PASS | `pnpm test` exited 0: 10 test files, 130 tests passed, none skipped. New tests cover deterministic pool bounds, invalid counts, wrapping boundary, invalid delta, reduced-motion freeze/resume, and listener disposal. Tests use pure helpers/fake media query and do not render Three.js. |
| 3. Standard Quality Check | PASS | `pnpm format`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, and `git diff --check 4a1d75e..40f55c4` all exited 0. Existing warnings only: Node v22.22.1 is below the repository's pinned >=24 engine, and Vite reports the existing >500 kB bundle warning. |
| 4. Security Review | PASS | No injection, network, storage, tracker, external asset/font/CDN, secret, purchase, or dependency changes. Procedural texture and deterministic local state stay in client memory; reduced-motion listeners are removed on disposal. No issues found. |
| 5. Code Review | PASS | Fixed pool/shared resources, no per-frame allocations, reduced-motion lifecycle, scene-only caustics placement, and idempotent disposal reviewed in `src/world/atmosphere.ts` and `src/world/tank-scene.ts`. Stale lifecycle comment was corrected in `28f1c6f`; no blocking correctness or maintainability issues remain. |

## Completion

- Status: done
- Key commits: P1-T1 `f65e40d`, P1-T2 `c182896`, P1-T3 implementation in `c182896`, P1-T4 `703eb5a`, P1-T5 `fd5076e`, P1-R1 `28f1c6f`, completion report `40f55c4`
- Domain spec(s): [`docs/specs/tank-scene.md`](../specs/tank-scene.md)
- Follow-ups: #25 real-device/iPad verification remains separate.
