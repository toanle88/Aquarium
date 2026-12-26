---
status: done
feature: gesture-arbitration
roadmap_ref: "Phase 1, https://github.com/toanle88/Aquarium/issues/23 (parent #19)"
last_verified: 2026-12-26
verified_at_commit: 145246a
source_files:
  - src/world/gestures.ts
  - src/world/gestures.test.ts
  - src/world/index.ts
  - src/main.ts
---

# Feature: Gesture arbitration — tap-vs-drag rule so OrbitControls does not swallow taps (#23)

## Goal

Decide and implement the tap-vs-drag rule now, before Phase 2 tap-to-feed and
Phase 4 decor taps exist: a single-pointer press within a distance/time
threshold counts as a tap, anything farther is a drag, and a mode switch
(`view` ↔ `interact`) enables/disables `OrbitControls` so gameplay taps/drags
are never swallowed by camera orbiting. The rule is recorded in the tank-scene
spec.

## Acceptance criteria

- [ ] REQ-1: Pure classifier decides `tap` vs `drag` vs `none` from
  start/end pointer position, start/end time, and active-pointer count, with
  exported threshold constants. Boundary (exactly-at-threshold) cases are
  testable; non-finite/multi-pointer inputs never classify as tap.
- [ ] REQ-2: Thresholds are kid-sized and recorded: `TAP_MAX_DISTANCE_PX`
  (CSS px of drift from press to release) and `TAP_MAX_DURATION_MS` (press
  duration), chosen for young children (sloppier than adult taps) and both
  overridable via options with sanitized fallbacks.
- [ ] REQ-3: Mode rule: `view` mode leaves `OrbitControls` enabled (drag
  orbits/zooms; a sub-threshold tap is still recognised on pointer-up);
  `interact` mode sets `controls.enabled = false` so feed/decor taps and
  drags reach gameplay handlers with zero camera movement. Switching mode
  cancels any in-progress press classification.
- [ ] REQ-4: `GestureArbiter` attaches to the canvas (the same element
  `OrbitControls` uses), emits taps via an `onTap` callback with the release
  position/duration/distance, cancels a pending tap on a second pointer,
  `pointercancel`, or a non-primary button, and never calls
  `preventDefault`/`stopPropagation` (it does not fight `OrbitControls` or
  future gameplay listeners on the same element).
- [ ] REQ-5: Lifecycle: `dispose()` is idempotent, removes every listener it
  added, and restores `controls.enabled = true` if the arbiter had disabled
  it; calls after dispose are no-ops. No per-frame work and no allocations on
  the pointer path beyond the tap event object itself.
- [ ] REQ-6: Wired in the composition root (`src/main.ts`) against the
  `TankCameraRig` controls in default `view` mode (Phase 2/3 will switch
  modes / subscribe taps); exported from `src/world/index.ts`.
- [ ] REQ-7: Living spec `docs/specs/tank-scene.md` gains a "Gesture
  arbitration" section (thresholds, mode rule, cancellation rules) with
  metadata bumped; ROADMAP Phase 1 gesture-arbitration box ticked;
  CHANGELOG `[Unreleased]` entry added.
- NFRs: no new dependencies (plain Pointer Events); no runtime external
  assets/trackers; strict TS + `import type`; Vitest covers the pure
  classifier and arbiter behaviour on a fake DOM element only — never
  Three.js rendering or real `OrbitControls` pointer handling.

Out of scope: tap-to-feed behaviour itself (Phase 2), decor drag/move
handling (Phase 4 — this feature only guarantees controls cannot swallow
those gestures and supplies the classifier/arbiter they will use), pinch
semantics beyond "a second pointer cancels the tap" (OrbitControls keeps
owning pinch-zoom in `view` mode), the Phase 1 definition-of-done iPad
verification (#25), atmosphere (#24).

## Context

- Baseline commit (`P1_BASE` for Phase 1): `9f0bacd`
- Branch / PR / issue: `feat/gesture-arbitration-23` /
  https://github.com/toanle88/Aquarium/issues/23 (parent #19)

## Plan

### Phase 1: Tap classifier + mode arbiter in world/ — pure rule, arbiter entity, main wiring, spec

- [x] `P1-T1` Persist this plan — deliverable: `docs/features/gesture-arbitration.md`;
  verify: `git diff --check`; commit: `docs(features): persist gesture arbitration plan [P1-T1]`
- [x] `P1-T2` Add pure tap classifier + arbiter — deliverable: `src/world/gestures.ts`
  (`TAP_MAX_DISTANCE_PX`, `TAP_MAX_DURATION_MS`, `classifyPointerGesture`,
  `isTapGesture`, `GestureMode`, `GestureArbiter` with mode gating,
  cancellation, idempotent `dispose`), `src/world/gestures.test.ts`;
  verify: `pnpm vitest run src/world/gestures.test.ts` + typecheck;
  commit: `feat(world): add tap-vs-drag gesture arbitration [P1-T2]`
- [x] `P1-T3` Wire the arbiter in the composition root — deliverable:
  `src/world/index.ts` (exports), `src/main.ts` (construct arbiter on the
  canvas with `cameraRig.controls`, default `view` mode; no tap consumer
  yet — Phase 2 subscribes);
  verify: `pnpm lint && pnpm typecheck && pnpm test && pnpm build`;
  commit: `feat(world): wire gesture arbiter into composition root [P1-T3]`
- [x] `P1-T4` Docs/spec for the rule — deliverable: `docs/specs/tank-scene.md`
  (Gesture arbitration section + metadata), `ROADMAP.md` (tick box),
  `CHANGELOG.md`; verify: `pnpm format` + link/frontmatter check;
  commit: `docs(specs): document gesture arbitration rule [P1-T4]`
- [x] `P1-R1` Rework: actually use `#activePointers` (a press only starts
  while it is the sole active pointer — fixes a right-button-first press
  letting a second pointer start a tap) and runtime-coerce `GestureMode`
  (`interact` only, else `view`) — deliverable: `src/world/gestures.ts`,
  `src/world/gestures.test.ts`, this file;
  verify: `pnpm lint && pnpm typecheck && pnpm test && pnpm build` + re-run all five gates;
  commit: `fix(world): guard gesture press start and coerce mode [P1-R1]`
- [x] `P1-T5` Record five-gate results and close plan — deliverable: this file;
  verify: all gates PASS (rework loop if any FAIL);
  commit: `docs(features): complete gesture arbitration after quality gates [P1-T5]`

## Decisions and changes

Log every mid-implementation change to scope, approach, or acceptance
criteria here **before or with** the commit that implements it. Requirement
changes need user confirmation.

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-26 | Scoped to sub-issue #23 only; single feature Phase 1 | #24–#26 are separate sub-issues of #19 with their own criteria | Atmosphere stays #24; manual iPad verification stays #25 |
| 2026-12-26 | Standalone `GestureArbiter` in `src/world/gestures.ts` taking a structural controls-like `{ enabled }`, composed in `main.ts`, instead of growing `TankCameraRig` | Keeps the camera rig DOM-listener surface unchanged, makes the mode rule testable without real `OrbitControls` input, and lets Phase 2/4 subscribe without touching the rig | REQ-3/REQ-4/REQ-6; tasks P1-T2/P1-T3 |
| 2026-12-26 | Thresholds: 16 CSS px drift, 600 ms max duration (both inclusive); over-duration without drift is `none` (long-press), over-drift is `drag` | Young kids press slower and driftier than adults; 16px is well under the 48px touch-target size so a tap on a button-sized target still counts, while 600ms excludes deliberate holds | REQ-1/REQ-2; numbers recorded in spec (P1-T4) |
| 2026-12-26 | Rework `P1-R1`: `#activePointers` gates press start (sole pointer only) and `GestureMode` is runtime-coerced (`interact` else `view`) | Gate 5 manual review found tracked-but-unread pointer state; Gate 4 flagged unvalidated mode from untyped callers (Low, fail-closed) | REQ-3/REQ-4; behavior/spec unchanged (already documented) |

## Spec updates

- [x] `docs/specs/tank-scene.md` updated for implemented behavior; metadata
  (`last_verified`, `verified_at_commit`, `source_files`) bumped; ROADMAP
  Phase 1 gesture-arbitration box ticked; CHANGELOG entry added

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .agents/skills/build-feature/SKILL.md Step 4. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-1..7 mapped to diff 9f0bacd..145246a: classifier + inclusive boundaries (`classifyPointerGesture`, boundary tests) REQ-1; 16px/600ms constants + override tests REQ-2; mode rule (`view` enabled / `interact` disabled, mode-switch cancels press) REQ-3; arbiter tap emission + second-pointer/`pointercancel`/non-primary cancellation, no `preventDefault` anywhere REQ-4; idempotent dispose/restore-controls tests REQ-5; `src/main.ts:61` wiring + `src/world/index.ts` exports REQ-6; tank-scene spec section + ROADMAP tick + CHANGELOG REQ-7. No scope creep: no feed/decor behaviour, no #24/#25 work. |
| 2. Test Quality Check | PASS | `pnpm test`: 9 files, 125 tests passed (24 new gesture tests: threshold boundaries ±1, diagonal drift, multi-pointer/NaN/Infinity/negative-duration, custom-threshold fallback, mode gating + invalid-mode coercion, tap payload, long-press, second-pointer/no-press-first cancellation, mode-switch cancellation, dispose/listener-removal). No skipped tests (grep clean). Pure logic + fake DOM only — no Three.js rendering tests per repo rule. Re-run after P1-R1: still 125 passed. |
| 3. Standard Quality Check | PASS | `pnpm lint` exit 0; `pnpm typecheck` clean; `pnpm format` all files pass; `pnpm build` succeeded (pre-existing three.js chunk-size warning only). Node v22 engine warning only (repo pins >=24; commands still ran). Plan ticked per task in own commits; spec metadata bumped. |
| 4. Security Review | PASS | Independent subagent review of 9f0bacd..37820c5 + post-rework diff grep: no injection sinks, secrets, network/storage, trackers, external assets, or purchase prompts in added `src/` lines; `package.json`/`pnpm-lock.yaml` untouched (0-line diff, plain Pointer Events, no new deps). One Low (unvalidated `GestureMode` from untyped callers, fail-closed) fixed in P1-R1 via `safeGestureMode` coercion. No issues at any severity remaining. |
| 5. Code Review | PASS (after rework) | Cycle 1 manual review (delegated subagent unavailable — usage limit; reviewed diff directly): `#activePointers` was tracked but never read, allowing a no-press first pointer (e.g. right-button) to let a second pointer start a tap → rework `P1-R1` (145246a) gates press start on sole-active-pointer and coerces mode; added regression tests. Cycle 2 re-review PASS: remaining `new`/`Set` uses are construction/event-time only (no per-frame path — arbiter is event-driven), dispose restores controls, `main.ts` pagehide ordering correct (arbiter before loop/rig disposal). No blocking issues remaining. |

## Completion

- Status: done
- Key commits: P1-T1 f4f844a, P1-T2 22caf82, P1-T3 0a097f1, P1-T4 37820c5, P1-R1 145246a, P1-T5 (this commit)
- Domain spec(s): [`docs/specs/tank-scene.md`](../specs/tank-scene.md)
- Follow-ups: Phase 2 subscribes `onTap` for tap-to-feed and switches to `interact` mode in feed mode; Phase 4 decor mode likewise; #24 atmosphere, #25 verification gate (incl. real-iPad tap feel — manual check still outstanding by design), #26 docs sweep. Non-blocking: fake-DOM tests do not exercise real `OrbitControls` pointer handling alongside the arbiter (composition is by registration order + the `enabled` flag, verified structurally only); Gate 5 cycle 1 was a manual review because the delegated reviewer hit a usage limit.
