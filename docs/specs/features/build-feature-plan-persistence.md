---
status: in-progress
feature: build-feature-plan-persistence
roadmap_ref: Tooling/source-of-truth (AGENTS.md, docs/README.md); no ROADMAP phase
last_verified: 2026-12-25
verified_at_commit: 245fb47
source_files:
  - .opencode/skills/build-feature/SKILL.md
  - docs/specs/features/
---

# Feature: Persist feature plans in the build-feature skill

## Goal

The repo-local `build-feature` skill persists each feature's plan in
`docs/specs/features/<slug>.md` (from a shared template) so any agent can
resume, follow, and update the plan — and the domain specs — during
implementation, instead of the plan living only in chat.

## Acceptance criteria

- [x] REQ-1: `docs/specs/features/TEMPLATE.md` exists with metadata placeholders, acceptance criteria, baseline, phased task checklist, decisions log, spec-update checklist, gate table, and completion sections.
- [x] REQ-2: `docs/specs/features/README.md` documents the lifecycle (create → resume → execute → gate → close) and the delivery-record vs. domain-spec split.
- [x] REQ-3: `.opencode/skills/build-feature/SKILL.md` requires: resume check (Step 1), persist-before-code (Step 2), tick-in-same-commit + change log + same-PR spec updates (Step 3), plan/spec consistency in gates (Step 4), and close-out linking domain specs (Step 6).
- [x] REQ-4: This feature is executed through its own persisted plan (this file), updated per task.
- NFRs: docs-only change; no runtime behavior, dependencies, or code paths affected. Pre-scaffold repo: `pnpm` checks not runnable (no `package.json`) — docs-equivalent verification only.

Out of scope: creating plans retroactively for already-completed features; changing the five-gate definitions themselves.

## Context

- Baseline commit (`P1_BASE`): `245fb47`
- Branch / PR / issue: direct to `main` per established session workflow (no GitHub issue)

## Plan

### Phase 1: Persisted feature plans + template — dogfood the new lifecycle

- [x] `P1-T1` Add template, features index, and this active plan — deliverable: `docs/specs/features/TEMPLATE.md`, `docs/specs/features/README.md`, `docs/specs/features/build-feature-plan-persistence.md`; verify: placeholders/frontmatter/links present; commit: `docs(specs): add feature plan template and index [P1-T1]` (`514391e`)
- [x] `P1-T2` Amend build-feature skill Steps 1–4 & 6 + Gotchas for persisted plans; tick P1-T1 here — deliverable: `.opencode/skills/build-feature/SKILL.md`, this file; verify: required strings per step present, no stale ephemeral-plan wording; commit: `docs(skills): persist feature plans in build-feature workflow [P1-T2]`
- [ ] `P1-T3` Append gate report to this file, mark done, tick remaining tasks — deliverable: this file; verify: five gates PASS with evidence; commit: `docs(specs): complete build-feature plan persistence [P1-T3]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-25 | Template canonical location is `docs/specs/features/TEMPLATE.md` (not inside the skill folder) | Discoverable to humans in the specs tree and stable for agents to copy | REQ-1, REQ-2 |

## Spec updates

- [x] N/A for domain behavior specs (docs/tooling only); this feature file and `docs/specs/features/README.md` are the updated specs. `AGENTS.md` source-of-truth rules already cover same-PR spec updates.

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
- Domain spec(s): `docs/specs/features/README.md` (this feature's spec surface)
- Follow-ups: none known
