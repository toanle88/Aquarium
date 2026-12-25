---
name: quality-gates
description: Run five mandatory quality gates (requirement check, test quality check, standard quality check, security review, and code review) against a diff, branch, commit range, or pull request, producing an evidence-backed pass/fail report with optional rework loops. Use whenever the user asks to run quality gates, review code or a diff, audit security or tests, verify standards or requirements before merging, or when invoked at phase end by build-feature or fix-bug.
compatibility: opencode
metadata:
  workflow: five-quality-gates
  gates: "5"
---

# quality-gates

Audit code changes through five sequential quality gates with concrete command and diff evidence, a standardized pass/fail verdict table, and an optional bounded rework loop.

## When to Use

- The user asks to run quality gates, a pre-merge check, or a full review on a branch, commit range, pull request, or working tree diff.
- The user wants a structured requirement, test quality, standards, security, and code review.
- Another workflow (`build-feature` or `fix-bug`) invokes the gates at the end of a phase or fix.

## Operating Modes

- **Audit-only mode (default when invoked standalone):** Inspect and run checks without editing repository files or creating commits. Report findings and wait before fixing anything.
- **Rework mode:** Used when invoked by `build-feature` or `fix-bug`, or when the user explicitly asks to fix failed gates. Creates atomic rework commits and re-runs all five gates after fixes.

## Core Workflow

### Step 1: Identify Scope and Repository Context

1. Determine the exact audit target:

   - **Commit range / baseline:** `<BASE>..HEAD` (for example, `P<n>_BASE..HEAD` from `build-feature` or `FIX_BASE..HEAD` from `fix-bug`).
   - **Branch comparison:** `git diff <default-branch>...HEAD` (detect the default branch via repo refs).
   - **Staged or working tree changes:** `git diff --cached` and `git diff` (plus relevant untracked files if part of the task).
   - **Specific files or paths:** Scope reviews to the requested files while running impacted checks.

2. Gather the requirement reference (if any): assigned `REQ-N` acceptance criteria, `BUG-N` reproduction and root cause, PR/ticket description, or user prompt instructions.
3. Inspect the repository before running gates: read `AGENTS.md` (if present), package manifests, formatter/linter/typecheck configs, test setup, security/audit scripts, and `git status`.
4. Identify the exact repo commands for tests, coverage, format check, lint, typecheck, build, and dependency/security auditing (when configured).
5. Do not stash, revert, or modify unrelated uncommitted files. Flag unrelated dirty files explicitly.

### Step 2: Capture the Exact Diff

1. Inspect `git diff --stat` and the full diff for the chosen scope (plus commit messages via `git log --oneline <BASE>..HEAD` when auditing a commit range).
2. Group changed files by surface area: production code, tests, configs/CI, schemas/migrations, dependencies, and docs. This guides where to focus security, test, and code review depth.
3. Note any generated files, lockfiles, or excluded untracked artifacts.

### Step 3: Run All Five Quality Gates in Order

Never skip a gate, even for a small or one-line diff. If read-only subagents are available in your OpenCode setup, you may delegate Gate 4 (Security Review) and Gate 5 (Code Review) for objectivity, then verify every finding against the actual diff before reporting.

#### Gate 1: Requirement Check

- Compare the diff against every supplied `REQ-N` acceptance criterion, `BUG-N` reproduction/root-cause requirement, or stated task intent.
- Verify happy paths, error states, edge cases, and boundary behavior match the spec.
- Flag missing behavior, partial implementations, or unrequested scope creep.
- If no requirements, bug description, or task intent were provided (and cannot be verified from a linked spec or PR text), mark `NEEDS MANUAL CHECK` and ask the user for the requirement source instead of guessing.

#### Gate 2: Test Quality Check

- Run the relevant unit and integration test suites (plus coverage if configured).
- Evaluate test quality beyond green exit status:
  - Meaningful assertions that verify real behavior (not empty or trivial assertions).
  - Coverage of happy paths, failure paths, empty/invalid inputs, and boundary cases.
  - Regression proof for bug fixes (confirmed failing before the fix and passing after, when applicable).
  - Determinism (no flaky sleeps, uncontrolled clock/network calls, or shared mutable state leaks).
  - No newly skipped/disabled tests (`.skip`, `xit`, commented-out tests) or over-mocking that hides the logic under test.
- Fail on failing tests, missing coverage of critical changed paths, skipped/flaky new tests, or hollow assertions.

#### Gate 3: Standard Quality Check

- Run configured formatter check, linter, typechecker, and build/static-analysis commands.
- Check adherence to repository conventions (including `AGENTS.md` if present): naming, folder layout, typing strictness, API contracts, error handling, structured logging, and comments/docs.
- Check for leftover debug statements, dead code, unused imports, or unnecessary formatting churn.
- Fail on lint, format, type, build, or convention violations. Do not treat suppressed rules (`eslint-disable`, `@ts-ignore`, broad `# noqa`) added to silence errors as a valid pass unless justified by a documented repository exception.

#### Gate 4: Security Review

- Audit the diff (and dependency manifest/lockfile changes, running configured dependency audit commands when available) for:
  - Injection risks (SQL, command, template, NoSQL, XSS).
  - Broken authentication, authorization, or missing access checks.
  - Missing or weak input validation, encoding, or sanitization.
  - Path traversal, SSRF, CSRF, open redirects, or unsafe deserialization.
  - Insecure cryptography, weak randomness, or unsafe defaults.
  - Hardcoded secrets, tokens, API keys, or credentials.
  - Sensitive data leaking in logs, errors, metrics, or API responses.
  - Security-relevant race conditions (such as TOCTOU) and risky or unpinned new dependencies.
- Fail on any `Critical`, `High`, or unresolved `Medium` finding.

#### Gate 5: Code Review

- Review the diff for:
  - Correctness, subtle logic bugs, and unhandled edge cases.
  - Readability, cohesion, modularity, and minimal surface area.
  - Duplication or premature abstraction.
  - Proper error handling, propagation, and resource cleanup (streams, timers, DB connections, listeners).
  - Concurrency/race hazards and performance regressions (N+1 queries, unbounded loops/allocations, blocking I/O).
  - Backward compatibility and clean, atomic commit history (when auditing a commit range).
- Fail on blocking correctness, maintainability, resource-leak, or performance issues. Record unrelated sibling defects or minor cleanup ideas as non-blocking follow-ups.

### Severity and Verdict Rules

- **Critical / Blocker:** Breaks security, data integrity, build, or core requirements. Gate result: `FAIL`.
- **High:** Serious bug, vulnerability, broken contract, or missing required behavior/tests. Gate result: `FAIL`.
- **Medium:** Meaningful standard, test, maintainability, or security risk. Gate result: `FAIL` unless explicitly accepted and deferred by the user.
- **Low / Info:** Non-blocking polish, style nit, or out-of-scope observation. Does not fail the gate unless it violates an explicit rule or spec.

Allowed gate statuses:

- `PASS`: Verified with concrete command output or diff evidence.
- `FAIL`: One or more blocking findings exist.
- `NEEDS MANUAL CHECK`: Required tool, runtime environment, external service, or requirement source is unavailable. Never mark `PASS` by assumption.

Overall verdict rule:

- `PASS` only when all five gates are `PASS`.
- `FAIL` if any gate is `FAIL`.
- `NEEDS MANUAL CHECK` if no gate is `FAIL` and at least one gate is `NEEDS MANUAL CHECK`.

### Step 4: Publish the Gate Report

Output this standardized report:

```markdown
### Quality Gate Report

**Scope:** `<range, branch, or paths>`
**Mode:** Audit-only / Rework (Cycle <N>/3)
**Commands Run:** `<command>` (exit `<code>`), ...

| Gate | Status | Evidence / Findings | Action |
| --- | --- | --- | --- |
| 1. Requirement Check | PASS / FAIL / NEEDS MANUAL CHECK | <REQ/BUG diff gaps mapping, notes, or> | <None fix needed or> |
| 2. Test Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | <command, pass/fail counts, assertion notes> | <None fix needed or> |
| 3. Standard Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | <lint/format/typecheck/build output, style notes> | <None fix needed or> |
| 4. Security Review | PASS / FAIL / NEEDS MANUAL CHECK | <findings by severity or "No issues found"> | <None fix needed or> |
| 5. Code Review | PASS / FAIL / NEEDS MANUAL CHECK | <file:line notes or "No blocking issues"> | <None fix needed or> |

**Overall Verdict:** PASS / FAIL / NEEDS MANUAL CHECK
```

Beneath the table, list:

- **Blocking Findings:** One entry per failure with gate, severity, `file:line`, root cause, and concrete fix plan (or `None`).
- **Deferred / Non-Blocking Notes:** Low/Info notes and out-of-scope sibling defects worth tracking (or `None`).

If in **Audit-only mode**, stop after presenting the report and offer to fix any failing items.

### Step 5: Rework Loop (Rework Mode Only)

If any gate reports `FAIL`:

1. Keep progression blocked. Do not advance phases or declare work finished.
2. Create numbered rework tasks using the caller's prefix (`P<n>-R1`, `F1-R1`) or default (`R1`, `R2`, ...).
3. Implement each rework task minimally, run targeted checks, and stage only task files (`git add <file1> <file2> ...`; never blind `git add -A` or `git add .`).
4. Commit each fix atomically using Conventional Commits: `fix(<scope>): <rework summary> [<ID>]`. Do not use `--no-verify` unless the user explicitly asks.
5. Re-run **all five gates** on the full updated diff (`<BASE>..HEAD`), not only the failed gate, because fixes frequently introduce regressions elsewhere.
6. Repeat until all five gates report `PASS`.

**Escalation limit:** If any gate still fails after 3 full rework cycles, or depends on a conflicting requirement or external blocker, stop looping and present the unresolved issue, root cause, and options for the user to decide.

## Integrating with build-feature and fix-bug

Callers can delegate their gate step directly to this skill instead of duplicating gate rules:

- **`build-feature`:** Pass `P<n>_BASE..HEAD`, the phase's `REQ-N` list, rework mode enabled, and rework prefix `P<n>-R`. Return to the `CONTINUE` pause only when Overall Verdict is `PASS`.
- **`fix-bug`:** Pass `FIX_BASE..HEAD`, the `BUG-N` reproduction and root-cause summary, rework mode enabled, and rework prefix `F1-R`. Return to the final fix summary only when Overall Verdict is `PASS`.

## Gotchas

- **Rubber-stamping gates:** Never write "looks good" without citing real command output and diff lines.
- **Treating suppressed checks as passing:** Disabling lint rules, skipping tests, or adding broad exception catches does not resolve a gate failure.
- **Inventing execution results:** Never claim a command, test, audit, or commit ran and passed when it did not. Use `NEEDS MANUAL CHECK` with the exact missing command or reason.
- **Re-running only the failed gate after rework:** Always re-run all five gates against the full diff to catch regressions introduced by fixes.
- **Editing files in Audit-only mode:** When invoked standalone as a review, report findings first without modifying the repo or committing until asked.
- **Fabricating requirements:** In standalone mode with no spec, ticket, or prompt context, mark Gate 1 `NEEDS MANUAL CHECK` rather than inventing acceptance criteria.