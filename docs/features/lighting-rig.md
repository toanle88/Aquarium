---
status: done
feature: lighting-rig
roadmap_ref: "Phase 1, https://github.com/toanle88/Aquarium/issues/21 (parent #19)"
last_verified: 2026-12-26
verified_at_commit: 3fc6fbd
source_files:
  - src/world/lighting.ts
  - src/world/tank-scene.ts
  - src/world/index.ts
  - src/main.ts
---

# Feature: Lighting rig — warm top-down day lighting (#21)

## Goal

Extract the tank's day lights into a dedicated rig in `src/world/` with a
warm top-down key light and soft ambient fill, exposed so Phase 3 can dim
them for the "Night Lamp" mode without a rewrite. Decide and record the
shadow policy up front (shadow maps are costly on iPad: none, with cheap
blob shadows preferred later if grounding is needed).

## Acceptance criteria

- [x] REQ-1: A lighting rig built in `src/world/` (not `main.ts`): warm
  top-down directional key aimed at the tank centre plus warm ambient fill;
  day values match the look already shipped in #20.
- [x] REQ-2: The rig is exposed for Phase 3: `TankScene.lighting` (the rig)
  and the existing `TankScene.lights` group stay reachable, and
  `setMode('day' | 'night')` dims/recolours both lights to a preset —
  Phase 3's toggle calls this instead of rewiring lights.
- [x] REQ-3: Shadow policy decided and recorded in the tank-scene spec:
  **no shadow maps** (`castShadow` false on every light, now and by
  default); if fish/decor need grounding later, use cheap blob shadows —
  revisit only with measured 60 FPS evidence on a mid-range iPad.
- [x] REQ-4: `TankScene` keeps working unchanged for callers (same
  `lights` group in the scene, idempotent `dispose()` still tears the
  scene down leaks-free); no UI, HUD, or night-toggle wiring in this slice.
- [x] REQ-5: Living spec `docs/specs/tank-scene.md` updated (lights +
  shadow policy, metadata bumped) and the ROADMAP Phase 1 lighting-rig
  box ticked in this PR.
- NFRs: no per-frame allocations (static preset application only, never in
  `update()`); no shadow maps; no runtime external assets/fonts/trackers;
  strict TS + `import type`; Vitest covers rig structure/presets/policy
  only — never Three.js rendering.

Out of scope: the Phase 3 Day/Night HUD toggle and bedtime message, the
fish sleeping state (Phase 2), constrained camera (#22), gesture
arbitration (#23), bubbles/caustics (#24), Phase 1 verification gate
(#25), final docs sweep (#26).

## Context

- Baseline commit (`P1_BASE` for Phase 1): `dff9f30`
- Branch / PR / issue: `feat/lighting-rig-21` /
  https://github.com/toanle88/Aquarium/issues/21 (parent #19)

## Plan

### Phase 1: Lighting rig in world/ — warm top-down day lights, day/night presets, shadow policy

- [x] `P1-T1` Persist this plan — deliverable: `docs/features/lighting-rig.md`;
  verify: `git diff --check`; commit: `docs(features): persist lighting rig plan [P1-T1]`
- [x] `P1-T2` Build the lighting rig — deliverable: `src/world/lighting.ts`,
  `src/world/lighting.test.ts`; verify: `pnpm vitest run src/world/lighting.test.ts` + typecheck;
  commit: `feat(world): add warm top-down lighting rig with day/night presets [P1-T2]`
- [x] `P1-T3` Wire the rig into TankScene — deliverable: `src/world/tank-scene.ts`,
  `src/world/index.ts`, `src/main.ts` (only if a comment/compat touch is needed),
  `src/world/tank-scene.test.ts`; verify: `pnpm lint && pnpm typecheck && pnpm test`;
  commit: `feat(world): wire lighting rig into tank scene [P1-T3]`
- [x] `P1-T4` Docs/spec for the rig and shadow policy — deliverable:
  `docs/specs/tank-scene.md`, `ROADMAP.md`, `CHANGELOG.md`; verify:
  `pnpm format` + link/frontmatter check;
  commit: `docs(specs): document lighting rig and shadow policy [P1-T4]`
- [x] `P1-T5` Record five-gate results and close plan — deliverable: this file;
  verify: all gates PASS; commit: `docs(features): complete lighting rig after quality gates [P1-T5]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-26 | Scoped to sub-issue #21 only; single feature Phase 1 | #22–#26 are separate sub-issues of #19 with their own criteria | Presets ship now so #21's "exposed for Phase 3" is testable; the toggle UI stays Phase 3 |

## Spec updates

- [x] `docs/specs/tank-scene.md` updated for implemented behavior; metadata
  (`last_verified`, `verified_at_commit`, `source_files`) bumped; ROADMAP
  Phase 1 lighting-rig box ticked; CHANGELOG entry added

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .agents/skills/build-feature/SKILL.md Step 4. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-1..5 mapped to diff dff9f30..baa799a: `src/world/lighting.ts` (warm top-down day rig, day/night presets), `TankScene.lighting` + kept `TankScene.lights` group, `setMode` switching covered by tests, no-shadow policy in `docs/specs/tank-scene.md`, ROADMAP lighting-rig box ticked. No scope creep: no HUD/toggle/camera/bubbles (#22–#24, Phase 3 stay out). |
| 2. Test Quality Check | PASS | `pnpm test`: 7 files, 76 tests passed (4 new lighting tests: day values/top-down placement, shadow policy incl. custom presets, night dim + day restore, preset registry; +1 TankScene rig-wiring test). No skipped/disabled tests (grep clean); structure/preset assertions only, no Three.js rendering tests per repo rule. |
| 3. Standard Quality Check | PASS | `pnpm lint` exit 0; `pnpm typecheck` clean; `pnpm format` all files pass; `pnpm build` succeeded (pre-existing three.js chunk-size warning only). Node v22 engine warning only (repo pins >=24; commands still ran). Plan ticked per task in own commits; spec metadata bumped to `3fc6fbd`. |
| 4. Security Review | PASS | Diff grep for secrets/eval/innerHTML/external runtime URLs/trackers/`castShadow = true`: only doc mentions + the issue URL in plan frontmatter. No runtime external assets, no localStorage/tracker changes, `package.json`/`pnpm-lock.yaml` untouched (0-line diff), no secrets. |
| 5. Code Review | PASS | Self-review of dff9f30..HEAD: rig is a separate cohesive module, `TankScene.lights` alias preserves #20 callers, `setMode`/`applyPreset` are instant allocation-free preset applications (never in `update()`), key target added to the group so its matrix updates, `applyPreset` re-asserts `castShadow = false`, dispose path unchanged (lights group removed via existing scene teardown, idempotent test still passes). Manual visual/60 FPS verification deferred to #25 per roadmap split. |

## Completion

- Status: done
- Key commits: P1-T1 0f1666f, P1-T2 a92bccb, P1-T3 3fc6fbd, P1-T4 baa799a, P1-T5 this commit
- Domain spec(s): [`docs/specs/tank-scene.md`](../specs/tank-scene.md)
- Follow-ups: Phase 3 Day/Night toggle uses `setMode`; #22 camera, #23 gestures, #24 atmosphere, #25 verification, #26 docs sweep
