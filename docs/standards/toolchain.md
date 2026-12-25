---
status: current
last_verified: 2026-12-25
verified_at_commit: 48ba7f6
source_files:
  - .nvmrc
  - .vscode/extensions.json
  - package.json
  - vite.config.ts
  - eslint.config.js
  - .prettierrc.json
  - .prettierignore
  - .editorconfig
---

# Toolchain Standard

Machine-enforced settings live in config files — treat those files as the
source of truth rather than duplicating their values here.

## Runtime & package manager

- Node version is pinned in [`.nvmrc`](../../.nvmrc) and `engines.node` in
  [`package.json`](../../package.json).
- Package manager is **pnpm only** (`packageManager` and `engines.pnpm` in
  `package.json`). Always commit `pnpm-lock.yaml`; never commit
  `package-lock.json`.
- Editor recommendations live in
  [`.vscode/extensions.json`](../../.vscode/extensions.json) (ESLint,
  Prettier, EditorConfig).

## Standard scripts

Defined in [`package.json`](../../package.json):

- `pnpm dev` — start Vite dev server
- `pnpm build` — run typecheck then production Vite build
- `pnpm preview` — serve the built `dist/` bundle locally
- `pnpm lint` — run ESLint flat config
- `pnpm typecheck` — run `tsc --noEmit`
- `pnpm test` — cross-platform placeholder until Vitest lands (issue #8)
- `pnpm format` — check formatting with Prettier (non-mutating)
- `pnpm format:write` — apply Prettier formatting

## Linting & formatting

- ESLint uses flat config in [`eslint.config.js`](../../eslint.config.js)
  with `typescript-eslint` and `eslint-config-prettier` (so formatting
  rules never conflict with Prettier).
- Prettier rules live in [`.prettierrc.json`](../../.prettierrc.json) and
  exclusions in [`.prettierignore`](../../.prettierignore) (Markdown docs
  are excluded so doc formatting is not churned).
- Base whitespace/line-ending defaults live in
  [`.editorconfig`](../../.editorconfig).
- `lint-staged` and pre-commit hooks are intentionally omitted for now to
  keep tooling minimal before CI lands (issue #8).
