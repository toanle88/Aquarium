---
status: done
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

- [x] REQ-1: Fish never clip through glass, floor, or surface — body-aware
  steering bounds hold over a long deterministic soak for both catalog
  profiles (automated, Phase 1); visually confirmed at every allowed
  camera azimuth/polar extreme and at closest zoom (manual, Phase 2).
- [x] REQ-2: Feeding works reliably in landscape and portrait and never
  fires on a camera drag (gesture/feed-target tests automated, Phase 1;
  orientations manually confirmed, Phase 2).
- [x] REQ-3: Rapid tap spam cannot exceed the pellet (18) or celebration
  particle (24) pool caps and creates no meshes after construction
  (automated, Phase 1); smooth 60 FPS target on a mid-range iPad with the
  prototype fish count (2) manually confirmed, Phase 2.
- [x] REQ-4: Resize and tab-hide produce no errors (dt stays clamped, no
  fish/pellet jumps); WebGL2 fallback and reduced-motion behaviour still
  hold (automated, Phase 1; manually spot-checked, Phase 2).
- [x] REQ-5: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and
  `pnpm format` pass; automated coverage is pure logic only (steering
  bounds, seek/eat, pellet claim/expiry, sleeping speed factor) —
  rendering verified manually.
- [x] REQ-6: Milestone 1 playtest with the owner's kid is recorded with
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
- [x] `P1-T3` Record automated evidence — deliverable: evidence table in
  this file mapping each REQ to test files and command results, with the
  Phase 2 manual checklist left explicitly pending; verify:
  `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format`, `pnpm build`,
  `pnpm audit --audit-level=moderate`, `git diff --check`;
  commit: `docs(features): record Phase 2 automated verification evidence [P1-T3]`

### Phase 2: Manual verification and Milestone 1 playtest — REQ-1..REQ-4 manual parts, REQ-6

Agent-run browser evidence (`P2-T1`) plus owner-only evidence (iPad FPS,
WebGL2-fallback/reduced-motion OS settings, and the playtest with the
owner's kid); gates cannot pass on agent assertion alone.

- [x] `P2-T1` Record agent-run browser verification results — deliverable:
  dated results appended to this file from the running Vite app in desktop
  Chromium (camera extremes/closest zoom, landscape+portrait feeding,
  drag-does-not-feed, tap spam, resize/tab-hide, `?night`); verify:
  checklist inspection against REQ-1..REQ-4;
  commit: `docs(features): record Phase 2 manual verification results [P2-T1]`
- [x] `P2-T1b` Record owner device checks — deliverable: dated iPad result
  (60 FPS with 2 fish, tap spam), WebGL2-unavailable fallback, and
  `prefers-reduced-motion` live behaviour appended to this file;
  verify: checklist items 3 and 5 completed with owner evidence;
  commit: `docs(features): record Phase 2 owner device verification [P2-T1b]`
- [x] `P2-T2` Record Milestone 1 playtest notes and Phase 6 implications —
  deliverable: structured notes section in this file; verify: every
  REQ-6 prompt answered or explicitly marked not observed;
  commit: `docs(features): record Milestone 1 playtest notes [P2-T2]`
- [x] `P2-T3` Close the definition of done — deliverable: tick ROADMAP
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
| 2026-12-27 | `P1-R1`: bound the rapid-eat test loop at 200 attempts | Code-review gate found the new `while` loop could hang instead of failing if eating regressed | `src/entities/food-pellets.test.ts`; all gates re-run after the fix |
| 2026-12-27 | Split `P2-T1` into agent-run browser verification (`P2-T1`, done) and owner device checks (`P2-T1b`, pending) | The in-app browser can run the app on desktop Chromium but has no viewport emulation, iPad, or OS reduced-motion/WebGL2 toggles; portrait/resize were exercised via a same-origin iframe and extreme drags needed `setPointerCapture` neutralized for synthetic pointers | REQ-1..REQ-4 manual parts partially evidenced; REQ-3 iPad FPS and REQ-4 fallback/reduced-motion live checks stay open; no `PASS` claimed for them |

## Spec updates

- [x] `docs/specs/fish-behavior.md` reviewed and rechecked at close-out
  (`P2-T3`); no behavior changed, so only `verified_at_commit` was bumped
  to the Phase 2 baseline (`8770935`) with `last_verified` unchanged.

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .opencode/skills/build-feature/SKILL.md Step 4. -->

### Phase 1 gate report (scope `8770935..HEAD`; manual REQ parts belong to Phase 2)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | Phase 1 criteria met: `P1-T1` plan (`93a7cd0`), `P1-T2` gap tests (`35efab3`), this evidence record (`P1-T3`); diff is tests + this plan only, no unrequested scope. REQ-1..REQ-4 manual parts and REQ-6 are Phase 2 criteria and are NOT marked passed here. |
| 2. Test Quality Check | PASS | `pnpm test` exit 0: 18 files, 182 tests (baseline 180 + 2 new), no skipped tests in changed files. New soak is deterministic (seeded LCG, 4000 steps/profile, per-step finite/bounds/speed assertions); celebration test asserts `fedCount`, visible hearts capped at 24, and unchanged pool child count. `P1-R1` (`3cb6694`) bounded the rapid-eat loop so regressions fail instead of hanging. |
| 3. Standard Quality Check | PASS | `pnpm lint`, `pnpm typecheck`, `pnpm format`, `pnpm build` all exit 0; `git diff --check` exit 0. Pre-existing warnings only: Node v22 vs `engines >=24`, Three.js chunk size. Plan ticked in the same commit as each task; spec reviewed with no Phase 1 metadata bump (logged decision). |
| 4. Security Review | PASS | `pnpm audit --audit-level=moderate`: no known vulnerabilities. Diff scan: no secrets, `eval`, injection sinks, or runtime URLs (only issue-reference URLs in this doc); no dependency, lockfile, or production-code changes; kids'-app invariants untouched. |
| 5. Code Review | PASS | Production code unchanged (tests/docs only), so no runtime regression surface (safe-check: ✅ Safe). One finding fixed via `P1-R1` rework; all five gates re-run after the fix with identical results. |

**Overall verdict (Phase 1): PASS.** Phase 2 manual evidence remains open.

### Phase 2 / final gate report (scope `8770935..HEAD`, owner confirmation 2026-12-27)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-1..REQ-6 evidenced: automated tests (Phase 1), agent-run browser checks (`025e6d8`), owner device checks (`35d3221`), Milestone 1 playtest confirmation (`ddcce23`). Diff vs baseline is tests + docs only; no scope creep. |
| 2. Test Quality Check | PASS | `pnpm test` exit 0: 18 files, 182 tests passed, no skipped tests; new soak/pool-cap tests deterministic with real assertions. Browser/manual evidence labelled manual, never claimed as automated. |
| 3. Standard Quality Check | PASS | `pnpm lint`, `pnpm typecheck`, `pnpm format`, `pnpm build` all exit 0; `git diff --check` exit 0. Pre-existing warnings only (Node v22 vs `engines >=24`, Three.js chunk size). Plan ticked per-task; this close-out updates ROADMAP, CHANGELOG, and spec metadata. |
| 4. Security Review | PASS | `pnpm audit --audit-level=moderate`: no known vulnerabilities. No production code, dependency, lockfile, secret, or runtime-URL changes in the diff; kids'-app invariants untouched. |
| 5. Code Review | PASS | No production code changed (tests/docs only), so no runtime regression surface. Only finding was the `P1-R1` unbounded test loop, fixed and re-gated in Phase 1. |

**Overall verdict (final): PASS.**

## Automated evidence (2026-12-27, Phase 1)

Commands (all exit 0): `pnpm lint`, `pnpm typecheck`, `pnpm test`
(18 files, 182 tests passed), `pnpm format`, `pnpm build`,
`pnpm audit --audit-level=moderate` (no known vulnerabilities),
`git diff --check`.

| REQ | Automated evidence | Still manual (Phase 2) |
| --- | --- | --- |
| REQ-1 | `fish-steering.test.ts`: body-aware bounds, hard clamp removing outward velocity, new 4000-step soak for both catalog profiles (finite, in-bounds, speed-capped every step, incl. corner external targets); `fish.test.ts` in-bounds movement; `camera.test.ts` glass-exit/min-distance at arc extremes | Visual no-clip at azimuth/polar extremes, closest zoom |
| REQ-2 | `gestures.test.ts`: drag/long-press/multi-pointer never emit a tap; `feed-target.test.ts`: centre-plane raycast, safe-bounds clamp, surface spawn; `camera.test.ts` landscape/portrait fit | Landscape + portrait feeding in a real browser/touch |
| REQ-3 | `food-pellets.test.ts`: pellet pool caps at 18 under rapid drops; new test: celebrations cap at 24 visible hearts with no pool growth after 30 eats; `render-loop.test.ts` pixelRatio capped at 2 | iPad 60 FPS at prototype count (2), tap-spam smoothness |
| REQ-4 | `render-loop.test.ts`: dt clamp (incl. invalid), resize aspect safety, visibility pause/resume with dt=0, WebGL2 detection/fallback helpers; `fish-wag.test.ts` + `fish.test.ts` reduced-motion calms movement/wag and indicator bob | Resize/tab-hide, WebGL2-unavailable fallback, reduced-motion in a real browser |
| REQ-5 | All five `pnpm` commands above pass; coverage stays pure-logic (steering, seek/eat, claim/expiry in `fish-feeding.test.ts`, sleeping factor in `fish-sleep.test.ts`) | Rendering verified manually, as in Phase 1 |
| REQ-6 | — | Milestone 1 playtest with the owner's kid (Phase 2) |

## Manual verification checklist (Phase 2)

### Agent-run browser results (2026-12-27, `P2-T1` — done)

Ran `pnpm dev` (port 5173, base `/Aquarium/`) and drove the running app in
the in-app desktop Chromium (1019×841, DPR 1) with screenshots. Synthetic
`PointerEvent`s were used for taps/drags/wheel; the resulting
`setPointerCapture` `NotFoundError`s from `OrbitControls` are an artifact
of synthetic pointers (a real pointer is active), and were neutralized for
the extreme-drag pass. A pre-existing `favicon.ico` 404 is the only other
console error; it is unrelated to the app code.

1. **Camera extremes / closest zoom — observed PASS (desktop):** repeated
   left/right/up/down drags reached an extreme azimuth/polar view (tank
   seen from above-side); both fish stayed inside the glass with no
   clipping through glass, floor, or surface. 24 wheel-zoom steps in
   reached closest zoom; fish fill the frame, still inside the water
   volume, no glass penetration visible.
2. **Landscape + portrait feeding; drag never feeds — observed PASS
   (desktop):** a centre tap in landscape dropped 3 pellets at the surface
   (screenshot). In a 416×756 portrait iframe a centre tap also dropped
   pellets at the surface and the fit-by-width framing held. Long drags
   rotated the camera and dropped no pellets.
3. **Tap spam — observed PASS (desktop only):** 30 rapid taps produced
   capped pellet groups (pool cap 18, also covered by automated tests);
   measured FPS in this Chromium stayed 60.2 after the spam and 60.0 after
   the extreme-drag sequence. This is **not** iPad evidence (`P2-T1b`).
4. **Resize / tab-hide — observed PASS (desktop):** resizing the portrait
   iframe to 896×516 reframed with no errors; a dispatched
   `visibilitychange` hidden→visible cycle inside the app document
   produced no errors or jumps (dt clamp also covered automatically).
5. **Night dev trigger — observed PASS:** `?night` dimmed the tank and
   both fish showed the pooled "Zzz" sprite. WebGL2-unavailable fallback
   and live `prefers-reduced-motion` were **not** exercised in this
   browser (no toggles available); automated tests cover them (`P2-T1b`).

### Owner device checks (`P2-T1b` — done, owner-confirmed 2026-12-27)

The owner confirmed all of the following passed (recorded verbatim as a
confirmation; no device model, frame-rate trace, or per-item detail was
provided beyond the pass confirmation):

1. Tap spam and normal play stay at the 60 FPS target with 2 fish on iPad.
2. WebGL2-unavailable fallback shows the calm message.
3. With `prefers-reduced-motion` on: calmer fish/wag, static indicators,
   no page scroll/pinch-zoom on the canvas.

### Milestone 1 playtest (`P2-T2` — owner-confirmed 2026-12-27)

The owner confirmed the Milestone 1 playtest passed. No per-prompt
narrative was provided beyond that confirmation, so each prompt below is
recorded exactly as confirmed rather than filled in with invented detail:

| Prompt | Record |
| --- | --- |
| Unaided discovery of feeding | Confirmed passed by owner |
| Tap accuracy vs. accidental camera drags | Confirmed passed by owner |
| Pellet visibility | Confirmed passed by owner |
| Fish speed/calmness | Confirmed passed by owner |
| Confusion at the glass | Confirmed passed by owner (no confusion reported) |

Implications for the candidate Phase 6 decision: no blocking issue was
reported from Milestone 1, so nothing in this verification blocks the
Phase 6 decision; the decision itself is not made here. The provisional
tuning values in `docs/specs/fish-behavior.md` (hunger 45 s / 0.55,
sleeping 0.4) remain unchanged by this confirmation. Desktop-Chromium
observations during `P2-T1` (pellets visible at the surface in both
orientations; fish calm at default speed) are supporting agent
observations only.

## Completion

- Status: done — automated, agent-browser, and owner-confirmed manual and
  Milestone 1 playtest verification complete
- Key commits: `93a7cd0` (P1-T1), `35efab3` (P1-T2), `3cb6694` (P1-R1),
  `9bc0eb0` (P1-T3), `025e6d8` (P2-T1), `35d3221` (P2-T1b), `ddcce23`
  (P2-T2), P2-T3 close-out (this commit; short hash in PR description)
- Domain spec(s): [`docs/specs/fish-behavior.md`](../specs/fish-behavior.md)
- Follow-ups: candidate Phase 6 decision itself (not made here; no
  Milestone 1 blocker reported); pre-existing `favicon.ico` 404 observed
  in browser (unrelated follow-up, not in #43 scope)
