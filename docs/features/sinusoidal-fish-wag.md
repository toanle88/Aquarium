---
status: done
feature: sinusoidal-fish-wag
roadmap_ref: Phase 2, GitHub #39 (parent #36; depends on #37; pairs with #38)
last_verified: 2026-12-26
verified_at_commit: f8fbb5d
source_files:
  - src/systems/fish-wag.ts
  - src/systems/fish-wag.test.ts
  - src/entities/fish.ts
  - src/entities/fish.test.ts
  - src/systems/fish-steering.ts
  - src/systems/fish-steering.test.ts
  - src/entities/index.ts
  - src/main.ts
  - docs/specs/fish-behavior.md
  - ROADMAP.md
  - CHANGELOG.md
---

# Feature: Sinusoidal fish wag and reduced-motion policy

## Goal

Give the two prototype fish a visible procedural tail/body wag whose cadence
responds to swim speed, while keeping the fish calm and continuously swimming
when `prefers-reduced-motion: reduce` is active.

## Acceptance criteria

- [x] REQ-1: Each procedural prototype fish applies a sinusoidal wag to its
  tail and body; wag frequency increases with instantaneous swim speed and
  remains allocation-free in the frame update.
- [x] REQ-2: Reduced motion is read from the live media query, dampens wag
  amplitude and movement speed measurably, and resumes normal motion when the
  preference changes without rebuilding the fish.
- [x] REQ-3: Fish lifecycle remains idempotent: the reduced-motion listener and
  shared GPU resources are released on disposal, and updates after disposal do
  nothing.
- [x] REQ-4: Pure wag/motion policy tests cover speed-linked cadence, reduced
  motion, and invalid/clamped time; entity tests cover visible transforms,
  live preference changes, and listener cleanup.
- NFRs: No per-frame allocations; preserve zero-stress behavior, safe-volume
  bounds, WebGL fallback, privacy/no-CDN rules, and the existing pnpm checks.

Out of scope: feeding/pellets, hunger cues, sleeping/night presentation, HUD,
persistence, audio, tap interactions, and playtest verification.

## Context

- Baseline commit (`P1_BASE` for the first phase): `4fb60fe`
- Branch / PR / issue: `feat/39-sinusoidal-fish-wag` / GitHub [#39](https://github.com/toanle88/Aquarium/issues/39)

## Plan

### Phase 1: Wag animation and reduced-motion integration — speed-responsive fish presentation

- [x] `P1-T1` Add pure wag and motion-policy rules — deliverable:
  `src/systems/fish-wag.ts`, `src/systems/fish-wag.test.ts`, and exports;
  verify: targeted Vitest tests and typecheck; commit:
  `feat(fish): add speed-responsive wag policy [P1-T1]`
- [x] `P1-T2` Apply wag and live reduced motion to prototype entities —
  deliverable: `src/entities/fish.ts`, `src/entities/fish.test.ts`,
  `src/entities/index.ts`, `src/main.ts`; verify: fish/system tests,
  typecheck, and lifecycle assertions; commit:
  `feat(fish): animate procedural wag with reduced motion [P1-T2]`
- [x] `P1-T3` Record the implemented wag contract and roadmap state —
  deliverable: `docs/specs/fish-behavior.md`, `docs/README.md`, `ROADMAP.md`,
  `CHANGELOG.md`, and this plan; verify: link/frontmatter/diff checks and the
  full pnpm quality suite; commit:
  `docs(fish): document sinusoidal wag policy [P1-T3]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-26 | Use a pure scalar wag policy with speed-normalized frequency and amplitude, then mutate existing body/tail transforms in `FishEntity`. Reduced motion scales movement speed and wag amplitude/frequency while leaving fish alive and swimming. | Preserves the no-per-frame-allocation rule and makes the accessibility policy measurable in pure tests. | P1-T1/P1-T2; fish behavior spec records the policy. |

## Spec updates

- [x] `docs/specs/fish-behavior.md` updated for sinusoidal body/tail wag,
  speed-linked cadence, live reduced-motion behavior, and listener lifecycle;
  metadata (`last_verified`, `verified_at_commit`, `source_files`) bumped.

## Quality gates

### Cycle 1 (final)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | Issue #39 criteria are satisfied by `src/systems/fish-wag.ts`, `src/entities/fish.ts`, and `src/main.ts`: sinusoidal body/tail transforms, speed-linked cadence/amplitude, live reduced-motion scaling, and listener cleanup. `src/systems/fish-wag.test.ts`, `src/systems/fish-steering.test.ts`, and `src/entities/fish.test.ts` cover the policy, movement scale, transforms, live query change, and disposal. `ROADMAP.md`, `docs/specs/fish-behavior.md`, and this plan are updated; no feeding, hunger, sleeping, HUD, or persistence scope was added. |
| 2. Test Quality Check | PASS | `pnpm test` exited 0: 13 test files and 147 tests passed, with no skipped tests. New assertions cover speed-linked frequency/amplitude, reduced-motion factors, invalid time/speed, movement scaling, visible body/tail transforms, live preference changes, and listener cleanup. Pure rules remain Vitest-tested without rendering tests. |
| 3. Standard Quality Check | PASS | `pnpm format`, `pnpm lint`, `pnpm typecheck`, and `pnpm build` all exited 0. Build completed with the existing Vite chunk-size warning; pnpm reported the repository's existing Node v22.22.1 vs manifest Node >=24 warning. No formatting, lint, type, plan, or spec drift remains. |
| 4. Security Review | PASS | No new dependencies, network/CDN loads, trackers, external fonts, persistence, DOM injection, secrets, unsafe deserialization, or monetization. The media-query listener is removed on disposal; numeric inputs are sanitized/clamped and no sensitive data is handled. No issues found. |
| 5. Code Review | PASS | Phase diff `4fb60fe..ce6693f` is atomic by task (`1833814`, `f8fbb5d`, `d5461dc`), uses scalar wag math and existing transforms with no per-frame allocations, preserves safe-volume steering and idempotent GPU cleanup, and shares the live query from the composition root. No blocking correctness, compatibility, lifecycle, or performance issues found. |

## Completion

- Status: done
- Key commits: `faab91e` (plan), `1833814` (P1-T1), `f8fbb5d` (P1-T2), `d5461dc` (P1-T3), `deaab4c` (gate record), `ce6693f` (final plan correction)
- Domain spec(s): [`docs/specs/fish-behavior.md`](../specs/fish-behavior.md)
- Follow-ups: None
