---
status: done
feature: save-store-wiring
roadmap_ref: "Phase 3, https://github.com/toanle88/Aquarium/issues/56 (parent #55)"
last_verified: 2026-12-28
verified_at_commit: 4471997
source_files:
  - src/state/tank-store.ts
  - src/state/tank-store.test.ts
  - src/state/save-data.ts
  - src/entities/fish.ts
  - src/main.ts
---

# Feature: Save/Store Wiring in `state/`

## Goal

Wire the Phase 0 save contract (`docs/specs/save-data.md`, issue #6) into
the running game: a `TankStore` in `src/state/` loads the tank (seeding a
starter tank only when there is no save), auto-saves fail-soft, and
`main.ts` spawns live fish from the loaded save instead of the
code-spawned Phase 2 prototypes (issue #56, Phase 3 of #55). Reload then
restores coins, pearls, fish, `theme`, and `muted` exactly, with no
duplicated starter fish.

## Acceptance criteria

- [x] REQ-1: Load outcome is explicit — `loaded` (usable save),
  `seeded` (no save at all), `corrupt-fallback` (unparseable/invalid/
  unreadable), `future-version-fallback` (version > current). Corrupt
  and future-version saves are **never auto-overwritten on load or by
  later auto-save**; writes stay blocked until an explicit
  `beginNewPlay()`. A failed save never throws/crashes play and stays
  dirty for a later retry.
- [x] REQ-2: Starter tank is seeded **and persisted** only when there is
  no save: `clownfish` + `neon-tetra` with `FishDef.defaultSize`,
  default display names, and `generateSaveId()` IDs — a reload loads
  those same fish and never re-seeds or duplicates them. Corrupt/future
  fallback shows the starter tank in memory only (unpersisted).
- [x] REQ-3: Auto-save fires immediately on currency collection
  (`addCoins`/`addPearls`) and on `theme`/`muted` changes
  (`setTheme`/`setMuted`), periodically every ~30 s **dirty-only**
  (injectable scheduler, never per frame), and on
  `visibilitychange`-hidden / `pagehide` **before** loop disposal
  (wired in `main.ts`).
- [x] REQ-4: Loading replaces the code-spawned prototype fish in
  `main.ts`; `FoodPelletPool` is built from the loaded fish. The
  `SavedFish` → `FishEntity` mapping is recorded in the fish/save
  specs: species resolves via `FISH_DEFS`, unknown species are skipped
  for spawning (no crash, save not dropped, record retained in the
  snapshot), `id`/`name`/`size` carry over, `happiness` stays in the
  save only, and — since `SavedFish` has no position/fed state — fish
  respawn at spawn positions with hunger reset on reload.
- [x] REQ-5: `state/` emits typed events subscribers receive via the
  public store API; dependency direction holds (`state/` imports only
  `types/`/`data/` + its own contract core; no entity imports DOM UI).
- [x] REQ-6: Living specs (`save-data.md`, `fish-behavior.md`,
  `render-loop.md` wiring), `docs/ARCHITECTURE.md`, the ROADMAP Phase 3
  save/store checkbox, and `CHANGELOG.md` are updated; spec frontmatter
  metadata is bumped.
- NFRs: `localStorage`-only persistence, no new dependencies, fail-soft
  on every storage/listener error, no per-frame work added (30 s dirty
  interval only), pure store logic Vitest-covered with injected
  storage/scheduler/clock/ids (rendering not unit-tested).

Out of scope: pearl economy/spawn/collect (#57), HUD (#58),
Day/Night toggle + applying saved `theme` before first frame + removing
the `?night` dev trigger (#59), Web Audio + applying `muted` (#60),
shop/coin spending, decor persistence behaviour, any explicit
new-play/reset **UI** (store API only; no caller in `main.ts`), and a
v2 migration for fish position/fed state.

## Context

- Baseline commit (`P1_BASE` for the first phase): `4471997`
- Branch / PR / issue: `feat/56-save-store-wiring` /
  https://github.com/toanle88/Aquarium/issues/56 (parent #55)

## Plan

### Phase 1: Save/store wiring — load outcomes, auto-save, loaded fish

- [x] `P1-T1` Persist this feature plan — deliverable:
  `docs/features/save-store-wiring.md`; verify: frontmatter present,
  `git diff --check`; commit:
  `docs(features): persist save-store wiring plan [P1-T1]`
- [x] `P1-T2` Implement `TankStore` in `state/` — deliverable:
  `src/state/tank-store.ts` (load-outcome classification against
  `save-data.ts` contract as-is, starter seeding, dirty/blocked-write
  rules, immediate currency/theme/muted saves, ~30 s dirty-only
  periodic save via injectable scheduler, `flush()`, `beginNewPlay()`,
  typed change events, defensive snapshot copies), `src/state/index.ts`
  re-exports; verify: `pnpm typecheck` + `pnpm lint`; commit:
  `feat(state): add tank store with load outcomes and auto-save [P1-T2]`
- [x] `P1-T3` Cover the store with pure-logic tests — deliverable:
  `src/state/tank-store.test.ts` (no-save seeding + persistence +
  reload-no-duplicate, loaded round-trip, corrupt/future preservation
  incl. blocked writes and `beginNewPlay`, immediate saves on
  currency/theme/muted, dirty-only periodic flush, failed-save retry,
  read-error fallback, invalid mutation args, event emission/unsubscribe,
  snapshot isolation); verify: `pnpm test src/state/tank-store.test.ts`;
  commit: `test(state): cover tank store load and auto-save rules [P1-T3]`
- [x] `P1-T4` Map `SavedFish` → `FishEntity` in `entities/` —
  deliverable: `src/entities/fish.ts` (`size`/`displayName` options,
  `createFishEntitiesFromSave` returning spawned fish + skipped species,
  deterministic spawn slots; unknowns skipped without dropping the
  save) + mapping tests in `src/entities/fish.test.ts`; verify:
  `pnpm test src/entities/fish.test.ts`; commit:
  `feat(entities): spawn fish entities from saved fish [P1-T4]`
- [x] `P1-T5` Wire loaded tank into `main.ts` — deliverable:
  `src/main.ts` (store from `localStorage` adapter before first frame,
  loaded fish replace `createPrototypeFish`, `FoodPelletPool` from
  loaded fish, `?night` dev trigger retargeted at loaded fish,
  `visibilitychange`-hidden + `pagehide` flush **before** loop disposal,
  store disposed on `pagehide`); verify: `pnpm lint`, `pnpm typecheck`,
  `pnpm test`, `pnpm build`; commit:
  `feat(main): load tank from save instead of prototype fish [P1-T5]`
- [x] `P1-T6` Update living specs and roadmap — deliverable:
  `docs/specs/save-data.md` wiring section replaced with implemented
  rules, `docs/specs/fish-behavior.md` mapping + replaced spawn path,
  `docs/specs/render-loop.md` wiring note, `docs/ARCHITECTURE.md`
  current-state/save sections, `docs/README.md` index dates,
  `ROADMAP.md` Phase 3 save/store box ticked, `CHANGELOG.md`
  `[Unreleased]` entry; verify: links/frontmatter, `git diff --check`,
  `pnpm format`; commit:
  `docs(state): document save-store wiring and tick roadmap [P1-T6]`
- [x] `P1-T7` Run all five quality gates and record completion
  (rework loops as needed) — deliverable: gate report + Completion in
  this file, `status: done`; verify: `pnpm lint && pnpm typecheck &&
  pnpm test && pnpm build` on `4471997..HEAD`; commit:
  `docs(features): complete save-store wiring after quality gates [P1-T7]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-28 | Single phase (no Phase 2 / CONTINUE split) | Issue #56 is one cohesive sub-issue milestone: the store without `main.ts` wiring is dead code and the wiring needs the entity mapping, so no intermediate state is independently shippable (same call as the #6 contract plan) | P1 only |
| 2026-12-28 | Corrupt/future fallback = starter tank shown in memory, writes blocked until explicit `beginNewPlay()` | Issue: fallback to a fresh tank, never auto-overwritten on load, only explicit new play writes — and zero-stress requires the displayed tank to stay calm/playable; persisting the seed would clobber the preserved save | REQ-1/REQ-2, P1-T2/T3, save-data spec |
| 2026-12-28 | `beginNewPlay()` keeps the currently displayed tank (incl. fallback-session changes) and persists it | Explicit new play writes exactly what the player sees; discarding fallback-session progress would violate the no-lost-progress invariant | REQ-1, P1-T2/T3 |
| 2026-12-28 | Unknown-species fish are skipped for spawning but retained verbatim in the store snapshot | "Skipped or placeholder-spawned without crashing or dropping the whole save" — retaining keeps a future catalog/schema able to load them and keeps writes lossless | REQ-4, P1-T4/T5, fish/save specs |
| 2026-12-28 | Saved `size`/`name`/`happiness`: size+name map onto the entity, happiness stays save-only | `SavedFish` is the persistence record; the entity renders/moves, happiness has no Phase 3 mechanic (positive-only meter is later) and must round-trip unchanged | REQ-4, P1-T4 |

## Spec updates

- [x] `docs/specs/save-data.md` updated for implemented wiring; metadata bumped
- [x] `docs/specs/fish-behavior.md` updated for `SavedFish` mapping + replaced spawn path; metadata bumped
- [x] `docs/specs/render-loop.md` wiring note updated; metadata bumped

## Quality gates

<!-- Append one report per cycle; latest cycle last. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | Issue #56 (fetched via GitHub MCP) mapped REQ-1–REQ-6 to `src/state/tank-store.ts` (four load outcomes, blocked writes, `beginNewPlay`, starter seeding, immediate + ~30 s dirty-only + lifecycle saves), `src/entities/fish.ts` mapping, and `src/main.ts` wiring (loaded fish replace prototypes, `FoodPelletPool` from loaded fish, flush before loop disposal). Ticked tasks `P1-T1`–`P1-T6` correspond to commits `c535024`, `9292401`, `ae972fd`, `205913d`, `e5a0a30`, `b86326a` in `4471997..HEAD`. Two documented readings: usable saves load through `migrateSaveData` (the core `loadSaveData` runs post-parse) because `loadSaveData` alone cannot distinguish no-save from future-version; immediate-save triggers are the store mutators, whose gameplay callers land in #57–#60. No scope creep: `package.json`/`pnpm-lock.yaml` diff = 0 lines; no HUD/economy/audio code. |
| 2. Test Quality Check | PASS | `pnpm test` exit 0: 19 files, 207 tests passed (baseline 182 + 20 store + 5 mapping). `tank-store.test.ts` asserts raw stored bytes preserved verbatim for corrupt/future saves (string equality + write counts), seeded-ID reload without duplication, empty-fish usable save not re-seeded, immediate saves per mutator, 30 s dirty-only periodic flush via fake scheduler, failed-write dirty retry, invalid/unchanged no-ops, throwing-listener isolation, snapshot/event copy isolation, dispose inertness. `fish.test.ts` mapping tests assert id/name/size carry-over, unknown-species skip, def-default fallbacks, spawn-slot cycling, hunger reset. No `.skip`/suppressions in the `src/` diff (grep clean); clocks/ids/timers injected, storage faked — deterministic. Rendering not unit-tested, per repo rule. |
| 3. Standard Quality Check | PASS | `pnpm lint`, `pnpm typecheck`, `pnpm format`, `pnpm test`, `pnpm build` all exit 0 on `4471997..HEAD`; `git diff --check` clean. Environment runs Node v22.22.1 vs the repo's `>=24` engines pin (pre-existing warning; all commands still executed). Build shows only the pre-existing three.js >500 kB chunk warning. Dependency direction preserved (`state/` imports `types/`/`data/` + own core only; entities import no DOM UI). Plan ticked per task in its own commit; specs/ARCHITECTURE/ROADMAP/CHANGELOG updated with bumped metadata (`verified_at_commit: e5a0a30`). |
| 4. Security Review | PASS | No issues found. No new dependencies (manifest/lockfile diff = 0), no network/fetch/eval/innerHTML/secrets/debug output in the `src/` diff (grep clean). Persistence stays `localStorage`-only via the `main.ts` adapter; stored JSON is guarded `JSON.parse` + contract migration/validation before use, unknown fields stripped by the existing validator; IDs via the contract's `generateSaveId` (`crypto.randomUUID()` + documented fallback, non-credential use). No trackers/CDNs/external fonts; no real-money surface (positive-integer coin/pearl adds only, no spending). |
| 5. Code Review | PASS | `safe-check` assessment: changes are additive except `main.ts`'s intended spawn-path replacement — `createPrototypeFish` retained for Phase 2 tests, `FishMeshFactory.create` gains a defaulted scale param and `FishEntity` defaults preserve prior behaviour (existing 182 tests green). No per-frame work added (store is timer/event driven; 30 s dirty check only); periodic timer and listeners are cleared in `dispose()`, and `pagehide` flushes before loop disposal as required. Non-blocking follow-up: manual browser playtest of reload persistence/visuals (owned by the Phase 3 verification gate #61; rendering is never unit-tested in this repo). One documented programmer-error throw: starter seeding throws if a starter species were removed from the static catalog — intentional, catalog-guarded by tests. |

## Completion

- Status: done
- Key commits: `c535024` [P1-T1], `9292401` [P1-T2], `ae972fd` [P1-T3],
  `205913d` [P1-T4], `e5a0a30` [P1-T5], `b86326a` [P1-T6],
  final gate record = this commit [P1-T7]
- Domain spec(s): `docs/specs/save-data.md`, `docs/specs/fish-behavior.md`,
  `docs/specs/render-loop.md` (wiring note)
- Follow-ups: #57 economy calls `addPearls` on collect; #58 HUD subscribes
  to store events; #59 applies `theme` + removes `?night`; #60 applies
  `muted`. Explicit new-play UI (if ever) calls `beginNewPlay()`.
  Manual browser playtest of reload persistence belongs to the Phase 3
  verification gate (#61).
