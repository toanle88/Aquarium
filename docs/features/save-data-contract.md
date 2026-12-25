---
status: in-progress
feature: save-data-contract
roadmap_ref: "Phase 0, https://github.com/toanle88/Aquarium/issues/6"
last_verified: 2026-12-25
verified_at_commit: bd73b86
source_files:
  - src/state/save-data.ts
  - src/state/save-data.test.ts
  - src/types/save.ts
  - docs/ARCHITECTURE.md
  - docs/specs/save-data.md
---

# Feature: Save-Data Contract

## Goal

Define and implement the binding `localStorage` save contract (issue #6,
Phase 0): schema versioning, a forward migration path, corrupt-save
fallback to a fresh tank, and the unique-ID strategy — as tested pure
logic in `src/state/` that Phase 3 persistence will adopt unchanged.

## Acceptance criteria

- [ ] REQ-1: `SaveData` carries a schema `version`; the current version
  (`CURRENT_SAVE_VERSION`) is defined once in `src/state/`, starts at 1,
  and every write stamps it.
- [ ] REQ-2: Migration path defined: older saves migrate step-by-step
  (`v → v+1 → … → current`) through a registered chain; a missing step,
  a malformed save, or a save from a *future* version never crashes and
  never partially loads (future saves are not silently downgraded).
- [ ] REQ-3: Corrupt-save fallback: invalid JSON, schema-validation
  failure, or unreadable/unwritable storage loads a fresh tank instead
  of crashing; saving fails soft (returns failure, game keeps running).
- [ ] REQ-4: Unique IDs: fish/decoration IDs come from
  `crypto.randomUUID()` (with a documented fallback when unavailable);
  validation rejects duplicate or empty IDs within each collection.
- [ ] REQ-5: Written contract exists in `docs/specs/save-data.md`
  covering versioning, migration, corrupt fallback, validation rules,
  storage key, and IDs; `docs/ARCHITECTURE.md` links to it instead of
  duplicating it.
- [ ] REQ-6: Roadmap Phase 0 "Save-data contract" checkbox ticked.
- NFRs: Pure logic only in `src/state/` (storage injected, no DOM/Three.js
  imports, no trackers/network/external assets); `localStorage`-only
  persistence; strict TS + `import type`; Vitest covers validation,
  migration, fallback, and ID generation (save migration/validation is
  an explicitly Vitest-covered area per ROADMAP Phase 0).

Out of scope: Wiring persistence into the running game — auto-save
triggers (purchase/placement/rename, ~30s periodic), store/event wiring
in `main.ts`, starter tank contents, and any Phase 3 economy/HUD work.
Concept-derived save fields (level/XP, decor inventory, per-fish stats)
stay out until the Phase 0 concept decision approves them.

## Context

- Baseline commit (`P1_BASE` for Phase 1): `bd73b86`
- Branch / PR / issue: `feat/save-data-contract` / #6
  (https://github.com/toanle88/Aquarium/issues/6, parent #1, blocked-by #4
  — landed in PR #15)

## Plan

### Phase 1: Save-data contract — version, migration, fallback, IDs

- [ ] `P1-T1` Persist this feature plan — deliverable:
  `docs/features/save-data-contract.md`; verify: `git diff --check` +
  frontmatter present; commit:
  `docs(features): persist save-data contract plan [P1-T1]`
- [x] `P1-T2` Implement save contract core — deliverable:
  `src/state/save-data.ts` (`SAVE_STORAGE_KEY`, `CURRENT_SAVE_VERSION`,
  `createFreshSave`, `generateSaveId`, validation, migration chain,
  `parseSaveData` never-throws fallback, `serializeSaveData`,
  `loadSaveData`/`saveToStorage` with injected storage),
  `src/state/index.ts` re-exports; verify: `pnpm typecheck` + `pnpm lint`;
  commit: `feat(state): define save-data contract core [P1-T2]`
- [x] `P1-T3` Cover contract with tests — deliverable:
  `src/state/save-data.test.ts` (fresh-save shape, valid round-trip,
  corrupt JSON / wrong shapes / negative & fractional currency /
  duplicate & empty IDs / bad theme, future-version and missing-version
  fallback, migration chain behaviour, ID uniqueness + fallback,
  storage get/set failure softness); verify: `pnpm test`;
  commit: `test(state): cover save-data contract [P1-T3]`
- [x] `P1-T4` Write living spec & link architecture — deliverable:
  `docs/specs/save-data.md` (present-truth contract), `docs/ARCHITECTURE.md`
  save-schema section links to it + current-state bump, `src/types/save.ts`
  comment updated to point at the contract, specs index row in
  `docs/README.md`; verify: `pnpm format`, `git diff --check`, links
  resolve; commit: `docs(state): document save-data contract [P1-T4]`
- [x] `P1-T5` Tick roadmap & changelog — deliverable: `ROADMAP.md` Phase 0
  save-data checkbox ticked, `CHANGELOG.md` Unreleased entry; verify:
  `git diff --check`; commit:
  `docs(roadmap): tick save-data contract and note changelog [P1-T5]`
- [ ] `P1-T6` Record phase quality gates & completion — deliverable: this
  file's Quality gates + Completion sections, `status: done`; verify: all
  five gates run with evidence; commit:
  `docs(features): complete save-data contract after all 5 gates pass [P1-T6]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-25 | Single-phase plan (no Phase 2+) | Issue #6 is one cohesive contract deliverable; it unblocks Phase 3 persistence, which is roadmap work, not a later phase of this feature | P1 only; no CONTINUE checkpoint needed |
| 2026-12-25 | Implement tested pure logic now, not prose-only | Issue says "define now, implementation lands in Phase 3"; implementing the pure state/ core (no runtime wiring) makes the contract executable and Vitest-verifiable without doing Phase 3's auto-save/store wiring | REQ-1–REQ-4, P1-T2/T3; wiring stays out of scope |
| 2026-12-25 | Future-version saves fall back to a fresh tank via `parseSaveData`, and `migrateSaveData` returns `null` for them | A newer save must never be silently downgraded/clobbered by older code (documented in the spec; Phase 3 must not auto-overwrite a future save before user play — see spec) | REQ-2/REQ-3, P1-T2/T3 |
| 2026-12-25 | `migrateSaveData` accepts an optional `{ migrations, targetVersion }` options object (defaults: the real chain/current version) | The v1-only registry has no step to exercise yet; injection lets the chain-walking logic be unit-tested now and follows the injected-storage pattern | REQ-2, P1-T2/T3 |
| 2026-12-25 | Rework `P1-R1`: remove trailing whitespace in `docs/specs/save-data.md` flagged by `git diff --check` during gates | Gate 3 (Standard Quality) evidence | P1-R1 |

## Spec updates

- [x] `docs/specs/save-data.md` created for implemented behavior; metadata
  (`last_verified`, `verified_at_commit`, `source_files`) set;
  `docs/ARCHITECTURE.md` save-schema section updated to link to it.

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .opencode/skills/build-feature/SKILL.md Step 4. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 2. Test Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 3. Standard Quality Check | PASS / FAIL / NEEDS MANUAL CHECK | |
| 4. Security Review | PASS / FAIL / NEEDS MANUAL CHECK | |
| 5. Code Review | PASS / FAIL / NEEDS MANUAL CHECK | |

## Completion

- Status: in progress
- Key commits: (recorded as tasks land)
- Domain spec(s): `docs/specs/save-data.md` (created by this feature)
- Follow-ups: Phase 3 wires auto-save triggers + store events + starter
  tank contents against this contract.
