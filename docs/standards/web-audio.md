---
status: current
last_verified: 2026-12-30
verified_at_commit: f884bcd
source_files:
  - src/audio/tank-audio.ts
  - src/audio/sound-events.ts
  - src/main.ts
---

# Web Audio Standard

How to use the Web Audio API in Little Reef (per-technology standard,
issue #60 — the standard planned since Phase 0). Game rules — which
sounds exist and when they trigger — live in
[`docs/specs/audio.md`](../specs/audio.md); this file says only how
the technology must be used so it stays browser-safe, kid-gentle, and
compliant with autoplay policies.

## Autoplay-safe lifecycle (binding)

- **Never create an `AudioContext` on load.** Construction happens
  lazily inside the first user-gesture handler (a real `pointerdown`
  or `keydown` in the composition root) — never from timers, frame
  loops, visibility returns, or module init. Browsers block/suspend
  contexts created without a gesture; a suspended context that later
  "starts working" by itself would violate the no-autoplay rule.
- **Resume only from a gesture.** `resume()` is called from the same
  gesture handlers that unlock audio. Returning to a visible tab
  must not resume by itself — the next tap/keypress does.
- **Suspend on tab-hide.** `visibilitychange`-hidden suspends the
  context so no sound can play in the background and no voices pile
  up while hidden.
- **Dispose on `pagehide`.** Stop every active oscillator, disconnect
  the master gain, and `close()` the context, per the Entity
  lifecycle rules ([`render-loop.md`](../specs/render-loop.md)).
  Disposal is idempotent and safe before unlock (nothing exists yet).

## Sound design rules

- **Procedural only.** Sounds are synthesized with oscillators and
  gains (short pitch-gliding notes with gentle fixed peak gains).
  No audio asset files are shipped in this phase; if assets ever
  arrive later they go through the budgets/conventions in
  [`threejs.md`](./threejs.md) like other media.
- **Master mute through one gain.** Every voice routes through a
  single master `GainNode`. The persisted save `muted` flag
  (`docs/specs/save-data.md`) presets that gain at creation and
  ramps it immediately on change (short time constant — no clicks),
  and ALSO gates new voice starts, so muting is instant and no voice
  is left dangling audibly.
- **Cap against tap-spam.** A pure gate caps concurrent voices and
  enforces a minimum interval per sound; excess requests are dropped,
  never queued for later playback. Queueing would let a burst of
  fast taps erupt as delayed sound after the moment has passed.
- **Fail-soft everywhere.** Missing Web Audio support, a rejected
  `resume()`, or a throwing node turns the request into a calm no-op
  returning `false`. Audio must never crash, block, or punish play
  (zero-stress invariant).

## Layering

- The engine lives in `src/audio/` and is imported **only** by the
  composition root (`src/main.ts`); dependency rules in
  [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md). Entities, systems,
  world, UI, and state never import audio — game events reach the
  engine through callbacks/subscriptions wired in `main.ts`.
- The pure parts (event names, note specs, gate rules) live beside
  the engine with no browser APIs and are Vitest-covered; the engine
  itself is exercised only through an injected structural context
  fake in tests. Real audibility is verified manually, as with all
  rendering/audio in this repo.
