---
name: build-feature
description: Build software features in the Little Reef (Aquarium) repo using a structured phased workflow with atomic per-task commits, five mandatory phase-end quality gates (requirement check, test quality check, standard quality check, security review, and code review), rework loops on gate failure, and explicit CONTINUE confirmation between phases. Use whenever the user asks to build a feature in this repo, implement a new capability, develop a feature step-by-step or in phases, or run a gated feature implementation workflow.
compatibility: opencode
metadata:
  workflow: phased-gated-commits
  gates: "5"
  repo: toanle88/Aquarium
---

# build-feature

Execute feature development in strict phases with atomic per-task commits, five mandatory quality gates after every phase, rework loops until all gates pass, and an explicit `CONTINUE` pause between phases. The plan is persisted in `docs/specs/features/<slug>.md` and kept current throughout — chat summaries link to it, they never replace it.

## Repo Context (Little Reef)

This repo-local skill supersedes any global `build-feature` skill in this repo.

- Follow the reading order in `AGENTS.md`: user request → `ROADMAP.md` (planned) → relevant living spec in `docs/specs/` (present truth) → relevant per-technology standard in `docs/standards/` → source files/tests. `docs/concepts/` is visual inspiration only — never treat mockups as specs or runtime assets.
- **Feature plans:** every feature run has a persisted plan at `docs/specs/features/<slug>.md` (template: [`docs/specs/features/TEMPLATE.md`](../../../docs/specs/features/TEMPLATE.md); lifecycle: [`docs/specs/features/README.md`](../../../docs/specs/features/README.md)). Read and maintain it as described in Steps 1–6 — it is how a later agent resumes this feature.
- Package manager is **pnpm** (`pnpm-lock.yaml`; never commit `package-lock.json`). Once scaffolded, repo commands are `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. Before `package.json` exists, command-based gates are `NEEDS MANUAL CHECK` (use docs-equivalent checks such as `git diff --check` and link/frontmatter verification) — never invent results and never fall back to npm.
- Hard invariants from `AGENTS.md` apply to every phase: zero-stress for kids (no fish death/sickness/punishing meters or lost progress), no real-money purchases or "buy currency" prompts, icon-first UI with ≥48px touch targets and `aria-label`s, no trackers/analytics or runtime external fonts/CDNs, `localStorage`-only persistence, and 60 FPS tablet performance (cap `pixelRatio`, no per-frame allocations, dispose GPU resources).
- If the feature has a GitHub parent/sub-issue in `toanle88/Aquarium`, reference it in the plan and close/link it from the relevant PR/commit as repo workflow requires.

## When to Use

- The user asks to build or implement a new software feature.
- The user wants a phased, gated, or commit-per-task development workflow.
- The user provides a feature requirement or spec and wants structured execution with reviews between phases.
- The user replies `CONTINUE` during an active phased feature build.

## Core Workflow

### Step 1: Gather Requirements and Inspect Repository Context

Do not edit files or lock phases until requirements are clear. Ambiguous requirements cause rework across later phases.

1. Ask for input requirements if none were provided yet.
2. Inspect the repository before planning, following `AGENTS.md`: read `ROADMAP.md`, the relevant spec in `docs/specs/`, the relevant technology standard in `docs/standards/`, package manifests and formatter/linter/typecheck configs (if scaffolded), test setup, relevant existing modules, and `git status`. **Resume check first:** look in `docs/specs/features/` for an `in-progress` plan matching this feature — if one exists, read it as the plan, reconcile its ticked tasks against `git log <baseline>..HEAD`, and resume it instead of replanning; flag any plan/code drift to the user.
3. Extract and confirm the core scope:
   - Goal and user-facing behavior
   - Functional requirements
   - Non-functional requirements (performance, security, compatibility, accessibility)
   - Testable acceptance criteria
   - Constraints and out-of-scope items
   - Exact repo commands for tests, lint, formatting, typechecking, and build (`pnpm lint` / `pnpm typecheck` / `pnpm test` / `pnpm build` once scaffolded; `NEEDS MANUAL CHECK` before then)
4. If the working tree has unrelated uncommitted changes, flag them to the user and do not include them in feature commits.
5. If any critical detail is missing, ambiguous, or contradictory, ask concise, targeted clarifying questions and wait for answers before moving to Step 2.

### Step 2: Define Phases and Atomic Tasks

Break the confirmed requirements into sequential, independently verifiable phases ordered by dependency (for example in this repo: foundation/world, entities/systems, state/save, UI overlay/integration, edge cases/polish). Align phase names with `ROADMAP.md` where a roadmap phase already covers the work.

- Keep each phase cohesive and small enough to review as one milestone.
- Inside each phase, define numbered atomic tasks (`P<phase>-T<task>`, such as `P1-T1`, `P1-T2`).
- For each task, specify:
  - Task ID and concise title
  - Single deliverable with target files/modules
  - Verification check (test or command)
  - Planned Conventional Commit message (`<type>(<scope>): <summary> [P<phase>-T<task>]`)
  - Docs to update with the task: the feature-plan tick, plus the relevant `docs/specs/<domain>.md` if behavior changes
- **Persist the plan before writing code:** copy `docs/specs/features/TEMPLATE.md` to `docs/specs/features/<slug>.md`, fill in metadata (status, roadmap/issue ref, `source_files`), acceptance criteria, baseline commit, phases/tasks, and spec-update checklist. Present the complete plan in chat **linking to that file** — the file is the plan of record; the chat message is only its summary.
- If you made any architectural assumptions, confirm them with the user first; otherwise proceed to Phase 1.

### Step 3: Execute Each Task and Commit Atomically

Before starting `P<n>-T1`, record the phase baseline commit using `git rev-parse HEAD` (store it as `P<n>_BASE`) so the phase-end gates can inspect the exact phase diff. The baseline is recorded in the feature plan's Context section.

Work strictly on the active phase, executing one task at a time in order:

1. Implement only the changes required for the current task. Do not bundle future tasks or unrelated refactors.
2. Add or update tests covering the task's behavior where applicable (Vitest for pure logic once scaffolded; docs-only tasks verify links/frontmatter/diff scope instead).
3. Run the targeted tests and checks for the changed code (`pnpm lint` / `pnpm typecheck` / `pnpm test` / `pnpm build` once scaffolded).
4. **Update the persisted plan in the same commit as the task:** tick the task checkbox in `docs/specs/features/<slug>.md`; log any deviation (scope/approach/criteria change) in its Decisions-and-changes table *before or with* the implementing commit (user-confirm requirement changes first); and if behavior changed, update the relevant domain spec in `docs/specs/` in the same PR/commit and bump its `last_verified`/`verified_at_commit`/`source_files` metadata.
5. Stage only the files belonging to this task — task code/tests **plus** its feature-plan tick and any spec update (`git add <file1> <file2> ...`; avoid blind `git add -A` or `git add .`).
6. Commit immediately using Conventional Commits format: `<type>(<scope>): <short description> [P<n>-T<m>]` (use `feat`, `test`, `refactor`, `chore`, or `docs` as appropriate). Do not skip git hooks; if a pre-commit hook fails, fix the issue and re-run the commit.
7. Record the short commit hash (`git rev-parse --short HEAD`) in the feature plan (a commit cannot contain its own hash — fill it in with the next task's commit or the phase completion update).

Never claim a test, check, or commit succeeded unless the command was actually executed and returned success. If a command cannot run in the environment, report why and provide the exact command for the user.

### Step 4: Run All Five Phase-End Quality Gates

After every task in Phase `<n>` is committed, inspect `git diff <P<n>_BASE>..HEAD` and `git status`, then run all five quality gates in order. Never skip a gate, even for small phases.

**Required gate skills:** load these skills by ID before running the gates — `quality-gates` (overall five-gate audit), `requirement-check` (Gate 1 evidence), and `safe-check` (regression/security input to Gates 3–5). If any of them is unavailable in the current environment, record the affected gate as `NEEDS MANUAL CHECK` and do not mark it `PASS` until the check is run manually or the skill becomes available. If read-only subagents are available, you may also delegate Gate 4/5 to them, then verify and record their findings.

1. **Requirement Check**: Verify every acceptance criterion in the feature plan (`docs/specs/features/<slug>.md`) assigned to Phase `<n>` is met, edge cases and error flows match the spec, ticked tasks correspond to commits in `<P<n>_BASE>..HEAD`, and no unrequested scope creep was introduced.
2. **Test Quality Check**: Run the relevant test suite (and coverage if configured). Verify new behavior, failure paths, and edge cases have meaningful assertions. Fail on skipped tests, flaky tests, over-mocked tests that hide real behavior, or untested critical paths. In this repo: Vitest covers pure logic only (save migration/validation, collision, economy, steering) — never unit-test Three.js rendering; for docs-only phases, verify frontmatter, links, and diff scope instead of claiming a test suite ran.
3. **Standard Quality Check**: Run formatter, linter, typechecker, and build commands configured in the repository (`pnpm lint` / `pnpm typecheck` / `pnpm test` / `pnpm build` once scaffolded). Verify naming conventions, folder layout, code style, typing strictness, API contracts, and docs/comments match repo standards (`AGENTS.md`, relevant `docs/standards/<technology>.md`, and `docs/specs/`). Also verify the persisted plan is current: tasks ticked in their own commits, deviations logged, behavior specs updated with bumped metadata. Fail on lint, type, build, convention, or plan/spec drift violations.
4. **Security Review**: Audit the phase diff for injection risks (SQL, command, template, XSS), broken authN/authZ, missing input validation/sanitization, path traversal, SSRF, unsafe deserialization, insecure defaults, hardcoded secrets/tokens, sensitive data in logs/errors, and risky dependencies. Also audit kids'-app risks: no trackers/analytics, no runtime external fonts/CDNs, no real-money purchase prompts, `localStorage`-only persistence, and no secrets in client code. Fail on any Critical, High, or unresolved Medium issue.
5. **Code Review**: Review the phase diff for correctness, readability, modularity, duplication, dead code, error handling, resource cleanup, concurrency/race conditions, and performance regressions (in this repo: Three.js `dispose()` of geometries/materials/listeners, no per-frame allocations, `pixelRatio` cap, UI touch-target/`aria-label` checks). Also check the feature plan itself: no behavior duplicated between the feature file and the domain spec (feature file = delivery record, domain spec = present truth). Fail on bugs, brittle hacks, or maintainability issues.

Report results using this table:

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS / FAIL | Concrete references, diff notes, or gaps |
| 2. Test Quality Check | PASS / FAIL | Commands run, pass/fail counts, assertion notes |
| 3. Standard Quality Check | PASS / FAIL | Linter/typecheck/build output, style notes |
| 4. Security Review | PASS / FAIL | Findings by severity or "No issues found" |
| 5. Code Review | PASS / FAIL | Specific file/line notes or "No blocking issues" |

Mark a gate `PASS` only with concrete command output or diff evidence. If a check cannot be run (for example, missing tool or external service), explain why and mark it `NEEDS MANUAL CHECK` instead of assuming `PASS`. Append the gate table to the feature plan's Quality gates section before reporting.

### Step 5: Rework Loop on Gate Failure

If ANY gate reports `FAIL` (or contains blocking issues):

1. Stop progression. Do not advance to Phase `<n+1>`.
2. List every failed item with gate name, severity, file/line, root cause, and exact fix plan.
3. Create numbered rework tasks (`P<n>-R1`, `P<n>-R2`, ...) and record them in the feature plan before implementing fixes.
4. Implement each rework task, run targeted verification, stage only task files, and commit each fix separately (`fix(<scope>): <rework summary> [P<n>-R1]`).
5. Re-run ALL five quality gates on the updated phase diff (`git diff <P<n>_BASE>..HEAD`), not just the failed gate, because fixes can introduce regressions elsewhere.
6. Repeat until all five gates report `PASS`.

If any gate still fails after 3 full rework cycles, or if a failure stems from a conflicting requirement or external blocker, stop looping and present the unresolved issue, root cause, and options for the user to decide.

### Step 6: Stop and Ask `CONTINUE` Before Next Phase

Once all five gates report `PASS` for Phase `<n>`:

- Present a Phase `<n>` Completion Summary listing:
  - Tasks and rework tasks committed (with short commit hashes)
  - Final five-gate report showing all `PASS`
  - Preview of Phase `<n+1>` (name, goal, and task count)
- Update the persisted feature plan in the completion commit: record key commit hashes, append the final gate report, and mark `status: done` only after the final phase (linking the domain spec(s) updated). If more phases remain, leave it `in-progress` with the next phase previewed.
- If more phases remain, stop immediately and ask:

  `Phase <n> passed all quality gates. Reply CONTINUE to start Phase <n+1>: <phase name> (or share changes you want first).`

- Never start Phase `<n+1>` in the same turn or without an explicit `CONTINUE` reply from the user.
- When the user replies `CONTINUE`, proceed to Step 3 for Phase `<n+1>`.
- After the final phase passes all five gates, present a final Feature Summary with all completed phases, key commits, final gate status, and any manual follow-ups.

## Gotchas

- **Batching commits:** Combining multiple tasks into one commit defeats rollback safety and task-level traceability. Commit immediately after each task.
- **Blind staging (`git add -A`):** Risks committing unrelated local edits, secrets, or build artifacts. Stage only the files belonging to the active task.
- **Re-running only the failed gate after rework:** Misses regressions introduced by the fix. Always re-run all five gates against `<P<n>_BASE>..HEAD`.
- **Rubber-stamping gates:** Writing "looks good" without concrete diff evidence or command outputs hides defects. Cite evidence for every verdict.
- **Auto-advancing phases:** Never skip the `CONTINUE` checkpoint even when the next phase looks small.
- **Bypassing hooks or inventing results:** Never use `--no-verify` unless the user asks, and never claim a check or commit passed without running it.
- **Silently changing requirements:** If rework exposes a missing or contradictory requirement, pause and ask the user instead of guessing.
- **Treating concepts as specs:** Mockups in `docs/concepts/` are inspiration, not implemented behavior or runtime assets — never import them into `src/` or `public/`.
- **Skipping the living spec:** Behavior changes without updating the relevant `docs/specs/` doc (and its metadata) in the same PR make the source of truth stale.
- **Inventing pre-scaffold results:** Until `package.json` exists, `pnpm lint/typecheck/test/build` cannot pass — report `NEEDS MANUAL CHECK` with the exact future command instead of assuming success.
- **Chat-only plans:** A plan that exists only in the conversation is lost on compaction/handoff. Persist it in `docs/specs/features/<slug>.md` before coding and tick it in the same commit as each task.
- **Post-hoc plan edits:** Rewriting the plan after implementation hides deviations. Log scope/approach changes in the plan's Decisions-and-changes table before or with the implementing commit.
- **Duplicating behavior in the feature file:** The feature file is the delivery record; implemented behavior belongs in `docs/specs/<domain>.md`. Link, don't copy.
