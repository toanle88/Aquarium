---
status: done
feature: scaffold-vite-typescript-threejs
roadmap_ref: "Phase 0, https://github.com/toanle88/Aquarium/issues/2"
last_verified: 2026-12-25
verified_at_commit: dd7a37f
source_files:
  - package.json
  - vite.config.ts
  - index.html
  - src/main.ts
---

# Feature: Scaffold Vite + TypeScript + Three.js

## Goal

Scaffold the runnable Vite + TypeScript + Three.js app (issue #2) that all
later Phase 0 work builds on: `pnpm dev` serves a minimal entry point
rendering an empty Three.js canvas, and `pnpm build` produces `dist/`.

## Acceptance criteria

- [x] REQ-1: pnpm is the package manager — `pnpm-lock.yaml` committed, no `package-lock.json`.
- [x] REQ-2: Vite + TypeScript template scaffolded and Three.js added as a dependency.
- [x] REQ-3: Minimal `index.html` + entry point renders an empty Three.js scene/canvas with no console errors.
- [x] REQ-4: `pnpm dev` serves the app and `pnpm build` succeeds, producing `dist/`.
- [x] REQ-5: ROADMAP.md Phase 0 scaffold checkbox ticked.
- NFRs: No trackers/analytics or runtime external fonts/CDNs; `pixelRatio` capped (`Math.min(devicePixelRatio, 2)`) per AGENTS.md performance invariant; no `package-lock.json`.

Out of scope: Phase 0 toolchain pinning/lint/format/CI/folder-structure/architecture issues (#3+), game/tank/fish behavior, test setup, deploy target. Minimal entry point only (empty scene, resize handling, capped pixel ratio, cleanup on dispose is not needed — module-lifetime app).

## Context

- Baseline commit (`P1_BASE` for Phase 1): `a48d8d6` (rebased onto `main`; originally `84e6a84`)
- Branch / PR / issue: `feat/scaffold-vite-typescript-threejs` / https://github.com/toanle88/Aquarium/issues/2

## Plan

### Phase 1: Scaffold — runnable Vite + TS + Three.js empty canvas

- [x] `P1-T1` Persist this feature plan — deliverable: `docs/features/scaffold-vite-typescript-threejs.md`; verify: `git diff --check` + frontmatter/links present; commit: `docs(features): persist scaffold plan [P1-T1]` (`63f2fb1`)
- [x] `P1-T2` Scaffold Vite + TypeScript + Three.js with pnpm and minimal empty-scene entry — deliverable: `package.json`, `pnpm-lock.yaml`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.ts`, `src/style.css`; verify: `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm build`, dev server serves HTML, no `package-lock.json`; commit: `feat(scaffold): scaffold Vite + TypeScript + Three.js [P1-T2]` (`dd7a37f`, includes REQ-5 roadmap tick)

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-25 | Single-phase plan (no Phase 2) | Issue #2 is one cohesive scaffold deliverable; subsequent Phase 0 items are separate issues | P1 only; no CONTINUE checkpoint needed |
| 2026-12-25 | Keep entry minimal but cap `pixelRatio` and handle `resize` | AGENTS.md performance invariant applies from the first canvas | REQ-3 / Gate 5 |
| 2026-12-25 | Return cleanly with WebGL fallback message instead of throwing if `THREE.WebGLRenderer` fails | Zero-stress / friendly fallback with no uncaught console error when WebGL is unavailable | REQ-3 / Gate 5 |

## Spec updates

- [x] N/A: no game/business behavior implemented (empty canvas only). Architecture living spec is a separate planned Phase 0 issue (#5, `docs/specs/architecture.md` per `docs/README.md` index) — not created here to avoid scope creep. ROADMAP scaffold checkbox ticked in P1-T2.

## Quality gates

<!-- Append one report per cycle; latest cycle last. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | NEEDS MANUAL CHECK | Required `requirement-check` skill is unavailable in `.agents/skills/` (pre-existing gap noted in `fix-bug-repo-local.md`). Manual diff evidence verified for REQ-1–REQ-5: `pnpm-lock.yaml` committed and `package-lock.json` absent; `three 0.188.0`, `vite 8.4.6`, `typescript 7.1.2`, `@types/three 0.188.0` installed; minimal empty Three.js scene with WebGL fallback and `MAX_PIXEL_RATIO = 2`; `pnpm dev` HTTP 200 and `pnpm build` produced `dist/`; `ROADMAP.md` scaffold checkbox ticked in `ec725cc`. |
| 2. Test Quality Check | PASS | No test suite in issue #2 scope (Vitest is a later Phase 0 task). Verified: `pnpm install --frozen-lockfile` (exit 0), `pnpm typecheck` (exit 0), `pnpm build` (exit 0, 317ms), and `pnpm dev --port 4173 --strictPort` smoke test (HTTP 200, `#aquarium` and `<title>Little Reef</title>` present). |
| 3. Standard Quality Check | PASS | `git diff --check 84e6a84..HEAD` (exit 0), strict `tsconfig.json` flags (`strict`, `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`), LF/2-space formatting per `.editorconfig`, feature plan and `ROADMAP.md` updated in `ec725cc`. `pnpm lint`/`pnpm test` are not yet configured (Phase 0 toolchain issue #3+). |
| 4. Security Review | PASS | `pnpm audit --audit-level=moderate` reported `No known vulnerabilities found` (exit 0). Non-lockfile diff scan found no external URLs, CDNs/fonts, trackers/analytics, hardcoded secrets/tokens, `innerHTML`, or `eval`. |
| 5. Code Review | PASS | `src/main.ts` caps `pixelRatio` at `2`, re-renders on `resize`, and shows a friendly fallback without uncaught errors if WebGL is unavailable; `src/style.css` sets `touch-action: none`; `index.html` adds `aria-label` on `<canvas>`; atomic commits `9d68d31` and `ec725cc`. Non-blocking Info: Vite emits a >500 kB chunk-size warning for `three` (534.59 kB raw / 132.12 kB gzip), expected for a minimal scaffold. |

### Re-run after rebase onto `main` (`a48d8d6..HEAD`, `requirement-check` loaded)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | `requirement-check` skill loaded and executed. REQ-1: `pnpm-lock.yaml` committed, `package-lock.json` absent (`False`). REQ-2: `package.json` includes `three 0.188.0`, `vite 8.4.6`, `typescript 7.1.2`, `@types/three 0.188.0`. REQ-3: `index.html` + `src/main.ts` render empty Three.js scene with `MAX_PIXEL_RATIO = 2`, resize re-render, and friendly WebGL fallback (no throw/console error). REQ-4: `pnpm dev --port 4173 --strictPort` returned HTTP 200 with `#aquarium` and `<title>Little Reef</title>`; `pnpm build` produced `dist/` (162ms). REQ-5: `ROADMAP.md` scaffold checkbox ticked in `dd7a37f`. No `AGENTS.md` invariants violated; no unrequested scope creep. |
| 2. Test Quality Check | PASS | No test suite in issue #2 scope (Vitest is a later Phase 0 task). Verified: `pnpm install --frozen-lockfile` (exit 0), `pnpm typecheck` (exit 0), `pnpm build` (exit 0, 162ms), and `pnpm dev` smoke test (HTTP 200). |
| 3. Standard Quality Check | PASS | `git diff --check a48d8d6..HEAD` (exit 0), strict `tsconfig.json` flags enabled, LF/2-space formatting per `.editorconfig`, feature plan & `ROADMAP.md` updated in `dd7a37f`. `pnpm lint`/`pnpm test` are later Phase 0 issues (#3+). |
| 4. Security Review | PASS | `pnpm audit --audit-level=moderate` reported `No known vulnerabilities found` (exit 0). Non-lockfile diff scan found no external URLs, CDNs/fonts, trackers/analytics, secrets/tokens, `innerHTML`, or `eval`. |
| 5. Code Review | PASS | `src/main.ts` caps `pixelRatio` at `2`, re-renders on `resize`, and guards missing canvas / WebGL init failure cleanly; `src/style.css` sets `touch-action: none`; `index.html` sets `aria-label`. Atomic commits `63f2fb1`, `dd7a37f`, `3166588`. Non-blocking Info: Vite >500 kB chunk-size warning for `three` (534.59 kB raw / 132.12 kB gzip), expected for a bare scaffold. |

## Completion

- Status: done
- Key commits: `63f2fb1` [P1-T1], `dd7a37f` [P1-T2], `3166588` (initial gate record), final gate commit = this commit
- Domain spec(s): none (see Spec updates)
- Follow-ups: Phase 0 toolchain/lint/CI issues #3+; optional Vite chunk-size tuning once code-splitting is introduced
