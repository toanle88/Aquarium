---
status: done
feature: folder-structure-constants-types
roadmap_ref: "Phase 0, https://github.com/toanle88/Aquarium/issues/4"
last_verified: 2026-12-25
verified_at_commit: aa0b782
source_files:
  - src/core/constants.ts
  - src/types/save.ts
  - src/types/catalog.ts
---

# Feature: Folder Structure, Constants & Core Types

## Goal

Create the modular `src/` folder structure (issue #4) and the shared tank
constants and core types (`SaveData`, `FishDef`, `DecorDef`) every later
phase imports, keeping static catalog definitions distinct from live
runtime entities.

## Acceptance criteria

- [x] REQ-1: `src/` folders exist: `core/`, `entities/`, `systems/`,
  `world/`, `data/`, `state/`, `ui/`, `types/`, `assets/`; empty module
  placeholders compile with no circular imports.
- [x] REQ-2: The `src/assets/` vs `public/` convention for larger
  `.glb`/texture/audio files is recorded in the repo.
- [x] REQ-3: Tank constants `TANK_WIDTH`, `TANK_HEIGHT`, `TANK_DEPTH`,
  `SAFE_MARGIN` are defined in one obvious location (`src/core/`), separate
  from tunable/catalog values in `src/data/`; invariants (positive dims,
  margin inside the tank) are Vitest-covered.
- [x] REQ-4: Core interfaces `SaveData`, `FishDef`, `DecorDef` are defined
  in one obvious location (`src/types/`, shared types only; non-shared
  types stay co-located with their module), aligned with ROADMAP §4 and
  distinct from live `Fish`/decor runtime entities (issue #7).
- [x] REQ-5: Roadmap Phase 0 "Folder structure" and "Constants & types"
  checkboxes are ticked in this feature.
- NFRs: No behaviour, rendering, persistence logic, tracker/analytics,
  external font/CDN, or new dependency is added. `types/` and `data/`
  depend on nothing above the `types/` foundation (no Three.js/DOM/store
  imports); strict TS + `import type` rules pass.

Out of scope: Save-data contract implementation — schema `version`
migration path, corrupt-save fallback, storage key, ID generation (#6);
render loop / `Entity` lifecycle contract (#7); actual fish/decor catalog
content, prices, and live entity classes (Phases 2/4/5); tank rendering
(Phase 1).

## Context

- Baseline commit (`P1_BASE` for Phase 1): `aa0b782`
- Branch / PR / issue: `feat/folder-structure-constants-types` / #4
  (https://github.com/toanle88/Aquarium/issues/4)

## Plan

### Phase 1: Folders, constants & core types — foundation scaffolding

- [ ] `P1-T1` Persist this feature plan — deliverable:
  `docs/features/folder-structure-constants-types.md`; verify:
  `git diff --check` + frontmatter/links present; commit:
  `docs(features): persist folder structure plan [P1-T1]`
- [x] `P1-T2` Create folder placeholders & asset convention — deliverable:
  `src/{entities,systems,world,state,ui}/index.ts` placeholders,
  `src/assets/README.md` (small/imported vs large/`public/` rule);
  verify: `pnpm typecheck` + `pnpm lint`; commit:
  `feat(core): create modular src folder placeholders [P1-T2]`
- [x] `P1-T3` Define tank constants — deliverable: `src/core/constants.ts`
  (`TANK_WIDTH/HEIGHT/DEPTH`, `SAFE_MARGIN`, floor + safe-bound derivations,
  origin contract), `src/core/index.ts`, `src/core/constants.test.ts`;
  verify: `pnpm test` + `pnpm typecheck`; commit:
  `feat(core): define tank constants and safe bounds [P1-T3]`
- [x] `P1-T4` Define core types — deliverable: `src/types/save.ts`
  (`SaveData` per ROADMAP §4, `TankTheme`, saved fish/decor shapes),
  `src/types/catalog.ts` (`FishDef`, `DecorDef`, `DecorLayer`),
  `src/types/index.ts`, empty typed catalogs in `src/data/`
  (`FISH_DEFS`, `DECOR_DEFS`); verify: `pnpm typecheck` (catalogs satisfy
  the def types) + `pnpm test`; commit:
  `feat(types): define SaveData FishDef and DecorDef core types [P1-T4]`
- [x] `P1-T5` Update living docs & roadmap — deliverable:
  `docs/ARCHITECTURE.md` (folders/constants now exist; `data/` may import
  the `types/` foundation), ROADMAP Phase 0 folder/constants checkboxes
  ticked, `CHANGELOG.md` entry; verify: `pnpm format`, `git diff --check`,
  internal links resolve; commit:
  `docs(architecture): record folder structure and tick roadmap [P1-T5]`
- [x] `P1-T6` Record phase quality gates & completion — deliverable: this
  file's Quality gates + Completion sections, `status: done`; verify: all
  five gates run with evidence; commit:
  `docs(features): complete folder structure plan after all 5 gates pass [P1-T6]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-25 | Single-phase plan (no Phase 2) | Issue #4 is one cohesive foundation deliverable; #6/#7 are separate blocking issues | P1 only; no CONTINUE checkpoint needed |
| 2026-12-25 | `FishDef`/`DecorDef` shapes live in `types/catalog.ts`; `data/` catalogs import them | ARCHITECTURE.md already assigns "catalog-def shapes" to `types/`; `data/` importing the `types/` foundation stays acyclic (`types/` imports nothing) | REQ-4, P1-T4/T5 (ARCHITECTURE matrix note) |
| 2026-12-25 | Tank origin contract: floor plane `y=0`, x/z centred at 0, top at `TANK_HEIGHT` | ROADMAP §3.3 raycasts onto `y=0`; later phases (#6/#7, Phase 1) need one unambiguous frame | REQ-3, P1-T3 |

## Spec updates

- [x] `docs/ARCHITECTURE.md` updated for implemented behaviour (folder map
  current-state, import matrix); metadata (`last_verified`,
  `verified_at_commit`, `source_files`) bumped.

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .opencode/skills/build-feature/SKILL.md Step 4. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | Evidence script over `aa0b782..HEAD`: all 9 `src/` folders exist; `TANK_WIDTH/HEIGHT/DEPTH` + `SAFE_MARGIN` in `src/core/constants.ts`; `SaveData` (coins/pearls/theme/muted/fish/decorations/lastSavedAt) in `src/types/save.ts`, `FishDef`/`DecorDef` in `src/types/catalog.ts`; `src/assets/README.md` records the `public/` rule; ROADMAP folder/constants boxes ticked (`ROADMAP.md:129,131`). Import-graph listing shows no cycles (`types/` imports nothing; `data/` → `types/` only). No scope creep: diff is placeholders/constants/types/tests/docs only, `src/main.ts` untouched. |
| 2. Test Quality Check | PASS | `pnpm test` exit 0: 1 file, 4 tests passed. `src/core/constants.test.ts` asserts positive dims, floor `y=0`, safe region strictly inside tank, and margin derivations — boundary invariants the constants exist to guarantee. No `.skip`/suppressions (`grep` clean). Types are compile-time only, exercised by `pnpm typecheck` over the typed empty catalogs. |
| 3. Standard Quality Check | PASS | `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format`, `pnpm build` all exit 0 (build 591ms; pre-existing three.js >500kB chunk warning only). `git diff --check aa0b782..HEAD` clean; internal links in touched docs resolve (`bad links: []`). Plan ticked per-task in its own commits; `docs/ARCHITECTURE.md` metadata bumped (`verified_at_commit: dada302`). Node engine warning (env v22 vs `>=24`) is pre-existing. |
| 4. Security Review | PASS | No issues found. Diff touches no dependencies (`package.json`/`pnpm-lock.yaml` diff = 0 lines), no runtime code paths, no secrets. Scan of `src/**/*.ts` for `fetch/http/eval/innerHTML/trackers`: only hits are pre-existing `document.` in untouched `src/main.ts` and the word `localStorage` in comments — no new storage, network, or external font/CDN loads. No real-money fields: prices are integer coins only. |
| 5. Code Review | PASS | `safe-check` assessment: purely additive — `main.ts` untouched, placeholders are `export {}`, constants/types are unreferenced by runtime code yet, so zero regression surface (build output unchanged except module count). No dead code beyond intentional placeholders, no per-frame code, no GPU resources. Atomic commits `43994fa`, `c577977`, `42ec02c`, `dada302`, `b15bb96`. Non-blocking Info: catalog contents and entity classes land with #6/#7/Phases 2/4/5. |

## Completion

- Status: done
- Key commits: `43994fa` [P1-T1], `c577977` [P1-T2], `42ec02c` [P1-T3],
  `dada302` [P1-T4], `b15bb96` [P1-T5], final gate record = this commit [P1-T6]
- Domain spec(s): `docs/ARCHITECTURE.md` (see Spec updates)
- Follow-ups: #6 save-data contract (version/migration/corrupt fallback/IDs)
  and #7 render loop + entity lifecycle remain open and will fill the
  `state/`/`entities/` placeholders; PR #15 opened against `main`
  (https://github.com/toanle88/Aquarium/pull/15)
