## Summary

<!-- What does this PR change and why? Link related issues (e.g. Closes #12) and any delivery record in docs/features/<slug>.md or docs/bugs/<slug>.md. -->

## Changes

- <!-- Key change 1 -->
- <!-- Key change 2 -->

## Spec & Roadmap

- [ ] Updated relevant living spec(s) in `docs/specs/` with bumped metadata (`last_verified`, `verified_at_commit`, `source_files`), or N/A
- [ ] Ticked matching `ROADMAP.md` checkbox(es), or N/A
- [ ] No unresolved doc/code conflict (if one exists, flag it here)

## Quality Gates

<!-- Copy the latest 5-gate report from quality-gates / feature plan / bug record, or mark N/A for trivial docs-only PRs. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 2. Test Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 3. Standard Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 4. Security Review | PASS / FAIL / NEEDS MANUAL CHECK | |
| 5. Code Review | PASS / FAIL / NEEDS MANUAL CHECK | |

## Testing

<!-- Record actual commands run and their results. Do not check boxes for commands that were not run. -->

- [ ] `pnpm lint` *(when configured)*
- [ ] `pnpm typecheck` *(when configured)*
- [ ] `pnpm test` *(when configured)*
- [ ] `pnpm build` *(when configured)*
- [ ] Manually tested in browser / tablet viewport *(if UI or 3D behavior changed)*

## Checklist

- [ ] Branch is based on `main` and focused on a single change
- [ ] Commit messages follow Conventional Commits (see `CONTRIBUTING.md`)
- [ ] Package manager is `pnpm` only (`pnpm-lock.yaml`; no `package-lock.json`)
- [ ] `AGENTS.md` hard invariants respected (zero-stress, kid-safe UI, no trackers/CDNs/external fonts, `localStorage`-only, `pixelRatio` cap / `dispose()`)
- [ ] No secrets, local files, `node_modules/`, or `dist/` build artifacts included
