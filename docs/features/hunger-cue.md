---
status: done
feature: hunger-cue
roadmap_ref: "Phase 2, GitHub #41 (parent #36; depends on #38, #40 — both merged)"
last_verified: 2026-12-27
verified_at_commit: fdcfc69
source_files:
  - src/systems/fish-hunger.ts
  - src/systems/fish-hunger.test.ts
  - src/entities/fish.ts
  - src/entities/fish.test.ts
  - docs/specs/fish-behavior.md
---

# Feature: Hunger Cue (Prototype, In-Memory)

## Goal

If a prototype fish goes unfed for a long in-memory interval, it swims
slower and shows a cute food-bubble indicator (in-world sprite, never DOM
UI from an entity). Eating a pellet resets the cue. The cue is
information only — positive-only, never a penalty (§3.2): no sickness or
death timers, no lost progress.

## Acceptance criteria

- [x] REQ-1: Pure hunger rules record a numeric hunger interval and a
  slowed-speed factor (not "a long time"); below the interval there is no
  cue and no custom speed scale, at/after it the cue is active and the
  wander speed scale is the slowed factor.
- [x] REQ-2: Eating (the existing `completeFeeding()` path) resets the
  hunger timer and clears the cue; a fish actively seeking a claimed
  pellet is not slowed by hunger (it swims to food at its normal —
  reduced-motion-adjusted — speed), so the cue can never trap a hungry
  fish away from food.
- [x] REQ-3: Each fish owns one preallocated food-bubble sprite pooled
  with the fish (created once at spawn, visibility toggled, follows the
  fish above its body, disposed with the fish); no per-frame allocations
  and no DOM UI from the entity.
- [x] REQ-4: Reduced motion (existing live `prefers-reduced-motion`
  query, #39) removes the indicator's bob animation; the fish keep
  swimming and the cue still shows, statically.
- [x] REQ-5: `docs/specs/fish-behavior.md` records the numeric interval
  and slowed-speed factor and the reduced-motion/seeking rules; metadata
  is bumped.
- [x] NFRs: no persistence of fed state (Phase 3 save work, out of
  scope), no new dependencies or external assets, no trackers/CDNs, and
  `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass.

Out of scope: persisting fed state/times-fed to `SaveData` (Phase 3),
the sleeping/night presentation (#42), HUD Feed mode, audio, currency,
and any punishment/health/death semantics.

## Context

- Baseline commit (`P1_BASE` for the first phase): `a28d0c6`
- Phase 2 baseline (`P2_BASE`): `bbe5fbf`
- Phase 3 baseline (`P3_BASE`): `0f1dcd1`
- Branch / PR / issue: `feat/41-hunger-cue` /
  [GitHub #41](https://github.com/toanle88/Aquarium/issues/41)
  (parent #36; dependencies #38 PR #46 and #40 PR #48 already merged to
  `main`, so this branch is based on `main` per `AGENTS.md`)

## Plan

### Phase 1: Pure hunger rules — numeric interval, slowed factor, reset on eat

- [x] `P1-T0` Persist this feature plan — deliverable:
  `docs/features/hunger-cue.md`; verify: `git diff --check`; commit:
  `docs(features): persist hunger cue plan [P1-T0]`
- [x] `P1-T1` Add pure hunger state/rules and tests — deliverable:
  `src/systems/fish-hunger.ts`, `src/systems/fish-hunger.test.ts`,
  `src/systems/index.ts`; verify: targeted Vitest tests and typecheck;
  commit: `feat(fish): add pure prototype hunger cue rules [P1-T1]`
- [x] `P1-T2` Run and record the five phase gates — deliverable: this
  plan; verify: `pnpm format`, `pnpm lint`, `pnpm typecheck`,
  `pnpm test`, `pnpm build`, and diff review; commit:
  `docs(features): record phase one hunger gates [P1-T2]`

### Phase 2: Pooled indicator and fish integration — sprite, slowed wander, reduced motion

- [x] `P2-T1` Integrate hunger timing, slowed speed, and the pooled
  food-bubble sprite into `FishEntity` — deliverable:
  `src/entities/fish.ts`; verify: typecheck and targeted entity tests;
  commit: `feat(fish): show slowed hunger cue with food bubble [P2-T1]`
- [x] `P2-T2` Cover hunger timing, reset-on-eat, seeking override,
  reduced-motion indicator, and sprite disposal in entity tests —
  deliverable: `src/entities/fish.test.ts`; verify: targeted Vitest
  tests and typecheck; commit:
  `test(fish): cover hunger cue behavior [P2-T2]`
- [x] `P2-T3` Run and record the five phase gates — deliverable: this
  plan; verify: `pnpm format`, `pnpm lint`, `pnpm typecheck`,
  `pnpm test`, `pnpm build`, and diff review; commit:
  `docs(features): record phase two hunger gates [P2-T3]`

### Phase 3: Documented contract — fish spec, roadmap, changelog

- [x] `P3-T1` Update living docs for the hunger cue — deliverable:
  `docs/specs/fish-behavior.md`, `ROADMAP.md`, `CHANGELOG.md`,
  `docs/ARCHITECTURE.md`, this plan; verify: full pnpm quality suite
  plus frontmatter/link/diff checks; commit:
  `docs(fish): document prototype hunger cue [P3-T1]`
- [x] `P3-T2` Run the final five feature gates and close the plan —
  deliverable: this plan; verify: full pnpm quality suite and
  requirement/security/code audit; commit:
  `docs(features): complete hunger cue feature gates [P3-T2]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-27 | hunger interval = 45 s, slowed wander factor = 0.55 (provisional prototype tuning, to be confirmed at the Milestone 1 playtest). | Long enough not to nag during short play, short enough for a child playtester to actually see the cue; 0.55 is visibly slower without making the fish look stuck. | REQ-1; P1-T1; fish behavior spec records both numbers. |
| 2026-12-27 | Hunger slowing applies to wandering only; seeking a claimed pellet uses the normal (reduced-motion-adjusted) speed. | The cue must invite feeding, never trap a hungry fish away from food. | REQ-2; P1-T1/P2-T1; spec. |
| 2026-12-27 | Indicator is one procedural `DataTexture` sprite per fish (created at spawn, toggled visible, disposed by the fish) rather than a shared factory resource. | Node test environment has no DOM canvas; a per-fish 64×64 texture matches the "pooled with the fish" wording with trivial cost for two prototype fish. | REQ-3; P2-T1; lifecycle tests. |
| 2026-12-27 | P2-T2 tests landed in the P2-T1 commit instead of a follow-up commit. | The sprite changes the fish children list asserted by the existing entity test; landing implementation and its tests together keeps every atomic commit green. | P2-T1/P2-T2 ticked together; no scope change. |
| 2026-12-27 | Phase 3 also lists `fish-hunger.ts` in `docs/ARCHITECTURE.md`'s systems summary. | That summary enumerates the shipped pure-rule modules from #38–#40; leaving #41 out would make it stale. | P3-T1 deliverable extended; no behavior change. |

## Spec updates

- [x] `docs/specs/fish-behavior.md` updated for the implemented hunger
  cue; metadata (`last_verified`, `verified_at_commit`, `source_files`)
  bumped.

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .agents/skills/build-feature/SKILL.md Step 4. -->

### Phase 1 (`a28d0c6..c245cc0`)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | Phase 1 scope is REQ-1 + the pure part of REQ-2: `src/systems/fish-hunger.ts` records `HUNGER_INTERVAL_SECONDS = 45` and `HUNGER_SLOWED_SPEED_SCALE = 0.55`, `advanceFishHunger` clamps each step and sets the cue at the interval, `resetFishHunger` clears timer/cue, and `fishHungerSpeedScale` returns 1 while seeking food. Entity integration and the sprite remain assigned to Phase 2; no scope creep (no persistence, HUD, or punishment semantics). |
| 2. Test Quality Check | PASS | `pnpm test` exited 0: 17 test files, 165 tests passed, no skips. Six new tests in `src/systems/fish-hunger.test.ts` assert the recorded tuning numbers, fresh-fed state, below/at-interval boundary, seeking-food override, reset-on-eat, and clamped/non-finite/negative delta handling. |
| 3. Standard Quality Check | PASS | `pnpm format`, `pnpm lint`, `pnpm typecheck`, and `pnpm build` all exited 0; `git diff --check a28d0c6..HEAD` clean. Existing warnings only: Node v22 vs manifest >=24, and Vite's >500 kB chunk warning. Plan ticked in its own commits (`1060569`, `c245cc0`); no spec drift yet (behavior spec updates are Phase 3). |
| 4. Security Review | PASS | No dependencies, network calls, DOM sinks, persistence, deserialization, secrets, trackers, external assets, or monetization added. Inputs are numeric frame deltas, sanitized through `clampDeltaSeconds`; state is bounded scalar fields. No issues found. Safe-check: additive-only new module plus barrel exports, so no existing behavior can regress (full suite green confirms). |
| 5. Code Review | PASS | Phase diff `a28d0c6..c245cc0` is atomic by task, mirrors `fish-wag.ts`/`fish-steering.ts` conventions (scalar mutable state, clamped dt, allocation-free hot path), and leaves existing fish/feeding behavior untouched. No blocking correctness or performance issues found. |

### Phase 2 (`bbe5fbf..19edbba`)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-2/REQ-3/REQ-4 delivered in `src/entities/fish.ts`: each `FishEntity` advances `FishHungerState` per clamped frame, multiplies steering speed by `fishMotionSpeedScale × fishHungerSpeedScale(state, seekingFood)`, shows one preallocated `fish-hunger-indicator` sprite (same instance reused across frames, asserted in tests) counter-rotated above the fish, and `completeFeeding()` resets timer/cue/sprite. The 45 s / 0.55 values and seeking override are asserted end-to-end (hungry wander step < 0.75× normal; seeking step > 1.35× hungry wander). Spec/roadmap/changelog remain Phase 3 by plan. |
| 2. Test Quality Check | PASS | `pnpm test` exited 0: 17 test files, 170 tests passed (5 new entity tests: interval→cue+sprite+slowing, seeking override + eat reset, reduced-motion static vs normal bob via world-height spread, exactly-once sprite disposal, 64×64 texture pixels). No skips; rendering itself untested per repo standards, behavior asserted through entity state/transforms. |
| 3. Standard Quality Check | PASS | `pnpm format`, `pnpm lint`, `pnpm typecheck`, and `pnpm build` all exited 0; `git diff --check bbe5fbf..HEAD` clean. Existing warnings only (Node v22 vs >=24, Vite >500 kB chunk). Procedural `DataTexture` follows the sand/caustics pattern in `docs/standards/threejs.md`; no new assets or dependencies. |
| 4. Security Review | PASS | No dependencies, network/CDN loads, DOM sinks, persistence, deserialization, secrets, trackers, or monetization added. Texture is generated pixel data; sprite is in-world only (no DOM UI from the entity). Safe-check: existing public API preserved (`hasHungerCue`, `completeFeeding`), only additive getters; full suite green confirms no regressions in swimming/feeding/wag behavior. |
| 5. Code Review | PASS | Phase diff `bbe5fbf..19edbba` (single atomic commit `19edbba`, P2-T2 tests landed with it per plan decision) reuses instance vectors/quaternion in `#updateHungerIndicator` (no per-frame allocations), disposes sprite/material/texture exactly once behind the existing idempotent `dispose()`, and removes the old dormant `#hungerCue` boolean in favour of the pure state. No blocking issues found. |

### Phase 3 / final (`0f1dcd1..fdcfc69`, feature diff `a28d0c6..fdcfc69`)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | Issue #41 is complete: REQ-1 numeric 45 s / 0.55 in `src/systems/fish-hunger.ts` (locked by tests), REQ-2 eat resets + seeking never slowed, REQ-3 pooled per-fish sprite, REQ-4 reduced-motion static indicator, REQ-5 `docs/specs/fish-behavior.md` "Hunger cue" section records both numbers, the seeking override, and in-memory-only scope with metadata bumped (`verified_at_commit: 19edbba`). ROADMAP Phase 2 hunger checkbox ticked, CHANGELOG entry added, `docs/ARCHITECTURE.md` lists `fish-hunger.ts`. No persistence, HUD, audio, currency, or punishment scope added. |
| 2. Test Quality Check | PASS | `pnpm test` exited 0: 17 test files, 170 tests passed, no skips (11 new tests across `fish-hunger.test.ts` and `fish.test.ts` covering tuning constants, boundary timing, seeking override, eat reset, reduced-motion bob, pooled-instance reuse, exactly-once disposal, and texture pixels). Rendering remains untested per repo standards. |
| 3. Standard Quality Check | PASS | `pnpm format`, `pnpm lint`, `pnpm typecheck`, and `pnpm build` all exited 0; `git diff --check a28d0c6..HEAD` clean. Existing warnings only: Node v22 vs manifest >=24 and Vite's >500 kB chunk warning. Spec frontmatter verified (status/last_verified/verified_at_commit/source_files incl. `fish-hunger.ts` + test); ROADMAP checkbox ticked in the same PR. |
| 4. Security Review | PASS | Whole-feature diff adds no dependencies, network/CDN loads, DOM sinks, persistence, deserialization, secrets, trackers, or monetization. Sprite texture is generated pixel data; hunger state is bounded numeric in-memory state. No issues found. |
| 5. Code Review | PASS | Feature diff `a28d0c6..fdcfc69` is atomic by task (`1060569`, `c245cc0`, `bbe5fbf`, `19edbba`, `0f1dcd1`, `fdcfc69`), follows the established `systems/` (pure rules) + `entities/` (presentation) split, keeps hot paths allocation-free, and disposes GPU resources idempotently. The feature file records delivery only; behavior truth lives in `docs/specs/fish-behavior.md`. No blocking issues found. |

## Completion

- Status: done
- Key commits: plan `1060569`, pure rules `c245cc0`, phase 1 gates `bbe5fbf`, sprite/integration + tests `19edbba`, phase 2 gates `0f1dcd1`, docs `fdcfc69`, final gates in the closing commit
- Domain spec(s): [`docs/specs/fish-behavior.md`](../specs/fish-behavior.md)
- Follow-ups: persisting fed state is Phase 3 save work; tuning values
  (45 s / 0.55) are provisional pending the Milestone 1 playtest;
  sleeping/night presentation remains #42.
