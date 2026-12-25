---
status: in-progress
feature: architecture-rules-changelog
roadmap_ref: "Phase 0, https://github.com/toanle88/Aquarium/issues/5"
last_verified: 2026-12-25
verified_at_commit: 62293b4
source_files:
  - docs/ARCHITECTURE.md
  - CHANGELOG.md
  - ROADMAP.md
  - docs/README.md
---

# Feature: Architecture Rules, ARCHITECTURE.md & CHANGELOG.md

## Goal

Document the intended architecture rules (issue #5) so a new contributor can
tell, from `docs/ARCHITECTURE.md` alone, where a new file belongs and what it
may import; seed a Keep a Changelog `CHANGELOG.md`; and tick the matching
Roadmap Phase 0 architecture/docs checkboxes.

## Acceptance criteria

- [ ] REQ-1: `docs/ARCHITECTURE.md` exists with a folder map, the dependency
  direction (`types/` and `data/` depend on nothing; `entities/`/`systems/`
  depend on `core/`; `state/` emits events that entities/UI subscribe to;
  entities never import DOM UI directly), and a save-schema summary.
- [ ] REQ-2: A new contributor can tell where a new file belongs and what it
  may import from `docs/ARCHITECTURE.md` alone (worked placement examples and
  an import-allowed matrix, not just prose rules).
- [ ] REQ-3: `CHANGELOG.md` follows Keep a Changelog and is seeded with an
  `Unreleased` section.
- [ ] REQ-4: Roadmap Phase 0 "Architecture rules" and "Docs" checkboxes
  (ROADMAP.md lines 130 and 140) are ticked.
- [ ] REQ-5: `docs/README.md` index no longer lists `specs/architecture.md`
  as the planned home for issue #5; it points at `docs/ARCHITECTURE.md`.
- NFRs: No behavior/code change; no trackers, external fonts/CDNs, secrets, or
  new dependencies. Docs must distinguish the current `src/` layout
  (`main.ts`, `style.css` only) from the planned layout, because the folder
  structure (#4), save-data contract (#6), and render-loop/entity-lifecycle
  (#7) issues are still open.

Out of scope: Creating the planned `src/` folders/constants/types (#4),
defining the save-data contract/migrations (#6), render-loop/entity contracts
(#7), feature code, and a `docs/specs/architecture.md` duplicate (the
architecture rules live in `docs/ARCHITECTURE.md` per issue #5 and
ROADMAP line 140; domain behaviour specs remain per-feature).

## Context

- Baseline commit (`P1_BASE` for Phase 1): `62293b4`
- Branch / PR / issue: `docs/architecture-rules-changelog` / #5
  (https://github.com/toanle88/Aquarium/issues/5)

## Plan

### Phase 1: Architecture doc, changelog & roadmap ticks — docs only

- [ ] `P1-T1` Persist this feature plan — deliverable:
  `docs/features/architecture-rules-changelog.md`; verify: `git diff --check`
  + frontmatter/links present; commit:
  `docs(features): persist architecture rules plan [P1-T1]`
- [ ] `P1-T2` Write architecture rules — deliverable: `docs/ARCHITECTURE.md`
  (current vs. planned folder map, dependency/import matrix, "where does a
  new file belong" decision table with examples, event flow via `state/`,
  save-schema summary linked to ROADMAP §4, hard invariants pointer);
  verify: every required rule phrase present via `grep`, internal links
  resolve, `pnpm format` on the file; commit:
  `docs(architecture): document folder map and dependency rules [P1-T2]`
- [ ] `P1-T3` Seed changelog, index & roadmap ticks — deliverable:
  `CHANGELOG.md` (Keep a Changelog, `Unreleased` seeded), `docs/README.md`
  index row updated, ROADMAP Phase 0 architecture/docs checkboxes ticked;
  verify: Keep a Changelog headings present, `git diff --check`,
  `pnpm format`; commit:
  `docs(changelog): seed CHANGELOG and tick Phase 0 docs boxes [P1-T3]`
- [ ] `P1-T4` Record phase quality gates & completion — deliverable: this
  file's Quality gates + Completion sections, `status: done`; verify: all
  five gates run with evidence; commit:
  `docs(features): complete architecture rules plan after all 5 gates pass [P1-T4]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-25 | Single-phase plan (no Phase 2) | Issue #5 is one cohesive docs deliverable; #4/#6/#7 are separate open issues | P1 only; no CONTINUE checkpoint needed |
| 2026-12-25 | Architecture rules live in `docs/ARCHITECTURE.md`, not `docs/specs/architecture.md` | Issue #5 body and ROADMAP line 140 name `docs/ARCHITECTURE.md`; the `docs/README.md` "planned spec" row is updated in P1-T3 instead of duplicating behaviour in two files | REQ-1, REQ-5 |
| 2026-12-25 | Folder map/save summary describe the *planned* layout, flagged as such | #4 (folders/constants) and #6 (save contract) are still open; only `src/main.ts` + `src/style.css` exist today | REQ-2 / Gate 1, 5 |

## Spec updates

- [ ] N/A as a separate `docs/specs/<domain>.md`: `docs/ARCHITECTURE.md` is
  itself the living doc for these rules (frontmatter with `last_verified`,
  `verified_at_commit`, `source_files`); `docs/README.md` index updated in
  P1-T3. No game behaviour implemented, so no domain spec changes.

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .opencode/skills/build-feature/SKILL.md Step 4. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 2. Test Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 3. Standard Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 4. Security Review | PASS / FAIL / NEEDS MANUAL CHECK | |
| 5. Code Review | PASS / FAIL / NEEDS MANUAL CHECK | |

## Completion

- Status: in progress
- Key commits: (filled in as tasks land)
- Domain spec(s): `docs/ARCHITECTURE.md` (see Spec updates)
- Follow-ups: #4 folder structure/constants, #6 save-data contract, #7
  render-loop/entity lifecycle remain open and will refine this doc
