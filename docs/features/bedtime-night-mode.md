---
status: done
feature: bedtime-night-mode
roadmap_ref: "Phase 3, https://github.com/toanle88/Aquarium/issues/59 (parent #55; blocked by #56/#58, both merged)"
last_verified: 2026-12-29
verified_at_commit: 6579992
source_files:
  - src/ui/hud-model.ts
  - src/ui/hud-model.test.ts
  - src/ui/hud.ts
  - src/ui/index.ts
  - src/main.ts
  - src/style.css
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
| 1. Requirement Check | PASS | Issue #59 mapped REQ-1–REQ-6 to `src/main.ts` (`applyTheme`: `tank.lighting.setMode(theme)` + `fish.setSleeping` on all loaded fish, called with the saved theme right after fish load — before HUD creation and `loop.start()` — and from a `TankStore` `changed`/`theme` subscription unsubscribed on `pagehide`; `?night` block deleted, `grep URLSearchParams src/` = none), `src/ui/hud-model.ts` (`BEDTIME_MESSAGE`, `bedtimeMessageForTheme`, `nextTheme`, `sleepingForTheme`), `src/ui/hud.ts` (bedtime pill `aria-live="polite"`, `textContent`, hidden+cleared in day), `src/style.css` (centered non-interactive pill, `pointer-events` inherited none, reduced-motion collapse). Deferred-by-design (#60 audio, wake-to-feed stays awake until next toggle) logged in Decisions, not silent gaps. Ticked tasks P1-T1–P1-T7 ↔ commits `dacecbb`, `668efb6`, `6406b55`, `e1d9bb2`, `7c37410`, `6579992` (+ this completion commit) in `31d14ad..HEAD`. No scope creep: `package.json`/`pnpm-lock.yaml` diff = 0 lines; no audio/shop/decor code. |
| 2. Test Quality Check | PASS | `pnpm test src/ui/hud-model.test.ts` = 15 passed (new: message only at night, dismissed by day, `nextTheme` day↔night round-trip both directions, sleeping mirrors night/`isNightThemePressed`); full `pnpm test` = 22 files / 245 tests passed. No `.skip`/`xit`, no over-mocking (pure derivations only, per repo rule; rendering/manual night playtest deferred to #61). |
| 3. Standard Quality Check | PASS | `pnpm lint`, `pnpm typecheck`, `pnpm build` all pass on `31d14ad..HEAD`; Prettier `--check` passes on every changed file (full-repo `pnpm format` fails only on pre-existing unmodified `opencode.json`, absent from this diff). Plan current: each task ticked in its own commit, specs updated with bumped metadata (`verified_at_commit: 7c37410`). |
| 4. Security Review | PASS | No issues found. No new dependencies (manifest/lockfile diff 0), no added `innerHTML` (bedtime copy is a static literal set via `textContent`; static SVG icons pre-existing), no URL-param handling remains (`?night` deleted), no new persistence/external requests/trackers — `theme` reuses the existing `TankStore`/`localStorage` path. |
| 5. Code Review | PASS | No blocking issues. `applyTheme` is idempotent/allocation-free (event-driven only); theme subscription unsubscribed on `pagehide` alongside the HUD one; `TankHud` bedtime element disposed with the root; safe-check regression note: behavior change is the intended `?night`→toggle replacement only — derivations/exports are additive, save schema unchanged, wake-to-feed + pearl generation for sleeping fish untouched (#42/#57 tests green in the 245). |

## Completion

- Status: done
- Key commits: `dacecbb` [P1-T1], `668efb6` [P1-T2], `6406b55`
  [P1-T3], `e1d9bb2` [P1-T4], `7c37410` [P1-T5], `6579992` [P1-T6],
  this commit [P1-T7]
- Domain spec(s): `docs/specs/hud.md`, `docs/specs/fish-behavior.md`,
  `docs/specs/tank-scene.md`, `docs/specs/render-loop.md`,
  `docs/specs/save-data.md` (metadata bumped); ROADMAP Phase 3
  bedtime box ticked; CHANGELOG `[Unreleased]` entry added
- Follow-ups: #60 Web Audio + audible mute; manual browser playtest
  (night toggle, no-flash reload, bedtime message) belongs to the
  Phase 3 verification gate (#61)
