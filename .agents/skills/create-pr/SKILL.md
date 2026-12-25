---
name: create-pr
description: Create a Little Reef (Aquarium) GitHub pull request using the repository PR template (.github/pull_request_template.md), verifying branch hygiene, checks, spec/roadmap updates, and the five-gate report before pushing and opening the PR with gh. Use whenever the user asks to create a PR, open a pull request, submit a branch for review, or draft a PR description in this repo.
compatibility: opencode
metadata:
  workflow: pull-request
  repo: toanle88/Aquarium
---

# create-pr

Push the active feature/fix/chore branch and open a focused GitHub pull request against `main` using [`.github/pull_request_template.md`](../../../.github/pull_request_template.md) and concrete evidence from the repo's actual commits and checks.

## Repo Context (Little Reef)

- Follow [`AGENTS.md`](../../../AGENTS.md) and [`CONTRIBUTING.md`](../../../CONTRIBUTING.md): branches target `main` with Conventional Commit titles/messages.
- Package manager is **pnpm** (`pnpm-lock.yaml`; never commit `package-lock.json`).
- Never fabricate test, build, or gate results. Unconfigured or unrun checks must be noted honestly (for example, `*(not yet configured)*` or `NEEDS MANUAL CHECK`).
- GitHub writes are visible to others — only run `git push` and `gh pr create` when the user has asked to create/open the PR.

## Workflow

### Step 1: Pre-Flight Branch & Auth Checks

1. Verify the working tree is clean (`git status --short`). If there are uncommitted changes, stop and ask the user whether to commit, stash, or exclude them before opening a PR.
2. Check the current branch (`git branch --show-current`). Never open a PR from `main`; if on `main`, stop and ask which branch name to create.
3. Check whether the branch is behind `main` (`git log --oneline HEAD..origin/main` or `git log --oneline HEAD..main`). If behind, tell the user and offer to rebase before pushing.
4. Check `gh auth status`. If not authenticated, ask the user to sign in to GitHub before continuing.
5. Check whether an open PR already exists for this branch (`gh pr list --head <branch> --json number,url,state`). If one exists, report its URL instead of creating a duplicate.

### Step 2: Gather PR Context

1. Inspect commits and changed files against the base branch:
   - `git log --oneline origin/main..HEAD` (or `main..HEAD`)
   - `git diff --stat origin/main..HEAD`
   - `git diff --check origin/main..HEAD`
2. Locate related records in the repo:
   - Related GitHub issue (`#N`, `Closes #N`) from the branch name, commits, or user request.
   - Matching delivery record in `docs/features/<slug>.md` or `docs/bugs/<slug>.md` (if present) and its latest **Quality Gates** table.
   - Any modified `docs/specs/*.md` living specs and `ROADMAP.md` checkboxes.
   - Any doc/code conflict discovered during the work (must be flagged in the PR description per `AGENTS.md`).
3. Confirm no forbidden files are in the diff: `package-lock.json`, `node_modules/`, `dist/`, `.env*`, secrets, or `docs/concepts/` assets imported into `src/`/`public/`.

### Step 3: Verify Checks (When Applicable)

- For code/config changes once `package.json` exists, confirm which configured scripts exist and have been run for the current `HEAD` (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`). Run any missing ones before opening the PR, or record why they could not run.
- For docs/skills-only changes, verify `git diff --check`, relative links, and YAML frontmatter (do not claim a build or test suite ran when it was unnecessary or unconfigured).
- If a 5-gate report does not exist yet for a non-trivial code change, recommend running `quality-gates` first (or mark unrun gates honestly as `NEEDS MANUAL CHECK`).

### Step 4: Fill Out the PR Template

Read `.github/pull_request_template.md` and populate every section with concise, factual content:

- **PR title:** Conventional Commit format matching the primary change (e.g. `feat(scaffold): scaffold Vite + TypeScript + Three.js`, `fix(fish): prevent pellet overshoot`, `chore(github): update PR template and add create-pr skill`).
- **Summary:** What changed, why, `Closes #N` (if applicable), and links to `docs/features/<slug>.md` or `docs/bugs/<slug>.md` when present.
- **Changes:** Bullet list summarizing the actual diff (no speculative or future items).
- **Spec & Roadmap:** Tick only verified items; mark `N/A` where appropriate; flag any doc/code conflict.
- **Quality Gates:** Paste the actual 5-gate table with concrete evidence (never rubber-stamp `PASS`).
- **Testing:** Check only commands that actually ran and passed on the branch tip, and include short exit/result notes.
- **Checklist:** Verify every box honestly against the diff and `AGENTS.md` invariants.

### Step 5: Push and Open the Pull Request

1. Push the branch as its own command:
   ```bash
   git push -u origin <branch>
   ```
2. Open the PR against `main` as a separate command:
   ```bash
   gh pr create -R toanle88/Aquarium --base main --head <branch> --title "<title>" --body "$body"
   ```
   - Add `--draft` if the user requested a draft PR or checks are still pending/failing.
   - If `gh pr create` fails with GraphQL `HTTP 403`, fall back to REST:
     `gh api -X POST repos/toanle88/Aquarium/pulls -f title="..." -f body="..." -f head=<branch> -f base=main`
3. Report the resulting PR URL, title, base ← head, linked issue, and any unchecked/manual follow-ups back to the user.

## Gotchas

- **Mixing `gh` and `git` on one command line:** Run `git push` and `gh pr create` as separate commands.
- **Opening a duplicate PR:** Always check `gh pr list --head <branch>` first.
- **Fabricating checkmarks:** Never tick `pnpm lint`, `pnpm test`, `Manually tested in browser`, or a `PASS` gate unless it was actually verified.
- **Pushing to `main`:** Always open a PR from a feature/fix/chore branch unless the user explicitly instructs otherwise.
- **Leaking unrelated changes:** Never bundle unrelated commits or uncommitted edits into a PR; branch from `main` per task.
