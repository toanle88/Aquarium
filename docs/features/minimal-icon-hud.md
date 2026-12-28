---
status: in-progress
feature: minimal-icon-hud
roadmap_ref: "Phase 3, https://github.com/toanle88/Aquarium/issues/58 (parent #55)"
last_verified: 2026-12-28
verified_at_commit: 5598208
source_files:
  - src/ui/hud-model.ts
  - src/ui/hud.ts
  - src/main.ts
---

# Feature: Minimal Icon HUD

## Goal

Build the minimal icon-based HUD in `ui/` following the concept layout
(issue #58, Phase 3 of #55; unblocked by #56 save/store wiring and #57
idle pearl economy): coin + pearl counters top-left, Happy Tank meter
top-center at its no-decor baseline, Day/Night + Mute top-right, and a
bottom dock with a working Feed toggle plus Shop/Decorate disabled
placeholders. `ui/` talks to the game through `state/` events and
public callbacks only, never entity internals.

## Acceptance criteria

- [ ] REQ-1: HUD layout per `docs/concepts/ui/01_main_tank.png` —
  counters top-left, Happy Tank meter top-center, Day/Night + Mute
  top-right, bottom dock (Feed; Shop + Decorate disabled placeholders
  until Phases 5/4). No Collection/Photo buttons, level badge, or
  Settings (deferred to candidate Phase 6 by
  `docs/specs/concept-decisions.md`).
- [ ] REQ-2: Kid-proof rules (`docs/standards/dom-ui.md`): real
  `<button>`s, ≥48px targets, `aria-label` on icon-only buttons,
  `aria-pressed` on Feed/Day-Night/Mute toggles, visible focus, inline
  SVG icons only (no external fonts/CDNs), counters never spam assistive
  tech (no per-change `aria-live`).
- [ ] REQ-3: Overlay container `pointer-events: none` with `auto` only
  on controls, so HUD chrome never blocks canvas taps; landscape +
  portrait layouts keep the tank centre unobstructed (Phase 1 camera
  already reserves 1.12× HUD headroom).
- [ ] REQ-4: Feed toggle switches `GestureArbiter` to `interact` mode
  (feeding taps never orbit); tapping Feed again exits to `view` mode
  (camera never locked); active state visibly highlighted.
- [ ] REQ-5: Counters render live `TankStore` state (initial
  `getSave()` + `changed` events); Day/Night and Mute `aria-pressed`
  reflect the store, and their clicks persist through the store
  mutators. Lighting/sleeping/bedtime message (#59) and audio gain
  (#60) effects are deferred — see Decisions.
- [ ] REQ-6: Living spec `docs/specs/hud.md`, `docs/README.md` index
  row, `docs/ARCHITECTURE.md` current-state, `docs/specs/save-data.md`
  wiring note, ROADMAP Phase 3 HUD checkbox, and `CHANGELOG.md`
  `[Unreleased]` updated; spec frontmatter metadata bumped.
- NFRs: zero-stress (positive-only display, nothing punishing),
  `localStorage`-only via the existing `TankStore` (no new persistence,
  no new dependencies), no trackers/CDNs/external assets, event-driven
  (no per-frame HUD work), `prefers-reduced-motion` respected in CSS,
  DOM removed + listeners dropped on `pagehide` dispose.

Out of scope: day/night effects — lighting dim, sleeping fish,
bedtime message, apply-before-first-frame, `?night` removal (#59);
Web Audio + audible mute (#60); shop/decor behaviour (Phases 5/4);
nicknames, Tap the Glass (Phase 5); levels/Collection/Photo/Settings
(candidate Phase 6); decoration-driven Happy Tank multiplier (Phase 4
sets the live value via the HUD setter).

## Context

- Baseline commit (`P1_BASE` for the first phase): `5598208`
- Branch / PR / issue: `feat/58-minimal-icon-hud` /
  https://github.com/toanle88/Aquarium/issues/58 (parent #55)

## Plan

### Phase 1: HUD model, DOM overlay, store wiring

- [ ] `P1-T1` Persist this feature plan — deliverable:
  `docs/features/minimal-icon-hud.md`; verify: frontmatter present,
  `git diff --check`; commit:
  `docs(features): persist minimal icon HUD plan [P1-T1]`
- [x] `P1-T2` Add pure HUD view-model rules in `ui/` — deliverable:
  `src/ui/hud-model.ts` (counter formatting, Happy Tank hearts for a
  multiplier, toggle derivations: feed active → gesture mode, theme →
  night pressed, muted → mute pressed); verify: `pnpm typecheck` +
  `pnpm lint`; commit: `feat(ui): add pure HUD view-model rules [P1-T2]`
- [x] `P1-T3` Cover the HUD model with pure-logic tests — deliverable:
  `src/ui/hud-model.test.ts` (counter grouping/floor/clamps, hearts at
  ×0/×1/×2/overflow/invalid, toggle derivations); verify:
  `pnpm test src/ui/hud-model.test.ts`; commit:
  `test(ui): cover HUD counter and toggle derivations [P1-T3]`
- [ ] `P1-T4` Build the `TankHud` DOM overlay + styles — deliverable:
  `src/ui/hud.ts` (counters, Happy Tank meter, Day/Night + Mute,
  Feed/Shop/Decorate dock, inline SVG, store-driven setters, idempotent
  `dispose()`), `src/ui/index.ts` re-exports, HUD section in
  `src/style.css` (≥48px targets, focus-visible, reduced-motion);
  verify: `pnpm lint` + `pnpm typecheck` + `pnpm build`; commit:
  `feat(ui): add TankHud DOM overlay [P1-T4]`
- [ ] `P1-T5` Wire the HUD in `main.ts` — deliverable: `src/main.ts`
  (HUD created after the store load, initial render from `getSave()`,
  `TankStore` subscription, Feed → `GestureArbiter.setMode`,
  Day/Night/Mute clicks → store mutators, HUD disposed on `pagehide`
  after the store flush); verify: `pnpm lint`, `pnpm typecheck`,
  `pnpm test`, `pnpm build`; commit:
  `feat(main): wire HUD counters and Feed toggle [P1-T5]`
- [ ] `P1-T6` Update living specs and roadmap — deliverable:
  `docs/specs/hud.md` (new), `docs/README.md` index row,
  `docs/ARCHITECTURE.md` current-state/source files,
  `docs/specs/save-data.md` wiring note (HUD call site landed),
  `ROADMAP.md` Phase 3 HUD box ticked, `CHANGELOG.md` `[Unreleased]`
  entry; verify: links/frontmatter, `git diff --check`, `pnpm format`;
  commit: `docs(hud): document minimal icon HUD and tick roadmap [P1-T6]`
- [ ] `P1-T7` Run all five quality gates and record completion
  (rework loops as needed) — deliverable: gate report + Completion in
  this file, `status: done`; verify: `pnpm lint && pnpm typecheck &&
  pnpm test && pnpm build` on `5598208..HEAD`; commit:
  `docs(features): complete minimal icon HUD after quality gates [P1-T7]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-28 | Single phase (no Phase 2 / CONTINUE split) | Issue #58 is one cohesive sub-issue milestone: the DOM overlay without store/Feed wiring is dead UI, and the wiring needs it (same call as #56/#57) | P1 only |
| 2026-12-28 | Day/Night + Mute clicks persist via store mutators in #58; lighting/sleeping/message (#59) and audio gain (#60) deferred | #58 requires the buttons with `aria-pressed`; #59/#60 own the effects. Persist-only wiring keeps pressed state truthful (single source = store) without scope creep; the interim day-scene/night-pressed mismatch is corrected by #59 | REQ-5, P1-T5, hud spec |
| 2026-12-28 | HUD owns Feed toggle state; store owns theme/muted display | No save field exists for feed mode; theme/muted already persist in the store. Feed clicks flip HUD state + callback to `main.ts`; Day/Night/Mute clicks only emit callbacks and render from store events | REQ-4/REQ-5, P1-T2/T4/T5 |
| 2026-12-28 | Shop/Decorate placeholders use the `disabled` attribute (+ `aria-disabled`) | The issue demands "no dead focusable actions": native `disabled` removes them from tab order and click handling entirely, which `aria-disabled` alone would not | REQ-1/REQ-2, P1-T4 |
| 2026-12-28 | Happy Tank baseline renders 1 of 3 hearts at ×1 (provisional scale) | The meter ships at the no-decor baseline until Phase 4 defines the live scale; hearts are kid-legible and positive-only. Phase 4 drives the real value via `setHappyTankMultiplier` | REQ-1, P1-T2/T4, hud spec |
| 2026-12-28 | HUD styles live in `src/style.css`; no jsdom dependency | `style.css` is the existing global shell stylesheet; Vitest runs in Node (`environment: 'node'`) and prior features added no dependencies — pure model is test-covered, DOM rendering follows the manual-verification pattern (Phase 3 gate #61) | P1-T3/T4, gates 2/5 |
| 2026-12-28 | Counters are plain text (icons `aria-hidden`, no `aria-live`) | Issue forbids per-change live regions; numbers remain readable by assistive tech on demand without spam | REQ-2, P1-T4 |

## Spec updates

- [ ] `docs/specs/hud.md` created for implemented behavior; metadata (`last_verified`, `verified_at_commit`, `source_files`) set — delivery record stays in this file, behavior rules in the spec

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .agents/skills/build-feature/SKILL.md Step 4. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 2. Test Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 3. Standard Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 4. Security Review | PASS / FAIL / NEEDS MANUAL CHECK | |
| 5. Code Review | PASS / FAIL / NEEDS MANUAL CHECK | |

## Completion

- Status: in progress
- Key commits: pending
- Domain spec(s): `docs/specs/hud.md` (planned)
- Follow-ups: #59 day/night effects + `?night` removal; #60 audio +
  audible mute; Phase 4 live Happy Tank multiplier; manual browser
  playtest belongs to the Phase 3 verification gate (#61).
