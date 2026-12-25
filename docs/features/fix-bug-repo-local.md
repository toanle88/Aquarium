---
status: in-progress
feature: fix-bug-repo-local
roadmap_ref: Tooling/source-of-truth (AGENTS.md, docs/README.md); no ROADMAP phase
last_verified: 2026-12-25
verified_at_commit: 3c23a0b
source_files:
  - .opencode/skills/fix-bug/SKILL.md
  - docs/bugs/
---

# Feature: Move and tailor fix-bug skill into this repo, with docs/bugs/

## Goal

`fix-bug` becomes a repo-local skill in `.opencode/skills/fix-bug/`, lightly
tailored to Little Reef (reading order, pnpm/pre-scaffold honesty, hard
invariants, required gate skills), with persisted bug records in
`docs/bugs/<slug>.md` mirroring the feature-plan system — then the global
copies are deleted.

## Acceptance criteria

- [x] REQ-1: `docs/bugs/TEMPLATE.md` and `docs/bugs/README.md` exist with the bug-record lifecycle (intake → reproduce → root cause → fix → gate → close).
- [x] REQ-2: `.opencode/skills/fix-bug/SKILL.md` is the global skill lightly tailored: repo context section, prior-bug search + persisted bug file (created at intake, root cause recorded before production code, ticked in same commits, gates appended, close-out with spec links), and required gate skills (`quality-gates`, `requirement-check`, `safe-check`) with `NEEDS MANUAL CHECK` when unavailable.
- [x] REQ-3: `AGENTS.md` lists both repo-local skills; `docs/README.md` indexes `docs/bugs/` (Repair tense).
- [ ] REQ-4: Local skill verified discovered after reload (Little Reef description replaces global), then global copies (Linux + Windows) deleted; required gate skills remain present.
- [x] REQ-5: This feature is executed through its own persisted plan (this file), updated per task.
- NFRs: docs/skills only; no runtime code, dependencies, or behavior changes. Pre-scaffold repo: `pnpm` checks not runnable (docs-equivalent verification only).

Out of scope: changing the five gate definitions; retroactive bug records for past (pre-code) work.

## Context

- Baseline commit (`P1_BASE`): `3c23a0b`
- Branch / PR / issue: direct to `main` per established session workflow (no GitHub issue)

## Plan

### Phase 1: Repo-local fix-bug + docs/bugs/

- [x] `P1-T1` Add bug template, bugs index, and this active plan — deliverable: `docs/bugs/TEMPLATE.md`, `docs/bugs/README.md`, this file; verify: placeholders/frontmatter/links present; commit: `docs(bugs): add bug record template and index [P1-T1]` (`796c9ae`)
- [x] `P1-T2` Add tailored local fix-bug skill; update AGENTS/docs indexes; tick P1-T1 here — deliverable: `.opencode/skills/fix-bug/SKILL.md`, `AGENTS.md`, `docs/README.md`, this file; verify: required strings, LF, relative links; commit: `docs(skills): add repo-local fix-bug skill [P1-T2]`
- [ ] `P1-T3` Reload-verify local discovery, delete globals, run gates, close this plan — deliverable: this file; verify: local skill is the resolved one, global paths gone, five gates PASS; commit: `docs(bugs): verify local fix-bug skill and complete move [P1-T3]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-25 | Execute this move as a build-feature run with its own persisted plan | Dogfoods the plan system; the subject skill is fix-bug but the work itself is a feature | All tasks |
| 2026-12-25 | Bug-file created at intake (Step 1/2), root cause filled in Step 3 before production code | Unlike features, diagnosis is unknown upfront; the record must capture hypotheses/ruled-out paths, not just the final plan | REQ-2, template |

## Spec updates

- [x] N/A for domain behavior specs (docs/tooling only); `docs/bugs/README.md` + this file are the updated specs. `AGENTS.md`/`docs/README.md` index updates land in P1-T2.

## Quality gates

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | NEEDS MANUAL CHECK | Pending phase-end run |
| 2. Test Quality Check | NEEDS MANUAL CHECK | Pending phase-end run |
| 3. Standard Quality Check | NEEDS MANUAL CHECK | Pending phase-end run |
| 4. Security Review | NEEDS MANUAL CHECK | Pending phase-end run |
| 5. Code Review | NEEDS MANUAL CHECK | Pending phase-end run |

## Completion

- Status: in progress
- Key commits: pending
- Domain spec(s): `docs/bugs/README.md` (this feature's spec surface)
- Follow-ups: none known
