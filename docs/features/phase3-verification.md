---
status: done
feature: phase3-verification
roadmap_ref: "Phase 3, https://github.com/toanle88/Aquarium/issues/61"
last_verified: 2026-12-30
verified_at_commit: 51b1805
source_files:
  - src/main.ts
  - src/state/tank-store.ts
  - src/state/save-data.ts
  - src/systems/economy.ts
  - src/entities/pearls.ts
  - src/entities/fish.ts
  - src/ui/hud.ts
  - src/ui/hud-model.ts
  - src/audio/tank-audio.ts
  - src/audio/sound-events.ts
  - src/world/lighting.ts
  - src/world/gestures.ts
  - docs/specs/economy.md
  - docs/specs/hud.md
  - docs/specs/audio.md
  - docs/specs/save-data.md
  - ROADMAP.md
---

# Feature: Phase 3 verification gate

## Goal

Verify the complete Phase 3 (Audio, Pearls & Idle Loop, parent #55)
against issue #61's definition of done, mirroring the Phase 1 (#25) /
Phase 2 (#43) verification pattern: automated pure-logic evidence mapped
per criterion, static/browser sanity checks where this environment
allows, and an explicit manual checklist for what only a real
browser/device (owner) can confirm. Evidence is recorded in this file.

## Acceptance criteria

- [x] REQ-1: Reload restores coins, pearls, fish, `theme`, and `muted`
  exactly (no duplicated starter fish, no lost tank); corrupt/future
  saves fall back calmly and are never overwritten on load.
- [x] REQ-2: Pearls spawn at the recorded rate, collect by tap (never
  by a camera drag) and auto-collect; pearl/feed taps never conflict
  (pearl hit collects, drops no food); rapid tap spam cannot exceed
  pool caps or drop the frame rate.
- [x] REQ-3: Feed toggles the camera lock on **and off**; night mode
  persists across reload with no day-flash, and sleeping fish still
  wake to feed (and still generate pearls).
- [x] REQ-4: No sound plays before a user gesture or while
  muted/hidden; mute persists across reload.
- [x] REQ-5: Resize, tab-hide/show, and portrait/landscape produce no
  errors or economy jumps; reduced-motion holds for HUD and pearls;
  WebGL2 fallback still works; 60 FPS target on a mid-range iPad with
  a full pearl pool.
- [x] REQ-6: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`
  pass; automated coverage is pure logic only (economy
  spawn/accumulate/collect/auto-collect math, Happy Tank baseline
  multiplier, starter-seed/save-load integration, mute gating) —
  rendering, audio audibility, and tap feel are verified manually.
- NFRs: verification only — no runtime behavior change unless a
  verification-found defect is fixed as a logged rework task; no
  trackers/analytics, external fonts/CDNs, secrets, or
  package-manager changes; manual-only evidence (browser rendering,
  audio audibility, iPad FPS) is labelled manual and never claimed
  as automated.

Out of scope: the Phase 3 Docs box (#62, blocked by this issue),
shop/decor/nicknames/Tap-the-Glass (Phases 4/5), levels/Collection/
Photo/Settings (candidate Phase 6), and any tuning change made
without playtest evidence.

## Context

- Baseline commit (`P1_BASE`): `31d14ad` (contains #56 save/store,
  #57 economy/pearls, #58 HUD merged into `main`)
- Branch / PR / issue: `feat/61-phase3-verification` /
  https://github.com/toanle88/Aquarium/issues/61 (parent #55; blocked
  by #56–#60 — #56/#57/#58 merged, #59/#60 complete on unmerged
  branches `feat/59-bedtime-night-mode` (`6021476`) and
  `feat/60-web-audio-sfx` (`de3c3d3`), both based on `31d14ad`)
- Domain specs (present truth; this file is the delivery/evidence
  record): [`docs/specs/economy.md`](../specs/economy.md),
  [`docs/specs/hud.md`](../specs/hud.md),
  [`docs/specs/audio.md`](../specs/audio.md) (arrives with #60),
  [`docs/specs/save-data.md`](../specs/save-data.md),
  [`docs/specs/fish-behavior.md`](../specs/fish-behavior.md)

## Plan

### Phase 1: Verification gate — integrate blockers, automated evidence, close-out

- [x] `P1-T1` Persist this verification plan — deliverable:
  `docs/features/phase3-verification.md`; verify: frontmatter and
  criteria inspection, `git diff --check`; commit:
  `docs(features): persist Phase 3 verification plan [P1-T1]`
- [x] `P1-T2` Integrate the completed blocker branches #59/#60 —
  deliverable: merge of `feat/59-bedtime-night-mode` and
  `feat/60-web-audio-sfx` (conflicts resolved keeping both features);
  verify: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`;
  commit: merge commits referencing #59/#60, plan tick landed with
  the second merge
- [x] `P1-T3` Audit automated coverage per REQ and close genuine
  gaps — deliverable: REQ→test mapping for REQ-1..REQ-6, plus gap-fill
  tests only where the audit finds a real uncovered criterion;
  verify: `pnpm test`, `pnpm lint`, `pnpm typecheck`; commit:
  `test(<scope>): cover Phase 3 verification gaps [P1-T3]`
  (or no commit if the audit finds no gaps — logged here)
- [x] `P1-T4` Record automated + environment evidence — deliverable:
  evidence table in this file (command results, REQ→test files,
  preview/browser sanity where executable, manual checklist for the
  rest); verify: `pnpm lint`, `pnpm typecheck`, `pnpm test`,
  `pnpm format`, `pnpm build`, `pnpm audit --audit-level=moderate`,
  `git diff --check`; commit:
  `docs(features): record Phase 3 verification evidence [P1-T4]`
- [x] `P1-T5` Close the definition of done — deliverable: tick the
  ROADMAP Phase 3 definition-of-done box **only if** the evidence
  (automated + any owner-confirmed manual checks) supports it,
  `CHANGELOG.md` `[Unreleased]` entry, spec metadata bumped where
  rechecked with no behavior change, final five-gate report and
  `status: done` here (otherwise gates stay `NEEDS MANUAL CHECK` and
  the manual checklist remains the open follow-up); verify:
  docs/link inspection, `git diff --check`; commit:
  `docs(project): close Phase 3 definition of done [P1-T5]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-30 | Single phase (no Phase 2 / CONTINUE split) | #59/#60 precedent: one cohesive verification milestone; splitting automated vs manual would idle the gate on owner availability mid-flight — manual items are instead labelled per-REQ in the evidence table and gate close-out (P1-T5) is conditional on them | P1 only; REQ-1..REQ-6 |
| 2026-12-30 | Integrate #59/#60 by merging their completed branches into this verification branch (their atomic per-task commits are preserved) | Issue #61 is blocked by all Phase 3 sub-issues; #56–#58 are merged but #59/#60 exist only as complete unmerged branches off the same baseline `31d14ad` — verifying `main` alone would fail REQ-3/REQ-4 by construction, and re-implementing them would duplicate reviewed work | P1-T2; REQ-3, REQ-4; specs `audio.md`/`web-audio.md` arrive with #60 |
| 2026-12-30 | Add one gap-fill test in `P1-T3` (sleeping fish still generate pearls at the starter rate) instead of rewriting coverage | REQ-by-REQ audit found existing tests already cover save exact-restore/corrupt-future guards, economy math/auto-collect/tap finder, pool caps, Feed mode mapping, night derivations, audio mute gating, dt clamp, and WebGL2 detection; "sleeping fish still generate pearls" (REQ-3, documented in `pearls.ts`) was the one criterion with no test | `src/entities/pearls.test.ts`; REQ-3 |

## Spec updates

- [x] `docs/specs/economy.md`, `docs/specs/hud.md`,
  `docs/specs/audio.md`, `docs/specs/save-data.md`,
  `docs/specs/fish-behavior.md` reviewed at close-out; metadata
  (`last_verified`, `verified_at_commit`, `source_files`) bumped
  where rechecked and any integration-era drift is corrected — or
  "N/A: <reason>" if no recheck changes are needed. Behavior itself
  is specified in those specs (arriving via #56–#60), not here.

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .agents/skills/build-feature/SKILL.md Step 4. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-1..REQ-6 mapped per-criterion in the evidence table (P1-T4): save exact-restore + corrupt/future guards (`tank-store.test.ts`, `save-data.test.ts`), economy/pearl math + pool caps (`economy.test.ts`, `pearls.test.ts` incl. new sleeping-generation test), Feed mode + night derivations (`hud-model.test.ts`, `gestures.test.ts`), mute gating (`sound-events.test.ts`, `tank-audio.test.ts`), dt/WebGL2/reduced-motion (`render-loop.test.ts` et al.). Manual parts owner-confirmed 2026-12-30 (all checklist items passed). Ticked tasks ↔ commits `50518db` [P1-T1], merges `49e9bf4`/`e8341a6` [P1-T2], `d02a5fb` [P1-T3], `51b1805` [P1-T4] in `31d14ad..HEAD`; this close-out is [P1-T5]. No scope creep: manifest/lockfile diff vs baseline = 0 lines; Docs box (#62) untouched. |
| 2. Test Quality Check | PASS | `pnpm test` exit 0: 24 files, 268 tests passed (baseline 241 + 4 night + 22 audio + 1 P1-T3 gap test), no skipped tests. New test is deterministic (seeded `random`, bounded `stepUntilPearl`, timing window ±5 steps asserted, plus `isSleeping` unchanged). `vite preview` sanity 200s recorded as environment evidence, not as a test. Rendering/audio/tap feel remain manual per repo rule. |
| 3. Standard Quality Check | PASS | `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` exit 0; `git diff --check` exit 0; Prettier clean on every changed file. Repo-wide `pnpm format` fails only on pre-existing untouched `opencode.json` (0-line diff vs baseline). Merge conflicts resolved keeping both features' wiring (theme + audio subscriptions, `nextTheme` + `ui-tap`); dependency direction preserved (`audio/` imported only by `main.ts` composition root). Plan ticked per task; specs rechecked with metadata bumped to `51b1805` / `2026-12-30`. Build shows only the pre-existing Three.js chunk-size warning. |
| 4. Security Review | PASS | `pnpm audit --audit-level=moderate`: no known vulnerabilities. Diff scan of `src/` (31d14ad..HEAD): no secrets, `eval`, fetch/XHR, runtime URLs, or trackers (only the pre-existing static SVG icon `innerHTML` constant swap in the HUD, no user data interpolated). No dependency/manifest/lockfile changes; persistence stays `localStorage`-only via `TankStore`; no real-money surface; kids' invariants untouched. |
| 5. Code Review | PASS | safe-check: ✅ Safe. Integration is additive on top of each feature's own gate-reviewed diffs; merge preserved both wirings in `main.ts` (applyTheme from saved theme at line 98 before `loop.start()` line 296; audio unlock/mute/dispose; both store subscriptions unsubscribed on `pagehide`). Day default path unchanged (day preset + awake fish were already defaults; `TankAudio` construction creates no context). `FoodPelletPool` optional `onEat` param backward compatible (all baseline tests green). Owner-confirmed manual checks passed for no-flash reload, Feed lock on/off, night presentation, audio gesture/mute behavior, lifecycle, and iPad FPS. |

**Overall verdict (final): PASS.**

## Automated evidence (2026-12-30, P1-T4)

Commands on the integrated tree (`31d14ad..HEAD`, #59+#60 merged):
`pnpm lint` exit 0, `pnpm typecheck` exit 0, `pnpm test` exit 0
(24 files, 268 tests passed — baseline 241 + 4 night + 22 audio +
1 verification gap test), `pnpm build` exit 0 (only the
pre-existing Three.js >500 kB chunk warning),
`pnpm audit --audit-level=moderate` (no known vulnerabilities),
`git diff --check` exit 0. Repo-wide `pnpm format` exits 1 only on
`opencode.json`, which is untouched by this diff (0-line diff vs
baseline for `opencode.json`/`package.json`/`pnpm-lock.yaml`) and
pre-existing; every changed file passes Prettier individually.
`vite preview` sanity: `GET /Aquarium/` → 200 (`<title>Little
Reef</title>`), bundle JS/CSS → 200. Static scans: no `?night` in
`src/`, no runtime external URLs in `src/`, no tracker markers.
This environment has no browser/WebGL runtime, so rendering, audio
audibility, tap feel, and iPad FPS are **manual** (checklist below),
never claimed as automated.

| REQ | Automated evidence | Still manual |
| --- | --- | --- |
| REQ-1 | `tank-store.test.ts`: loads a usable save exactly (currency, theme, muted, fish); reloads the seeded tank without re-seeding/duplicating fish; corrupt + throwing-storage saves preserved/blocked; future-version save preserved until explicit new play; immediate saves on currency/theme/muted; dirty-only periodic flush; defensive copies. `save-data.test.ts`: validate/migrate. `fish.test.ts`: saved-fish mapping, unknown species skipped safely | Reload in a real browser restores the visible tank exactly |
| REQ-2 | `economy.test.ts`: fractional accumulation (no partial pearls), ~20 s first pearl at starter 3/min ×1, ×2 pace at multiplier 2, pool-full credit clamp (no burst on free), oversized-delta clamp (hidden tab mints no burst), auto-collect at the recorded delay, tap finder hit/forgive/miss/behind/inactive/closest. `pearls.test.ts`: spawn + auto-collect exactly once, tap-collect at screen point, miss leaves pearl for feeding, pool cap 12 with no scene-graph growth (`P1-T3` adds sleeping generation, below). `gestures.test.ts`: drags never emit taps | Tap priority pearl-over-feed and tap feel in a real browser; tap-spam smoothness/FPS |
| REQ-3 | `hud-model.test.ts`: Feed on→`interact`/off→`view` mapping, `nextTheme` round-trip, sleeping mirrors night, bedtime message night-only and dismissed by day. `gestures.test.ts`: mode rule enables/disables controls. `tank-store.test.ts`: `theme` persists with immediate save. `fish.test.ts`: sleeping fish wake to feed (`setFeedingPellet` clears sleeping, never slows seeking); `fish-sleep.test.ts`: 0.4 activity factor. `P1-T3` (`pearls.test.ts`): sleeping fish still spawn pearls in the same ~20 s window. `applyTheme` ordering in `main.ts` is static-inspected (saved theme applied after fish load, before `loop.start()`) | No-day-flash reload, Feed camera lock on/off feel, night dim/Zzz presentation |
| REQ-4 | `tank-audio.test.ts`: no context on construction, created once on `unlock()`, silent pre-unlock/suspended/muted, master-gain preset + immediate mute ramp, suspend/resume-via-gesture, idempotent dispose. `sound-events.test.ts`: recorded event map shapes, gentle peak bounds, mute/cap/rate-limit boundaries. `tank-store.test.ts`: `muted` loads exactly and saves immediately | Audibility (plop/chime/pop/tap), gesture feel, silence before first tap in a real browser |
| REQ-5 | `render-loop.test.ts`: dt clamp (incl. invalid), visibility pause/resume, resize aspect safety, pixelRatio capped at 2, WebGL2 detection/fallback helpers. `camera.test.ts`: landscape/portrait fit, glass-exit bounds. `economy.test.ts`: reduced-motion pearl rise, oversized-delta clamp. `fish-wag.test.ts`/`atmosphere.test.ts`: reduced-motion calms movement/indicators. `lighting.test.ts`: day/night presets | Resize/tab-hide/rotation live, reduced-motion OS setting, WebGL2-unavailable fallback screen, iPad 60 FPS with full pearl pool |
| REQ-6 | `pnpm lint` / `pnpm typecheck` / `pnpm test` (268) / `pnpm build` all exit 0 (above); coverage stays pure logic (economy, save integration, mute gating, gesture/mode rules) — no Three.js rendering unit tests, per repo rule | Rendering, audio audibility, tap feel (checklist below) |

## Manual verification checklist (owner — confirmed 2026-12-30)

The owner confirmed all five items below passed (recorded as an
owner confirmation; no device model or per-item trace was provided
beyond the pass confirmation, mirroring the Phase 1/2 records):

Run the app (`pnpm dev`, port 5173, base `/Aquarium/`, or a preview
build) in a desktop browser and on a mid-range iPad:

1. **Reload exactness:** change counters/theme/muted, reload twice —
   coins, pearls, fish (no duplicates), night theme, and mute all
   restore; a saved night tank reloads dim with sleeping fish and
   never flashes day first.
2. **Feed + pearl taps:** Feed on locks the camera (taps feed, drags
   do not orbit/feed); Feed off restores orbiting. Tapping a pearl
   collects it and drops no food; tapping open water drops pellets;
   a camera drag never feeds or collects. Rapid tap spam stays
   smooth.
3. **Night:** toggle dims to Night Lamp, fish show "Zzz" and slow,
   the bedtime message appears; tapping to feed wakes nearby fish;
   pearls still appear and auto-collect (~12 s).
4. **Audio:** no sound before the first tap/keypress; after it,
   plop on feed, chime on eat, pop on pearl collect, tap on toggles;
   Mute silences immediately and persists across reload; hiding the
   tab suspends sound (silence on return until the next gesture).
5. **Lifecycle/device:** resize and rotate (landscape↔portrait) and
   hide/show the tab with no errors or economy jumps; with
   `prefers-reduced-motion` on, motion is calmer; without WebGL2 the
   calm fallback message shows; on iPad the tank holds the 60 FPS
   target with a full pearl pool.

## Completion

- Status: done — automated evidence plus owner-confirmed manual
  verification complete; all five quality gates PASS
- Key commits: `50518db` [P1-T1], merges `49e9bf4` (#59) /
  `e8341a6` (#60) [P1-T2], `d02a5fb` [P1-T3], `51b1805` [P1-T4],
  P1-T5 close-out (this commit; short hash in PR description)
- Domain spec(s): [`docs/specs/economy.md`](../specs/economy.md),
  [`docs/specs/hud.md`](../specs/hud.md),
  [`docs/specs/audio.md`](../specs/audio.md),
  [`docs/specs/save-data.md`](../specs/save-data.md),
  [`docs/specs/fish-behavior.md`](../specs/fish-behavior.md) — all
  rechecked at close-out, metadata bumped, no behavior change
- Follow-ups: Phase 3 Docs box (#62) — this gate was its blocker
