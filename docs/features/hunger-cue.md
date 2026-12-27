---
status: in-progress
feature: hunger-cue
roadmap_ref: "Phase 2, GitHub #41 (parent #36; depends on #38, #40 — both merged)"
last_verified: 2026-12-27
verified_at_commit: a28d0c6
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

- [ ] REQ-1: Pure hunger rules record a numeric hunger interval and a
  slowed-speed factor (not "a long time"); below the interval there is no
  cue and no custom speed scale, at/after it the cue is active and the
  wander speed scale is the slowed factor.
- [ ] REQ-2: Eating (the existing `completeFeeding()` path) resets the
  hunger timer and clears the cue; a fish actively seeking a claimed
  pellet is not slowed by hunger (it swims to food at its normal —
  reduced-motion-adjusted — speed), so the cue can never trap a hungry
  fish away from food.
- [ ] REQ-3: Each fish owns one preallocated food-bubble sprite pooled
  with the fish (created once at spawn, visibility toggled, follows the
  fish above its body, disposed with the fish); no per-frame allocations
  and no DOM UI from the entity.
- [ ] REQ-4: Reduced motion (existing live `prefers-reduced-motion`
  query, #39) removes the indicator's bob animation; the fish keep
  swimming and the cue still shows, statically.
- [ ] REQ-5: `docs/specs/fish-behavior.md` records the numeric interval
  and slowed-speed factor and the reduced-motion/seeking rules; metadata
  is bumped.
- [ ] NFRs: no persistence of fed state (Phase 3 save work, out of
  scope), no new dependencies or external assets, no trackers/CDNs, and
  `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass.

Out of scope: persisting fed state/times-fed to `SaveData` (Phase 3),
the sleeping/night presentation (#42), HUD Feed mode, audio, currency,
and any punishment/health/death semantics.

## Context

- Baseline commit (`P1_BASE` for the first phase): `a28d0c6`
- Branch / PR / issue: `feat/41-hunger-cue` /
  [GitHub #41](https://github.com/toanle88/Aquarium/issues/41)
  (parent #36; dependencies #38 PR #46 and #40 PR #48 already merged to
  `main`, so this branch is based on `main` per `AGENTS.md`)

## Plan

### Phase 1: Pure hunger rules — numeric interval, slowed factor, reset on eat

- [ ] `P1-T0` Persist this feature plan — deliverable:
  `docs/features/hunger-cue.md`; verify: `git diff --check`; commit:
  `docs(features): persist hunger cue plan [P1-T0]`
- [ ] `P1-T1` Add pure hunger state/rules and tests — deliverable:
  `src/systems/fish-hunger.ts`, `src/systems/fish-hunger.test.ts`,
  `src/systems/index.ts`; verify: targeted Vitest tests and typecheck;
  commit: `feat(fish): add pure prototype hunger cue rules [P1-T1]`
- [ ] `P1-T2` Run and record the five phase gates — deliverable: this
  plan; verify: `pnpm format`, `pnpm lint`, `pnpm typecheck`,
  `pnpm test`, `pnpm build`, and diff review; commit:
  `docs(features): record phase one hunger gates [P1-T2]`

### Phase 2: Pooled indicator and fish integration — sprite, slowed wander, reduced motion

- [ ] `P2-T1` Integrate hunger timing, slowed speed, and the pooled
  food-bubble sprite into `FishEntity` — deliverable:
  `src/entities/fish.ts`; verify: typecheck and targeted entity tests;
  commit: `feat(fish): show slowed hunger cue with food bubble [P2-T1]`
- [ ] `P2-T2` Cover hunger timing, reset-on-eat, seeking override,
  reduced-motion indicator, and sprite disposal in entity tests —
  deliverable: `src/entities/fish.test.ts`; verify: targeted Vitest
  tests and typecheck; commit:
  `test(fish): cover hunger cue behavior [P2-T2]`
- [ ] `P2-T3` Run and record the five phase gates — deliverable: this
  plan; verify: `pnpm format`, `pnpm lint`, `pnpm typecheck`,
  `pnpm test`, `pnpm build`, and diff review; commit:
  `docs(features): record phase two hunger gates [P2-T3]`

### Phase 3: Documented contract — fish spec, roadmap, changelog

- [ ] `P3-T1` Update living docs for the hunger cue — deliverable:
  `docs/specs/fish-behavior.md`, `ROADMAP.md`, `CHANGELOG.md`, this
  plan; verify: full pnpm quality suite plus frontmatter/link/diff
  checks; commit: `docs(fish): document prototype hunger cue [P3-T1]`
- [ ] `P3-T2` Run the final five feature gates and close the plan —
  deliverable: this plan; verify: full pnpm quality suite and
  requirement/security/code audit; commit:
  `docs(features): complete hunger cue feature gates [P3-T2]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-27 | hunger interval = 45 s, slowed wander factor = 0.55 (provisional prototype tuning, to be confirmed at the Milestone 1 playtest). | Long enough not to nag during short play, short enough for a child playtester to actually see the cue; 0.55 is visibly slower without making the fish look stuck. | REQ-1; P1-T1; fish behavior spec records both numbers. |
| 2026-12-27 | Hunger slowing applies to wandering only; seeking a claimed pellet uses the normal (reduced-motion-adjusted) speed. | The cue must invite feeding, never trap a hungry fish away from food. | REQ-2; P1-T1/P2-T1; spec. |
| 2026-12-27 | Indicator is one procedural `DataTexture` sprite per fish (created at spawn, toggled visible, disposed by the fish) rather than a shared factory resource. | Node test environment has no DOM canvas; a per-fish 64×64 texture matches the "pooled with the fish" wording with trivial cost for two prototype fish. | REQ-3; P2-T1; lifecycle tests. |

## Spec updates

- [ ] `docs/specs/fish-behavior.md` updated for the implemented hunger
  cue; metadata (`last_verified`, `verified_at_commit`, `source_files`)
  bumped.

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .agents/skills/build-feature/SKILL.md Step 4. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 2. Test Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 3. Standard Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 4. Security Review | PASS / FAIL / NEEDS MANUAL CHECK | |
| 5. Code Review | PASS / FAIL / NEEDS MANUAL CHECK | |

## Completion

- Status: in progress
- Key commits: plan pending
- Domain spec(s): [`docs/specs/fish-behavior.md`](../specs/fish-behavior.md) (to be updated in Phase 3)
- Follow-ups: persisting fed state is Phase 3 save work; tuning values
  (45 s / 0.55) are provisional pending the Milestone 1 playtest.
