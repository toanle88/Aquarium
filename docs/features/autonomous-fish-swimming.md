---
status: done
feature: autonomous-fish-swimming
roadmap_ref: Phase 2, GitHub #38 (parent #36; depends on #37)
last_verified: 2026-12-26
verified_at_commit: 2aa6ce2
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

- [x] REQ-1: Pure steering logic in `systems/` reselects wander targets,
  respects the render loop's clamped `dt` contract, caps speed and turn rate,
  and has no per-frame allocations.
- [x] REQ-2: Fish entities apply steering in 3D and smoothly face their
  velocity; the two prototype fish move autonomously in the live render loop.
- [x] REQ-3: Movement bounds derive from `SAFE_HALF_WIDTH`,
  `SAFE_HALF_DEPTH`, `SAFE_FLOOR_Y`, and `SAFE_SURFACE_Y`, subtract fish body
  extent on every axis, use soft wall avoidance, and hard-clamp positions so
  no body crosses the glass, floor, or surface.
- [x] REQ-4: Pure-logic tests cover steering at and beyond every safe limit,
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

- [x] `docs/specs/fish-behavior.md` updated for steering constants, target
  reselection, body-aware bounds, smooth facing, and render-loop wiring;
  metadata (`last_verified`, `verified_at_commit`, `source_files`) bumped.

  Completed in `docs/specs/fish-behavior.md` and `docs/specs/render-loop.md`;
  metadata is verified against `9779348`.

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

### Cycle 2 (after P1-R1)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-1 is implemented by `src/systems/fish-steering.ts:132` with target reselection, defensive `dt` clamping, speed/turn caps, scalar hot-loop state, and soft/hard wall handling. REQ-2 is implemented by `src/entities/fish.ts:212` and the existing `main.ts` loop registration. REQ-3 is implemented by `getFishMovementBounds()` at `src/systems/fish-steering.ts:54`, using shared safe constants and scaled body extents. REQ-4 is covered by `src/systems/fish-steering.test.ts` and `src/entities/fish.test.ts`. The roadmap and living specs are updated; no scope creep found. |
| 2. Test Quality Check | PASS | `pnpm test` exited 0: 12 test files and 142 tests passed. New tests assert target bounds/reselection, x/y/z hard limits, speed and turn limits, invalid `dt`, entity movement/facing, and disposal; no skipped tests or uncontrolled external dependencies. |
| 3. Standard Quality Check | PASS | `pnpm format`, `pnpm lint`, `pnpm typecheck`, and `pnpm build` all exited 0. Build produced the existing non-blocking Vite chunk-size warning (>500 kB); pnpm reported the environment's existing Node v22.22.1 vs manifest Node >=24 warning. |
| 4. Security Review | PASS | No new dependencies, network or CDN loads, trackers, external fonts, persistence writes, DOM injection, secrets, unsafe deserialization, or monetization. Randomness is local and only selects bounded in-memory wander targets. |
| 5. Code Review | PASS | `src/systems/fish-steering.ts` is pure and allocation-free in its update path; `src/entities/fish.ts` reuses scratch vectors/quaternion, clamps through the shared system, preserves idempotent disposal, and keeps movement independent per fish. No blocking correctness, lifecycle, compatibility, or performance issue found. |

## Completion

- Status: done
- Key commits: `e4ebe59` (plan), `d9a3e4f` (P1-T1), `9779348` (P1-T2), `8ae6204` (P1-T3), `2bc3a23` (baseline correction), `2aa6ce2` (P1-R1), `05280c8` (gate report)
- Domain spec(s): [`docs/specs/fish-behavior.md`](../specs/fish-behavior.md)
- Follow-ups: sinusoidal wag, feeding, hunger, and sleeping remain separate
  Phase 2 issues.
