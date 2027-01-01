---
status: done
feature: decor-placement-happy-tank-rules
roadmap_ref: Phase 4, #74 (part of #71)
last_verified: 2027-01-01
verified_at_commit: 7accd7d
source_files:
  - src/systems/decor-placement.ts
  - src/systems/economy.ts
  - src/state/tank-store.ts
  - src/entities/pearls.ts
  - src/main.ts
---

# Feature: Pure Decor Placement & Happy Tank Rules (#74)

## Goal

Add the pure, Vitest-covered placement rules for decorations (floor
bounds, circular overlap, a single 45° rotation step, inventory count
transitions) and replace the ×1 Happy Tank baseline with a live
per-placed-decoration multiplier that `PearlPool` (and the HUD meter)
read from the store snapshot.

## Acceptance criteria

- [x] REQ-1: Floor-bounds clamping shrinks the safe centre region by
      each item's *scaled* collision radius, derived from
      `SAFE_HALF_WIDTH`/`SAFE_HALF_DEPTH` (centre range
      `±(SAFE_HALF_* − scaledRadius)`, clamped at 0 for oversized
      items), so a valid footprint never crosses the glass — numeric
      per-item bounds at scale 1 are recorded in the aquascaping spec
      and asserted in tests.
- [x] REQ-2: Circular overlap between scaled radii: footprints that
      merely touch (centre distance == sum of radii) are valid; the
      item being moved excludes itself; an unknown candidate `type`
      is invalid while unknown-type *existing* records are inert
      (ignored for overlap — they spawn no mesh, #73).
- [x] REQ-3: One 45° rotation step (`DECOR_ROTATION_STEP_RADIANS`)
      everywhere; `rotationY` values are normalised to `[0, 2π)` by a
      pure rule, and `TankStore` place/move persist normalised values.
- [x] REQ-4: Inventory transitions are pure tested rules
      (can-place / after-placing / after-storing, prototype-safe,
      safe-integer guarded) in `systems/decor-placement.ts`, consumed
      by the `TankStore` mutators from #72 with their existing
      behaviour preserved (place decrements, store increments, no
      destroy/delete).
- [x] REQ-5: Happy Tank formula in `systems/economy.ts`:
      `min(3, 1 + 0.25 × confirmedPlacedCount)`, never below ×1;
      inventory/preview items never count; storing a decoration
      removes only its bonus (banked pearls are never clawed back);
      the ×3 cap aligns with the HUD 3-heart meter
      (`happyTankHeartsForMultiplier` rounds the multiplier).
      `PearlPool` reads the live multiplier via a
      `getHappyTankMultiplier` getter wired in `main.ts` from a
      cached store-snapshot value (default ×1, throwing getter falls
      back to ×1); the HUD meter shows the same live value.
- [x] REQ-6: The pure validator is wired into `TankStore` via the
      #72 `validateDecorPlacement` hook in `main.ts` for both place
      and move (the store never trusts the UI layer); Phase 3
      fractional generation and pool-full clamp are unchanged.
- [x] REQ-7: Living docs updated in this feature:
      `docs/specs/aquascaping.md` (placement rules),
      `docs/specs/economy.md` (live formula),
      `docs/specs/save-data.md` note (store-consumed transitions +
      normalised rotation), `docs/ARCHITECTURE.md` (systems map +
      state→systems rule), `docs/README.md` rows, `CHANGELOG.md`,
      and the ROADMAP Phase 4 placement box ticked.
- NFRs: Pure logic only in Vitest (no Three.js rendering tests); no
  per-frame allocations added (multiplier getter returns a cached
  scalar; clamp can write into a caller-supplied out object);
  invalid inputs are calm no-ops/fallbacks (zero-stress); no new
  dependencies, network, trackers, or external assets; persistence
  stays `localStorage`-only via the existing store.

Out of scope: floor raycasting and the tap/drag ghost controller
(#75), decorate UI/tray (#76), decor audio (#77), Phase 4
verification playtest (#78), and the remaining docs sweep (#79 —
this feature updates only the spec sections its behaviour changes).

## Context

- Baseline commit (`P1_BASE`): `381a37e` (origin/main: #72 and #73 merged)
- Branch / PR / issue: `feat/74-placement-happy-tank-rules` (issue #74, part of #71)

## Plan

### Phase 1: Placement Rules, Live Happy Tank & Wiring

- [x] `P1-T1` Add pure decor placement rules (bounds/clamp, overlap,
      rotation step + normalisation, inventory transitions) with
      tests — deliverable: `src/systems/decor-placement.ts`,
      `src/systems/decor-placement.test.ts`, `src/systems/index.ts`;
      verify: `pnpm test src/systems/decor-placement.test.ts`,
      `pnpm lint`, `pnpm typecheck`; commit:
      `feat(systems): add pure decor placement rules [P1-T1]`
- [x] `P1-T2` Add the live Happy Tank multiplier formula (×0.25 per
      placed decoration, ×3 cap, ×1 floor) with tests — deliverable:
      `src/systems/economy.ts`, `src/systems/economy.test.ts`,
      `src/systems/index.ts`; verify:
      `pnpm test src/systems/economy.test.ts`, `pnpm lint`,
      `pnpm typecheck`; commit:
      `feat(systems): add live Happy Tank multiplier formula [P1-T2]`
- [x] `P1-T3` Make `TankStore` mutators consume the pure inventory
      transitions and persist normalised `rotationY`, with tests —
      deliverable: `src/state/tank-store.ts`,
      `src/state/tank-store.test.ts`; verify:
      `pnpm test src/state/tank-store.test.ts`, `pnpm lint`,
      `pnpm typecheck`; commit:
      `feat(state): consume pure decor inventory and rotation rules [P1-T3]`
- [x] `P1-T4` Wire the live multiplier into `PearlPool` (getter
      option) and `main.ts` (validator hook, cached snapshot
      multiplier for pool + HUD), with tests — deliverable:
      `src/entities/pearls.ts`, `src/entities/pearls.test.ts`,
      `src/main.ts`; verify: `pnpm test`, `pnpm lint`,
      `pnpm typecheck`, `pnpm build`; commit:
      `feat(main): wire live Happy Tank multiplier and placement validator [P1-T4]`
- [x] `P1-T5` Document placement rules and the live formula in the
      living specs, architecture, index, changelog; tick the
      ROADMAP box — deliverable: `docs/specs/aquascaping.md`,
      `docs/specs/economy.md`, `docs/specs/save-data.md`,
      `docs/ARCHITECTURE.md`, `docs/README.md`, `CHANGELOG.md`,
      `ROADMAP.md`; verify: `pnpm lint`, `pnpm typecheck`,
      `pnpm test`, `pnpm build`, `git diff --check`; commit:
      `docs(specs): document placement rules and live Happy Tank multiplier [P1-T5]`
- [x] `P1-R1` Gate 4/5 Low fixes: validator fails closed (never throws)
      on malformed `existing`/resolver results, and clamp computes
      bounds inline so the reused-out drag path allocates nothing —
      deliverable: `src/systems/decor-placement.ts`,
      `src/systems/decor-placement.test.ts`; verify: `pnpm test`,
      `pnpm lint`, `pnpm typecheck`; commit:
      `fix(systems): harden decor placement validator and clamp [P1-R1]`
- [x] `P1-R2` Gate 5 doc fixes: save-data rotation wording scoped to
      place/move + `verified_at_commit` aligned to the wiring commit;
      aquascaping validator `y` semantics recorded — deliverable:
      `docs/specs/save-data.md`, `docs/specs/aquascaping.md`; verify:
      `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `git diff --check`;
      commit: `docs(specs): correct placement spec wording [P1-R2]`
- [x] `P1-R3` Cycle-2 Low fixes: context wrapper passes malformed
      `existing` through the fail-closed guard, resolver calls never
      throw out of the validator, and `PearlPool` clamps the live
      multiplier into its ×1–×3 formula range — deliverable:
      `src/systems/decor-placement.ts`,
      `src/systems/decor-placement.test.ts`, `src/entities/pearls.ts`,
      `src/entities/pearls.test.ts`; verify: `pnpm test`, `pnpm lint`,
      `pnpm typecheck`, `pnpm build`; commit:
      `fix(systems): close validator wrapper bypass and cap pearl multiplier [P1-R3]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-31 | Bounds use `SAFE_HALF_WIDTH`/`SAFE_HALF_DEPTH` minus the scaled radius (conservative: footprint stays inside the safe rect, hence never crosses the glass); oversized items clamp their centre to 0 but are never *valid* placements | The issue requires the formula to derive from the tank/`SAFE_*` constants; the safe rect is the established play area for fish/decor | `P1-T1`, aquascaping spec |
| 2026-12-31 | Happy Tank bonus is ×0.25 per confirmed placed decoration, capped at ×3 (floor ×1): 2 placed → 2 hearts, 6 placed → 3 hearts, cap at 8 placed (the 9-item starter set therefore just reaches it) | Explicit numeric cap aligned with `happyTankHeartsForMultiplier` rounding to 3 hearts; quarter steps keep early placing visibly rewarding without maxing the economy on the first rock | `P1-T2`, `P1-T4`, economy spec |
| 2026-12-31 | Rotation normalisation range is `[0, 2π)`; already-canonical values are returned bit-exact; stepping only adds multiples of the 45° step (no snapping of arbitrary saved angles) | Positive cycle 0°→315°→0° reads naturally for the #75 rotate button; exact passthrough preserves #72 store test values | `P1-T1`, `P1-T3` |
| 2026-12-31 | Unknown-type existing records are inert for placement (no overlap block, no Happy Tank bonus); known-type confirmed placed records are what count | #73 retains unknown records for spawning only; an invisible item must neither invisibly block placement nor invisibly grant bonus | `P1-T1`, `P1-T4`, aquascaping spec |
| 2026-12-31 | `TankStore` imports the pure inventory/rotation rules from `systems/` (one-way: `systems/` never imports concrete `state/`); ARCHITECTURE dependency rule updated in `P1-T5` | Issue #74 states the store mutators consume these rules; the #72 validator hook remains the path for full placement validity | `P1-T3`, ARCHITECTURE.md |
| 2026-12-31 | Rework cycle 1 (`P1-R1`/`P1-R2`) fixes Gate 4/5 Low findings in #74 scope: validator never throws on malformed `existing`, clamp allocates no bounds object, save-data wording/metadata scoped correctly. Remaining Lows (hud.md sweep #79, PearlPool getter range, validator context mirror for #75) deferred as non-blocking | Gates passed with Low findings only; the three fixes are cheap, in-scope correctness/clarity wins | `P1-R1`, `P1-R2`, Cycle 2 gates |

## Spec updates

- [x] `docs/specs/aquascaping.md` gains the placement-rules section;
      `docs/specs/economy.md` replaces the ×1 baseline with the live
      formula; `docs/specs/save-data.md` notes store-consumed
      transitions + normalised rotation; metadata
      (`last_verified`, `verified_at_commit`, `source_files`) bumped
      on each touched spec

## Quality gates

### Cycle 1 (at `6638a8b`, Gates 4/5 delegated to read-only subagents, findings verified against the diff)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-1–REQ-7 mapped to `src/systems/decor-placement.ts` (bounds/overlap/rotation/inventory), `src/systems/economy.ts` (formula), `src/state/tank-store.ts` (consumption), `src/entities/pearls.ts` + `src/main.ts` (live wiring), tests, and the living specs; ROADMAP box ticked; no scope creep beyond #74. |
| 2. Test Quality Check | PASS | `pnpm test`: 27 files, 336/336 pass at `6638a8b` (23 new placement, 5 economy formula, 1 store normalisation, 2 pearl live-multiplier). Numeric bounds table, touching/self/unknown overlap semantics, rotation wrap, prototype-safe inventory, hearts thresholds, live/throwing getter pace all asserted; deterministic, no skips. |
| 3. Standard Quality Check | PASS | `pnpm lint`, `pnpm typecheck`, `pnpm build` exit 0; Prettier clean on all touched files; `git diff --check 381a37e..HEAD` clean; plan ticks in their own commits. |
| 4. Security Review | PASS | Subagent audit: no Critical/High/Medium; empty `package.json`/`pnpm-lock.yaml` diff, no secrets/network/trackers/DOM sinks, prototype-pollution guards verified. Two Lows (malformed-`existing` throw, uncapped getter) → `P1-R1`/`P1-R3`. |
| 5. Code Review | PASS | Subagent audit: no blocking issues; bounds/overlap/rotation/inventory/multiplier logic and allocation-free wiring verified against the diff. Seven Lows recorded; in-scope ones → `P1-R1`/`P1-R2`, rest deferred to #75/#79 (see Completion). |

### Cycle 2 (after `P1-R1`/`P1-R2`, at `e099bd8`) — all five gates re-run on `381a37e..HEAD`

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-1–REQ-7 still satisfied; `P1-R1`/`P1-R2` changed only validator robustness, clamp allocation, and spec wording/metadata. |
| 2. Test Quality Check | PASS | `pnpm test`: 27 files, 337/337 pass (added malformed-collection validator test). |
| 3. Standard Quality Check | PASS | `pnpm lint`, `pnpm typecheck`, `pnpm build`, Prettier check on all touched files, and `git diff --check` all exit 0. |
| 4. Security Review | PASS | Fresh subagent audit: no Critical/High/Medium. One latent Low (context wrapper `?? []` bypass) → `P1-R3`. |
| 5. Code Review | PASS | Fresh subagent audit: Cycle-1 items 1/2/4 addressed, item 3 addressed on the store path with the wrapper Low residual → `P1-R3`; ARCHITECTURE matrix item confirmed a Cycle-1 misread (systems→data is plain ✓). |

### Cycle 3 (after `P1-R3`, at `7accd7d`) — all five gates re-run on `381a37e..HEAD`

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-1–REQ-7 satisfied; wrapper fail-open closed, resolver throws contained, pearl multiplier clamped to the formula range. |
| 2. Test Quality Check | PASS | `pnpm test`: 27 files, 339/339 pass (wrapper/throwing-resolver and ×999-clamp tests added). No skips, no debug statements. |
| 3. Standard Quality Check | PASS | `pnpm lint`, `pnpm typecheck`, `pnpm build` exit 0; Prettier clean on all 18 touched files; `git diff --check` clean; 8 atomic commits each with its plan tick. |
| 4. Security Review | PASS | Fresh subagent audit: no Critical/High/Medium, no dependency changes. Residual Lows unreachable in shipped wiring (throwing custom resolver inert for existing items; optional store validator hook from #72, closed by `main.ts` wiring) — deferred, see Completion. |
| 5. Code Review | PASS | Fresh subagent audit: no blocking findings; Cycle-2 residuals (a)/(b)/(c) verified fixed by execution. Remaining Lows are #75 forward API / #79 docs-sweep items (see Completion); economy wording clause fixed in this finalize commit. |

## Completion

- Status: done
- Key commits: `df412ef` (`P1-T1`), `f0db100` (`P1-T2`), `6070a57` (`P1-T3`), `b93a388` (`P1-T4`), `6638a8b` (`P1-T5`), `e16e0be` (`P1-R1`), `e099bd8` (`P1-R2`), `7accd7d` (`P1-R3`)
- Domain spec(s): [`docs/specs/aquascaping.md`](../specs/aquascaping.md), [`docs/specs/economy.md`](../specs/economy.md) (plus notes in [`docs/specs/save-data.md`](../specs/save-data.md) and [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md))
- Follow-ups: #75 placement controller consumes clamp/bounds/rotation/validator (incl. the exported context wrapper surface); #76 decorate UI consumes inventory helpers; #79 docs sweep updates `docs/specs/hud.md` (still describes the ×1 baseline as future work) and may revisit the throwing-custom-resolver inert-existing residual. Gate 4/5 Low notes deferred: store validator hook remains optional by #72 design (production wiring in `main.ts` always supplies it); crafted-save records with forbidden `type` cannot be stored back (security-safe, unreachable from app-created saves).
