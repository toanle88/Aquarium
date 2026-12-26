---
status: in-progress
feature: tank-scene-docs
roadmap_ref: "Phase 1, https://github.com/toanle88/Aquarium/issues/26 (parent #19)"
last_verified: 2026-12-26
verified_at_commit: 2b835c5
source_files:
  - docs/specs/tank-scene.md
  - docs/specs/render-loop.md
  - docs/ARCHITECTURE.md
  - docs/README.md
  - ROADMAP.md
  - CHANGELOG.md
---

# Feature: Tank Scene Documentation Sweep (#26)

## Goal

Complete the Phase 1 documentation sweep for the implemented tank scene so
the living specs, architecture guide, roadmap, and changelog accurately point
to the current `world/` implementation and render-loop wiring.

## Acceptance criteria

- [ ] REQ-1: `docs/specs/tank-scene.md` is a current living spec with metadata
  mapped to the tank-scene source files and present-truth geometry, camera,
  lighting, gesture, atmosphere, and lifecycle rules.
- [ ] REQ-2: `docs/README.md` indexes the tank-scene living spec.
- [ ] REQ-3: `docs/ARCHITECTURE.md` describes `world/` as implemented and
  maps its current tank-scene modules and dependencies accurately.
- [ ] REQ-4: `docs/specs/render-loop.md` records the Phase 1 tank-scene
  registration and update/disposal wiring.
- [ ] REQ-5: `CHANGELOG.md` has a meaningful `[Unreleased]` entry for this
  documentation sweep, and the Phase 1 documentation checklist is ticked in
  `ROADMAP.md`.
- [ ] REQ-6: Documentation links/frontmatter are valid, the diff is clean,
  and no runtime behavior or package files are changed.
- NFRs: preserve the repository's living-spec/source-file metadata convention;
  do not duplicate implementation details into the delivery plan.

Out of scope: runtime code, tests for Three.js rendering, visual verification
of the tank, and the separate Phase 1 verification work in issue #25.

## Context

- Baseline commit (`P1_BASE` for the first phase): `2b835c5`
- Branch / PR / issue: `docs/tank-scene-26` / issue #26

## Plan

### Phase 1: Documentation sweep — align present-truth docs with the tank scene

- [x] `P1-T1` Persist this plan — deliverable:
  `docs/features/tank-scene-docs.md`; verify: `git diff --check`; commit:
  `docs(features): persist tank scene docs plan [P1-T1]`
- [ ] `P1-T2` Align living spec index and metadata — deliverable:
  `docs/specs/tank-scene.md`, `docs/README.md`; verify: link/frontmatter
  inspection; commit: `docs(specs): index tank scene present truth [P1-T2]`
- [ ] `P1-T3` Update architecture, render-loop, roadmap, and changelog —
  deliverable: `docs/ARCHITECTURE.md`, `docs/specs/render-loop.md`,
  `ROADMAP.md`, `CHANGELOG.md`; verify: `git diff --check` and scoped
  content inspection; commit: `docs(project): complete tank scene docs sweep [P1-T3]`
- [ ] `P1-T4` Record five-gate results and close plan — deliverable: this file;
  verify: docs-only quality gates; commit:
  `docs(features): complete tank scene docs after quality gates [P1-T4]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-26 | Treat the existing tank-scene spec as the starting point and reconcile its metadata/index rather than creating a duplicate spec | `docs/specs/tank-scene.md` already covers issues #20/#21/#23/#24, while #26 requests the remaining documentation sweep | P1-T2 updates the living source of truth without duplicating domain rules |

## Spec updates

- [ ] `docs/specs/tank-scene.md` reviewed and metadata/source-file mapping
  updated if needed; `docs/specs/render-loop.md` wiring note updated.

## Quality gates

<!-- Append one report per cycle; latest cycle last. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | NEEDS MANUAL CHECK | Pending Phase 1 implementation. |
| 2. Test Quality Check | NEEDS MANUAL CHECK | Docs-only phase; pending link/frontmatter and diff-scope checks. |
| 3. Standard Quality Check | NEEDS MANUAL CHECK | Pending final docs checks. |
| 4. Security Review | NEEDS MANUAL CHECK | Pending final diff audit. |
| 5. Code Review | NEEDS MANUAL CHECK | Pending final diff review. |

## Completion

- Status: in progress
- Key commits: P1-T1 pending
- Domain spec(s): [`docs/specs/tank-scene.md`](../specs/tank-scene.md),
  [`docs/specs/render-loop.md`](../specs/render-loop.md)
- Follow-ups: issue #25 visual/runtime verification remains separate
