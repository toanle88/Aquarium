---
status: current
last_verified: 2026-12-25
verified_at_commit: 416519a
source_files:
  - src/ui/index.ts
  - src/main.ts
  - src/style.css
  - index.html
---

# DOM UI Standard

How to build the HTML/CSS overlay (HUD, dock, panels) that sits over the
Three.js canvas (per-technology standard; game rules live in
[`docs/specs/`](../specs/README.md)). Kid-proof and accessibility rules
from issue #9 — binding for all `ui/` work (Phase 3+).

## Accessibility (kid-proof UI)

- **Icon-only buttons get an `aria-label`** describing the action in
  plain words (e.g. "Feed the fish", "Mute sound"); a visible icon
  never stands alone as the only accessible name. Use real `<button>`
  elements, `aria-pressed` for toggles (day/night, mute), and
  `role="alert"` only for the friendly WebGL fallback message.
- **Minimum ~48px touch targets:** every interactive element is at
  least 48×48 CSS px including its padding, with spacing so small
  fingers don't hit neighbours. Large icons, minimal required reading.
- **Respect `prefers-reduced-motion`:** disable/reduce CSS animation
  under the media query, and check `matchMedia('(prefers-reduced-motion:
reduce)')` in JS for canvas motion (as `src/main.ts` already does for
  the demo entity). Reduced motion must never remove feedback entirely —
  swap motion for fades/steady states.
- **Keyboard/focus sane:** buttons are focusable, focus is visible, and
  the canvas carries an `aria-label` (see `index.html`). No keyboard
  traps; dialogs (future Settings) must return focus on close.
- **Language & copy:** primary UI language is English, icon-first
  ([decision](../specs/concept-decisions.md)); Vietnamese text in
  `docs/concepts/` mockups is illustrative only. Keep the little text
  that remains short and pre-reader friendly.

## Privacy

- **No trackers/analytics** and **no runtime external fonts/CDNs** —
  system font stack only, no third-party requests of any kind.
- **Persistence is browser `localStorage` only**, and only through the
  `state/` layer (see [`save-data.md`](../specs/save-data.md)); UI never
  writes storage directly and never sends data anywhere.
- No accounts, no real-money purchases or "buy currency" prompts
  (hard invariant; see [`concept-decisions.md`](../specs/concept-decisions.md)).

## Layout

- Overlay markup lives in `ui/`; the canvas itself is CSS-sized by
  `src/style.css` (renderer uses `updateStyle = false`). Layout must
  adapt cleanly to tablet landscape and desktop without scrolling:
  `touch-action: none` on the canvas stops accidental browser
  scroll/pinch-zoom.
- `ui/` talks to the game through `state/` events and public APIs —
  never entity internals (dependency rules in
  [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)).
