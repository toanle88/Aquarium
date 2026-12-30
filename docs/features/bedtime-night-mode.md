---
status: done
feature: bedtime-night-mode
roadmap_ref: "Phase 3, https://github.com/toanle88/Aquarium/issues/59 (parent #55; blocked by #56/#58, both merged)"
last_verified: 2026-12-29
verified_at_commit: 1e77635
source_files:
  - src/ui/hud-model.ts
  - src/ui/hud.ts
  - src/main.ts
---

# Feature: Bedtime / Night Mode

## Goal

Wire the Day/Night toggle (issue #59, Phase 3 of #55) so it dims the
tank via `TankLightingRig.setMode('night')`, puts every loaded fish to
sleep via `FishEntity.setSleeping`, shows a gentle bedtime message,
persists `theme` through the existing `TankStore`, applies the saved
`theme` before the first frame (no day-flash on a night tank), and
removes the temporary `?night` dev trigger. Sleeping fish still wake
to feed and generate pearls; night is never a punishment.

## Acceptance criteria

- [x] REQ-1: Day/Night toggle drives lighting + sleeping together —
  `tank.lighting.setMode(theme)` and `fish.setSleeping(theme ===
  'night')` on all loaded fish, both on toggle and on initial load.
- [x] REQ-2: Gentle bedtime message — short English copy, shown only
  in night theme, `aria-live="polite"`, dismissed (cleared/hidden) on
  return to day; `aria-pressed` on the toggle stays store-driven (#58).
- [x] REQ-3: `theme` persists in the save via `TankStore.setTheme`
  (already; #56/#58) and the saved `theme` (plus `muted` HUD state) is
  applied before the first rendered frame — a night tank never flashes
  day first. No `AudioContext` is created on load (audible mute is
  #60; creating audio pre-gesture would violate the autoplay rule).
- [x] REQ-4: Temporary `?night` dev trigger removed from `src/main.ts`
  — the toggle replaces it; no other `?night` behavior remains.
- [x] REQ-5: Zero-stress preserved — sleeping fish still wake to feed
  (`setFeedingPellet` clears sleeping, #42) and still generate pearls
  (economy default, #57); night dimming never punishes or blocks play.
- [x] REQ-6: Living specs updated — `hud.md`, `fish-behavior.md`,
  `tank-scene.md`, `render-loop.md`, `save-data.md` wiring notes,
  ROADMAP Phase 3 bedtime box ticked, `CHANGELOG.md` `[Unreleased]`
  entry; spec frontmatter metadata bumped.
- NFRs: zero-stress, `localStorage`-only via existing `TankStore` (no
  new persistence/dependencies), no trackers/CDNs/external fonts,
  kid-proof UI (≥48px targets unaffected, `aria-live="polite"` only on
  the bedtime message — counters stay non-live, #58), event-driven
  (no per-frame work), `prefers-reduced-motion` respected (no new
  motion), no scene reloads.

Out of scope: Web Audio + audible mute (#60 — `muted` keeps
persisting/rendering only); shop/decor (Phases 5/4); re-sleeping a fish
that woke to feed until the next toggle (Phase 2 wake-to-feed behavior
in `fish-behavior.md` stands); a parent Settings/language toggle
(Phase 6 candidate).

## Context

- Baseline commit (`P1_BASE` for the first phase): `31d14ad`
- Branch / PR / issue: `feat/59-bedtime-night-mode` /
  https://github.com/toanle88/Aquarium/issues/59 (parent #55)

## Plan

### Phase 1: Bedtime model, HUD message, scene wiring

- [x] `P1-T1` Persist this feature plan — deliverable:
  `docs/features/bedtime-night-mode.md`; verify: frontmatter present,
  `git diff --check`; commit:
  `docs(features): persist bedtime night mode plan [P1-T1]`
- [x] `P1-T2` Add pure bedtime/theme derivations in `ui/` —
  deliverable: `src/ui/hud-model.ts` (`BEDTIME_MESSAGE` short English
  copy, `bedtimeMessageForTheme(theme)` → message in night / `null` in
  day, `nextTheme(theme)` toggle derivation, `sleepingForTheme(theme)`
  kept beside the existing `isNightThemePressed`); verify:
  `pnpm typecheck` + `pnpm lint`; commit:
  `feat(ui): add pure bedtime theme derivations [P1-T2]`
- [x] `P1-T3` Cover the bedtime derivations with pure-logic tests —
  deliverable: `src/ui/hud-model.test.ts` (message only at night,
  dismissed by day, next-theme round-trip day↔night, sleeping flag
  mirrors night); verify: `pnpm test src/ui/hud-model.test.ts`;
  commit: `test(ui): cover bedtime theme derivations [P1-T3]`
- [x] `P1-T4` Show the bedtime message in `TankHud` + styles —
  deliverable: `src/ui/hud.ts` (`aria-live="polite"` message element
  driven by `setTheme`/`updateFromSave`, text set via `textContent`,
  hidden + cleared in day, disposed with root), `src/style.css`
  (centered pill under the top row, `pointer-events: none`,
  reduced-motion transition collapse); verify: `pnpm lint` +
  `pnpm typecheck` + `pnpm build`; commit:
  `feat(ui): show gentle bedtime message in HUD [P1-T4]`
- [x] `P1-T5` Wire night effects in `main.ts`, remove `?night` —
  deliverable: `src/main.ts` (single `applyTheme(theme)` helper:
  `tank.lighting.setMode(theme)` + `setSleeping` on every loaded fish;
  called with the saved theme right after fish load — before HUD
  creation and long before `loop.start()`, so no day-flash — and from
  a `TankStore` `changed` subscription on theme changes; Day/Night
  click uses `nextTheme`; theme subscription unsubscribed on
  `pagehide`; `?night` block deleted); verify: `pnpm lint`,
  `pnpm typecheck`, `pnpm test`, `pnpm build`; commit:
  `feat(main): wire Night Lamp toggle and remove dev trigger [P1-T5]`
- [x] `P1-T6` Update living specs and roadmap — deliverable:
  `docs/specs/hud.md` (bedtime message + effects landed; muted audio
  still #60), `docs/specs/fish-behavior.md` (toggle replaces
  `?night`), `docs/specs/tank-scene.md` (toggle now drives the rig),
  `docs/specs/render-loop.md` (`?night` line replaced),
  `docs/specs/save-data.md` (theme wiring landed), `ROADMAP.md`
  Phase 3 bedtime box ticked, `CHANGELOG.md` `[Unreleased]` entry;
  verify: links/frontmatter, `git diff --check`, `pnpm format`;
  commit: `docs(night-mode): document bedtime mode and tick roadmap [P1-T6]`
- [x] `P1-T7` Run all five quality gates and record completion
  (rework loops as needed) — deliverable: gate report + Completion in
  this file, `status: done`; verify: `pnpm lint && pnpm typecheck &&
  pnpm test && pnpm build` on `31d14ad..HEAD`; commit:
  `docs(features): complete bedtime night mode after quality gates [P1-T7]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-29 | Single phase (no Phase 2 / CONTINUE split) | Issue #59 is one cohesive sub-issue: message/lighting/sleeping without the toggle→scene wiring is inert (same call as #56/#57/#58) | P1 only |
| 2026-12-29 | Bedtime message lives in `TankHud`, driven by the existing store-driven `setTheme`; pure copy/visibility rules in `hud-model.ts` | `ui/` owns DOM (dependency rules); the HUD already renders theme state from store events, so the message cannot disagree with the toggle; main.ts only applies scene effects | REQ-1/REQ-2, P1-T2/T4/T5 |
| 2026-12-29 | `muted` "applied before first frame" = HUD pressed state renders from the loaded save before `loop.start()` (already true, #58); no audio engine exists to apply it to yet | Audible mute + Web Audio are #60, whose standard forbids creating/resuming `AudioContext` before a gesture; inventing a stub engine here would be scope creep | REQ-3, P1-T5, hud/save-data specs |
| 2026-12-29 | Theme effects applied from a `TankStore` `changed` subscription (theme reason), not only from the click callback | The store is the single source of truth (#58): any `setTheme` path (click, future callers, `beginNewPlay`) dims/sleeps identically, and blocked-save in-memory themes still apply — matching the HUD's rendered state | REQ-1/REQ-3, P1-T5 |
| 2026-12-29 | Fish that wake to feed at night stay awake until the next toggle (no auto re-sleep) | Phase 2 wake-to-feed semantics (#42, `fish-behavior.md`) — `setFeedingPellet` clears sleeping; re-sleeping mid-feed would fight feeding. Out of scope to redesign here | REQ-5, fish-behavior spec |
| 2026-12-29 | `P1-R1`: the bedtime row itself hides in day theme (not just the message) | Self-review at the gate stage found the row's top padding left an empty gap under the HUD top row in day mode | P1-T4 fix (`hud.ts`/`style.css`), gates re-run |

## Spec updates

- [x] `docs/specs/hud.md`, `docs/specs/fish-behavior.md`,
  `docs/specs/tank-scene.md`, `docs/specs/render-loop.md`,
  `docs/specs/save-data.md` updated for implemented behavior; metadata
  (`last_verified`, `verified_at_commit`, `source_files`) bumped —
  delivery record stays in this file

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .agents/skills/build-feature/SKILL.md Step 4. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | Issue #59 mapped REQ-1–REQ-6: `applyTheme` in `src/main.ts` (`tank.lighting.setMode(theme)` + `setSleeping(sleepingForTheme(theme))` on all loaded fish, applied with the saved theme after fish load and before `loop.start()`, re-applied on store `theme`/`new-play` changes); bedtime message in `TankHud.setTheme` (`aria-live="polite"`, `bedtimeMessageForTheme`, cleared+hidden by day, row hidden too after P1-R1); `theme` persists via existing `TankStore.setTheme` (#56/#58, no schema change); `grep "?night" src/` = no matches (trigger removed); wake-to-feed (#42) and pearl generation (#57) untouched — `src/entities/fish.ts` diff is comment-only. Ticked tasks P1-T1–P1-T6 ↔ commits `dacecbb`, `ac1cd97`, `2836f26`, `b5806f5`, `e6165f9`, `53f8178`, plus rework `1e77635` [P1-R1], in `31d14ad..HEAD`. No scope creep: `package.json`/`pnpm-lock.yaml` diff = 0 lines; no audio/shop/decor code. `muted` before first frame = HUD pressed state from the loaded save (audible effect is #60 — logged in Decisions, not a silent gap). |
| 2. Test Quality Check | PASS | Fresh `pnpm lint && pnpm typecheck && pnpm test && pnpm build` all exit 0 on `31d14ad..HEAD` (re-run after P1-R1): 22 files, 245 tests passed (baseline 241 + 4 bedtime derivations in `hud-model.test.ts`: message only at night + short-copy bound, dismissed by day, `nextTheme` round-trip, sleeping mirrors night). `git diff` grep clean for `.skip`/suppressions. DOM rendering is not unit-tested (Node test env, no jsdom — repo rule); visual/no-flash/tap verification belongs to the Phase 3 gate (#61), as in #56–#58. |
| 3. Standard Quality Check | PASS | `pnpm lint`, `pnpm typecheck`, `pnpm build` exit 0; Prettier `--check` clean on every file changed in `31d14ad..HEAD`; `git diff --check` clean; working tree clean. Note: repo-wide `pnpm format` exits 1 on pre-existing `opencode.json` (untouched by this diff — 0 lines); changed-file formatting passes. Dependency direction preserved (`ui/` → `types/` + own model; scene effects only in the `main.ts` composition root; entities import no DOM UI). Plan ticked per task in its own commits (P1-T1 tick landed with P1-T2); decisions logged with dates; specs updated with bumped metadata (`hud.md` `verified_at_commit: 1e77635`, others `e6165f9`). Node v24.0.0 (repo `.nvmrc` pin) used via a local install in this sandbox. |
| 4. Security Review | PASS | No issues found. No new dependencies (manifest/lockfile diff = 0 lines); `src/` diff grep clean for fetch/XHR/eval/URLs/console/secrets/`URLSearchParams`. Bedtime copy is a compile-time constant set via `textContent` (the only `innerHTML` line in the diff area is the pre-existing static SVG icon swap in `setTheme`); no user data reaches markup. Persistence stays `localStorage`-only through existing store mutators; no trackers/CDNs/fonts; `?night` removal deletes the only URL-input surface. No `AudioContext` created on load (autoplay rule preserved for #60). No real-money surface. |
| 5. Code Review | PASS | `safe-check` assessment: additive except the intentional night behavior change. Default day path is identical (day preset was already the rig default; `setSleeping(false)` on already-awake fish; bedtime row+message hidden as initial `hidden` state). No API breaks: `hud-model` exports are additive, `TankHud.setTheme` signature unchanged, `TankStore` untouched. Theme subscription filters to `theme`/`new-play` reasons so pearl/coin changes never re-sleep a fish that woke to feed; both subscriptions are unsubscribed on `pagehide` after the store flush; store listener errors are already isolated per-listener. No per-frame work added (renders on rare store events; lighting/sleeping are O(fish) on toggle only). Self-review found and fixed one defect before recording gates: `P1-R1` hides the bedtime row itself in day theme (its padding otherwise left an empty gap), then all gates were re-run. Non-blocking: DOM look/announcement/no-flash feel unverified here (no browser in this env) — scheduled for the Phase 3 verification gate (#61). |

## Completion

- Status: done
- Key commits: `dacecbb` [P1-T1], `ac1cd97` [P1-T2], `2836f26`
  [P1-T3], `b5806f5` [P1-T4], `e6165f9` [P1-T5], `53f8178` [P1-T6],
  `1e77635` [P1-R1 rework], final gate record = this commit [P1-T7]
- Domain spec(s): `docs/specs/hud.md` (bedtime message + night
  effects), `docs/specs/fish-behavior.md`, `docs/specs/tank-scene.md`,
  `docs/specs/render-loop.md`, `docs/specs/save-data.md`
- Follow-ups: #60 Web Audio + audible mute; manual browser playtest
  (night toggle, no-flash reload, bedtime message announcement)
  belongs to the Phase 3 verification gate (#61)
