---
status: done
feature: build-feature-plan-persistence
roadmap_ref: Tooling/source-of-truth (AGENTS.md, docs/README.md); no ROADMAP phase
last_verified: 2026-12-25
verified_at_commit: a33fec8
source_files:
  - .opencode/skills/build-feature/SKILL.md
  - docs/features/
---

# Feature: Persist feature plans in the build-feature skill

## Goal

The repo-local `build-feature` skill persists each feature's plan in
`docs/features/<slug>.md` (from a shared template) so any agent can
resume, follow, and update the plan — and the domain specs — during
implementation, instead of the plan living only in chat.

## Acceptance criteria

- [x] REQ-1: `docs/features/TEMPLATE.md` exists with metadata placeholders, acceptance criteria, baseline, phased task checklist, decisions log, spec-update checklist, gate table, and completion sections.
- [x] REQ-2: `docs/features/README.md` documents the lifecycle (create → resume → execute → gate → close) and the delivery-record vs. domain-spec split.
- [x] REQ-3: `.opencode/skills/build-feature/SKILL.md` requires: resume check (Step 1), persist-before-code (Step 2), tick-in-same-commit + change log + same-PR spec updates (Step 3), plan/spec consistency in gates (Step 4), and close-out linking domain specs (Step 6).
- [x] REQ-4: This feature is executed through its own persisted plan (this file), updated per task.
- NFRs: docs-only change; no runtime behavior, dependencies, or code paths affected. Pre-scaffold repo: `pnpm` checks not runnable (no `package.json`) — docs-equivalent verification only.

Out of scope: creating plans retroactively for already-completed features; changing the five-gate definitions themselves.

## Context

- Baseline commit (`P1_BASE`): `245fb47`
- Branch / PR / issue: direct to `main` per established session workflow (no GitHub issue)

## Plan

### Phase 1: Persisted feature plans + template — dogfood the new lifecycle

- [x] `P1-T1` Add template, features index, and this active plan — deliverable: `docs/features/TEMPLATE.md`, `docs/features/README.md`, `docs/features/build-feature-plan-persistence.md`; verify: placeholders/frontmatter/links present; commit: `docs(specs): add feature plan template and index [P1-T1]` (`514391e`)
- [x] `P1-T2` Amend build-feature skill Steps 1–4 & 6 + Gotchas for persisted plans; tick P1-T1 here — deliverable: `.opencode/skills/build-feature/SKILL.md`, this file; verify: required strings per step present, no stale ephemeral-plan wording; commit: `docs(skills): persist feature plans in build-feature workflow [P1-T2]`
- [x] `P1-T3` Append gate report to this file, mark done, tick remaining tasks — deliverable: this file; verify: five gates PASS with evidence; commit: `docs(specs): complete build-feature plan persistence [P1-T3]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-25 | Template canonical location is `docs/features/TEMPLATE.md` (not inside the skill folder) | Discoverable to humans in the specs tree and stable for agents to copy | REQ-1, REQ-2 |
| 2026-12-25 | Moved `docs/specs/features/` → `docs/features/` | Feature plans are delivery records, not domain specs; top-level category alongside `specs/`/`standards/`/`concepts/` is cleaner and shallower | Paths/links updated in skill, index, template, and this file |

## Spec updates

- [x] N/A for domain behavior specs (docs/tooling only); this feature file and `docs/features/README.md` are the updated specs. `AGENTS.md` source-of-truth rules already cover same-PR spec updates.

## Quality gates

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-1–REQ-4 ticked with file evidence: `TEMPLATE.md` (frontmatter first line `---`, placeholders, decisions/gates sections), `features/README.md` lifecycle, skill Steps 1–4/6 amendments verified by grep, this plan updated per task. Required gate skills (`quality-gates`, `requirement-check`, `safe-check`) loaded for this run. |
| 2. Test Quality Check | PASS | Docs-only phase; no `package.json`/test suite exists pre-scaffold, so no suite was claimed. Docs-equivalent checks run: frontmatter/placeholder grep, relative-link resolution both directions (features→skill, skill→template), REQ tick count, CR count 0. |
| 3. Standard Quality Check | PASS | `git diff --check 245fb47..HEAD` clean; LF endings; metadata convention followed (frontmatter first). `pnpm lint/typecheck/test/build` not runnable pre-scaffold (no `package.json`) — recorded as future commands, not faked. |
| 4. Security Review | PASS | Diff is 4 Markdown files only; credential-assignment scan of the diff: no matches. No dependencies, secrets, network, or persistence changes. |
| 5. Code Review | PASS | Full diff reviewed; two defects caught and fixed pre-commit (template frontmatter ordering, skill relative-link depth). No behavior duplicated between feature files and domain specs by design. |

## Completion

- Status: done
- Key commits: `514391e` [P1-T1], `a33fec8` [P1-T2], P1-T3 = this commit
- Domain spec(s): `docs/features/README.md` (this feature's spec surface)
- Follow-ups: none known; first real feature should exercise resume-from-plan in a fresh session
