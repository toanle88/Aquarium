---
status: done
feature: kid-proof-camera
roadmap_ref: "Phase 1, https://github.com/toanle88/Aquarium/issues/22 (parent #19)"
last_verified: 2026-12-26
verified_at_commit: 2863342
source_files:
  - src/world/camera.ts
  - src/world/camera.test.ts
  - src/world/index.ts
  - src/main.ts
---

# Feature: Kid-proof camera — constrained OrbitControls, framing, outside-glass minDistance (#22)

## Goal

Replace the plain starting camera with a constrained, kid-proof
`OrbitControls` rig in `src/world/`: target at the water-volume centre,
front-side arc only (never behind or under the tank), pan off, damping
per frame, a direction-aware minimum distance that keeps the camera
outside the glass at every allowed azimuth, and framing derived from
the tank constants (whole tank in landscape, fit-by-width in portrait,
with margin left for the Phase 3 HUD).

## Acceptance criteria

- [x] REQ-1: `OrbitControls` rig in `src/world/` targeting
  `(0, TANK_HEIGHT / 2, 0)` with `enablePan: false`, damping enabled
  and `update()` called every frame via the render loop (Entity), and
  `touch-action: none` on the canvas retained (already in `style.css`).
- [x] REQ-2: Front-side arc only: azimuth limited to ±60° from the
  front (+z) and polar limited so the camera never goes under the tank
  or behind it; `minDistance`/`maxDistance` both finite (no zoom to
  infinity). Chosen numbers recorded in the tank-scene spec.
- [x] REQ-3: Outside-glass guarantee: a direction-aware (azimuth/polar
  aware) minimum distance — exit distance through the glass box from
  the target along the camera direction, plus a margin — enforced
  every frame, so the camera is outside the glass at every allowed
  azimuth/polar, including closest zoom at arc extremes. The plain
  scalar half-width bound is documented as insufficient (a corner ray
  at scalar distance < corner distance can still be inside the box).
- [x] REQ-4: Framing from tank constants with Phase 3 HUD margin:
  initial framing fits the whole tank in landscape aspect and fits by
  width in portrait aspect; a resize to a narrower aspect pushes the
  camera out along its current direction to the fit distance rather
  than cropping the tank silently; `maxDistance` derives from the fit
  distance for the current aspect.
- [x] REQ-5: `prefers-reduced-motion` respected: damping is disabled
  when the media query matches (live-updated on change), per the
  Phase 1 atmosphere bullet covering camera damping.
- [x] REQ-6: Lifecycle: rig `dispose()` is idempotent, disposes the
  controls (listeners removed), is called via the loop on `pagehide`,
  and `update()` after dispose is a no-op. No per-frame allocations in
  the rig hot path (scratch vectors held on the instance).
- [x] REQ-7: Living spec `docs/specs/tank-scene.md` camera section
  updated (numbers + rules, metadata bumped) and the ROADMAP Phase 1
  kid-proof-camera box ticked; CHANGELOG `[Unreleased]` entry added.
- NFRs: no runtime external assets/fonts/trackers; no new dependencies
  (`OrbitControls` ships with three); strict TS + `import type`;
  Vitest covers pure camera math (arc/exit/fit) and rig structure only
  — never Three.js rendering.

Out of scope: gesture arbitration / tap-vs-drag rule (#23 — arcs and
mode hooks stay compatible, no tap handling added here), bubbles +
caustics (#24), the Phase 1 definition-of-done verification gate on a
real iPad (#25 — manual/tablet/visual checks deferred there),
Phase 3 HUD and Day/Night toggle, fish/decor (Phases 2/4).

## Context

- Baseline commit (`P1_BASE` for Phase 1): `250b32b`
- Branch / PR / issue: `feat/kid-proof-camera-22` /
  https://github.com/toanle88/Aquarium/issues/22 (parent #19)

## Plan

### Phase 1: Kid-proof camera in world/ — pure arc/exit/fit math, OrbitControls rig, main wiring, spec

- [ ] `P1-T1` Persist this plan — deliverable: `docs/features/kid-proof-camera.md`;
  verify: `git diff --check`; commit: `docs(features): persist kid-proof camera plan [P1-T1]`
- [x] `P1-T2` Add pure camera math — deliverable: `src/world/camera.ts`
  (target/arc/margin constants, `glassExitDistance`,
  `minimumOutsideGlassDistance`, `isCameraOutsideGlass`,
  `fitCameraDistance`, `maxCameraDistanceForAspect`), `src/world/camera.test.ts`;
  verify: `pnpm vitest run src/world/camera.test.ts` + typecheck;
  commit: `feat(world): add kid-proof camera arc, exit-distance and framing math [P1-T2]`
- [x] `P1-T3` Build the OrbitControls rig — deliverable: `src/world/camera.ts`
  (`TankCameraRig` Entity: dynamic per-frame minDistance, post-update
  outside-glass clamp, reduced-motion damping toggle, `frameTank` /
  `setViewportAspect`, idempotent `dispose`), rig tests in
  `src/world/camera.test.ts`, exports in `src/world/index.ts`;
  verify: `pnpm vitest run src/world/camera.test.ts` + lint + typecheck;
  commit: `feat(world): add constrained OrbitControls tank camera rig [P1-T3]`
- [x] `P1-T4` Wire the rig in the composition root — deliverable:
  `src/main.ts` (create rig from `TankScene.camera` + canvas +
  `matchMedia('(prefers-reduced-motion: reduce)')`, register on the
  loop, feed resize aspect, initial framing); verify:
  `pnpm lint && pnpm typecheck && pnpm test && pnpm build`;
  commit: `feat(world): wire kid-proof camera into composition root [P1-T4]`
- [x] `P1-T5` Docs/spec for the camera — deliverable:
  `docs/specs/tank-scene.md`, `ROADMAP.md`, `CHANGELOG.md`; verify:
  `pnpm format` + link/frontmatter check;
  commit: `docs(specs): document kid-proof camera constraints and framing [P1-T5]`
- [x] `P1-T6` Record five-gate results and close plan — deliverable: this file;
  verify: all gates PASS; commit: `docs(features): complete kid-proof camera after quality gates [P1-T6]`
- [x] `P1-R1` Rework: remove hot-path allocations (scalar exit-distance core, allocation-free fit loops, `setReducedMotion` disposed guard) + spec note on arc-extreme fit vs `maxDistance` — deliverable: `src/world/camera.ts`, `docs/specs/tank-scene.md`, this file;
  verify: `pnpm lint && pnpm typecheck && pnpm test && pnpm build` + re-run all five gates;
  commit: `fix(world): remove per-frame allocations from camera clamp [P1-R1]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-26 | Scoped to sub-issue #22 only; single feature Phase 1 | #23–#26 are separate sub-issues of #19 with their own criteria | Gesture arbitration stays #23; manual iPad/60 FPS verification stays #25 |
| 2026-12-26 | Direction-aware minDistance (per-frame exit distance + margin, enforced after `controls.update()`) instead of a scalar bound | Scalar half-width (5) does not guarantee outside-glass on corner rays (corner distance ≈6.55); a scalar ≥ max-exit over the arc would over-restrict front zoom. Issue #22 explicitly allows azimuth-aware limits | REQ-3; numbers recorded in spec (P1-T5) |
| 2026-12-26 | `TankScene.camera` kept as the plain starting camera; rig attaches controls to it in `main.ts` | Smallest diff; `TankScene` stays DOM-free and testable in Node, rig owns the canvas listeners | P1-T3/P1-T4; tank-scene spec notes the split |
| 2026-12-26 | `fitCameraDistance` is orientation-specific (defaults to start azimuth/polar); resize re-fits from the camera's current orientation | Worst-case-over-the-arc fit framed the start view at ≈19.7 units (tank tiny); the fit rule is about the view on screen, and each orientation has an exact fit distance (verified by frustum projection in tests) | REQ-4; `maxDistance` = 1.45 × start-view fit |
| 2026-12-26 | Rework `P1-R1`: scalar-component exit-distance core (no per-frame `Vector3` allocation in `ensureCameraOutsideGlass`/`isCameraOutsideGlass`), allocation-free fit loops, disposed guard in `setReducedMotion`; spec notes the arc-extreme fit vs `maxDistance` bound | Gate 5 (code review) found a hot-path allocation violating REQ-6, plus minor cleanups | REQ-4/REQ-6; spec framing note in same commit |

## Spec updates

- [x] `docs/specs/tank-scene.md` updated for implemented behavior; metadata
  (`last_verified`, `verified_at_commit`, `source_files`) bumped; ROADMAP
  Phase 1 kid-proof-camera box ticked; CHANGELOG entry added

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .agents/skills/build-feature/SKILL.md Step 4. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-1..7 mapped to diff 250b32b..2863342: rig+target/pan/damping (`src/world/camera.ts` TankCameraRig, `src/main.ts` wiring) REQ-1; ±60°/55°–90° arc constants + tests REQ-2; direction-aware exit+0.6 min enforced per frame, corner-ray sweep test REQ-3; `fitCameraDistance` frustum-projection test at arc extremes + resize push-out test REQ-4; reduced-motion query tests REQ-5; idempotent dispose/no-op update tests REQ-6; spec/ROADMAP/CHANGELOG REQ-7. No scope creep: no #23 taps, #24 atmosphere, HUD, or fish. |
| 2. Test Quality Check | PASS | `pnpm test`: 8 files, 101 tests passed (25 new camera tests: axis/corner exit distances, arc-extreme outside-glass sweep, frustum-fit projection for aspects 16:9…1:2 at 9 orientations, rig constraints/framing/minDistance/resize/reduced-motion/dispose). No skipped/disabled tests (grep clean). Math/structure only — no Three.js rendering tests per repo rule. Re-run after P1-R1: still 101 passed, camera file 25/25. |
| 3. Standard Quality Check | PASS | `pnpm lint` exit 0; `pnpm typecheck` clean; `pnpm format` all files pass; `pnpm build` succeeded (pre-existing three.js chunk-size warning only). Node v22 engine warning only (repo pins >=24; commands still ran). Plan ticked per task in own commits; spec metadata bumped to `2863342`. |
| 4. Security Review | PASS | Independent subagent review + diff greps: no secrets, eval/innerHTML, external runtime URLs, trackers, localStorage changes, or purchase prompts in added `src/` lines; only imports are existing `three` + internal modules; `package.json`/`pnpm-lock.yaml` untouched (OrbitControls ships with three). Numeric inputs sanitized (`safeAspect`/`safeFovDegrees`/`safeMargin`). No issues at any severity. |
| 5. Code Review | PASS (after rework) | Cycle 1 FAIL: per-frame `new THREE.Vector3` in `ensureCameraOutsideGlass` violated REQ-6 → rework `P1-R1` (2863342) added the scalar-component exit core, allocation-free fit loops, and a `setReducedMotion` disposed guard. Cycle 2 independent re-review PASS: remaining `new Vector3` are one-time field initializers; behavior unchanged (25/25 camera tests); no new blocking issues. Non-blocking notes deferred below. |

## Completion

- Status: done
- Key commits: P1-T1 15d692b, P1-T2 931c294, P1-T3 1a17fbb, P1-T4 5e329aa, P1-T5 da4482f, P1-R1 2863342, P1-T6 this commit
- Domain spec(s): [`docs/specs/tank-scene.md`](../specs/tank-scene.md)
- Follow-ups: #23 gesture arbitration, #24 atmosphere, #25 verification gate (incl. real-iPad framing/60 FPS — manual visual check still outstanding by design), #26 docs sweep. Non-blocking review notes: fake-DOM tests do not exercise real pointer/wheel input; fit-box plinth dimensions duplicate `tank-scene.ts` geometry (drift would silently affect framing — cross-check test worth adding in #26); at arc extremes landscape fit (≈19.7) exceeds `maxDistance` (≈18.9) so corners may crop slightly (documented in spec).
