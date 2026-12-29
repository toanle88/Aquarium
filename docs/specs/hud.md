---
status: current
last_verified: 2026-12-29
verified_at_commit: 7c37410
source_files:
  - src/ui/hud.ts
  - src/ui/hud-model.ts
  - src/ui/hud-model.test.ts
  - src/style.css
  - src/main.ts
---

# HUD — Minimal Icon Overlay

Present truth for the Phase 3 HUD (issue #58). The DOM overlay is
`TankHud` (`src/ui/hud.ts`), its pure derivations are
`src/ui/hud-model.ts` (Vitest-covered), its styles live in
`src/style.css`, and `src/main.ts` wires it to `TankStore` events and
public callbacks. Delivery record:
[`docs/features/minimal-icon-hud.md`](../features/minimal-icon-hud.md).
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

## Day/Night + Mute (Phase 3 split)

- Clicks call back into `main.ts`, which persists through the store
  (`setTheme` / `setMuted`, immediate fail-soft auto-save, #56). The
  HUD renders pressed state **from store events only** — the store is
  the single source of truth, so a blocked/preserved save can never
  show a state the tank does not have.
- **Night effects landed (#59):** the same store `theme` changes drive
  `TankLightingRig.setMode(theme)` (Night Lamp dim) and
  `FishEntity.setSleeping` on every loaded fish from `main.ts`
  (`applyTheme`, applied with the saved theme before the first frame —
  no day-flash; the temporary `?night` dev trigger is removed). The
  HUD additionally shows a gentle bedtime message in night theme only:
  a non-interactive pill under the top row (`aria-live="polite"`,
  short English copy from `bedtimeMessageForTheme` in `hud-model.ts`,
  set via `textContent`), hidden and cleared on return to day.
  Counters stay non-live. Sleeping fish still wake to feed and still
  generate pearls — night is never a punishment.
- **Audio effects are still #60:** Web Audio with audible mute. Until
  it lands, Mute persists and displays correctly (pressed state from
  the loaded save before the first frame) without changing sound —
  there is no audio engine to apply it to yet, and none is created on
  load (autoplay rules).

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
  (correct counters/pressed states before the first frame), then
  subscribes to `changed` events (`save-failed` needs no render — the
  in-memory snapshot it carries is already displayed).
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

Web Audio and audible mute (#60), shop behaviour (Phase 5), decor mode and the live
Happy Tank multiplier (Phase 4), nicknames/Tap the Glass (Phase 5),
levels/Collection/Photo/Settings (candidate Phase 6).
