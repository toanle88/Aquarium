---
status: in-progress
feature: tank-scene-world
roadmap_ref: "Phase 1, https://github.com/toanle88/Aquarium/issues/20 (parent #19)"
last_verified: 2026-12-26
verified_at_commit: 675dd04
source_files:
  - src/world/tank-scene.ts
  - src/world/index.ts
  - src/main.ts
---

# Feature: Tank Scene in world/ (#20)

## Goal

Move scene/camera/lights out of `src/main.ts` into `src/world/` and remove
the `DemoEntity` placeholder. Build the translucent glass tank with plinth,
water surface at `y = TANK_HEIGHT`, procedural speckled sand at `y = 0`, and
two edge-free backgrounds (warm room outside, teal water gradient inside).

## Acceptance criteria

- [ ] REQ-1: Tank scene, camera, and lights live in `src/world/`; `main.ts`
  only wires renderer/loop/resize and adds the world objects.
- [ ] REQ-2: Translucent glass box sized from `TANK_WIDTH/HEIGHT/DEPTH`
  constants with a plinth/base trim under it (no per-frame allocations).
- [ ] REQ-3: Water-surface plane at `y = TANK_HEIGHT`; sand floor top at
  `y = 0` with a procedural speckled texture (no external asset).
- [ ] REQ-4: Warm room backdrop outside and teal-blue water gradient inside,
  both enclosing volumes (`BackSide`) so no backdrop edge shows at any
  azimuth.
- [ ] REQ-5: `DemoEntity` and its test removed; no references remain.
- [ ] REQ-6: Initial camera sits outside the glass looking at the tank
  (constrained framing is #22, out of scope here).
- [ ] REQ-7: Living spec `docs/specs/tank-scene.md`, ARCHITECTURE/render-loop
  notes, `docs/README.md` index, CHANGELOG entry, and ROADMAP Phase 1
  tank-scene box updated in this PR.
- NFRs: no shadows (iPad cost; policy revisited in #21), no transmission
  material, `dispose()` releases geometries/materials/textures and is
  idempotent, no runtime external assets/fonts/trackers, strict TS +
  `import type`, Vitest covers structure/geometry/disposal only — never
  Three.js rendering.

Out of scope: lighting-rig night dimming and shadow policy decision (#21),
kid-proof constrained camera/framing (#22), gesture arbitration (#23),
bubbles/caustics (#24), Phase 1 verification gate (#25), remaining Phase 1
docs sweep beyond this slice (#26), fish/decor/HUD/save wiring.

## Context

- Baseline commit (`P1_BASE` for Phase 1): `675dd04`
- Branch / PR / issue: `feat/tank-scene-world-20` /
  https://github.com/toanle88/Aquarium/issues/20 (parent #19)

## Plan

### Phase 1: Tank scene in world/ — glass box, plinth, water surface, sand, backgrounds

- [ ] `P1-T1` Persist this plan — deliverable: `docs/features/tank-scene-world.md`;
  verify: `git diff --check`; commit: `docs(features): persist tank scene plan [P1-T1]`
- [x] `P1-T2` Build tank scene in `world/` — deliverable:
  `src/world/tank-scene.ts`, `src/world/index.ts`, `src/world/tank-scene.test.ts`;
  verify: `pnpm vitest run src/world/tank-scene.test.ts` + typecheck;
  commit: `feat(world): add glass tank scene with sand and backdrops [P1-T2]`
- [ ] `P1-T3` Wire `main.ts` to world, remove DemoEntity — deliverable:
  `src/main.ts`, `src/entities/index.ts`, delete `src/entities/demo-entity.ts`
  and `src/entities/demo-entity.test.ts`; verify: `pnpm lint && pnpm typecheck && pnpm test`;
  commit: `feat(world): wire tank scene into main and remove demo entity [P1-T3]`
- [ ] `P1-T4` Docs/spec for tank scene — deliverable: `docs/specs/tank-scene.md`,
  `docs/specs/render-loop.md`, `docs/ARCHITECTURE.md`, `docs/README.md`,
  `ROADMAP.md`, `CHANGELOG.md`; verify: `pnpm format` + link/frontmatter check;
  commit: `docs(specs): document tank scene present truth [P1-T4]`
- [ ] `P1-T5` Record five-gate results and close plan — deliverable: this file;
  verify: all gates PASS; commit: `docs(features): complete tank scene after quality gates [P1-T5]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-26 | Scoped to sub-issue #20 only; single feature Phase 1 | #21–#26 are separate sub-issues of #19 with their own criteria | REQ-6 keeps only the outside-glass initial camera; docs task covers this slice now, #26 does the final sweep |
| 2026-12-26 | Sand texture is a generated `DataTexture` (seeded speckle), not `CanvasTexture` | Works in browser and Node tests without DOM; still procedural and within texture budgets | P1-T2/T4; no asset-loading path needed |
| 2026-12-26 | Backdrops are enclosing `BackSide` volumes with vertex-color gradients | No visible edges at maximum azimuth (REQ-4) without tuning plane sizes | P1-T2; spec records the technique |

## Spec updates

- [ ] `docs/specs/tank-scene.md` created for implemented behavior; metadata
  (`last_verified`, `verified_at_commit`, `source_files`) bumped; render-loop
  wiring note and `docs/README.md` index updated

## Quality gates

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | NEEDS MANUAL CHECK | Pending phase-end gates |
| 2. Test Quality Check | NEEDS MANUAL CHECK | Pending phase-end gates |
| 3. Standard Quality Check | NEEDS MANUAL CHECK | Pending phase-end gates |
| 4. Security Review | NEEDS MANUAL CHECK | Pending phase-end gates |
| 5. Code Review | NEEDS MANUAL CHECK | Pending phase-end gates |

## Completion

- Status: in progress
- Key commits: (filled per task)
- Domain spec(s): `docs/specs/tank-scene.md` (created in P1-T4)
- Follow-ups: #21 lighting rig, #22 kid-proof camera, #23 gestures, #24 atmosphere, #25 verification, #26 docs sweep
