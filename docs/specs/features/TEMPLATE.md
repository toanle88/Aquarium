---
status: in-progress
feature: <slug>
roadmap_ref: <ROADMAP phase and/or GitHub issue, e.g. "Phase 2, #12">
last_verified: YYYY-MM-DD
verified_at_commit: <short-sha>
source_files:
  - <path/to/changed/code>
---

<!--
Copy this file to docs/specs/features/<slug>.md and replace every <placeholder>.
Delete these guidance comments. One file per feature.
Lifecycle: created in Step 2 before code -> ticked in the same atomic commit
as each task -> updated whenever implementation changes the plan -> closed
with "status: done" and the final gate report (Step 6).
This file is the delivery record. The behavior itself is specified, after
completion, in the relevant docs/specs/<domain>.md file(s) — link them
under "Spec updates" instead of duplicating behavior rules here.
-->

# Feature: <Title>

## Goal

What user-facing behavior this feature delivers, in 1–3 sentences.

## Acceptance criteria

- [ ] REQ-1: <testable criterion>
- [ ] REQ-2: <criterion>
- NFRs: <performance / security / accessibility / compatibility constraints, or "None">

Out of scope: <explicitly excluded items, or "None">

## Context

- Baseline commit (`P<n>_BASE` for the first phase): `<short-sha>`
- Branch / PR / issue: <links or "direct to main per user request">

## Plan

### Phase 1: <phase name> — <goal>

- [ ] `P1-T1` <task title> — deliverable: `<files>`; verify: `<command/check>`; commit: `<type>(<scope>): <summary> [P1-T1]`
- [ ] `P1-T2` <task title> — deliverable: `<files>`; verify: `<command/check>`; commit: `<type>(<scope>): <summary> [P1-T2]`

<!-- Add phases as needed. Tick a task in the same commit that completes it. -->

## Decisions and changes

Log every mid-implementation change to scope, approach, or acceptance
criteria here **before or with** the commit that implements it. Requirement
changes need user confirmation.

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| YYYY-MM-DD | <what changed> | <why> | <affected REQ/tasks/specs> |

## Spec updates

- [ ] `docs/specs/<domain>.md` updated for implemented behavior; metadata (`last_verified`, `verified_at_commit`, `source_files`) bumped — or "N/A: <reason>"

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

- Status: <in progress / done / blocked>
- Key commits: <short hashes per task>
- Domain spec(s): <links to docs/specs/<domain>.md>
- Follow-ups: <deferred items, or "None">
