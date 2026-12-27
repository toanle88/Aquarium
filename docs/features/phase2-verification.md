---
status: in-progress
feature: phase2-verification
roadmap_ref: "Phase 2, https://github.com/toanle88/Aquarium/issues/43"
last_verified: 2026-12-27
verified_at_commit: 8770935
source_files:
  - src/core/render-loop.ts
  - src/core/webgl.ts
  - src/entities/fish.ts
  - src/entities/fish.test.ts
  - src/entities/food-pellets.ts
  - src/entities/food-pellets.test.ts
  - src/systems/fish-feeding.ts
  - src/systems/fish-feeding.test.ts
  - src/systems/fish-hunger.ts
  - src/systems/fish-hunger.test.ts
  - src/systems/fish-sleep.ts
  - src/systems/fish-sleep.test.ts
  - src/systems/fish-steering.ts
  - src/systems/fish-steering.test.ts
  - src/systems/fish-wag.ts
  - src/systems/fish-wag.test.ts
  - src/world/camera.ts
  - src/world/camera.test.ts
  - src/world/feed-target.ts
  - src/world/feed-target.test.ts
  - src/world/gestures.ts
  - src/world/gestures.test.ts
  - docs/specs/fish-behavior.md
  - ROADMAP.md
---

# Feature: Phase 2 verification gate

## Goal

Verify the complete Phase 2 Living Fish Prototype against issue #43's
definition of done, mirroring the Phase 1 verification pattern (#25):
automated pure-logic evidence, a manual browser/iPad checklist, and the
Milestone 1 playtest record stored with this file.

## Acceptance criteria

- [ ] REQ-1: Fish never clip through glass, floor, or surface — body-aware
  steering bounds hold over a long deterministic soak for both catalog
  profiles (automated, Phase 1); visually confirmed at every allowed
  camera azimuth/polar extreme and at closest zoom (manual, Phase 2).
- [ ] REQ-2: Feeding works reliably in landscape and portrait and never
  fires on a camera drag (gesture/feed-target tests automated, Phase 1;
  orientations manually confirmed, Phase 2).
- [ ] REQ-3: Rapid tap spam cannot exceed the pellet (18) or celebration
  particle (24) pool caps and creates no meshes after construction
  (automated, Phase 1); smooth 60 FPS target on a mid-range iPad with the
  prototype fish count (2) manually confirmed, Phase 2.
- [ ] REQ-4: Resize and tab-hide produce no errors (dt stays clamped, no
  fish/pellet jumps); WebGL2 fallback and reduced-motion behaviour still
  hold (automated, Phase 1; manually spot-checked, Phase 2).
- [ ] REQ-5: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and
  `pnpm format` pass; automated coverage is pure logic only (steering
  bounds, seek/eat, pellet claim/expiry, sleeping speed factor) —
  rendering verified manually.
- [ ] REQ-6: Milestone 1 playtest with the owner's kid is recorded with
  structured notes (unaided discovery of feeding, tap accuracy vs.
  accidental camera drags, pellet visibility, fish speed/calmness,
  confusion at the glass), stored with this record, and fed into the
  candidate Phase 6 decision (manual, Phase 2 — owner-supplied).
- NFRs: no runtime behavior change (verification only; a discovered defect
  becomes a logged rework/fix, not silent scope creep); no trackers,
  external fonts/CDNs, secrets, or package-manager changes; manual-only
  evidence (browser rendering, iPad FPS, playtest) is labelled manual and
  never claimed as automated.

Out of scope: Phase 3+ features (HUD/Feed button, audio, economy,
persistence, nicknames), Tap the Glass, and any tuning change made
without playtest evidence. Tuning values (hunger 45 s / 0.55, sleeping
0.4) are provisional pending Milestone 1, per `docs/specs/fish-behavior.md`.

## Context

- Baseline commit (`P1_BASE` for the first phase): `8770935`
- Branch / PR / issue:
  https://github.com/toanle88/Aquarium/issues/43 (parent
  https://github.com/toanle88/Aquarium/issues/36, milestone Phase 2;
  depends on #37–#42, all merged into `main` at baseline)
- Domain spec: [`docs/specs/fish-behavior.md`](../specs/fish-behavior.md)
  (present truth; this file is the delivery/evidence record)
- Baseline reproduced 2026-12-27 before planning: `pnpm lint`,
  `pnpm typecheck`, `pnpm test` (18 files, 180 tests), `pnpm format`,
  `pnpm build` all exit 0. Node v22.22.1 warns against `engines >=24`
  (pre-existing); build emits the pre-existing Three.js chunk-size warning.

## Plan

### Phase 1: Automated verification gate — pure-logic evidence for REQ-1 (partial), REQ-2 (partial), REQ-3 (partial), REQ-4 (partial), REQ-5

- [ ] `P1-T1` Persist this verification plan — deliverable:
  `docs/features/phase2-verification.md`; verify: frontmatter and criteria
  inspection; commit: `docs(features): persist Phase 2 verification plan [P1-T1]`
- [x] `P1-T2` Close pure-logic coverage gaps found in audit — deliverable:
  deterministic long-run steering containment soak for both catalog
  profiles in `src/systems/fish-steering.test.ts`, and a rapid-eat
  celebration-pool cap/no-growth test in `src/entities/food-pellets.test.ts`;
  verify: `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm format`;
  commit: `test(fish): add Phase 2 verification soak and pool-cap coverage [P1-T2]`
- [ ] `P1-T3` Record automated evidence — deliverable: evidence table in
  this file mapping each REQ to test files and command results, with the
  Phase 2 manual checklist left explicitly pending; verify:
  `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format`, `pnpm build`,
  `pnpm audit --audit-level=moderate`, `git diff --check`;
  commit: `docs(features): record Phase 2 automated verification evidence [P1-T3]`

### Phase 2: Manual verification and Milestone 1 playtest — REQ-1..REQ-4 manual parts, REQ-6

Requires owner-supplied manual evidence (running app on browser/iPad and
the playtest with the owner's kid); gates cannot pass on agent assertion.

- [ ] `P2-T1` Record manual browser/iPad checklist results — deliverable:
  dated results appended to this file (camera extremes/closest zoom,
  landscape+portrait feeding, drag-does-not-feed, tap spam, resize /
  tab-hide, WebGL2 fallback, reduced motion, iPad 60 FPS with 2 fish);
  verify: checklist inspection against REQ-1..REQ-4;
  commit: `docs(features): record Phase 2 manual verification results [P2-T1]`
- [ ] `P2-T2` Record Milestone 1 playtest notes and Phase 6 implications —
  deliverable: structured notes section in this file; verify: every
  REQ-6 prompt answered or explicitly marked not observed;
  commit: `docs(features): record Milestone 1 playtest notes [P2-T2]`
- [ ] `P2-T3` Close the definition of done — deliverable: tick ROADMAP
  Phase 2 definition-of-done and Milestone 1 boxes only if evidence
  supports them, `CHANGELOG.md` `[Unreleased]` entry, final gate report
  and `status: done` here, `docs/specs/fish-behavior.md` metadata bumped
  (`last_verified`/`verified_at_commit`) if rechecked with no behavior
  change; verify: docs/link inspection, `git diff --check`;
  commit: `docs(project): close Phase 2 definition of done [P2-T3]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-27 | Split evidence into Phase 1 (automated) and Phase 2 (manual + playtest); Phase 1 gates judge only Phase 1 criteria | Rendering, iPad FPS, and the kid playtest cannot be executed by the agent; Phase 1 pattern (#25) labelled manual evidence separately | REQ-1..REQ-6 phase assignment; no gate may PASS a manual criterion on automated evidence alone |
| 2026-12-27 | Add only two tests in `P1-T2` (steering soak, celebration cap) instead of rewriting coverage | Audit found existing tests already cover steering bounds/clamp, seek/eat, claim/expiry, sleeping factor, gesture drag rule, dt clamp, WebGL2, reduced motion; the soak and the particle cap were the uncovered parts of REQ-1/REQ-3 | `src/systems/fish-steering.test.ts`, `src/entities/food-pellets.test.ts` |

## Spec updates

- [ ] `docs/specs/fish-behavior.md` reviewed; no behavior change in
  Phase 1, so no metadata bump until the Phase 2 close-out recheck
  (`P2-T3`) — or "N/A: <reason>" if superseded by a logged decision.

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .opencode/skills/build-feature/SKILL.md Step 4. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | NEEDS MANUAL CHECK | Pending Phase 1 execution |
| 2. Test Quality Check | NEEDS MANUAL CHECK | Pending Phase 1 execution |
| 3. Standard Quality Check | NEEDS MANUAL CHECK | Pending Phase 1 execution |
| 4. Security Review | NEEDS MANUAL CHECK | Pending Phase 1 execution |
| 5. Code Review | NEEDS MANUAL CHECK | Pending Phase 1 execution |

## Completion

- Status: in progress
- Key commits: none yet
- Domain spec(s): [`docs/specs/fish-behavior.md`](../specs/fish-behavior.md)
- Follow-ups: Phase 2 manual checklist and Milestone 1 playtest
  (owner-supplied evidence)
