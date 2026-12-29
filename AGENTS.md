# AGENTS.md — Little Reef (3D Cozy Aquarium)

Instructions for AI coding agents working in this repo. Human contributors:
see [`CONTRIBUTING.md`](./CONTRIBUTING.md).

## Project in one paragraph

Little Reef is a relaxing, zero-stress 3D aquarium game in the browser
(TypeScript + Three.js + Vite, **pnpm**), aimed at young children and their
parents. Decorate a tank, feed friendly fish, collect coins/pearls — nothing
ever punishes the player. Full requirements and phased plan:
[`ROADMAP.md`](./ROADMAP.md).

## Reading order (before changing code)

1. **The user's current request** — always wins.
2. **[`ROADMAP.md`](./ROADMAP.md)** — what is *planned* (future intent, phases).
3. **[`docs/README.md`](./docs/README.md) → the relevant spec in
   `docs/specs/`** — what is *true now* about implemented business rules,
   invariants, and decisions. Each spec lists the source files it covers.
   When touching a technology (e.g. Three.js, DOM UI), also read its
   standard in [`docs/standards/`](./docs/standards/README.md).
4. **The source files** listed in that doc, plus nearby code/tests.
5. **[`docs/concepts/`](./docs/concepts/README.md)** — visual inspiration only;
   never treat mockups as implemented behavior or runtime assets.

## Source-of-truth rules

- Living specs (`docs/specs/*.md`) are the source of truth for **intent**: business
  rules, invariants, and decisions. Code is the source of truth for
  **implementation details**. Do not duplicate function-level detail into docs.
- If a living doc and the code disagree, **flag the conflict** to the user;
  do not silently follow one. Note it in the PR description.
- A doc can be *stale*: check its `last_verified` / `verified_at_commit`
  against `git log <verified_at_commit>..HEAD -- <source_files>`. If its
  source files changed since verification, treat the doc as a hint and
  verify behavior in code/tests.
- When you change behavior or a business rule, update the relevant spec in
  `docs/specs/` **in the same PR** and bump its metadata (`last_verified`,
  `verified_at_commit`, `source_files`). If no spec covers the area,
  create one from the template in [`docs/README.md`](./docs/README.md).
  Pure refactors with no behavior change: bump `last_verified` if rechecked.
- Tick the matching `ROADMAP.md` checkbox in the PR that completes it.

## Hard invariants (do not break)

- **Zero-stress:** no fish death, sickness, timers-as-punishment, or lost
  progress. Meters are positive-only ("Happy Tank" bonus, never health loss).
- **No monetization aimed at kids:** no real-money purchases or "buy
  currency" prompts (revisit only via an explicit Phase 0 concept decision).
- **Kid-proof UI:** icon-first, large (≥48px) touch targets, minimal required
  reading, `aria-label` on icon-only buttons, respect `prefers-reduced-motion`.
- **Privacy:** no trackers/analytics and no runtime external fonts/CDNs.
  Persistence is browser `localStorage` only.
- **Performance:** smooth 60 FPS target on mid-range tablets/iPad — cap
  `pixelRatio`, avoid per-frame allocations, dispose GPU resources.
- **Package manager is pnpm** (`pnpm-lock.yaml`; never commit
  `package-lock.json`).

## Workflow

- Branch from `main` (`feat/…`, `fix/…`, `docs/…`, …); PRs target `main`.
  Follow the PR checklist in [`CONTRIBUTING.md`](./CONTRIBUTING.md).
- **When creating a PR, always use
  [`.github/pull_request_template.md`](./.github/pull_request_template.md).**
  GitHub only auto-fills that template in the web UI — `gh pr create`, APIs,
  and MCP tools bypass it, so it is never applied automatically. Read the
  template, fill in every section (keep its headings and checklists, tick
  only items actually done), and pass the filled text as the PR body (e.g.
  `gh pr create --body-file <filled-template-file>`); do not use `--fill` or
  an ad-hoc body. After creating the PR, verify the body (MCP
  `get_pull_request`, or `gh pr view --json body` as fallback) and fix it
  if any section is missing.
- **Use the GitHub MCP tools first for GitHub operations** (reading
  issues, creating/listing PRs, comments, branch/file pushes) instead of
  the `gh` CLI or git push: sandbox `gh` auth is often unavailable
  (`401 Bad credentials`, `could not read Username`), while MCP is
  authenticated. Discover them via code-mode search (the `mcp-gateway`
  namespace). Fall back to `gh`/git push only when MCP is unavailable,
  and say so. When MCP `push_files` must stand in for local commits,
  note the grouping in the PR body and verify the pushed contents match
  the locally tested tree (e.g. spot-check file lengths).
- Conventional, imperative commit messages (see CONTRIBUTING.md).
- Never commit `node_modules/`, `dist/`, secrets, or `.env*` files
  (see `.gitignore`).
- Mockups in `docs/concepts/` are reference only — never import them into
  `src/` or copy them to `public/`.
- Repo-local skills live in `.agents/skills/` (currently `build-feature`,
  `fix-bug`, and `create-pr`, tailored to this repo). Project skills shadow
  global skills with the same ID.
- Before opening a PR run the project's checks (once scaffolded):
  `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
