---
status: done
feature: fish-night-sleeping-state
roadmap_ref: "Phase 2, GitHub #42 (parent #36; depends on #38, #40, #41 — all merged)"
last_verified: 2026-12-27
verified_at_commit: b90c5cf
source_files:
  - src/systems/fish-sleep.ts
  - src/systems/fish-sleep.test.ts
  - src/systems/fish-wag.ts
  - src/entities/fish.ts
  - src/main.ts
  - docs/specs/fish-behavior.md
---

# Feature: Fish-Side Night/Sleeping State

## Goal

Add the fish-side calm night/sleeping state Phase 3's Day/Night toggle will
drive: sleeping fish drift slowly (speed and wag scaled by a pure-logic
factor) and show a small pooled in-world "Zzz" sprite, waking restores
normal factors, and sleeping fish still wake to feed. Exercised in this
phase only via a temporary dev trigger; the toggle UI, bedtime message,
and persisted `theme` remain Phase 3.

## Acceptance criteria

- [x] REQ-1: Pure sleep rules record a numeric sleeping activity factor;
  below/waking the factor is 1, while sleeping (and not seeking food) the
  speed scale and wag frequency/amplitude scales are that factor, covered
  by a pure-logic test.
- [x] REQ-2: `FishEntity` applies the sleeping scales to steering speed
  and wag; waking via `setSleeping(false)` restores normal factors.
- [x] REQ-3: Sleeping fish wake to feed: the existing
  `setFeedingPellet`/`completeFeeding` paths clear the sleeping state (and
  its indicator), and seeking food is never slowed by the sleep scale.
- [x] REQ-4: Each fish owns one preallocated "Zzz" sprite pooled with the
  fish (created once at spawn, visibility toggled, follows the fish above
  its body, disposed with the fish); in-world only, no DOM UI from the
  entity, no per-frame allocations.
- [x] REQ-5: Reduced motion (existing live `prefers-reduced-motion`
  query, #39) removes the Zzz sprite's bob animation; the fish keep
  drifting and the indicator still shows, statically.
- [x] REQ-6: A temporary dev trigger in the composition root exercises
  the sleeping state (with the existing Night Lamp preset) until Phase 3
  wires the real toggle; no kid-facing UI, persistence, or bedtime
  message is added.
- [x] REQ-7: `docs/specs/fish-behavior.md` records the sleeping factor,
  wake-to-feed behaviour, pooled sprite, and reduced-motion rule;
  metadata is bumped.
- [x] NFRs: no persistence of sleeping/theme state (Phase 3), no new
  dependencies or external assets, no trackers/CDNs, night dimming is
  never a punishment, and `pnpm lint`, `pnpm typecheck`, `pnpm test`,
  `pnpm build` pass.

Out of scope: the Day/Night toggle UI, bedtime message, and persisted
`theme` (Phase 3); HUD, audio, currency, and any punishment/health/death
semantics.

## Context

- Baseline commit (`P1_BASE` for the first phase): `912b729`
- Phase 2 baseline (`P2_BASE`): `10b271b`
- Phase 3 baseline (`P3_BASE`): `55237da`
- Branch / PR / issue: `feat/42-fish-night-sleeping-state` /
  [GitHub #42](https://github.com/toanle88/Aquarium/issues/42)
  (parent #36; dependencies #38, #40, #41 already merged to `main`, so
  this branch is based on `main` per `AGENTS.md`)

## Plan

### Phase 1: Pure sleep rules — activity factor, wag scaling

- [x] `P1-T0` Persist this feature plan — deliverable:
  `docs/features/fish-night-sleeping-state.md`; verify: `git diff --check`;
  commit: `docs(features): persist fish night sleeping plan [P1-T0]`
- [x] `P1-T1` Add pure sleeping activity rules and tests — deliverable:
  `src/systems/fish-sleep.ts`, `src/systems/fish-sleep.test.ts`,
  `src/systems/index.ts`; verify: targeted Vitest tests and typecheck;
  commit: `feat(fish): add pure fish sleeping activity rules [P1-T1]`
- [x] `P1-T2` Scale wag frequency/amplitude by the sleeping factor —
  deliverable: `src/systems/fish-wag.ts`, `src/systems/fish-wag.test.ts`;
  verify: targeted Vitest tests and typecheck; commit:
  `feat(fish): scale wag by sleeping activity factor [P1-T2]`
- [x] `P1-T3` Run and record the five phase gates — deliverable: this
  plan; verify: `pnpm format`, `pnpm lint`, `pnpm typecheck`,
  `pnpm test`, `pnpm build`, and diff review; commit:
  `docs(features): record phase one sleeping gates [P1-T3]`

### Phase 2: Pooled Zzz sprite and fish integration — drift, wake-to-feed, dev trigger

- [x] `P2-T1` Integrate sleeping speed/wag scales, the pooled Zzz sprite,
  wake-to-feed visibility sync, and reduced-motion handling into
  `FishEntity`, with entity tests in the same commit so every commit
  stays green — deliverable: `src/entities/fish.ts`,
  `src/entities/fish.test.ts`; verify: typecheck and targeted entity
  tests; commit: `feat(fish): drift sleeping fish with Zzz indicator [P2-T1]`
- [x] `P2-T2` Add the temporary dev trigger that puts prototype fish to
  sleep under the Night Lamp preset — deliverable: `src/main.ts`;
  verify: typecheck, lint, and build; commit:
  `feat(fish): add temporary night dev trigger [P2-T2]`
- [x] `P2-T3` Run and record the five phase gates — deliverable: this
  plan; verify: `pnpm format`, `pnpm lint`, `pnpm typecheck`,
  `pnpm test`, `pnpm build`, and diff review; commit:
  `docs(features): record phase two sleeping gates [P2-T3]`

### Phase 3: Documented contract — fish spec, roadmap, changelog

- [x] `P3-T1` Update living docs for the sleeping state — deliverable:
  `docs/specs/fish-behavior.md`, `ROADMAP.md`, `CHANGELOG.md`,
  `docs/ARCHITECTURE.md`, this plan; verify: full pnpm quality suite
  plus frontmatter/link/diff checks; commit:
  `docs(fish): document fish night sleeping state [P3-T1]`
- [x] `P3-T2` Run the final five feature gates and close the plan —
  deliverable: this plan; verify: full pnpm quality suite and
  requirement/security/code audit; commit:
  `docs(features): complete fish sleeping feature gates [P3-T2]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-27 | One sleeping activity factor (0.4, provisional playtest tuning) scales steering speed, wag frequency, and wag amplitude alike, rather than separate factors. | Issue asks for "a speed/wag scale"; a single calm factor is simple to tune at the Milestone 1 playtest and to lock in pure tests. | REQ-1/REQ-2; P1-T1/P1-T2; spec records the number. |
| 2026-12-27 | Sleeping slowing never applies while seeking a claimed pellet; the existing wake-on-feed paths also clear the sleeping flag and hide the Zzz sprite. | Acceptance: sleeping fish wake to feed (#40) and night is never a punishment. | REQ-3; P1-T1, P2-T1; spec. |
| 2026-12-27 | Zzz indicator is one procedural `DataTexture` sprite per fish (created at spawn, toggled visible, disposed by the fish), stacked above the hunger indicator. | Node test environment has no DOM canvas; a per-fish 64×64 texture matches the "pooled per fish" wording with trivial cost for two prototype fish (same rationale as #41). | REQ-4; P2-T1; lifecycle tests. |
| 2026-12-27 | Temporary dev trigger is a `?night` URL parameter in the composition root: it applies the existing Night Lamp preset and puts the prototype fish to sleep; no UI listener is added. | Exercises the Phase 3 pairing (light + fish) with zero kid-facing surface and nothing to persist; Phase 3 replaces it with the real toggle. | REQ-6; P2-T2; spec notes it as temporary. |
| 2026-12-27 | P2-T1 entity tests land in the P2-T1 commit instead of a follow-up commit. | The Zzz sprite changes the fish children list asserted by the existing entity test; landing implementation and its tests together keeps every atomic commit green. | P2-T1 ticked with its tests; no scope change. |

## Spec updates

- [x] `docs/specs/fish-behavior.md` updated for the implemented sleeping
  state; metadata (`last_verified`, `verified_at_commit`, `source_files`)
  bumped.

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .agents/skills/build-feature/SKILL.md Step 4. -->

### Phase 1 (`912b729..b082009`)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | Phase 1 scope is REQ-1 (+ pure part of REQ-3): `src/systems/fish-sleep.ts` records `SLEEPING_ACTIVITY_SCALE = 0.4` and `fishSleepingActivityScale` returns 1 while awake or seeking food, 0.4 while sleeping; `fish-wag.ts` scales wag frequency/amplitude by a sanitized activity factor (default 1, backward compatible). Entity integration, sprite, and dev trigger remain Phase 2; no scope creep (no persistence, UI, or punishment semantics). Commits `3391776`, `7b3c1c0`, `b082009` match P1-T0..T2. |
| 2. Test Quality Check | PASS | `pnpm test` exited 0: 18 test files, 175 tests passed, no skips. New tests: 3 in `fish-sleep.test.ts` (factor value/bounds, awake vs sleeping, seeking-food override) and 2 in `fish-wag.test.ts` (activity scaling of cadence/amplitude, invalid-factor sanitization). Rendering untested per repo standards. |
| 3. Standard Quality Check | PASS | `pnpm format`, `pnpm lint`, `pnpm typecheck`, and `pnpm build` all exited 0; `git diff --check 912b729..HEAD` clean. Existing warnings only: Node v22 vs manifest >=24, and Vite's >500 kB chunk warning. Plan ticked in its own commits; no spec drift yet (behavior spec updates are Phase 3). |
| 4. Security Review | PASS | No dependencies, network calls, DOM sinks, persistence, deserialization, secrets, trackers, external assets, or monetization added (diff grep clean apart from the issue URL in the plan). Inputs are booleans/numeric factors, sanitized by clamping. Safe-check: wag functions gain only an optional trailing parameter defaulting to full activity, so existing callers/behaviour are unchanged (full suite green confirms). No issues found. |
| 5. Code Review | PASS | Phase diff `912b729..b082009` is atomic by task, mirrors `fish-hunger.ts` conventions (pure scalar policy, allocation-free hot path), and leaves existing fish/feeding behaviour untouched. No blocking correctness or performance issues found. |

### Phase 2 (`10b271b..c040299`)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-2..REQ-6 delivered: `FishEntity` multiplies steering speed by `fishSleepingActivityScale` and passes it to `fishWagAngle`; waking via `setSleeping(false)` restores activity (asserted end-to-end). REQ-3: `setFeedingPellet`/`completeFeeding` clear `#sleeping` and hide `fish-sleep-indicator`, and seeking food bypasses the sleep scale. REQ-4: one preallocated Zzz sprite per fish (same instance reused across frames, asserted), counter-rotated above the fish at 1.55 units (stacked above the 1.15 hunger cue), disposed with the fish. REQ-5: reduced motion zeroes the Zzz bob while the sprite still shows. REQ-6: `?night` in `main.ts` applies `tank.lighting.setMode('night')` + `setSleeping(true)` with no UI/persistence. Spec/roadmap/changelog remain Phase 3 by plan. Commits `96bcd10`, `c040299` match P2-T1/T2. |
| 2. Test Quality Check | PASS | `pnpm test` exited 0: 18 test files, 180 tests passed (5 new entity tests: sleeping drift/wag + wake restore, wake-to-feed hiding Zzz with seeking-speed override, reduced-motion static vs bobbing Zzz, exactly-once sprite disposal, 64×64 Zzz texture pixels). No skips; rendering itself untested per repo standards, behaviour asserted through entity state/transforms. |
| 3. Standard Quality Check | PASS | `pnpm format`, `pnpm lint`, `pnpm typecheck`, and `pnpm build` all exited 0; `git diff --check 10b271b..HEAD` clean. Existing warnings only (Node v22 vs >=24, Vite >500 kB chunk). Procedural `DataTexture` follows the food-bubble/sand pattern in `docs/standards/threejs.md`; no new assets or dependencies. |
| 4. Security Review | PASS | No dependencies, network/CDN loads, DOM sinks, persistence, deserialization, secrets, trackers, or monetization added. The only new input surface is a presence check on the `?night` URL parameter in the composition root (`URLSearchParams.has`) — the value is never read into a sink, and entities import no DOM UI. Safe-check: existing public API preserved (`setSleeping`, `isSleeping`, feeding methods), only additive sprite/behaviour behind the sleeping flag (default awake); full suite green confirms no regressions in swimming/feeding/wag/hunger. |
| 5. Code Review | PASS | Phase diff `10b271b..c040299` is atomic by task (entity/tests `96bcd10`, dev trigger `c040299`), reuses instance vectors/quaternion in `#updateSleepIndicator` (no per-frame allocations), disposes sprite/material/texture exactly once behind the idempotent `dispose()`, and keeps the dev trigger out of entities/`ui/`. No blocking issues found. |

### Phase 3 / final (`55237da..b90c5cf`, feature diff `912b729..b90c5cf`)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | Issue #42 is complete: REQ-1 `SLEEPING_ACTIVITY_SCALE = 0.4` locked by pure tests; REQ-2 entity speed/wag scaling with wake restoring activity; REQ-3 wake-to-feed (claim/eat clear sleeping + Zzz, seeking never slowed); REQ-4 pooled per-fish Zzz sprite; REQ-5 reduced-motion static Zzz; REQ-6 temporary `?night` dev trigger pairing the Night Lamp preset; REQ-7 `docs/specs/fish-behavior.md` "Night/sleeping state" section with metadata bumped (`verified_at_commit: c040299`, source files incl. `fish-sleep.ts` + test). ROADMAP Phase 2 sleeping checkbox ticked, CHANGELOG entry added, `docs/ARCHITECTURE.md` lists `fish-sleep.ts`. No toggle UI, bedtime message, persistence, or punishment scope added. |
| 2. Test Quality Check | PASS | `pnpm test` exited 0: 18 test files, 180 tests passed, no skips (10 new tests across `fish-sleep.test.ts`, `fish-wag.test.ts`, and `fish.test.ts` covering the factor, wag sanitization/scaling, sleeping drift/wag, wake restore, wake-to-feed, reduced-motion bob, pooled-instance reuse, exactly-once disposal, and texture pixels). Rendering remains untested per repo standards. |
| 3. Standard Quality Check | PASS | `pnpm format`, `pnpm lint`, `pnpm typecheck`, and `pnpm build` all exited 0; `git diff --check 912b729..HEAD` clean. Existing warnings only: Node v22 vs manifest >=24 and Vite's >500 kB chunk warning. Spec frontmatter verified (status/last_verified/verified_at_commit/source_files); ROADMAP checkbox ticked in the same PR. |
| 4. Security Review | PASS | Whole-feature diff adds no dependencies, network/CDN loads, DOM sinks in entities, persistence, deserialization, secrets, trackers, external assets, or monetization (feature-diff grep hits are plan prose negations only). The `?night` check is presence-only in the composition root; sprite texture is generated pixel data; sleep state is a bounded in-memory boolean + numeric factor. No issues found. |
| 5. Code Review | PASS | Feature diff `912b729..b90c5cf` is atomic by task (`3391776`, `7b3c1c0`, `b082009`, `10b271b`, `96bcd10`, `c040299`, `55237da`, `b90c5cf`), follows the established `systems/` (pure rules) + `entities/` (presentation) split, keeps hot paths allocation-free, and disposes GPU resources idempotently. The feature file records delivery only; behavior truth lives in `docs/specs/fish-behavior.md`. No blocking issues found. |

## Completion

- Status: done
- Key commits: plan `3391776`, pure rules `7b3c1c0`, wag scaling `b082009`, phase 1 gates `10b271b`, entity integration + tests `96bcd10`, dev trigger `c040299`, phase 2 gates `55237da`, docs `b90c5cf`, final gates in the closing commit
- Domain spec(s): [`docs/specs/fish-behavior.md`](../specs/fish-behavior.md)
- Follow-ups: Phase 3 Day/Night toggle UI, bedtime message, and persisted
  `theme` replace the temporary dev trigger; tuning factor (0.4) is
  provisional pending the Milestone 1 playtest.
