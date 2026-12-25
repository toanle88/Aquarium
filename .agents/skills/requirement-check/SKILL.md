---
name: requirement-check
description: Verify that a diff, branch, PR, or implementation satisfies all stated requirements, acceptance criteria (REQ-N / BUG-N), ROADMAP.md items, and living specs in docs/specs/. Use when asked to check requirements, verify acceptance criteria, or audit feature completeness before merging.
---

# requirement-check

Verify that code changes completely and accurately satisfy their stated requirements, acceptance criteria, and living specifications.

## When to Use

- The user asks to check requirements, verify acceptance criteria, or confirm a feature/fix is complete.
- Before running a full `quality-gates` audit or opening a pull request.

## Core Workflow

### 1. Gather Requirements & Specs

1. Identify the target changes (`git diff`, `git diff <base>...HEAD`, or specific files/PR).
2. Collect all relevant requirement sources:
   - User prompt / ticket / PR description
   - `ROADMAP.md` items (check if matching checkboxes should be ticked)
   - Living specs in `docs/specs/` (check `source_files`, invariants, and business rules)
   - `AGENTS.md` hard invariants (zero-stress, kid-proof UI, privacy, 60 FPS performance, `pnpm`)

### 2. Verify Each Requirement

For every requirement or acceptance criterion:
- **Implemented:** Cite the exact file path and symbol/behavior that satisfies it.
- **Tested:** Cite the test file and test case(s) that verify it.
- **Spec & Docs:** Confirm `docs/specs/` and `ROADMAP.md` are updated if behavior changed.
- **Invariants:** Confirm no hard invariants in `AGENTS.md` were violated.

### 3. Report

Produce a concise pass/fail table:

| Requirement | Status | Evidence (Code / Tests) | Notes / Gaps |
| :--- | :--- | :--- | :--- |
| ... | PASS / FAIL | `path/to/file` | ... |

- If any requirement is **FAIL** or **PARTIAL**, list the exact missing behavior or test coverage needed to pass.
- Do not modify files unless the user explicitly asks to fix the gaps.
