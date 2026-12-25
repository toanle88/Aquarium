---
name: fix-bug
description: Diagnose and fix software bugs in the Little Reef (Aquarium) repo using a structured root-cause workflow with mandatory reproduction, red-then-green regression testing, minimal atomic commits, five mandatory quality gates (fix verification, test quality, standard quality, security review, and code review), rework loops on gate failure, and a persisted bug record in docs/bugs/. Use whenever the user reports a bug, error, crash, stack trace, failing test, regression, or broken behavior in this repo and asks to debug, troubleshoot, patch, or fix it.
compatibility: opencode
metadata:
  workflow: root-cause-gated-fix
  gates: "5"
  repo: toanle88/Aquarium
---

# fix-bug

Diagnose and resolve software bugs with verified reproduction, root-cause analysis, red-then-green regression testing, minimal atomic commits, five mandatory quality gates, and rework loops until every gate passes. The diagnosis and fix are persisted in `docs/bugs/<slug>.md` and kept current throughout — chat summaries link to it, they never replace it.

## Repo Context (Little Reef)

This repo-local skill supersedes any global `fix-bug` skill in this repo.

- Follow the reading order in `AGENTS.md`: user request → `ROADMAP.md` (planned) → relevant living spec in `docs/specs/` (present truth) → relevant per-technology standard in `docs/standards/` → source files/tests. `docs/concepts/` is visual inspiration only — never treat mockups as specs or runtime assets.
- **Bug records:** every bug run has a persisted record at `docs/bugs/<slug>.md` (template: [`docs/bugs/TEMPLATE.md`](../../../docs/bugs/TEMPLATE.md); lifecycle: [`docs/bugs/README.md`](../../../docs/bugs/README.md)). Search `docs/bugs/` for prior similar symptoms/root causes before diagnosing, and maintain the record as described in Steps 1–7 — it is how a later agent resumes this diagnosis.
- Package manager is **pnpm** (`pnpm-lock.yaml`; never commit `package-lock.json`). Once scaffolded, repo commands are `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. Before `package.json` exists, command/test-based gates are `NEEDS MANUAL CHECK` (use docs-equivalent checks such as `git diff --check` and reproduction-script evidence) — never invent results and never fall back to npm.
- Hard invariants from `AGENTS.md` apply to every fix: zero-stress for kids (a fix must never add fish death/sickness, punishing meters, or lost progress), no real-money purchases or "buy currency" prompts, icon-first UI with ≥48px touch targets and `aria-label`s, no trackers/analytics or runtime external fonts/CDNs, `localStorage`-only persistence, and 60 FPS tablet performance (cap `pixelRatio`, no per-frame allocations, dispose GPU resources).
- If the bug has a GitHub issue in `toanle88/Aquarium`, reference it in the bug record and close/link it from the relevant PR/commit as repo workflow requires.

## When to Use

- The user reports broken behavior, a crash, exception, stack trace, failing test, or regression.
- The user asks to debug, troubleshoot, diagnose, patch, or fix a bug.
- The user wants a safe, minimal, verified bug fix rather than a quick blind patch.

## Core Workflow

### Step 1: Intake Bug Report and Inspect Repository Context

Do not edit production code before understanding the failure and repository setup.

1. Gather bug details from the prompt (and ask concise clarifying questions only if key facts are missing):

   - Expected vs. actual behavior
   - Reproduction steps, failing command, or inputs
   - Error message, stack trace, or logs
   - Affected environment, branch, or recent change that may have introduced the regression

2. Inspect the repository before debugging, following `AGENTS.md`: read `ROADMAP.md`, the relevant spec in `docs/specs/`, the relevant technology standard in `docs/standards/`, relevant source and test files, package/tooling configs, `git status`, and `git log -n 10 --oneline`. **Resume/prior-bug check first:** look in `docs/bugs/` for an open record for this bug (resume it and reconcile tasks against `git log <FIX_BASE>..HEAD`) and for closed records with similar symptoms/root causes — reuse those lessons instead of re-diagnosing from scratch.
3. **Persist the bug record at intake:** copy `docs/bugs/TEMPLATE.md` to `docs/bugs/<slug>.md` (kebab-case slug), fill in metadata (`status: investigating`, issue ref, `source_files`), symptom/expected/actual, and prior-bug findings. The file is the diagnosis record of record; chat summaries link to it.
4. Identify exact repo commands for tests, lint, formatting, typechecking, and build (`pnpm lint` / `pnpm typecheck` / `pnpm test` / `pnpm build` once scaffolded; `NEEDS MANUAL CHECK` before then).
5. If the working tree has unrelated uncommitted changes, flag them to the user and keep them out of fix commits.

### Step 2: Reproduce and Record Baseline

Before writing any fix, record the baseline commit with `git rev-parse HEAD` (store it as `FIX_BASE`) so quality gates can inspect the exact diff. Record the baseline, reproduction command/steps, and evidence in the bug record (`docs/bugs/<slug>.md`) — updated in the same commit that first touches it.

1. Reproduce the failure using an existing failing test, a targeted test command, or a minimal reproduction script.
2. Confirm the observed error or wrong output matches the reported symptom, and record the red evidence (failing test/output) in the bug record.
3. If the bug cannot be reproduced directly (for example, intermittent timing, external service, or production-only data), stop guessing: list your top hypotheses in the bug record, cite the evidence gathered, keep `status: investigating`/`blocked`, and either add a narrow diagnostic check or ask the user for the missing logs/inputs before proposing a fix.

### Step 3: Find the Root Cause and Present a Minimal Fix Plan

Trace the failure back to its actual root cause instead of patching only the crash site.

- Inspect the full call path, state transitions, error handling, and boundary conditions. Use `git log` or `git blame` when a recent change likely introduced a regression.
- Check whether sibling code paths share the same defect pattern. List them in the plan, but do not widen scope silently to refactor unrelated code.
- **Record the root cause in the bug file before editing production code:** exact `file:line`, why it occurs, hypotheses ruled out, and sibling paths checked. Then present a concise Fix Plan (in chat, linking the bug file) before editing production code:

  - **Bug (`BUG-1`):** Reported symptom and reproduction command/evidence
  - **Root Cause:** Exact `file:line` and why the defect occurs
  - **Tasks:** Minimal atomic steps (for example, `F1-T1` regression test, `F1-T2` minimal fix; split further into `F1-T3` only when the fix spans truly decoupled layers)
  - **Out of Scope:** Unrelated issues or cleanups intentionally left untouched

- Pause for user confirmation before editing if the fix changes a public API or expected behavior, requires a data migration, involves a security/design tradeoff, or touches multiple phases. Otherwise proceed directly to Step 4.

### Step 4: Regression Test and Atomic Fix Commits

Execute one task at a time, keeping changes strictly minimal:

1. **`F1-T1` (Regression test - red first):** Add or update a focused test that reproduces the exact bug and run it. Confirm it **fails for the expected reason** before modifying production code. This proves the test actually catches the bug. Record the red result in the bug record.
2. **`F1-T2` (Minimal fix - green):** Implement the smallest clean fix addressing the root cause. Do not bundle unrelated refactors, formatting sweeps, or drive-by improvements. Re-run the regression test and confirm it **passes**.
3. **Update the persisted bug record in the same commit as each task:** tick the `F1-T*` checkbox in `docs/bugs/<slug>.md`; log any diagnosis/approach change in its Decisions-and-changes table *before or with* the implementing commit (user-confirm expected-behavior changes first); and if the fix corrects implemented behavior, update the relevant domain spec in `docs/specs/` in the same PR/commit and bump its `last_verified`/`verified_at_commit`/`source_files` metadata.
4. **Commit atomically:** Stage only files belonging to the task — test/fix code **plus** its bug-record tick and any spec update (`git add <file1> <file2> ...`; never use blind `git add -A` or `git add .`). Use Conventional Commits format:

   - `test(<scope>): reproduce <bug summary> [F1-T1]`
   - `fix(<scope>): <root-cause fix summary> [F1-T2]`

   If repository hooks or branch rules require every commit to pass the test suite, verify the test fails before editing, then commit the regression test and minimal fix together in one atomic commit: `fix(<scope>): <root-cause fix summary> [F1-T1]`.

5. Do not skip git hooks with `--no-verify` unless the user explicitly asks. Record short commit hashes (`git rev-parse --short HEAD`) in the bug record (a commit cannot contain its own hash — fill it in with the next task's commit or the close-out update).

For rare multi-phase fixes (for example, urgent hotfix followed by a separate schema migration or cleanup), pause after Phase `<n>` passes all gates and require an explicit `CONTINUE` reply before starting Phase `<n+1>`.

Never claim a test, check, or commit succeeded unless the command actually ran and succeeded.

### Step 5: Run All Five Quality Gates

Inspect `git diff <FIX_BASE>..HEAD` and `git status`, then run all five gates in order. Never skip a gate, even for a one-line fix.

**Required gate skills:** load these skills by ID before running the gates — `quality-gates` (overall five-gate audit), `requirement-check` (Gate 1 evidence against the bug record's symptom/root cause), and `safe-check` (regression/security input to Gates 3–5). If any of them is unavailable in the current environment, record the affected gate as `NEEDS MANUAL CHECK` and do not mark it `PASS` until the check is run manually or the skill becomes available. If read-only subagents are available, you may also delegate Gate 4/5 to them, then verify and record their findings.

1. **Fix & Root-Cause Check:** Confirm the original reproduction now passes, the true root cause recorded in `docs/bugs/<slug>.md` is resolved (not masked), edge cases around the bug are handled, ticked `F1-T*` tasks correspond to commits in `<FIX_BASE>..HEAD`, and no unrequested behavior change or scope creep slipped in.
2. **Test Quality Check:** Run the regression test and relevant test suite. Confirm the regression test failed before and passes after, assertions are meaningful, failure and boundary paths are covered, and no skipped, flaky, or over-mocked tests hide real behavior. In this repo: Vitest covers pure logic only (save migration/validation, collision, economy, steering) — never unit-test Three.js rendering; for docs-only fixes, verify frontmatter, links, and diff scope instead of claiming a suite ran.
3. **Standard Quality Check:** Run configured formatter, linter, typechecker, and build commands (`pnpm lint` / `pnpm typecheck` / `pnpm test` / `pnpm build` once scaffolded). Verify naming, error handling, comments, and conventions follow repo standards (`AGENTS.md`, relevant `docs/standards/<technology>.md`, and `docs/specs/`). Also verify the bug record is current: root cause recorded pre-fix, tasks ticked in their own commits, deviations logged, behavior specs updated with bumped metadata. Fail on lint, type, build, convention, or record/spec drift violations.
4. **Security Review:** Check both the original bug and the patch for security impact: injection risks, broken authN/authZ, missing input validation, path traversal, SSRF, unsafe deserialization, hardcoded secrets, sensitive data in logs/errors, or unsafe fallback defaults. Also audit kids'-app risks: no trackers/analytics, no runtime external fonts/CDNs, no real-money purchase prompts, `localStorage`-only persistence, and no secrets in client code. Fail on any Critical, High, or unresolved Medium issue.
5. **Code Review:** Review the diff for minimalism, correctness, readability, resource cleanup, error handling, concurrency/race conditions, performance regressions (in this repo: Three.js `dispose()` of geometries/materials/listeners, no per-frame allocations, `pixelRatio` cap, UI touch-target/`aria-label` checks), and clean atomic commit history. Also check the bug record itself: no corrected behavior duplicated between the bug file and the domain spec (bug file = repair record, domain spec = present truth). Note any sibling defects found out of scope.

Report results using this table:

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Fix & Root-Cause Check | PASS / FAIL | Reproduction result, root-cause link, scope notes |
| 2. Test Quality Check | PASS / FAIL | Red-to-green proof, commands run, pass/fail counts |
| 3. Standard Quality Check | PASS / FAIL | Linter/typecheck/build output, style notes |
| 4. Security Review | PASS / FAIL | Impact and findings by severity, or "No issues found" |
| 5. Code Review | PASS / FAIL | Specific file/line notes, or "No blocking issues" |

Mark a gate `PASS` only with concrete command output or diff evidence. If a check cannot be run in the environment, explain why and mark it `NEEDS MANUAL CHECK` rather than assuming `PASS`. Append the gate table to the bug record's Quality gates section before reporting.

### Step 6: Rework Loop on Gate Failure

If ANY gate reports `FAIL`:

1. Do not declare the bug fixed.
2. List every failed item with gate name, severity, file/line, root cause, and exact fix plan.
3. Create numbered rework tasks (`F1-R1`, `F1-R2`, ...) and record them in the bug record before implementing fixes.
4. Implement each rework task, run targeted verification, stage only task files, and commit each fix separately: `fix(<scope>): <rework summary> [F1-R1]`.
5. Re-run ALL five quality gates on `git diff <FIX_BASE>..HEAD`, not just the failed gate, because fixes can introduce regressions.
6. Repeat until all five gates report `PASS`.

If any gate still fails after 3 full rework cycles, or if a failure depends on a conflicting requirement or external blocker, stop looping and present the unresolved issue, root cause, and options for the user to decide.

### Step 7: Final Fix Summary

Once all five gates report `PASS`, present a concise summary containing:

- **Root Cause:** What broke and why (`file:line`)
- **Fix Applied & Verification:** Regression test (red-then-green result) and commits with short hashes
- **Final Gate Report:** The five-gate table showing all `PASS`
- **Follow-Ups / Out of Scope:** Sibling issues, deferred non-blocking notes, or manual checks (such as deployment verification, cache clearing, or data backfill)
- **Bug record close-out:** in the completion commit, set the bug file's `status: done`, record key commit hashes and the one-line root cause, confirm domain spec(s) are updated/linked, and append the final gate report.

## Gotchas

- **Patching the symptom instead of the root cause:** Adding blind null checks, broad `try/catch`, or retries hides the defect instead of fixing why it happens.
- **Skipping the red test step:** Writing a test after the fix without confirming it fails first risks shipping a test that passes even when the bug returns.
- **Drive-by refactoring:** Mixing unrelated cleanups or formatting sweeps into a bug fix inflates the diff and makes rollback/bisect harder.
- **Blind staging (`git add -A`) or `--no-verify`:** Risks committing unrelated local edits, secrets, or bypassing failing repo checks.
- **Re-running only the failed gate after rework:** Always re-run all five gates against `<FIX_BASE>..HEAD` to catch regressions introduced by the fix.
- **Rubber-stamping or claiming unrun checks passed:** Cite real command output and diff evidence, or mark `NEEDS MANUAL CHECK`.
- **Declaring an unreproduced bug fixed:** Never claim completion without reproducing or explicitly flagging that verification remains manual.
- **Chat-only diagnosis:** A diagnosis that exists only in the conversation is lost on compaction/handoff. Persist it in `docs/bugs/<slug>.md` from intake, record the root cause there before production code, and tick tasks in the same commits.
- **Post-hoc root-cause rewrites:** Rewriting the diagnosis after the fix hides ruled-out hypotheses and luck. Log approach changes in the bug record's Decisions-and-changes table before or with the implementing commit.
- **Duplicating corrected behavior in the bug file:** The bug file is the repair record; corrected behavior belongs in `docs/specs/<domain>.md`. Link, don't copy.
- **Skipping the prior-bug search:** Re-diagnosing a known symptom pattern wastes the record system — check `docs/bugs/` for similar root causes in Step 1.