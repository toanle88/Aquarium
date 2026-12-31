---
status: done
feature: decor-save-inventory
roadmap_ref: Phase 4, #72 (part of #71)
last_verified: 2026-12-30
verified_at_commit: 8fd2b16
source_files:
  - src/types/save.ts
  - src/types/index.ts
  - src/state/save-data.ts
  - src/state/save-data.test.ts
  - src/state/tank-store.ts
  - src/state/tank-store.test.ts
  - src/state/index.ts
  - docs/specs/save-data.md
  - docs/README.md
---

# Feature: Save/Inventory Contract & Decor Store Mutators (#72)

## Goal

Define and implement the v2 save-schema migration adding `decorInventory` with a one-time starter grant, plus `TankStore` mutators for placing, moving, and storing decorations with fail-soft auto-save and a pure-validator hook for sibling issue #74.

## Acceptance criteria

- [x] REQ-1: `SaveData` advances to schema v2 (`CURRENT_SAVE_VERSION = 2`) with `decorInventory: DecorInventory` (`Record<string, number>`). `SAVE_MIGRATIONS[1]` upgrades v1 saves to v2 by granting `STARTER_DECOR_INVENTORY` exactly once; existing v2 saves (including empty `{}` or `0` counts) are never re-granted on load.
- [x] REQ-2: Starter inventory numeric counts are recorded and seeded on new tanks (`createStarterSave`), inventory-only (`decorations: []`): `pebble-cluster: 2` (foreground), `moss-rock: 2` (midground), `driftwood: 1` (midground), `grass-tuft: 2` (foreground), `stem-plant: 2` (background) — 9 items total. `createFreshSave` remains strictly empty (`decorInventory: {}`).
- [x] REQ-3: `validateSaveData` validates `decorInventory` (plain object, non-empty keys, non-negative safe integer counts, rejects prototype-pollution keys `__proto__`/`constructor`/`prototype`). `cloneSave` deep-clones `decorInventory`.
- [x] REQ-4: `TankStore` exposes `placeDecoration`, `moveDecoration`, and `storeDecoration` with change reason `'decorations'` and immediate fail-soft auto-save: placing decrements inventory, storing returns the count (reversible, no destroy/delete); unknown/missing/`x0` items, duplicate IDs, non-finite coords, non-positive scales, and validator-rejected placements are calm no-ops; corrupt/future-version blocked-write fallback stays in memory until `beginNewPlay()`.
- [x] REQ-5: Placement/move validity supports an optional `validateDecorPlacement` callback in `TankStoreOptions` (passing cloned candidate, cloned existing items excluding self on move, and `'place' | 'move'` mode) so sibling issue #74 plugs in pure `systems/` rules without the store trusting the UI layer.
- [x] REQ-6: `docs/specs/save-data.md` and `docs/README.md` are updated with the v2 contract, starter counts, migration rule, and decor mutators, with metadata bumped.
- NFRs: Pure logic only in Vitest (no DOM/Three.js); zero-stress calm no-ops; no external deps or network; `localStorage`-only persistence.

Out of scope: `DECOR_DEFS` catalog and meshes (#73), pure bounds/overlap/Happy Tank rules (#74), floor raycasting/controller (#75), decorate UI (#76), decor audio (#77), Phase 4 verification (#78), and the new `docs/specs/aquascaping.md` living spec (#79).

## Context

- Baseline commit (`P1_BASE`): `ef64477`
- Branch / PR / issue: `feat/72-decor-save-inventory` (issue #72, part of #71)

## Plan

### Phase 1: v2 Save Schema, Inventory Migration & Store Mutators

- [x] `P1-T1` Bump `SaveData` to v2 with `decorInventory`, `STARTER_DECOR_INVENTORY`, `SAVE_MIGRATIONS[1]`, validation, and unit tests (`3f55d43`) — deliverable: `src/types/save.ts`, `src/types/index.ts`, `src/state/save-data.ts`, `src/state/save-data.test.ts`, `src/state/index.ts`; verify: `pnpm test`, `pnpm typecheck`, `pnpm lint`; commit: `feat(state): add v2 decorInventory migration and validation [P1-T1]`
- [x] `P1-T2` Add `TankStore` decor mutators (`placeDecoration`, `moveDecoration`, `storeDecoration`), `decorations` change reason, `decorInventory` deep-cloning, starter seeding, validator hook, and unit tests (`ca98f0f`) — deliverable: `src/state/tank-store.ts`, `src/state/tank-store.test.ts`, `src/state/index.ts`; verify: `pnpm test`, `pnpm typecheck`, `pnpm lint`; commit: `feat(state): add decoration inventory mutators to TankStore [P1-T2]`
- [x] `P1-T3` Update `docs/specs/save-data.md` and `docs/README.md` with the v2 contract, starter counts, migration, and decor mutator rules (`04a9415`) — deliverable: `docs/specs/save-data.md`, `docs/README.md`; verify: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `git diff --check`; commit: `docs(specs): document v2 decor inventory contract and store mutators [P1-T3]`
- [x] `P1-R1` Fix Prettier formatting in `src/state/save-data.test.ts` and `src/state/tank-store.ts` (`8fd2b16`) — deliverable: `src/state/save-data.test.ts`, `src/state/tank-store.ts`; verify: `pnpm exec prettier --check src/state/save-data.test.ts src/state/tank-store.ts`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`; commit: `fix(state): format save-data.test.ts and tank-store.ts with Prettier [P1-R1]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-30 | Chose v2 schema migration (`SAVE_MIGRATIONS[1]`, `CURRENT_SAVE_VERSION = 2`) granting starter counts once to v1 saves and seeded tanks | User confirmed; leverages existing migration chain and keeps v2 explicit for Phase 5 shop | `P1-T1`, `P1-T2`, `docs/specs/save-data.md` |
| 2026-12-30 | Inventory-only starter (`decorations: []`) with 9 items: `pebble-cluster: 2`, `moss-rock: 2`, `driftwood: 1`, `grass-tuft: 2`, `stem-plant: 2` | User confirmed; covers all 3 layers and preserves ×1 baseline until player places decor | `P1-T1`, `P1-T2`, `docs/specs/save-data.md` |
| 2026-12-30 | Optional `validateDecorPlacement` callback in `TankStoreOptions` | User confirmed; keeps #72 decoupled from #73 (`DECOR_DEFS`) and #74 (`systems/` placement rules) | `P1-T2`, `docs/specs/save-data.md` |

## Spec updates

- [x] `docs/specs/save-data.md` updated for v2 `decorInventory`, `SAVE_MIGRATIONS[1]`, starter counts, and decor store mutators; metadata (`last_verified`, `verified_at_commit`, `source_files`) bumped
- [x] `docs/README.md` index row for `specs/save-data.md` updated
- Note: `docs/specs/aquascaping.md` will be created in sibling docs sub-issue #79 (linking back to `docs/specs/save-data.md` and the decisions recorded here).

## Quality gates

### Cycle 1 (at `04a9415`)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-1–REQ-6 satisfied across `src/types/save.ts`, `src/state/save-data.ts`, `src/state/tank-store.ts`, tests, `docs/specs/save-data.md`, and `docs/README.md`. |
| 2. Test Quality Check | PASS | `pnpm test`: 24/24 files, 286/286 tests pass (44 in `save-data.test.ts`, 27 in `tank-store.test.ts`). Happy paths, edge cases, v1→v2 migration, no-re-grant, prototype keys, blocked writes, and self-excluded move verified. |
| 3. Standard Quality Check | FAIL | `pnpm format` flagged `src/state/save-data.test.ts` and `src/state/tank-store.ts` (plus unrelated pre-existing `opencode.json`). `pnpm lint`, `pnpm typecheck`, `pnpm build`, and `git diff --check` all exited 0. |
| 4. Security Review | PASS | Prototype-pollution keys (`__proto__`, `constructor`, `prototype`) rejected in `validateDecorInventory`; `hasOwnInventoryKey` uses `Object.prototype.hasOwnProperty.call`; no external deps, network, or secrets. |
| 5. Code Review | PASS | Defensive cloning for `decorInventory`, `candidate`, and `existing`; clean calm no-ops; zero per-frame allocations; fail-soft auto-save matches existing mutators. |

### Cycle 2 (after `P1-R1`, at `8fd2b16`)

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | REQ-1–REQ-6 satisfied across `src/types/save.ts`, `src/types/index.ts`, `src/state/save-data.ts`, `src/state/tank-store.ts`, tests, `docs/specs/save-data.md`, and `docs/README.md`. |
| 2. Test Quality Check | PASS | `pnpm test`: 24/24 files, 286/286 tests pass (44 in `save-data.test.ts`, 27 in `tank-store.test.ts`). Pure logic only, deterministic, no skipped/flaky tests. |
| 3. Standard Quality Check | PASS | `prettier --check` on all 10 touched files passed; `pnpm lint`, `pnpm typecheck`, `pnpm build`, and `git diff --check ef64477..HEAD` all exited 0. (Pre-existing unrelated `opencode.json` left untouched.) |
| 4. Security Review | PASS | Prototype-pollution keys (`__proto__`, `constructor`, `prototype`) rejected in `validateDecorInventory`; `hasOwnInventoryKey` uses `Object.prototype.hasOwnProperty.call`; no external deps, network, trackers, or secrets. |
| 5. Code Review | PASS | Defensive cloning for `decorInventory`, `candidate`, and `existing`; calm no-ops; zero per-frame allocations; fail-soft auto-save matches existing mutators; `save-data.md` matches code with bumped metadata. |

## Completion

- Status: done
- Key commits: `3f55d43` (`P1-T1`), `ca98f0f` (`P1-T2`), `04a9415` (`P1-T3`), `8fd2b16` (`P1-R1`)
- Domain spec(s): [`docs/specs/save-data.md`](../specs/save-data.md)
- Follow-ups: #73 (`DECOR_DEFS`), #74 (pure bounds/overlap validator wired into `TankStoreOptions.validateDecorPlacement`), #79 (`docs/specs/aquascaping.md` + `ROADMAP.md` tick). Pre-existing `opencode.json` Prettier warning noted separately (untouched).
