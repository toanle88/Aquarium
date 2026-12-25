---
status: done
feature: ci-branch-protection-vitest
roadmap_ref: "Phase 0, https://github.com/toanle88/Aquarium/issues/8"
last_verified: 2026-12-25
verified_at_commit: d4e52f4
source_files:
  - .github/workflows/ci.yml
  - package.json
  - pnpm-lock.yaml
  - vitest.config.ts
---

# Feature: CI, branch protection, Vitest for pure logic

## Goal

Automate quality gates on pull requests via a GitHub Actions workflow
running `lint`, `typecheck`, `test`, and `build` as distinct checks, add
Vitest configured for pure logic only (never Three.js rendering), update
toolchain docs and `ROADMAP.md` Phase 0 checkboxes, and document the
manual `main` branch protection step for the PR.

## Acceptance criteria

- [x] REQ-1: GitHub Actions workflow `.github/workflows/ci.yml` runs on `pull_request` (targeting `main`) and `push` to `main` with four separate checks: `lint`, `typecheck`, `test`, and `build`. Each check uses `pnpm install --frozen-lockfile`, Node pinned from `.nvmrc`, pnpm from `package.json` `packageManager`, least-privilege `permissions: contents: read`, and `concurrency` cancellation.
- [x] REQ-2: Vitest is installed as a `devDependency` with `vitest.config.ts` merging `vite.config.ts` (inheriting the `@/` alias), `environment: 'node'` (pure logic only, no DOM/Three.js rendering), and `passWithNoTests: true` until pure logic modules land. `package.json` `"test"` script runs `vitest run` (non-watching, CI-safe).
- [x] REQ-3: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format`, and `pnpm build` all pass locally.
- [x] REQ-4: Vitest execution is verified with a temporary failing test probe (non-zero exit code) that is deleted before committing, leaving no dummy or Three.js rendering tests.
- [x] REQ-5: Manual `main` branch protection step (Settings -> Branches / Rulesets -> require PR, no direct pushes, require `lint`/`typecheck`/`test`/`build` status checks) is documented in this plan and noted in the PR description.
- [x] REQ-6: `docs/standards/toolchain.md` updated to reflect CI and Vitest, and `ROADMAP.md` Phase 0 CI and Testing checkboxes ticked.
- NFRs: Least-privilege workflow permissions, no runtime dependencies added, no trackers/analytics/external runtime URLs, cross-platform scripts (Windows/macOS/Linux), `pnpm-lock.yaml` only (no `package-lock.json`).

Out of scope: Unit tests for Three.js rendering (`src/main.ts`); dummy/placeholder test files; pure-logic source modules (save/collision/economy/steering — added in their own issues); automated modification of GitHub repository branch protection settings (manual admin step per issue #8).

## Context

- Baseline commit (`P1_BASE` for Phase 1): `6ef8d87`
- Branch / PR / issue: `issue8_ci_vitest` / https://github.com/toanle88/Aquarium/pull/13 / https://github.com/toanle88/Aquarium/issues/8
- Branch protection check (read-only, rechecked 2026-12-25): `main` still returns HTTP 404 (`Branch not protected`); manual setup required in GitHub Settings after PR #13 merges.

## Plan

### Phase 1: CI, branch protection docs, and Vitest

- [x] `P1-T1` Persist this feature plan — deliverable: `docs/features/ci-branch-protection-vitest.md`; verify: `git diff --check` + frontmatter/links present; commit: `docs(features): persist CI and Vitest plan [P1-T1]` (`5716615`)
- [x] `P1-T2` Install Vitest, add `vitest.config.ts`, and replace `test` placeholder script — deliverable: `package.json`, `pnpm-lock.yaml`, `vitest.config.ts`; verify: `pnpm install --frozen-lockfile`, `pnpm test`, temporary failing test probe fails `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm format`, `pnpm build`; commit: `chore(test): add Vitest for pure logic [P1-T2]` (`aaeec87`)
- [x] `P1-T3` Add GitHub Actions CI workflow with `lint`, `typecheck`, `test`, and `build` jobs — deliverable: `.github/workflows/ci.yml`; verify: YAML syntax check (via Python/Node parser or actionlint if available), `pnpm format`, `git diff --check`; commit: `ci(github): add PR workflow for lint, typecheck, test, and build [P1-T3]` (`b507dc6`)
- [x] `P1-T4` Update `docs/standards/toolchain.md` and tick `ROADMAP.md` Phase 0 CI/testing checkboxes — deliverable: `docs/standards/toolchain.md`, `ROADMAP.md`; verify: `git diff --check`, links valid, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format`, `pnpm build`; commit: `docs(standards): document CI workflow and Vitest setup [P1-T4]` (`5ad3dd5`)

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-25 | Single-phase plan (no Phase 2) | Issue #8 is one cohesive Phase 0 tooling deliverable | P1 only |
| 2026-12-25 | Four parallel jobs (`lint`, `typecheck`, `test`, `build`) instead of one job with four steps | Issue #8 requires "all four CI checks; a failing check is visible on the PR" — separate jobs give independent PR check statuses and avoid masking later failures | P1-T3, REQ-1 |
| 2026-12-25 | `environment: 'node'` and `passWithNoTests: true` with no dummy test file | `src/main.ts` is pure WebGL/Three.js initialization (must not be unit-tested). `node` enforces pure-logic isolation; `passWithNoTests: true` keeps CI green without vacuous tests until pure-logic modules land | P1-T2, REQ-2, REQ-4 |
| 2026-12-25 | Separate `vitest.config.ts` using `mergeConfig` with `vite.config.ts` | Shares the `@/` path alias while keeping `vite.config.ts` focused on bundling and avoiding coupling `vite` build config to `vitest/config` types | P1-T2, REQ-2 |
| 2026-12-25 | Verified live GitHub CI on PR #13 at `d4e52f4` via `gh run view` / `gh pr checks` and recorded run `51778485670` here | Gate 1 originally deferred live PR checks ("verified after opening PR"); closing that loop needs concrete run/check evidence, not local results alone | REQ-1, REQ-5, Gate 1 |

## Spec updates

- [x] `docs/standards/toolchain.md` updated for CI workflow, `vitest.config.ts`, and `pnpm test`
- [x] N/A for `docs/specs/*.md`: no game/business behavior changed (tooling/CI only)

## Quality gates

<!-- Append one report per cycle; latest cycle last. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | `requirement-check` loaded. REQ-1–REQ-6 verified in `6ef8d87..5ad3dd5`: `.github/workflows/ci.yml` defines four separate jobs (`lint`, `typecheck`, `test`, `build`) on PR/`push` to `main`, `vitest@5.1.2` + `vitest.config.ts` (`environment: 'node'`, `passWithNoTests: true`, merges `vite.config.ts`), `pnpm test` runs `vitest run`, all local checks exit 0, failing probe exited 1 and was removed, manual branch protection step documented, `docs/standards/toolchain.md` and `ROADMAP.md` updated. Live PR checks verified on PR #13 (see "Live GitHub CI verification" below). |
| 2. Test Quality Check | PASS | Deliberate failing probe `src/__probe.test.ts` exited 1 (`AssertionError: expected 1 to be 2`, 192ms) confirming Vitest catches failures, then removed. `pnpm test` exits 0 cleanly with no dummy or Three.js rendering tests. |
| 3. Standard Quality Check | PASS | `git diff --check 6ef8d87..HEAD` (exit 0), `pnpm lint` (exit 0, 0 warnings), `pnpm typecheck` (exit 0), `pnpm format` (exit 0), `pnpm build` (exit 0, 139ms). Atomic commits `5716615`..`5ad3dd5` with plan ticked per commit and `docs/standards/toolchain.md` metadata bumped. |
| 4. Security Review | PASS | `pnpm audit --audit-level=moderate` reported `No known vulnerabilities found` (exit 0). CI workflow uses least-privilege `permissions: contents: read`, no `pull_request_target`, no secrets/tokens, no untrusted expression interpolation in `run:`, `pnpm install --frozen-lockfile`. Only `devDependency` added (`vitest@5.1.2`); no external runtime URLs, CDNs, or trackers. |
| 5. Code Review | PASS | `safe-check` regression risk: Safe. Zero changes to `src/` runtime code. `vitest.config.ts` cleanly merges `vite.config.ts`. Non-blocking Info: pre-existing Vite >500 kB chunk warning for `three` (534.59 kB raw / 132.12 kB gzip); optional future SHA-pinning of GitHub Actions tags. |

### Live GitHub CI verification (2026-12-25)

Checked with `gh run view 51778485670`, `gh pr checks 13`, and
`gh api repos/toanle88/Aquarium/branches/main/protection` (read-only):

- PR: https://github.com/toanle88/Aquarium/pull/13 (open, `main` ← `issue8_ci_vitest`, head `d4e52f4`)
- Run: https://github.com/toanle88/Aquarium/actions/runs/51778485670 (`pull_request` event, started 2026-12-25T11:33:14Z, conclusion `success`)
- Jobs, all `success`: `lint` (13s, job 160072121547), `typecheck` (13s, job 160072121107), `test` (19s, job 160072121362), `build` (13s, job 160072121535)
- `gh pr checks 13` reports all four checks `pass` on `d4e52f4`.
- Branch protection rechecked 2026-12-25: `main` still returns HTTP 404 (`Branch not protected`) — the manual Settings step in Follow-ups remains pending until after PR #13 merges; it cannot be required in rules before those check names exist on a PR, and they now do.

## Completion

- Status: done
- Key commits: `5716615` [P1-T1], `aaeec87` [P1-T2], `b507dc6` [P1-T3], `5ad3dd5` [P1-T4], `d4e52f4` [P1-T5 completion], follow-up = this commit (live GitHub CI verification for PR #13)
- Domain spec(s): N/A (tooling standard: [`docs/standards/toolchain.md`](../standards/toolchain.md))
- Follow-ups: Manual GitHub Settings step — protect `main` (require pull request before merging, block direct pushes, require status checks `lint`, `typecheck`, `test`, `build`). Rechecked 2026-12-25: still HTTP 404 `Branch not protected`; do after PR #13 merges.
