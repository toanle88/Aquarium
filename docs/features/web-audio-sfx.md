---
status: done
feature: web-audio-sfx
roadmap_ref: "Phase 3, https://github.com/toanle88/Aquarium/issues/60 (parent #55)"
last_verified: 2026-12-29
verified_at_commit: dedde1f
source_files:
  - src/audio/sound-events.ts
  - src/audio/tank-audio.ts
  - src/audio/index.ts
  - src/entities/food-pellets.ts
  - src/main.ts
---

# Feature: Web Audio Procedural SFX + Persisted Mute

## Goal

Add gentle procedural Web Audio sound effects (issue #60, Phase 3 of
#55; unblocked by #56 save/store wiring and #58 HUD Mute toggle): a
water plop on feed drop, a happy chime on eat/pearl collect, a soft
pop on pearl collect, and a quiet UI tap — created/resumed only on a
user gesture (never on load or autoplay), gated immediately by the
persisted save `muted` through a master gain, capped against
tap-spam voice stacking, suspended on tab-hide, and disposed on
`pagehide`. Entities never import audio or DOM UI; `main.ts` wires
domain events to the audio layer in its new `src/audio/` folder.

## Acceptance criteria

- [ ] REQ-1: Planned `docs/standards/web-audio.md` standard created —
  gesture-only `AudioContext` creation/resume, master mute, no
  autoplay, suspend on tab-hide, disposal, procedural-only (no audio
  asset files this phase); indexed from `docs/standards/README.md`.
- [ ] REQ-2: Recorded event map (living spec `docs/specs/audio.md`):
  `feed-drop` = water plop on successful feed drop; `eat` = happy
  chime when a fish eats a pellet; `pearl-collect` = soft pop when a
  pearl is collected (tap or auto-collect); `ui-tap` = quiet tap on
  HUD Feed/Day-Night/Mute toggle clicks. No other sounds this phase.
- [ ] REQ-3: Gesture-only lifecycle: no `AudioContext` is constructed
  on load; it is created/resumed only from a user-gesture handler
  (`pointerdown` in `main.ts`); sounds requested before unlock, while
  suspended (tab hidden), or with no Web Audio support are calm
  no-ops. Never throws into play (zero-stress).
- [ ] REQ-4: Persisted mute: initial muted state comes from the loaded
  save `muted` (applied to the master gain when the context is later
  created); every later `muted` store change applies immediately via
  the master gain and the play gate (no dangling audible voices).
- [ ] REQ-5: Tap-spam cap: concurrent voices and per-event rate are
  capped by a pure, Vitest-covered gate in `src/audio/`; excess
  requests are dropped, never queued.
- [ ] REQ-6: Tab-hide suspends the context; resume happens only on the
  next user gesture (no resume on visibility return alone). Context
  and nodes are disposed on `pagehide` (idempotent `dispose()`), per
  the Entity lifecycle rules; `FoodPelletPool` gains an `onEat`
  callback (like `PearlPool.onCollect`) so entities never import
  audio.
- [ ] REQ-7: `docs/ARCHITECTURE.md` records the `src/audio/` layer
  (folder map, dependency row, current state); living specs/indexes,
  ROADMAP Phase 3 Web Audio box, and `CHANGELOG.md` `[Unreleased]`
  updated with bumped metadata.
- NFRs: zero-stress (fail-soft everywhere, no sound is ever required
  feedback); no audio asset files, downloads, trackers, or new
  dependencies; `localStorage`-only persistence via the existing
  `TankStore`; no per-frame work (sounds are event-driven only, short
  procedural voices); gentle fixed volumes suitable for kids.

Out of scope: background music/ambient bubbling audio; audio asset
files; volume slider or parent settings (candidate Phase 6); sounds
for shop/decor/placement/nicknames (their phases); changing the HUD
Mute button itself (#58, already persisted — this issue makes it
audible).

## Context

- Baseline commit (`P1_BASE` for the first phase): `31d14ad`
- Branch / PR / issue: `feat/60-web-audio-sfx` /
  https://github.com/toanle88/Aquarium/issues/60 (parent #55)

## Plan

### Phase 1: Web-audio standard, pure sound map/gate, engine, wiring

- [ ] `P1-T1` Persist this feature plan — deliverable:
  `docs/features/web-audio-sfx.md`; verify: frontmatter present,
  `git diff --check`; commit:
  `docs(features): persist web audio SFX plan [P1-T1]`
- [x] `P1-T2` Add the pure sound event map + voice gate in `src/audio/`
  — deliverable: `src/audio/sound-events.ts` (`SoundEvent`,
  per-event procedural note specs, per-event min intervals, max
  concurrent voices, `SoundGate` try-start/finish/mute rules) and
  `src/audio/index.ts` re-exports; verify: `pnpm typecheck` +
  `pnpm lint`; commit: `feat(audio): add pure sound event map and voice gate [P1-T2]`
- [x] `P1-T3` Cover the sound map/gate with pure-logic tests —
  deliverable: `src/audio/sound-events.test.ts` (every event mapped,
  gate blocks muted/pre-unlock/over-cap/rate-limited starts, finish
  frees a voice, invalid times calm); verify:
  `pnpm test src/audio/sound-events.test.ts`; commit:
  `test(audio): cover sound gate against tap spam [P1-T3]`
- [x] `P1-T4` Build the `TankAudio` engine — deliverable:
  `src/audio/tank-audio.ts` (lazy gesture-only context creation via
  injectable factory, master gain from persisted `muted`, procedural
  oscillator voices from the note specs, suspend/resume-via-gesture,
  idempotent `dispose()` closing the context and stopping voices;
  fail-soft when Web Audio is unavailable); verify: `pnpm lint` +
  `pnpm typecheck` + `pnpm build`; commit:
  `feat(audio): add gesture-only procedural TankAudio engine [P1-T4]`
- [x] `P1-T5` Cover the engine lifecycle with a fake AudioContext —
  deliverable: `src/audio/tank-audio.test.ts` (no context on
  construction; created only on `unlock()`; silent before unlock /
  while suspended / while muted; master-gain mute applies
  immediately; suspend + dispose idempotent, voices stopped);
  verify: `pnpm test src/audio/tank-audio.test.ts`; commit:
  `test(audio): cover TankAudio gesture and mute lifecycle [P1-T5]`
- [x] `P1-T6` Wire audio in `main.ts` + `onEat` in the pellet pool —
  deliverable: `src/audio/index.ts` exports, `FoodPelletPool` `onEat`
  callback in `src/entities/food-pellets.ts`, and `src/main.ts`
  (`pointerdown` unlock, initial `muted` from the loaded save, store
  `muted` subscription, `feed-drop` after a successful drop, `eat`
  via `onEat`, `pearl-collect` in the pearl `onCollect`, `ui-tap` on
  HUD toggle callbacks, suspend on tab-hide, dispose on `pagehide`);
  verify: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`;
  commit: `feat(main): wire procedural SFX through TankAudio [P1-T6]`
- [x] `P1-T7` Update living specs, standards, and roadmap —
  deliverable: `docs/standards/web-audio.md` (new),
  `docs/standards/README.md` row, `docs/specs/audio.md` (new),
  `docs/README.md` index rows, `docs/ARCHITECTURE.md` (`src/audio/`
  layer + source files), `docs/specs/save-data.md` + `docs/specs/hud.md`
  wiring notes (audio call site landed), `ROADMAP.md` Phase 3 Web
  Audio box ticked, `CHANGELOG.md` `[Unreleased]` entry; verify:
  links/frontmatter, `git diff --check`, `pnpm format`; commit:
  `docs(audio): document web audio standard and tick roadmap [P1-T7]`
- [x] `P1-T8` Run all five quality gates and record completion
  (rework loops as needed) — deliverable: gate report + Completion in
  this file, `status: done`; verify: `pnpm lint && pnpm typecheck &&
  pnpm test && pnpm build` on `31d14ad..HEAD`; commit:
  `docs(features): complete web audio SFX after quality gates [P1-T8]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-29 | Single phase (no Phase 2 / CONTINUE split) | Issue #60 is one cohesive sub-issue milestone: the standard, pure gate, engine, and `main.ts` wiring are only meaningful together (same call as #56/#57/#58) | P1 only |
| 2026-12-29 | New top-level `src/audio/` layer, imported only by `main.ts` | The issue requires an audio layer where entities never import audio/DOM; a dedicated layer mirrors `ui/` and keeps Web Audio (a browser API, not pure logic and not an Entity) out of `systems/`/`core/`. Recorded in `docs/ARCHITECTURE.md` per the issue | REQ-6/REQ-7, P1-T2/T4/T6 |
| 2026-12-29 | Pure gate in `sound-events.ts`, browser engine in `tank-audio.ts` against injected structural context types | Repo rule: Vitest covers pure logic only, never rendering/audibility. The gate (mute/cap/rate) and note specs are pure and test-covered; the engine is exercised only through a fake context in tests, real audibility is manual (Phase 3 gate #61) | REQ-5, P1-T2–T5 |
| 2026-12-29 | `ui-tap` plays after the HUD action applies (mute-off tap silent, unmute tap audible) | Tapping Mute ON must end sound immediately; the persisted-store event sets the master gain before the tap is requested, so ordering falls out of the wiring without special cases | REQ-2/REQ-4, P1-T6, audio spec |

## Spec updates

- [x] `docs/specs/audio.md` created for implemented behavior and
  `docs/standards/web-audio.md` created for the technology rules;
  metadata (`last_verified`, `verified_at_commit`, `source_files`)
  set — delivery record stays in this file, behavior rules in the
  spec/standard

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .agents/skills/build-feature/SKILL.md Step 4. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | Issue #60 (fetched via GitHub REST) mapped REQ-1–REQ-7: `docs/standards/web-audio.md` created + indexed in `docs/standards/README.md`; recorded event map in `docs/specs/audio.md` + `SOUND_NOTE_SPECS` (plop on successful drop only, chime on eat via `FoodPelletPool.onEat`, pop on tap/auto pearl collect, tap on HUD toggles); gesture-only lifecycle in `tank-audio.ts` + `main.ts` pointerdown/keydown unlock (no context on load); persisted mute from `getSave()` + store `muted` subscription driving the master gain; pure `SoundGate` caps (8 voices, 80–150 ms per-event minima, drops never queues); tab-hide suspend + `pagehide` dispose; `audio/` layer recorded in `docs/ARCHITECTURE.md`; specs/indexes/ROADMAP box/CHANGELOG updated. Ticked tasks P1-T1–P1-T7 ↔ commits `d3c2283`, `a28add5`, `1573ffd`, `a4418da`, `605516f`, `10f8675`, `dedde1f` in `31d14ad..HEAD`. No scope creep: `package.json`/`pnpm-lock.yaml` diff = 0 lines; no HUD/shop/decor/night-effect/music code. |
| 2. Test Quality Check | PASS | Fresh `pnpm test` exit 0: 24 files, 263 tests passed (baseline 22 files / 241 tests + 22 new audio). `sound-events.test.ts` (11) pins the map shapes, gentle peak bounds, mute/cap/rate-limit boundaries, and calm invalid-input handling; `tank-audio.test.ts` (11) pins lifecycle through a fake context: factory never called on construction, created once on `unlock()`, silent pre-unlock/suspended/muted, master-gain preset + immediate ramp, suspend/resume-via-unlock, idempotent dispose stopping voices and closing the context. Diff grep clean for `.skip`/suppressions; tests are deterministic (injected clock/factory, no timers/network). Real audibility is manual (Phase 3 gate #61), as in #56/#57/#58. |
| 3. Standard Quality Check | PASS | Fresh `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` all exit 0 on `31d14ad..HEAD`; Prettier clean on every touched file; `git diff --check` clean; working tree clean. Repo-wide `pnpm format` fails only on `opencode.json`, verified pre-existing at baseline `31d14ad` and untouched by this diff (0-line history in range) — non-blocking. Dependency direction preserved: only `src/main.ts` imports `src/audio/` (grep of entities/systems/world/ui/state shows comment mentions only); entities reach audio solely via the `onEat` callback. Plan ticked per task in its own commit; deviations logged with dates; `docs/specs/audio.md` + `docs/standards/web-audio.md` created and save-data/hud/ARCHITECTURE/README/ROADMAP/CHANGELOG updated with metadata bumped (`verified_at_commit: 10f8675` = last behavior commit). Build shows only the pre-existing three.js >500 kB chunk warning. |
| 4. Security Review | PASS | No issues found. No new dependencies (manifest/lockfile diff = 0 lines); `src/` diff grep clean for fetch/XHR/eval/innerHTML/console/URLs/secrets. No new persistence, network, trackers, CDNs, or asset downloads — sounds are synthesized locally, and mute persistence stays `localStorage`-only through the existing `TankStore`. No user input reaches audio parameters (fixed note specs); throwing listeners/callbacks are isolated so audio can never crash play. No real-money surface. |
| 5. Code Review | PASS | `safe-check` assessment: changes are additive except three `main.ts` call sites whose prior semantics are preserved — feed `drop()` behavior identical (its existing return value only gates the sound), pearl `onCollect` still banks before the sound request, HUD callbacks still persist identically before the tap. `FoodPelletPool`'s optional second constructor param is backward compatible (all 241 baseline tests green; 263 total). `unlock()` marks unlocked before `resume()` resolves but `play()` additionally requires `state === 'running'`, so nothing sounds while resuming; tab-hide suspends and only a gesture resumes; `pagehide` removes the unlock listeners, unsubscribes, and closes the context after the store flush. No per-frame work added (event-driven oscillators only). Non-blocking notes: gate slots for voices frozen by a tab-hide suspend free on resume as their oscillators end (bounded by the 8-voice cap either way); real audibility/gesture feel unverified here (no browser in this env) and scheduled for the Phase 3 verification gate (#61). |

## Completion

- Status: done
- Key commits: `d3c2283` [P1-T1], `a28add5` [P1-T2], `1573ffd`
  [P1-T3], `a4418da` [P1-T4], `605516f` [P1-T5], `10f8675` [P1-T6],
  `dedde1f` [P1-T7], final gate record = this commit [P1-T8]
- Domain spec(s): `docs/specs/audio.md` (new),
  `docs/standards/web-audio.md` (new)
- Follow-ups: #59 day/night scene effects + `?night` removal;
  manual browser audibility/gesture verification belongs to the
  Phase 3 verification gate (#61); background music/ambient audio
  and shop/decor sounds arrive with their phases.
