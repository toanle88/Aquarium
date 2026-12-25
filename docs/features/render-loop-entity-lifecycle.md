---
status: in-progress
feature: render-loop-entity-lifecycle
roadmap_ref: "Phase 0, https://github.com/toanle88/Aquarium/issues/7"
last_verified: 2026-12-25
verified_at_commit: 211af88
source_files:
  - src/core/render-loop.ts
  - src/core/entity.ts
  - src/core/webgl.ts
  - src/entities/demo-entity.ts
  - src/main.ts
---

# Feature: Render Loop + Entity Lifecycle

## Goal

Establish the base render loop and `Entity` lifecycle contract that Phases
1+ build on, with iPad-friendly performance rules: clamped delta time,
resize + capped `pixelRatio`, pause on tab-hide, a friendly WebGL fallback,
and a demo entity that updates/disposes without leaking.

## Acceptance criteria

- [ ] REQ-1: Render loop runs via RAF with delta time clamped to max
  0.05s (`MAX_DELTA_SECONDS`); invalid/negative deltas become 0.
- [ ] REQ-2: Resize handling updates camera aspect + renderer size and
  caps `pixelRatio` at `Math.min(devicePixelRatio, 2)`.
- [ ] REQ-3: Simulation/rendering pauses on `visibilitychange` (tab
  hidden) and resumes cleanly on show without a delta spike.
- [ ] REQ-4: Friendly fallback message when WebGL is unavailable;
  target-browser / WebGL2 support matrix documented.
- [ ] REQ-5: `Entity` contract: `update(dt)` / `dispose()`, where
  `dispose()` releases geometries, materials, textures, listeners, and
  the RAF loop; idempotent disposal, no update after dispose.
- [ ] REQ-6: Perf rules in `docs/ARCHITECTURE.md`: no per-frame
  allocations in the hot loop (reuse temp objects), pool frequent
  particles/pellets.
- [ ] REQ-7: Demo entity updates and disposes without leaking
  listeners/GPU resources on unmount; roadmap Phase 0 render-loop and
  entity-lifecycle checkboxes ticked.
- NFRs: Zero-stress/kid-proof (fallback is a calm message, no errors
  shown to kids); no trackers/external assets; 60 FPS tablet target
  (pixel-ratio cap, no hot-loop allocations, dispose GPU resources);
  strict TS + `import type`; Vitest covers pure loop math, lifecycle,
  visibility/resize logic and disposal traversal only — never Three.js
  rendering itself.

Out of scope: Tank/world content (Phase 1), real fish/entities (Phase 2),
asset-pipeline `LoadingManager` work, deploy-target and concept decisions,
pool implementation for particles/pellets (rule documented now; pools
arrive with the systems that spawn those objects).

## Context

- Baseline commit (`P1_BASE` for Phase 1): `211af88`
- Branch / PR / issue: `feat/render-loop-entity-lifecycle` / #7
  (https://github.com/toanle88/Aquarium/issues/7, Phase 0; blocked-by
  toolchain #3 and folder-structure #4 — both landed)

## Plan

### Phase 1: Render loop, Entity contract, WebGL fallback, perf rules

- [x] `P1-T1` Persist this feature plan — deliverable:
  `docs/features/render-loop-entity-lifecycle.md`; verify:
  `git diff --check` + frontmatter present; commit:
  `docs(features): persist render-loop entity lifecycle plan [P1-T1]`
- [x] `P1-T2` Core loop + Entity contract — deliverables:
  `src/core/render-loop.ts` (clamped delta, capped pixel ratio, RAF loop
  with injectable frame/clock sources, pause/resume, entity registry),
  `src/core/entity.ts` (`Entity` interface, `disposeObject3D` traversal),
  `src/core/webgl.ts` (WebGL2 detection), `src/core/index.ts` exports;
  verify: `pnpm typecheck` + `pnpm lint`; commit:
  `feat(core): add render loop and entity lifecycle contract [P1-T2]`
- [x] `P1-T3` Cover core contract with tests — deliverable:
  `src/core/render-loop.test.ts`, `src/core/entity.test.ts` (delta clamp,
  pixel-ratio cap, resize math, pause/resume without spike, dispose
  idempotence/no-update-after-dispose, disposal traversal, WebGL detect);
  verify: `pnpm test`; commit:
  `test(core): cover render loop and entity lifecycle [P1-T3]`
- [x] `P1-T4` Wire demo entity into `main.ts` — deliverables:
  `src/entities/demo-entity.ts` (spinning mesh, listener-free,
  idempotent dispose releasing GPU resources), `src/entities/index.ts`,
  `src/main.ts` (composition root: WebGL check + friendly fallback,
  loop, resize, visibility, demo entity, pagehide disposal);
  verify: `pnpm typecheck` + `pnpm lint` + `pnpm test` + `pnpm build`;
  commit: `feat(core): wire demo entity into render loop [P1-T4]`
- [x] `P1-T5` Docs: perf rules, spec, roadmap — deliverables:
  perf + WebGL2 matrix sections in `docs/ARCHITECTURE.md`,
  `docs/specs/render-loop.md`, tick ROADMAP Phase 0 checkboxes (lines
  133–134), `docs/README.md` index row, `CHANGELOG.md` entry; verify:
  `git diff --check` + links/frontmatter; commit:
  `docs(core): document render loop perf rules and tick roadmap [P1-T5]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-25 | Single Phase 1 for all of #7 | One cohesive core contract, mirroring #6's single-phase delivery | P1-T1..T5; one gate cycle |

## Spec updates

- [x] `docs/specs/render-loop.md` created for implemented behavior;
  metadata (`last_verified`, `verified_at_commit`, `source_files`) set —
  or "N/A: <reason>"

## Quality gates

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 2. Test Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 3. Standard Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 4. Security Review | PASS / FAIL / NEEDS MANUAL CHECK | |
| 5. Code Review | PASS / FAIL / NEEDS MANUAL CHECK | |

## Completion

- Status: in progress
- Key commits: (filled per task / at phase completion)
- Domain spec(s): `docs/specs/render-loop.md`
- Follow-ups: pool implementation with particle/pellet systems (Phase 2+)
