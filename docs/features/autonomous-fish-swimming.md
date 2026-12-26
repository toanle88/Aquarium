---
status: in-progress
feature: autonomous-fish-swimming
roadmap_ref: Phase 2, GitHub #38 (parent #36; depends on #37)
last_verified: 2026-12-26
verified_at_commit: f372e91
source_files:
  - src/types/catalog.ts
  - src/data/fish-catalog.ts
  - src/systems/fish-steering.ts
  - src/systems/fish-steering.test.ts
  - src/entities/fish.ts
  - src/entities/fish.test.ts
  - src/entities/index.ts
  - src/main.ts
  - docs/specs/fish-behavior.md
  - docs/ARCHITECTURE.md
  - docs/README.md
  - ROADMAP.md
  - CHANGELOG.md
---

# Feature: Autonomous fish swimming

## Goal

Give the two prototype fish calm autonomous 3D movement inside the tank. Each
fish wanders between reselected targets, turns smoothly toward its velocity,
and is kept inside the glass by soft wall avoidance plus a hard body-aware
clamp.

## Acceptance criteria

- [ ] REQ-1: Pure steering logic in `systems/` reselects wander targets,
  respects the render loop's clamped `dt` contract, caps speed and turn rate,
  and has no per-frame allocations.
- [ ] REQ-2: Fish entities apply steering in 3D and smoothly face their
  velocity; the two prototype fish move autonomously in the live render loop.
- [ ] REQ-3: Movement bounds derive from `SAFE_HALF_WIDTH`,
  `SAFE_HALF_DEPTH`, `SAFE_FLOOR_Y`, and `SAFE_SURFACE_Y`, subtract fish body
  extent on every axis, use soft wall avoidance, and hard-clamp positions so
  no body crosses the glass, floor, or surface.
- [ ] REQ-4: Pure-logic tests cover steering at and beyond every safe limit,
  target reselection, speed/turn limits, and finite/clamped movement steps.
- NFRs: Preserve zero-stress behavior, reduced-motion/privacy/performance
  invariants, entity disposal, WebGL fallback, and the existing pnpm checks.

Out of scope: sinusoidal wag, feeding/pellets, hunger cues, sleeping/night
presentation, HUD, persistence, audio, and playtest verification (follow-up
Phase 2 issues).

## Context

- Baseline commit (`P1_BASE` for the first phase): `4c452ee`
- Branch / PR / issue: `feat/38-autonomous-swimming` / GitHub #38

## Plan

### Phase 1: Steering and safe-volume integration — autonomous prototype motion

- [x] `P1-T1` Add catalog-backed movement tuning and pure steering rules —
  deliverable: `src/types/catalog.ts`, `src/data/fish-catalog.ts`,
  `src/systems/fish-steering.ts`, `src/systems/fish-steering.test.ts`, and
  exports; verify: targeted Vitest tests and typecheck; commit:
  `feat(steering): add pure bounded fish steering [P1-T1]`
- [x] `P1-T2` Apply steering and smooth facing in live fish entities —
  deliverable: `src/entities/fish.ts`, `src/entities/fish.test.ts`,
  `src/entities/index.ts`, `src/main.ts`; verify: fish/steering tests plus
  typecheck; commit: `feat(fish): apply autonomous steering to prototypes [P1-T2]`
- [x] `P1-T3` Record the implemented movement contract and roadmap state —
  deliverable: `docs/specs/fish-behavior.md`, `docs/README.md`,
  `docs/ARCHITECTURE.md`, `ROADMAP.md`, `CHANGELOG.md`, and this plan; verify:
  link/frontmatter/diff checks; commit:
  `docs(fish): document autonomous swimming bounds [P1-T3]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-26 | Use numeric mutable steering state and reusable entity scratch vectors/quaternions; target reselection calls an injected random source only when a target is chosen. | Keeps pure rules Vitest-covered and avoids per-frame allocations in the hot loop. | P1-T1/P1-T2; fish behavior spec records the contract. |

## Spec updates

- [ ] `docs/specs/fish-behavior.md` updated for steering constants, target
  reselection, body-aware bounds, smooth facing, and render-loop wiring;
  metadata (`last_verified`, `verified_at_commit`, `source_files`) bumped.

## Quality gates

### Cycle 1 (before rework)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | The issue acceptance criteria map to `src/systems/fish-steering.ts`, `src/entities/fish.ts`, targeted tests, and the updated fish spec/roadmap. The exact phase diff is scoped to #38 plus its persisted plan. |
| 2. Test Quality Check | PASS | `pnpm test` passed: 12 files, 142 tests. Steering tests cover body-aware bounds, target reselection, hard clamps on x/y/z, speed caps, turn caps, invalid dt, and entity movement/disposal. No skipped tests or uncontrolled network/clock behavior. |
| 3. Standard Quality Check | FAIL | `pnpm format` failed because Prettier reported `src/entities/fish.test.ts`, `src/systems/fish-steering.ts`, and `src/systems/index.ts`. `pnpm lint`, `pnpm typecheck`, and `pnpm build` passed; build emitted only the existing chunk-size warning. |
| 4. Security Review | PASS | No dependencies, network loads, persistence, DOM injection, secrets, trackers, external fonts/CDNs, or monetization were added. Randomness is local wander targeting only. |
| 5. Code Review | PASS | The phase diff uses scalar steering state, reusable entity scratch objects, bounded targets, body-aware clamps, idempotent disposal, and no schooling behavior. No blocking correctness or regression issue found. |

## Rework tasks

- [x] `P1-R1` Format the three files reported by Prettier — verify: `pnpm
  format`; commit: `fix(fish): format steering implementation [P1-R1]`

## Completion

- Status: in progress
- Key commits: pending
- Domain spec(s): [`docs/specs/fish-behavior.md`](../specs/fish-behavior.md)
- Follow-ups: sinusoidal wag, feeding, hunger, and sleeping remain separate
  Phase 2 issues.
