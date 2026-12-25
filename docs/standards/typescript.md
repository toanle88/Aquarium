---
status: current
last_verified: 2026-12-25
verified_at_commit: 48ba7f6
source_files:
  - tsconfig.json
  - vite.config.ts
  - eslint.config.js
  - package.json
---

# TypeScript Standard

Compiler options live in [`tsconfig.json`](../../tsconfig.json) and lint
rules in [`eslint.config.js`](../../eslint.config.js) — those files are
the truth.

## Compiler & lint rules

- Strict mode and unused-local/parameter checks are enforced in
  `tsconfig.json` (`pnpm typecheck`).
- Type-only imports must use `import type` (enforced by both
  `verbatimModuleSyntax` in `tsconfig.json` and
  `@typescript-eslint/consistent-type-imports` in `eslint.config.js`).
- Avoid explicit `any` and stray `console.log` calls (allowed:
  `console.warn` / `console.error`).
- Prefix intentionally unused variables or parameters with `_`.

## Path alias

- `@/` maps to `src/` and is configured in both
  [`tsconfig.json`](../../tsconfig.json) and
  [`vite.config.ts`](../../vite.config.ts). Keep both in sync whenever
  aliases change.

## Compiler version pin

- `typescript` is pinned to the `6.x` line in
  [`package.json`](../../package.json) because `typescript-eslint`
  currently requires `typescript < 6.1.0`. Revisit upgrading to
  TypeScript 7 once `typescript-eslint` adds native support.
