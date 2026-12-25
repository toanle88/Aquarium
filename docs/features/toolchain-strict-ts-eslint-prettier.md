---
status: done
feature: toolchain-strict-ts-eslint-prettier
roadmap_ref: "Phase 0, https://github.com/toanle88/Aquarium/issues/3"
last_verified: 2026-12-25
verified_at_commit: f8b1460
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

- [x] REQ-1: Node version pinned via `.nvmrc` and `engines` in `package.json`; pnpm only (`packageManager` / `engines.pnpm`), `pnpm-lock.yaml` committed, no `package-lock.json`.
- [x] REQ-2: `.vscode/extensions.json` recommends ESLint, Prettier, and EditorConfig extensions.
- [x] REQ-3: Standard scripts defined in `package.json`: `dev`, `build`, `preview`, `lint`, `typecheck`, `test`, `format` (check mode) plus `format:write` convenience script.
- [x] REQ-4: TypeScript configured with `strict: true`, `noUnusedLocals`, `noUnusedParameters`, `import type` enforcement (`verbatimModuleSyntax` + ESLint `@typescript-eslint/consistent-type-imports`), and `@/` path alias in both `tsconfig.json` and `vite.config.ts`.
- [x] REQ-5: ESLint flat config (`eslint.config.js` with `typescript-eslint`) and Prettier config (`.prettierrc.json` + `.prettierignore`) configured cleanly without conflicting rules (`eslint-config-prettier`).
- [x] REQ-6: `pnpm lint`, `pnpm typecheck`, and `pnpm format` pass; `pnpm build` succeeds.
- [x] REQ-7: A deliberate type error causes `pnpm typecheck` to fail (verified and then reverted).
- [x] REQ-8: `ROADMAP.md` Phase 0 toolchain, TypeScript, and lint/format checkboxes ticked.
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
- [x] `P1-T5` Add living standards docs and tick `ROADMAP.md` Phase 0 checkboxes — deliverable: `docs/standards/toolchain.md`, `docs/standards/typescript.md`, `docs/standards/README.md`, `ROADMAP.md`; verify: `pnpm lint`, `pnpm typecheck`, `pnpm format`, `pnpm build`, `git diff --check`; commit: `docs(standards): document toolchain and TypeScript standards [P1-T5]` (`f8b1460`)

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
| 1. Requirement Check | PASS | `requirement-check` loaded. All REQ-1–REQ-8 verified in `2f8de55..f8b1460`: `.nvmrc` (`24`), `package.json` `engines`/`packageManager` (`pnpm@11.9.0`), no `package-lock.json`, `.vscode/extensions.json`, all standard scripts, strict `tsconfig.json` + `@/` alias mirrored in `vite.config.ts`, `eslint.config.js` + `.prettierrc.json` + `.prettierignore`, `pnpm lint`/`typecheck`/`format`/`build` all exit 0, deliberate `TS2322` probe failed `pnpm typecheck` (exit 2), `ROADMAP.md` checkboxes ticked in `f8b1460`. |
| 2. Test Quality Check | PASS | Vitest is out of scope (tracked in issue #8). Verified `pnpm test` placeholder (exit 0), `pnpm install --frozen-lockfile` (exit 0), `pnpm lint` (exit 0), `pnpm typecheck` (exit 0), deliberate type-error probe (exit 2, `TS2322`), `pnpm format` (exit 0), and `pnpm build` (exit 0, 136ms). |
| 3. Standard Quality Check | PASS | `git diff --check 2f8de55..HEAD` (exit 0), `eslint .` (exit 0, 0 warnings), `tsc --noEmit` (exit 0), `prettier --check .` (exit 0), `pnpm build` (exit 0). Feature plan ticked per commit with decisions logged; living standards `docs/standards/toolchain.md` and `docs/standards/typescript.md` created and linked from `docs/standards/README.md`. |
| 4. Security Review | PASS | `pnpm audit --audit-level=moderate` reported `No known vulnerabilities found` (exit 0). Non-lockfile diff scan found no external runtime URLs, CDNs, trackers/analytics, secrets/tokens, `innerHTML`, `eval()`, or lint/type suppressions. Only devDependencies added. |
| 5. Code Review | PASS | `safe-check` regression risk: Safe. `src/main.ts` and `src/style.css` changes are Prettier formatting only. `typescript` pinned to `^6.0.3` for `typescript-eslint@8.77.0` peer compatibility (`>=4.8.4 <6.1.0`), zero peer warnings, atomic commits `fb24a6b`..`f8b1460`. Non-blocking Info: pre-existing Vite >500 kB chunk-size warning for `three` (534.59 kB raw / 132.12 kB gzip). |

## Completion

- Status: done
- Key commits: `fb24a6b` [P1-T1], `eca07cd` [P1-T2], `2b4a88e` [P1-T3], `48ba7f6` [P1-T4], `f8b1460` [P1-T5], completion commit = this commit
- Domain spec(s): N/A (tooling standards live in [`docs/standards/toolchain.md`](../standards/toolchain.md) and [`docs/standards/typescript.md`](../standards/typescript.md))
- Follow-ups: Issue #8 (CI workflow, branch protection, Vitest replacing `test` placeholder); revisit TypeScript 7 upgrade once `typescript-eslint` supports TS 7 natively
