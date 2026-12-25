---
status: in-progress
feature: toolchain-strict-ts-eslint-prettier
roadmap_ref: "Phase 0, https://github.com/toanle88/Aquarium/issues/3"
last_verified: 2026-12-25
verified_at_commit: 2f8de55
source_files:
  - .nvmrc
  - .vscode/extensions.json
  - package.json
  - pnpm-lock.yaml
  - tsconfig.json
  - vite.config.ts
  - eslint.config.js
  - .prettierrc.json
  - .prettierignore
---

# Feature: Toolchain, strict TS, ESLint/Prettier

## Goal

Pin the Node/pnpm toolchain, add recommended VS Code extensions, define
standard package scripts, configure strict TypeScript with `import type`
enforcement and the `@/` path alias, and set up ESLint flat config
(`typescript-eslint`) with Prettier so every change is typechecked, linted,
and formatted consistently.

## Acceptance criteria

- [ ] REQ-1: Node version pinned via `.nvmrc` and `engines` in `package.json`; pnpm only (`packageManager` / `engines.pnpm`), `pnpm-lock.yaml` committed, no `package-lock.json`.
- [ ] REQ-2: `.vscode/extensions.json` recommends ESLint, Prettier, and EditorConfig extensions.
- [ ] REQ-3: Standard scripts defined in `package.json`: `dev`, `build`, `preview`, `lint`, `typecheck`, `test`, `format` (check mode) plus `format:write` convenience script.
- [ ] REQ-4: TypeScript configured with `strict: true`, `noUnusedLocals`, `noUnusedParameters`, `import type` enforcement (`verbatimModuleSyntax` + ESLint `@typescript-eslint/consistent-type-imports`), and `@/` path alias in both `tsconfig.json` and `vite.config.ts`.
- [ ] REQ-5: ESLint flat config (`eslint.config.js` with `typescript-eslint`) and Prettier config (`.prettierrc.json` + `.prettierignore`) configured cleanly without conflicting rules (`eslint-config-prettier`).
- [ ] REQ-6: `pnpm lint`, `pnpm typecheck`, and `pnpm format` pass; `pnpm build` succeeds.
- [ ] REQ-7: A deliberate type error causes `pnpm typecheck` to fail (verified and then reverted).
- [ ] REQ-8: `ROADMAP.md` Phase 0 toolchain, TypeScript, and lint/format checkboxes ticked.
- NFRs: Cross-platform scripts (Windows/macOS/Linux), no trackers/analytics or external runtime dependencies, no `package-lock.json`, compatible peer dependencies with zero warnings.

Out of scope: GitHub Actions CI, branch protection, and Vitest installation (tracked in issue #8); optional `lint-staged` / pre-commit hook (deferred to keep tooling minimal); folder structure and `src/` refactor (issue #4).

## Context

- Baseline commit (`P1_BASE` for Phase 1): `2f8de55`
- Branch / PR / issue: `issue3_aquarium_toolchain` / https://github.com/toanle88/Aquarium/issues/3

## Plan

### Phase 1: Toolchain, strict TS, ESLint/Prettier

- [x] `P1-T1` Persist this feature plan — deliverable: `docs/features/toolchain-strict-ts-eslint-prettier.md`; verify: `git diff --check` + frontmatter/links present; commit: `docs(features): persist toolchain plan [P1-T1]` (`fb24a6b`)
- [x] `P1-T2` Pin Node/pnpm toolchain, add `.vscode/extensions.json`, and define standard scripts — deliverable: `.nvmrc`, `.vscode/extensions.json`, `package.json`; verify: `node -v`, `pnpm -v`, script presence check, no `package-lock.json`; commit: `chore(toolchain): pin node/pnpm, add vscode extensions and scripts [P1-T2]` (`eca07cd`)
- [x] `P1-T3` Configure strict TypeScript, `import type` enforcement, and `@/` path alias (pin `typescript` to `^6.0.3` for `typescript-eslint` peer compatibility) — deliverable: `tsconfig.json`, `vite.config.ts`, `package.json`, `pnpm-lock.yaml`; verify: `pnpm install --frozen-lockfile`, `pnpm typecheck`, deliberate type error fails `pnpm typecheck`, `pnpm build`; commit: `chore(ts): configure strict TS and @/ path alias [P1-T3]` (`2b4a88e`)
- [x] `P1-T4` Set up ESLint flat config (`typescript-eslint`) and Prettier formatting — deliverable: `eslint.config.js`, `.prettierrc.json`, `.prettierignore`, `package.json`, `pnpm-lock.yaml`, formatted files as needed; verify: `pnpm lint`, `pnpm format`, `pnpm typecheck`, `pnpm build`; commit: `chore(lint): add ESLint flat config and Prettier [P1-T4]` (`48ba7f6`)
- [x] `P1-T5` Add living standards docs and tick `ROADMAP.md` Phase 0 checkboxes — deliverable: `docs/standards/toolchain.md`, `docs/standards/typescript.md`, `docs/standards/README.md`, `ROADMAP.md`; verify: `pnpm lint`, `pnpm typecheck`, `pnpm format`, `pnpm build`, `git diff --check`; commit: `docs(standards): document toolchain and TypeScript standards [P1-T5]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-25 | Single-phase plan (no Phase 2) | Issue #3 is one cohesive Phase 0 tooling deliverable; CI/Vitest is tracked in issue #8 | P1 only; no CONTINUE checkpoint needed |
| 2026-12-25 | Pin `typescript` to `^6.0.3` (instead of `^7.1.2`) | `typescript-eslint@8.77.0` requires `typescript >=4.8.4 <6.1.0`; single compatible compiler avoids dual-compiler complexity and peer-dep warnings until TS 7 support lands in `typescript-eslint` | P1-T3, P1-T4, `docs/standards/typescript.md` |
| 2026-12-25 | Use cross-platform `node -e` placeholder for `test` script | Vitest setup belongs to issue #8; keeps `pnpm test` runnable on Windows, macOS, and Linux | P1-T2, REQ-3 |
| 2026-12-25 | Omit optional `lint-staged` + pre-commit hook | Optional in issue #3; avoids extra git-hook tooling before CI lands in issue #8 | P1-T4 |

## Spec updates

- [x] `docs/standards/toolchain.md` created for pnpm, Node pinning, scripts, ESLint/Prettier config links
- [x] `docs/standards/typescript.md` created for strict TS, `import type`, `@/` alias, and TS 6 pin rationale
- [x] `docs/standards/README.md` updated to link the new standards docs
- [x] N/A for `docs/specs/*.md`: no game/business behavior changed (tooling only)

## Quality gates

<!-- Append one report per cycle; latest cycle last. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PENDING | |
| 2. Test Quality Check | PENDING | |
| 3. Standard Quality Check | PENDING | |
| 4. Security Review | PENDING | |
| 5. Code Review | PENDING | |

## Completion

- Status: in progress
- Key commits: pending
- Domain spec(s): N/A (tooling standards live in `docs/standards/`)
- Follow-ups: Issue #8 (CI workflow, branch protection, Vitest replacing `test` placeholder); revisit TypeScript 7 upgrade once `typescript-eslint` supports TS 7 natively
