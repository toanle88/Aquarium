---
status: current
last_verified: 2026-12-30
verified_at_commit: 51b1805
source_files:
  - src/ui/hud.ts
  - src/ui/hud-model.ts
  - src/ui/hud-model.test.ts
  - src/style.css
  - src/main.ts
---

# HUD — Minimal Icon Overlay

Present truth for the Phase 3 HUD (issue #58) and bedtime/night mode
(issue #59). The DOM overlay is `TankHud` (`src/ui/hud.ts`), its pure
derivations are `src/ui/hud-model.ts` (Vitest-covered), its styles
live in `src/style.css`, and `src/main.ts` wires it to `TankStore`
events and public callbacks. Delivery records:
[`docs/features/minimal-icon-hud.md`](../features/minimal-icon-hud.md),
[`docs/features/bedtime-night-mode.md`](../features/bedtime-night-mode.md).
Kid-proof rules: [`../standards/dom-ui.md`](../standards/dom-ui.md);
layout decision: [`concept-decisions.md`](./concept-decisions.md).

## Layout

Following the concept (`docs/concepts/ui/01_main_tank.png`, visual
reference only):

- **Top-left:** coin and pearl counter pills (inline SVG icon +
  whole-number value, thousands grouped; screen-reader-only "Coins"/
  "Pearls" words; **no `aria-live`** — counters never spam assistive
  tech). Display is positive-only and never punishes.
- **Top-center:** Happy Tank meter (`role="meter"`, label "Happy
  Tank", hearts). It ships at the **no-decorations baseline**: ×1
  multiplier → 1 of 3 hearts filled. The scale is provisional;
  Phase 4 connects decoration count and drives the live value through
  `TankHud.setHappyTankMultiplier` (rounding to the nearest heart,
  clamped `[0, 3]`).
- **Top-right:** Day/Night toggle and Mute toggle (icon-only real
  `<button>`s with `aria-label`s, `aria-pressed` reflecting the store:
  night theme / muted).
- **Below the top row (night only):** the gentle bedtime message
  ("Good night, little fish. Time to rest.") in an `aria-live="polite"`
  region — visible only in the night theme, cleared and hidden on
  return to day. Non-interactive (`pointer-events: none`); the pure
  copy/visibility rule is `bedtimeMessageForTheme` in `hud-model.ts`.
- **Bottom dock:** Feed (working toggle), Shop and Decorate as
  **disabled placeholders** until Phases 5/4 — native `disabled` +
  `aria-disabled`, so they are not focusable and fire nothing (no dead
  focusable actions). No Collection/Photo buttons, level badge, or
  Settings (candidate Phase 6).

On narrow/portrait widths the meter's word label hides and pills
tighten; touch targets stay ≥48px and the tank centre stays
unobstructed (the Phase 1 camera reserves 1.12× HUD headroom).

## Feed toggle & gesture modes

- Feed is a toggle button (`aria-pressed`, visibly highlighted when
  on). **On** switches `GestureArbiter` to `interact` mode so feeding
  taps never orbit the camera; **tapping Feed again exits to `view`**
  mode — the camera is never locked. The HUD owns the feed state (no
  save field exists for it) and reports changes via callback;
  `main.ts` applies the mode.
- Tap handling itself is unchanged (#40/#57): in both modes a tap
  collects a grazed pearl first, else drops food; a camera drag never
  feeds. Starting mode after load is `view` (pressed = off).

## Day/Night effects + Mute (#59; audio #60)

- Clicks call back into `main.ts`, which persists through the store
  (`setTheme(nextTheme(...))` / `setMuted`, immediate fail-soft
  auto-save, #56). The HUD renders pressed state **from store events
  only** — the store is the single source of truth, so a
  blocked/preserved save can never show a state the tank does not
  have.
- **Night effects (#59):** every store `theme` change re-applies
  `applyTheme` in `main.ts` — `TankLightingRig.setMode(theme)` (Night
  Lamp dim) plus `FishEntity.setSleeping(sleepingForTheme(theme))` on
  all loaded fish. The saved `theme` is applied right after the fish
  load, before the render loop starts, so a night tank never flashes
  day first; the temporary `?night` dev trigger is removed (the
  toggle replaces it). Sleeping fish still wake to feed and still
  generate pearls — night is never a punishment (see
  [`fish-behavior.md`](./fish-behavior.md), [`economy.md`](./economy.md)).
- **Mute audio effect (#60):** the Mute toggle is audible — persisted
  `muted` presets and immediately drives the `TankAudio` master gain
  (initial value from the loaded save before the first frame; no
  `AudioContext` is created on load), and toggle clicks also play the
  quiet `ui-tap` — see [`audio.md`](./audio.md).

## Overlay & accessibility rules in force

- Root `.hud` is `position: fixed; inset: 0; pointer-events: none`;
  only buttons/pills chrome re-enables `pointer-events: auto`
  (buttons). HUD chrome therefore never blocks canvas taps behind it.
- Real `<button type="button">`s, ≥48px targets (56px icon buttons,
  ≥76×60px dock buttons), visible `:focus-visible` outlines,
  `aria-label` on every icon-only control, inline SVG icons only
  (`aria-hidden`, no external fonts/CDNs/trackers).
- Counter values are plain text set via `textContent`
  (`formatHudCounter`: floor, clamp ≥0, comma grouping; unusable
  values render `0`). Icons are static strings — no user data is
  interpolated into markup.
- Transitions collapse under `prefers-reduced-motion`; layout uses
  safe-area insets so notches never cover controls.

## Wiring & lifecycle

- `main.ts` creates the HUD on `document.body` right after the store
  load, renders the initial snapshot from `tankStore.getSave()`
  (correct counters/pressed states and bedtime message before the
  first frame), then subscribes to `changed` events (`save-failed`
  needs no render — the in-memory snapshot it carries is already
  displayed). A second subscription applies night effects on
  `theme`/`new-play` changes only, so currency changes never re-sleep
  a fish that woke to feed; a third applies `muted` changes to the
  audio master gain (#60); all subscriptions are dropped on
  `pagehide` after the store flush.
- `ui/` never imports entities/world internals: state arrives through
  setters (`updateFromSave`/`setCounters`/`setTheme`/`setMuted`/
  `setFeedActive`/`setHappyTankMultiplier`) and intents leave through
  callbacks (`onFeedModeChange`/`onToggleDayNight`/`onToggleMute`).
  A throwing callback is isolated and can never crash play.
- On `pagehide`, `main.ts` unsubscribes and disposes the HUD **after**
  the store flush and before loop disposal; `dispose()` removes all
  listeners and the root element and is idempotent. The HUD does no
  per-frame work (event-driven rendering only).

## Out of scope here

Automatically re-sleeping a fish that woke to feed (it stays awake
until the next toggle), shop behaviour (Phase 5), decor mode and the
live Happy Tank multiplier (Phase 4), nicknames/Tap the Glass
(Phase 5), levels/Collection/Photo/Settings (candidate Phase 6).
(Web Audio + audible mute landed in #60 — see
[`audio.md`](./audio.md).)
