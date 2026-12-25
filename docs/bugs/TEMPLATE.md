---
status: investigating
bug: <slug>
issue_ref: <GitHub issue or "none">
severity: <low|medium|high>
last_verified: YYYY-MM-DD
verified_at_commit: <short-sha>
source_files:
  - <path/to/buggy/code>
---

<!--
Copy this file to docs/bugs/<slug>.md and replace every <placeholder>.
Delete these guidance comments. One file per bug.
Lifecycle: created at intake (Step 1) -> baseline + reproduction recorded
(Step 2) -> root cause and fix plan recorded before production code
(Step 3) -> tasks ticked in the same atomic commits (Step 4) -> gate
report appended (Step 5) -> closed with "status: done" (Step 7).
This file is the repair record. Corrected behavior belongs in the relevant
docs/specs/<domain>.md file(s) — link them under "Spec updates" instead of
duplicating behavior rules here.
-->

# Bug: <Title>

## Symptom

- **Expected:**
- **Actual:**
- **Environment:** <browser/device/build, or "local dev">

## Reproduction

- Steps / command: `<command or steps>`
- Evidence (error, output, screenshot): <paste or describe>
- Red proof: regression test/script fails for the expected reason before the fix — <test name/command + result>

<!-- If not reproducible: use Status: blocked, list hypotheses tried under Root cause, and record what evidence is missing. Do not guess a fix. -->

## Context

- Baseline commit (`FIX_BASE`): `<short-sha>`
- Introduced by (if known): <commit/PR link>
- Prior similar bugs: <docs/bugs/ files checked, or "none found">

## Root cause

Exact `file:line` and why the defect occurs. Include hypotheses ruled out
and sibling code paths checked for the same defect pattern.

## Fix plan

- [ ] `F1-T1` Regression test (red first) — deliverable: `<test file>`; verify: fails for the expected reason; commit: `test(<scope>): reproduce <bug summary> [F1-T1]`
- [ ] `F1-T2` Minimal root-cause fix (green) — deliverable: `<files>`; verify: regression test passes; commit: `fix(<scope>): <root-cause fix summary> [F1-T2]`

Out of scope: <sibling issues/cleanups intentionally untouched, or "None">

## Decisions and changes

Log every mid-fix change to diagnosis, scope, or approach here **before or
with** the commit that implements it.

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| YYYY-MM-DD | <what changed> | <why> | <affected tasks/specs> |

## Spec updates

- [ ] `docs/specs/<domain>.md` updated/corrected for the fixed behavior; metadata (`last_verified`, `verified_at_commit`, `source_files`) bumped — or "N/A: <reason>"

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .opencode/skills/fix-bug/SKILL.md Step 5. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Fix & Root-Cause Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 2. Test Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 3. Standard Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 4. Security Review | PASS / FAIL / NEEDS MANUAL CHECK | |
| 5. Code Review | PASS / FAIL / NEEDS MANUAL CHECK | |

## Completion

- Status: <investigating / fixed / blocked>
- Root cause: <one-line summary with file:line>
- Key commits: <short hashes per task>
- Domain spec(s): <links to docs/specs/<domain>.md>
- Follow-ups: <sibling issues, manual verification, or "None">
