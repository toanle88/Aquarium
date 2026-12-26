---
status: in-progress
feature: tap-to-feed
roadmap_ref: "Phase 2, GitHub #40 (parent #36; depends on #37, #38)"
last_verified: 2026-12-26
verified_at_commit: 049903e
source_files:
  - src/systems/fish-feeding.ts
  - src/systems/fish-feeding.test.ts
  - src/entities/food-pellets.ts
  - src/entities/fish.ts
  - src/entities/index.ts
  - src/main.ts
  - src/world/feed-target.ts
  - src/world/index.ts
  - docs/specs/fish-behavior.md
  - docs/specs/render-loop.md
  - docs/ARCHITECTURE.md
  - ROADMAP.md
  - CHANGELOG.md
---

# Feature: Tap to Feed

## Goal

Let a child tap the tank to drop a small number of slow-sinking food pellets.
Nearby fish seek an available pellet in 3D, claim it exclusively, eat it within
a friendly radius, and celebrate with pooled heart/star particles. Feeding is
positive-only: pellets expire harmlessly at the floor, rapid taps stay capped,
and a sleeping fish wakes to swim toward food.

## Acceptance criteria

- [ ] REQ-1: A recognised `GestureArbiter` tap spawns a pellet at the water
  surface using a ray intersection with an interior centre plane, then clamps
  x/z to the safe tank bounds; camera drags never feed.
- [ ] REQ-2: Pellets and heart/star particles use fixed reusable pools with
  explicit caps; pellets sink slowly, expire at the floor, and are returned to
  their pools on eat or expiry without per-frame allocations.
- [ ] REQ-3: Pure feeding rules make at most one fish claim each pellet, select
  nearby targets in 3D, eat within a defined radius, and emit a celebration
  event; claim and expiry edge cases have meaningful Vitest assertions.
- [ ] REQ-4: Eating wakes a sleeping fish, resets its hunger cue through the
  public fish API, and drives the fish toward the claimed pellet until eating.
- [ ] REQ-5: The prototype remains zero-stress and leak-free: no punishment or
  lost progress, safe-volume bounds hold, reduced motion remains respected,
  pooled GPU resources/listeners are disposed, and the existing WebGL fallback
  still works.
- NFRs: no per-frame allocations in seek/eat or pool updates, no new
  dependencies, no runtime external assets/CDNs/trackers, and `pnpm lint`,
  `pnpm typecheck`, `pnpm test`, `pnpm build` pass.

Out of scope: hunger cue visuals, night/sleeping UI, Feed HUD mode, audio,
persistence, currency, Tap the Glass, and the Phase 2 playtest record.

## Context

- Baseline commit (`P1_BASE` for the first phase): `6a2f559`
- Phase 2 baseline (`P2_BASE`): `00878bf`
- Phase 3 baseline (`P3_BASE`): `e7b9031`
- Branch / PR / issue: `feat/40-tap-to-feed` / [GitHub #40](https://github.com/toanle88/Aquarium/issues/40)

## Plan

### Phase 1: Pure feeding rules — deterministic pellet claims, seeking, eating, and expiry

- [x] `P1-T0` Persist this feature plan — deliverable: `docs/features/tap-to-feed.md`; verify: `git diff --check`; commit: `docs(features): persist tap-to-feed plan [P1-T0]`
- [x] `P1-T1` Add pure feeding state and rules — deliverable: `src/systems/fish-feeding.ts`, `src/systems/fish-feeding.test.ts`, `src/systems/index.ts`; verify: targeted Vitest tests and typecheck; commit: `feat(fish): add pure feeding and pellet rules [P1-T1]`
- [x] `P1-T2` Persist phase-1 task completion and feeding decisions — deliverable: this plan; verify: `git diff --check` and plan/task/commit consistency; commit: `docs(features): record feeding rules plan progress [P1-T2]`
- [x] `P1-T3` Run and record the five phase gates — deliverable: this plan; verify: `pnpm format`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and diff review; commit: `docs(features): record phase one feeding gates [P1-T3]`

### Phase 2: Pooled runtime feeding — pellet/celebration pools and fish integration

- [x] `P2-T1` Build pooled pellet and heart/star entities — deliverable: `src/entities/food-pellets.ts`, `src/entities/index.ts`; verify: typecheck, targeted pure tests, and lifecycle inspection; commit: `feat(entities): add pooled feeding particles and pellets [P2-T1]`
- [x] `P2-T2` Integrate claimed food with fish steering and wake/feed reset APIs — deliverable: `src/entities/fish.ts`, `src/entities/fish.test.ts`, `src/systems/fish-steering.ts`, `src/systems/fish-steering.test.ts`, `src/systems/index.ts`; verify: targeted tests, typecheck, and no-allocation code review; commit: `feat(fish): make prototype fish seek and eat pellets [P2-T2]`
- [x] `P2-T3` Verify pool caps and lifecycle — deliverable: `src/entities/food-pellets.test.ts`; verify: targeted Vitest test and typecheck; commit: `test(entities): cover feeding pool caps [P2-T3]`
- [x] `P2-T4` Run and record the five phase gates — deliverable: this plan; verify: `pnpm format`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and diff review; commit: `docs(features): record phase two feeding gates [P2-T4]`

### Phase 3: Tap wiring and documented contract — interior raycast, composition root, and Phase 2 records

- [x] `P3-T1` Add safe interior tap target calculation — deliverable: `src/world/feed-target.ts`, `src/world/feed-target.test.ts`, and `src/world/index.ts`; verify: pure ray/plane/clamp tests and typecheck; commit: `feat(world): calculate safe tap-to-feed spawn points [P3-T1]`
- [x] `P3-T2` Wire tap feeding into the prototype composition root — deliverable: `src/main.ts`, relevant entity/world exports; verify: full pnpm quality suite and diff inspection; commit: `feat(main): wire tap-to-feed prototype interaction [P3-T2]`
- [x] `P3-T3` Update living docs and roadmap — deliverable: `docs/specs/fish-behavior.md`, `docs/specs/render-loop.md`, `docs/ARCHITECTURE.md`, `ROADMAP.md`, `CHANGELOG.md`, and this plan; verify: full pnpm quality suite plus frontmatter/link/diff checks; commit: `docs(fish): document tap-to-feed behavior [P3-T3]`
- [x] `P3-T4` Run the final five feature gates and close the plan — deliverable: this plan; verify: full pnpm quality suite and requirement/security/code audit; commit: `docs(features): complete tap-to-feed feature gates [P3-T4]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-26 | Use a ray/plane intersection on an interior centre plane (not the front-glass hit) and clamp the resulting x/z to the safe bounds; spawn pellets at the surface. | The horizontal surface is edge-on from allowed camera angles and front-glass depth is not a valid feeding position. | REQ-1; P3-T1/P3-T2; fish behavior spec. |
| 2026-12-26 | Keep pellet and celebration pools fixed-cap and use scalar pure feeding state for the hot loop. | Rapid child tapping must remain cheap and allocation-free on tablets. | REQ-2/REQ-3/REQ-5; P1/P2; render-loop and architecture docs. |
| 2026-12-26 | Treat eating as a positive event that wakes fish and calls public feed-reset behavior, while uneaten pellets expire harmlessly. | Preserves the zero-stress invariant and leaves hunger/sleep presentation extensible for #41/#42. | REQ-4/REQ-5; P2-T2; fish behavior spec. |

## Spec updates

- [x] `docs/specs/fish-behavior.md` updated for the implemented feeding contract;
  metadata (`last_verified`, `verified_at_commit`, `source_files`) bumped.
- [x] `docs/specs/render-loop.md` and `docs/ARCHITECTURE.md` updated for the
  implemented pooled feeding lifecycle and wiring.

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .agents/skills/build-feature/SKILL.md Step 4. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | Phase 1 scope is satisfied by `src/systems/fish-feeding.ts`: active pellets descend to the safe floor, nearest active/unclaimed pellets are selected in 3D, claims are exclusive and idempotent for the claimant, and eat completion releases only the matching claimed pellet. `src/systems/fish-feeding.test.ts` covers expiry, nearest-target filtering, claim contention, radius/claim identity, and inactive no-ops. Runtime pools and tap wiring remain explicitly assigned to Phases 2–3; no scope creep was added. |
| 2. Test Quality Check | PASS | `pnpm test` exited 0: 14 test files and 152 tests passed, with no skipped tests. Five new pure-logic tests assert happy paths, inactive/error paths, claim contention, 3D distance filtering, and the clamped frame-step expiry path. |
| 3. Standard Quality Check | PASS | `pnpm format`, `pnpm lint`, `pnpm typecheck`, and `pnpm build` all exited 0. The build has the existing Vite >500 kB chunk warning; pnpm reports the repository's existing Node v22.22.1 vs manifest Node >=24 warning. No plan/spec drift or formatting issues were found. |
| 4. Security Review | PASS | No dependencies, network calls, DOM sinks, persistence, deserialization, secrets, trackers, external assets, or monetization were added. Inputs are numeric gameplay values; frame time is clamped through `clampDeltaSeconds`; state is bounded by explicit pure rules. No issues found. |
| 5. Code Review | PASS | Phase diff `6a2f559..50e22f0` is atomic by task (`3bd4942`, `50e22f0`), keeps the hot feeding loop scalar and array-allocation-free, resets claimed IDs on release, and leaves existing fish/render behavior untouched. No blocking correctness, lifecycle, compatibility, or performance issues found. |

### Cycle 2 — Phase 2 (`00878bf..2e1846a`)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | Phase 2 delivers fixed-cap runtime pellet and celebration pools in `src/entities/food-pellets.ts`, exclusive claim/eat integration through `FoodPelletPool.update()`, public fish wake/feed-reset APIs in `src/entities/fish.ts`, and external-target steering in `src/systems/fish-steering.ts`. `food-pellets.test.ts`, `fish-feeding.test.ts`, `fish-steering.test.ts`, and `fish.test.ts` cover caps, lifecycle, claims, seeking, waking, and positive feed reset. Tap raycasting and composition wiring remain assigned to Phase 3; no unrequested UI/persistence/audio work was added. |
| 2. Test Quality Check | PASS | `pnpm test` exited 0: 15 test files and 156 tests passed, with no skipped tests. New assertions cover pool exhaustion/idempotent disposal, external target steering without replacing wander state, fish wake/seek/feed reset, plus the existing pure claim/expiry cases. Rendering itself remains untested per repo standards. |
| 3. Standard Quality Check | PASS | `pnpm format`, `pnpm lint`, `pnpm typecheck`, and `pnpm build` all exited 0. The build has the existing Vite >500 kB chunk warning; pnpm reports the existing Node v22.22.1 vs manifest Node >=24 warning. No formatting, type, plan, or dependency drift was found. |
| 4. Security Review | PASS | No dependencies, network calls, DOM sinks, persistence, deserialization, secrets, trackers, external assets, or monetization were added. The pool has fixed caps, clamps spawn coordinates to the safe volume, clamps frame time, and disposes its owned GPU resources idempotently. No issues found. |
| 5. Code Review | PASS | Phase diff `00878bf..2e1846a` is atomic by task (`4009970`, `f624a07`, `2e1846a`). Pool arrays and Three.js resources are constructed once; update paths mutate existing scalar state/meshes and use no per-frame collection allocations. Claimed pellets are cleared on expiry/eat and fish targets are cleared on disposal. No blocking correctness, lifecycle, compatibility, or performance issues found. |

### Cycle 3 — Phase 3 / final (`e7b9031..049903e`)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | Issue #40 is complete across `src/world/feed-target.ts`, `src/main.ts`, `src/entities/food-pellets.ts`, `src/systems/fish-feeding.ts`, and `src/entities/fish.ts`: `GestureArbiter` taps calculate an interior `z = 0` hit, clamp safe x/z, and spawn at `TANK_HEIGHT`; drags remain camera-owned; fixed pools sink/release/cap pellets and celebrations; pure rules enforce exclusive claims and 3D seek/eat radius; feeding wakes fish and clears the positive hunger cue. `docs/specs/fish-behavior.md`, `docs/specs/render-loop.md`, `docs/ARCHITECTURE.md`, `ROADMAP.md`, `docs/README.md`, and `CHANGELOG.md` record the implemented contract. |
| 2. Test Quality Check | PASS | `pnpm test` exited 0: 16 test files and 159 tests passed, with no skipped tests. New tests cover centre-plane targeting, safe clamping, invalid viewport input, pool caps/disposal, claims/expiry, fish seeking, and wake/feed reset. Rendering is not unit-tested, consistent with repo standards. |
| 3. Standard Quality Check | PASS | `git diff --check`, `pnpm format`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` all exited 0. Existing warnings only: Node v22.22.1 vs manifest >=24 and Vite's existing >500 kB bundle warning. Living-doc metadata and roadmap checkboxes are updated. |
| 4. Security Review | PASS | No new dependencies, network/CDN loads, trackers, DOM HTML sinks, persistence, deserialization, secrets, monetization, or external assets. Tap coordinates and viewport dimensions are validated; spawn coordinates are clamped; pools are fixed-cap; owned GPU resources are disposed idempotently. No issues found. |
| 5. Code Review | PASS | Final diff is atomic by task (`73ebaad`, `0e03c6b`, `049903e`), uses reusable raycaster/vector state for tap calculations and fixed pool state/meshes for runtime updates, preserves gesture arbitration semantics, and registers food disposal before tank teardown. No blocking correctness, lifecycle, accessibility, compatibility, or performance issues found. |

## Completion

- Status: done
- Key commits: plan `6a2f559`, pure rules `3bd4942`, phase 1 gates `00878bf`, pools `4009970`, fish integration `f624a07`, pool tests `2e1846a`, phase 2 gates `e7b9031`, tap target `73ebaad`, main wiring `0e03c6b`, docs `049903e`, final gate record pending
- Domain spec(s): [`docs/specs/fish-behavior.md`](../specs/fish-behavior.md), [`docs/specs/render-loop.md`](../specs/render-loop.md)
- Follow-ups: Issue #41 hunger cue visuals and #42 sleeping presentation/night trigger remain separate; the feeding API is ready for both without changing feeding rules.
