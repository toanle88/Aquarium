---
status: in-progress
feature: fish-behavior-docs
roadmap_ref: "Phase 2, https://github.com/toanle88/Aquarium/issues/44 (parent #36)"
last_verified: 2026-12-27
verified_at_commit: 2ba85fc
source_files:
  - docs/specs/fish-behavior.md
  - docs/specs/render-loop.md
  - docs/ARCHITECTURE.md
  - docs/README.md
  - ROADMAP.md
  - CHANGELOG.md
---

# Feature: Fish Behaviour Documentation Sweep (#44)

## Goal

Complete the Phase 2 documentation sweep, mirroring the Phase 1 sweep
(#26): reconcile the living fish-behaviour spec and its index row with
the implemented #37–#42 code, and bring `docs/ARCHITECTURE.md`, the
Phase 2 wiring note in `docs/specs/render-loop.md`, `ROADMAP.md`, and
`CHANGELOG.md` up to the same present truth.

## Acceptance criteria

- [ ] REQ-1: `docs/specs/fish-behavior.md` is a current living spec
  (frontmatter `status`/`last_verified`/`verified_at_commit`/
  `source_files` mapped to the fish source files, re-verified at the
  baseline commit) recording the #37–#42 decisions: procedural meshes
  (not `.glb`), real `FishDef` catalog entries vs prototype-only,
  exact instance count (2), autonomous steering/safe-volume bounds,
  sinusoidal wag, tap target (interior centre plane `z = 0`, safe
  clamp, spawn at `y = TANK_HEIGHT`), hunger interval (45 s) +
  slowed factor (0.55), sleeping speed/wag factor (0.4), and the
  reduced-motion policy.
- [ ] REQ-2: `docs/README.md` indexes the fish-behaviour spec with an
  accurate status/date/issues row (covering #37–#42, incl. hunger and
  sleeping); no stale `specs/<domain>.md` candidate line remains for
  fish behaviour.
- [ ] REQ-3: `docs/ARCHITECTURE.md` describes `entities/` and
  `systems/` as implemented (no placeholder/stale "remaining Phase 2
  issues" wording) and maps the current fish modules accurately.
- [ ] REQ-4: `docs/specs/render-loop.md` records the completed Phase 2
  wiring (fish → `FoodPelletPool` → tank → camera registration order,
  tap-to-feed gesture wiring, `?night` dev trigger) with no leftover
  "remaining Phase 2 issues" note.
- [ ] REQ-5: `CHANGELOG.md` has a meaningful `[Unreleased]` entry for
  this sweep, and the Phase 2 docs checkbox in `ROADMAP.md` reflects
  #44 completion (its parenthetical no longer stops at "#40").
- [ ] REQ-6: Documentation links/frontmatter are valid, the diff is
  docs-only (no runtime code, tests, or package files changed), and
  `git diff --check` is clean.
- NFRs: docs-only change; preserve the living-spec metadata convention
  and hard invariants (zero-stress, no trackers/external assets) —
  nothing runtime changes.

Out of scope: runtime code or behavior changes, new tests, visual
verification of the fish, and opening the PR (separate step).

## Context

- Baseline commit (`P1_BASE` for the first phase): `2ba85fc`
- Branch / PR / issue: `docs/44-fish-behavior-spec` / issue #44

## Plan

### Phase 1: Documentation sweep — align present-truth docs with Phase 2 fish

- [ ] `P1-T1` Persist this plan — deliverable:
  `docs/features/fish-behavior-docs.md`; verify: `git diff --check`;
  commit: `docs(features): persist fish behavior docs plan [P1-T1]`
- [x] `P1-T2` Re-verify fish spec and index row — deliverable:
  `docs/specs/fish-behavior.md`, `docs/README.md`; verify:
  link/frontmatter inspection plus spot-checks of every numeric claim
  against `src/data/fish-catalog.ts`, `src/systems/fish-*.ts`;
  commit: `docs(specs): re-verify fish behavior present truth [P1-T2]`
- [x] `P1-T3` Update architecture, render-loop, roadmap, and changelog —
  deliverable: `docs/ARCHITECTURE.md`, `docs/specs/render-loop.md`,
  `ROADMAP.md`, `CHANGELOG.md`; verify: `git diff --check` and scoped
  content inspection; commit:
  `docs(project): complete fish behavior docs sweep [P1-T3]`
- [x] `P1-R1` (gate rework) Align render-loop index row date/scope with
  the re-verified spec — deliverable: `docs/README.md`; verify:
  `git diff --check`, `pnpm format`; commit:
  `fix(docs): align render-loop index row [P1-R1]`
- [ ] `P1-T4` Record five-gate results and close plan — deliverable:
  this file; verify: docs-only quality gates; commit:
  `docs(features): complete fish behavior docs after quality gates [P1-T4]`

## Decisions and changes

Log every mid-implementation change to scope, approach, or acceptance
criteria here **before or with** the commit that implements it. Requirement
changes need user confirmation.

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-27 | Treat the existing `docs/specs/fish-behavior.md` as the starting point and reconcile its metadata/index rather than creating a duplicate spec | The spec already exists (built incrementally in #37–#42, `last_verified: 2026-12-27` at `8770935`), so #44's "add a living spec" is satisfied in substance; what remains is the sweep: two test-only commits (`35efab3`, `3cb6694`) landed after its `verified_at_commit`, its README row still stops at #40, and ARCHITECTURE/render-loop/ROADMAP still carry pre-#41/#42 wording | P1-T2 re-verifies and bumps metadata to `2ba85fc`; P1-T3 fixes the stale wiring/placeholder wording; no behavior duplicated into this plan |
| 2026-12-27 | Single phase (no Phase 2) for this docs sweep | Mirrors #26's one-phase sweep and all tasks are one cohesive docs deliverable | No mid-feature CONTINUE checkpoint needed; final gate pass closes the feature |

## Spec updates

- [x] `docs/specs/fish-behavior.md` re-verified against the baseline
  code; metadata (`last_verified`, `verified_at_commit`,
  `source_files`) bumped; `docs/specs/render-loop.md` Phase 2 wiring
  note updated.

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

- Status: <in progress / done / blocked>
- Key commits: <short hashes per task>
- Domain spec(s): <links to docs/specs/<domain>.md>
- Follow-ups: <deferred items, or "None">
