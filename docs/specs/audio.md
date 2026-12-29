---
status: current
last_verified: 2026-12-29
verified_at_commit: 10f8675
source_files:
  - src/audio/sound-events.ts
  - src/audio/sound-events.test.ts
  - src/audio/tank-audio.ts
  - src/audio/tank-audio.test.ts
  - src/audio/index.ts
  - src/entities/food-pellets.ts
  - src/main.ts
---

# Audio — Procedural SFX & Persisted Mute

Present truth for the Phase 3 Web Audio layer (issue #60). The pure
event map and voice gate are `src/audio/sound-events.ts`
(Vitest-covered); the browser engine is `TankAudio`
(`src/audio/tank-audio.ts`); `src/main.ts` (composition root) is the
only importer and wires every game event to the engine. Technology
rules: [`../standards/web-audio.md`](../standards/web-audio.md).
Delivery record:
[`docs/features/web-audio-sfx.md`](../features/web-audio-sfx.md).
Mute persistence itself is the save contract
([`save-data.md`](./save-data.md)) rendered by the HUD
([`hud.md`](./hud.md)) — this spec covers what `muted` *does* to sound.

## Recorded event map

Procedural sounds only — no audio asset files this phase. Every sound
is one `TankAudio.play(event)` call; notes/gains are the pure specs in
`sound-events.ts` (`SOUND_NOTE_SPECS`), with fixed kid-gentle peaks
(never above 0.5).

| Event | Trigger (wired in `main.ts`) | Sound |
| --- | --- | --- |
| `feed-drop` | A tap-to-feed drop that actually spawns ≥1 pellet (a full pool drops nothing and stays silent) | Water plop: one sine gliding 540→160 Hz over 0.18 s |
| `eat` | A fish completes eating a pellet (`FoodPelletPool` `onEat` callback, #60) | Happy chime: two sine notes (880 Hz, then 1318.5 Hz at +0.09 s) |
| `pearl-collect` | A pearl is collected — tap or 12 s auto-collect (the same `onCollect` that banks +1 pearl, #57) | Soft pop: one short sine 720→320 Hz over 0.12 s |
| `ui-tap` | HUD Feed / Day-Night / Mute toggle clicks (the `main.ts` HUD callbacks, after the action applies) | Quiet tap: one short triangle 620→520 Hz over 0.06 s, lowest peak |

No other sounds exist yet. Music/ambient audio, and sounds for
shop/decor/placement/nicknames, arrive with their phases.

## Gesture-only lifecycle

- **No context on load.** `TankAudio` construction allocates nothing
  browser-side. The context is created and resumed only inside
  `unlock()`, which `main.ts` calls from `pointerdown`/`keydown`
  window listeners — the first user gesture. Sounds requested before
  that are silent no-ops.
- **Suspend on tab-hide.** `visibilitychange`-hidden suspends the
  context (registered alongside the #56 save flush). While suspended,
  `play()` is a silent no-op. Returning to the tab does **not**
  resume — only the next gesture's `unlock()` does.
- **Dispose on `pagehide`.** After the store flush, `main.ts`
  unsubscribes and disposes the engine: active oscillators are
  stopped/disconnected, the master gain is disconnected, and the
  context is closed. `dispose()` is idempotent and safe before unlock.
- **Fail-soft.** No Web Audio support (`createContext` → `null`), a
  throwing factory, or a rejected `resume()` leaves play silent and
  retries on the next gesture. Nothing in the audio layer throws
  into play (zero-stress invariant). A throwing `onEat` listener is
  isolated inside `FoodPelletPool`, like `PearlPool.onCollect`.

## Persisted mute

- The initial state is the loaded save's `muted` (`TankAudio`
  constructed with `tankStore.getSave().muted`): the `SoundGate`
  starts muted and the master gain is preset to 0 when the context is
  eventually created.
- Every later `muted` store change (`changed` reason `muted`) calls
  `setMuted`: the gate blocks new starts immediately and the master
  gain ramps to 0 (10 ms time constant), so any sounding voice goes
  inaudible at once — no dangling voices, no clicks.
- Ordering with `ui-tap`: the Mute toggle callback persists first,
  the store subscription applies the gain, and only then is the tap
  requested — muting ON is silent, unmuting answers with the tap.

## Tap-spam caps (pure gate)

`SoundGate` (`sound-events.ts`, Vitest-covered) decides every start:

- **Muted** → dropped.
- **Voice cap** → at most `MAX_CONCURRENT_SOUND_VOICES` (8) sounding
  voices; a voice is one `play()` call (however many notes) and frees
  its slot when its last oscillator ends.
- **Rate limit** → per-event minimum intervals (`SOUND_MIN_INTERVAL_MS`:
  feed-drop/pearl-collect 120 ms, eat 150 ms, ui-tap 80 ms); repeats
  inside the window are dropped, never queued.

## Wiring & layering

- `audio/` is a new top-level layer ([`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)):
  imported **only** by `main.ts`. Entities never import audio or DOM
  UI — `FoodPelletPool` gained an `onEat` callback (mirroring
  `PearlPool.onCollect`, #57) and the pearl/feed/HUD sounds are
  requested from composition-root callbacks and the store
  subscription.
- Automatic pearl collection plays `pearl-collect` even though no
  gesture caused it, but only if audio was already unlocked by an
  earlier gesture and the context is running (visible + unmuted);
  otherwise it is a silent no-op and the pearl still banks.
- No per-frame work: sounds are event-driven only. No assets, no
  network, no trackers, no new dependencies; persistence stays
  `localStorage`-only through the existing `TankStore`.

## Out of scope here

Background music/ambient bubbling; audio asset files; a volume
slider or parent audio settings (candidate Phase 6); shop/decor/
placement sounds (their phases); the Day/Night scene effect (#59) —
the Day/Night tap already plays `ui-tap`.
