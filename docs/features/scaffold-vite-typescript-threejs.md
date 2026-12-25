---
status: in-progress
feature: scaffold-vite-typescript-threejs
roadmap_ref: "Phase 0, https://github.com/toanle88/Aquarium/issues/2"
last_verified: 2026-12-25
verified_at_commit: 84e6a84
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

- Baseline commit (`P1_BASE` for Phase 1): `84e6a84`
- Branch / PR / issue: `feat/scaffold-vite-typescript-threejs` / https://github.com/toanle88/Aquarium/issues/2

## Plan

### Phase 1: Scaffold — runnable Vite + TS + Three.js empty canvas

- [x] `P1-T1` Persist this feature plan — deliverable: `docs/features/scaffold-vite-typescript-threejs.md`; verify: `git diff --check` + frontmatter/links present; commit: `docs(features): persist scaffold plan [P1-T1]` (`9d68d31`)
- [x] `P1-T2` Scaffold Vite + TypeScript + Three.js with pnpm and minimal empty-scene entry — deliverable: `package.json`, `pnpm-lock.yaml`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.ts`, `src/style.css`; verify: `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm build`, dev server serves HTML, no `package-lock.json`; commit: `feat(scaffold): scaffold Vite + TypeScript + Three.js [P1-T2]` (includes REQ-5 roadmap tick)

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
| 1. Requirement Check | NEEDS MANUAL CHECK | Pending Phase 1 execution |
| 2. Test Quality Check | NEEDS MANUAL CHECK | Pending; no test suite in issue #2 scope — verify build/typecheck + dev serve instead |
| 3. Standard Quality Check | NEEDS MANUAL CHECK | Pending `pnpm build` |
| 4. Security Review | NEEDS MANUAL CHECK | Pending diff audit |
| 5. Code Review | NEEDS MANUAL CHECK | Pending diff audit |

## Completion

- Status: in progress
- Key commits: none yet
- Domain spec(s): none (see Spec updates)
- Follow-ups: Phase 0 toolchain/lint/CI issues #3+
