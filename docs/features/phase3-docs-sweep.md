---
status: done
feature: phase3-docs-sweep
roadmap_ref: Phase 3 Docs box, #62 (parent #55)
last_verified: 2026-12-30
verified_at_commit: f884bcd
source_files:
  - docs/specs/economy.md
  - docs/specs/hud.md
  - docs/specs/audio.md
  - docs/specs/save-data.md
  - docs/specs/fish-behavior.md
  - docs/specs/tank-scene.md
  - docs/specs/render-loop.md
  - docs/standards/web-audio.md
  - docs/ARCHITECTURE.md
  - docs/README.md
  - ROADMAP.md
  - CHANGELOG.md
---

# Feature: Phase 3 Docs Sweep (#62)

## Goal

Complete the Phase 3 documentation sweep (issue #62, mirroring #26/#44):
re-verify every Phase 3 living spec, standard, and architecture doc
against the integrated code merged in PR #68 (#59/#60/#61), repair any
metadata/index drift, add the `[Unreleased]` CHANGELOG entry, and tick
the Phase 3 ROADMAP Docs box. Docs-only — no runtime behavior change.

## Acceptance criteria

- [x] REQ-1: Living specs exist and are accurate for Phase 3 —
  `docs/specs/economy.md` (#57), `docs/specs/hud.md` (#58/#59),
  `docs/specs/audio.md` (#60) — spot-checked against current code
  (pool/auto-collect tuning, bedtime copy, event map/mute rules).
- [x] REQ-2: `docs/standards/web-audio.md` exists (#60) and is indexed
  in `docs/standards/README.md` and `docs/README.md`.
- [x] REQ-3: Wiring updates present — `docs/specs/save-data.md`
  Phase 3 `TankStore` wiring (#56); `docs/specs/fish-behavior.md`
  starter-tank loading replaces prototype spawning and `?night`
  trigger removed (#56/#59); `docs/specs/tank-scene.md` night-dimming
  note (#59); `docs/specs/render-loop.md` save-flush/bedtime notes.
- [x] REQ-4: Metadata repaired — every re-verified doc's
  `verified_at_commit` is an ancestor of HEAD (`f884bcd` baseline)
  with `last_verified: 2026-12-30`, so the staleness check
  `git log <verified_at_commit>..HEAD -- <source_files>` is
  meaningful; `docs/README.md` index dates match spec headers and
  the stale "UI/HUD rules" candidate row is removed.
- [x] REQ-5: `docs/ARCHITECTURE.md` marks `ui/`/`state/` implemented
  and records the `audio/` layer (only `main.ts` imports it).
- [x] REQ-6: `CHANGELOG.md` `[Unreleased]` gains a #62 docs-sweep
  entry, and the Phase 3 Docs box in `ROADMAP.md` is ticked with a
  `(Done in #62 …)` note.
- NFRs: docs-only; all internal links resolve; Prettier-clean changed
  files; no runtime/code changes (Phase 3 behavior was gate-verified
  in #61 — this sweep must not alter it).

Out of scope: any code/behavior change; re-running the #61 manual
device checklist; Phase 4 docs.

## Context

- Baseline commit (`P1_BASE`): `f884bcd` (merge of PR #68)
- Branch / PR / issue: `feat/62-phase3-docs-sweep` /
  https://github.com/toanle88/Aquarium/issues/62 (parent #55)
- Audit finding at baseline: most #62 content already landed with
  #56–#61; the remaining gaps are (a) `verified_at_commit` values
  `51b1805`/`e6165f9`/`10f8675` are pre-merge commits that are **not
  ancestors of HEAD** (content was re-committed in PR #68), so
  staleness checks report phantom drift; (b) `docs/README.md` index
  dates lag spec headers; (c) no #62 CHANGELOG entry; (d) ROADMAP
  Phase 3 Docs box unticked. Source diff `51b1805..HEAD` over the
  Phase 3 spec sources is empty, so prior verification transfers
  once re-spot-checked against integrated `main.ts` wiring.

## Plan

### Phase 1: Phase 3 docs sweep — re-verify, index, tick

Single-phase sweep (mirrors the single-PR #26/#44 sweeps); final
phase, so no `CONTINUE` checkpoint after its gates.

- [x] `P1-T1` Persist this plan — deliverable: `docs/features/phase3-docs-sweep.md`; verify: frontmatter/links, `git diff --check`; commit: `docs(features): persist Phase 3 docs sweep plan (#62) [P1-T1]`
- [x] `P1-T2` Re-verify Phase 3 living docs at HEAD — deliverable: metadata bump (`last_verified` 2026-12-30, `verified_at_commit: f884bcd`) in `docs/specs/{economy,hud,audio,save-data,fish-behavior,tank-scene,render-loop}.md`, `docs/standards/web-audio.md`, `docs/ARCHITECTURE.md`; `docs/README.md` index dates + candidate-row fix; verify: staleness log per doc empty, internal-link check, Prettier on changed files; commit: `docs(specs): re-verify Phase 3 living specs at HEAD (#62) [P1-T2]`
- [x] `P1-T3` Tick ROADMAP Docs box + CHANGELOG entry — deliverable: `ROADMAP.md`, `CHANGELOG.md`; verify: `git diff --check`, Prettier, link check; commit: `docs(project): tick Phase 3 docs box and add changelog entry (#62) [P1-T3]`

## Decisions and changes

Log every mid-implementation change to scope, approach, or acceptance
criteria here **before or with** the commit that implements it.

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-30 | Single phase instead of multi-phase plan | #62 is one docs sweep (cf. #26/#44 single PRs); most content landed in #56–#61, remaining work is re-verification + ticking | P1 only; no CONTINUE checkpoint |
| 2026-12-30 | Metadata bump targets `f884bcd` (baseline) rather than the sweep's own commits | A doc cannot cite its own commit; baseline is an ancestor and no source files change in this sweep, so staleness checks stay empty | REQ-4 / P1-T2 |

## Spec updates

- [x] `docs/specs/economy.md`, `hud.md`, `audio.md`, `save-data.md`, `fish-behavior.md`, `tank-scene.md`, `render-loop.md` re-verified; metadata (`last_verified`, `verified_at_commit`, `source_files`) bumped — done in P1-T2 (this sweep *is* the spec update; no behavior change)
- [x] `docs/standards/web-audio.md`, `docs/ARCHITECTURE.md`, `docs/README.md` index re-verified/bumped in P1-T2

## Quality gates

<!-- Append one report per cycle; latest cycle last. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | Diff `f884bcd..HEAD` is docs-only (13 files, 0 under `src/`). REQ-1/3: wiring sections present (`save-data.md` "Wiring (Phase 3, implemented in #56)", fish-behavior starter-load + `?night` removed, tank-scene night note #59, render-loop #56/#59 notes); spot-checks match code (`PEARL_POOL_SIZE=12`, 12 s auto-collect in `src/systems/economy.ts`; `BEDTIME_MESSAGE` in `hud-model.ts`; `applyTheme` at `main.ts:98` before `loop.start()` at :296). REQ-2: `docs/standards/web-audio.md` indexed in both READMEs. REQ-4: all 9 re-verified docs now `2026-12-30`/`f884bcd`, ancestor-checked OK; README index dates synced, stale UI/HUD candidate removed. REQ-5: ARCHITECTURE marks `ui/`/`state/` implemented + `audio/` layer. REQ-6: ROADMAP Phase 3 Docs box ticked (`ROADMAP.md:172`), CHANGELOG #62 entry at `CHANGELOG.md:10`. No scope creep. |
| 2. Test Quality Check | PASS | Docs-only diff (no test/source files changed, nothing skipped). `pnpm test` exit 0: 24 files, 268 tests passed — proves no regression. Docs equivalents run: relative-link check over all 13 changed files (no broken links), frontmatter/ancestor checks, `git diff --check` clean. |
| 3. Standard Quality Check | PASS | `pnpm lint`, `pnpm typecheck`, `pnpm build` exit 0 (only pre-existing Three.js chunk-size warning). Prettier clean on every changed file; repo-wide `pnpm format` fails only on pre-existing untouched `opencode.json` (same as #61 record, 0-line diff in this range). Plan ticked per task in its own commit; specs/metadata bumped in P1-T2. |
| 4. Security Review | PASS | `pnpm audit --audit-level=moderate`: no known vulnerabilities. Diff scan: no secrets/tokens, no `eval`/`fetch`/runtime URLs (only the #62 issue link), no dependency/manifest changes, no persistence/privacy surface touched. No issues found. |
| 5. Code Review | PASS | safe-check: ✅ Safe — zero `src/` changes, so no runtime behavior can regress; #61 already gate-verified the underlying Phase 3 behavior. Atomic commits `0f05f87`/`e985f00`/`5b88fec` (plan → metadata → roadmap/changelog). Feature file links domain specs instead of duplicating behavior rules. No blocking issues. |

**Overall verdict (final): PASS.**

## Completion

- Status: done — all five quality gates PASS (single-phase sweep, final phase)
- Key commits: `0f05f87` [P1-T1], `e985f00` [P1-T2], `5b88fec` [P1-T3], close-out (this commit; short hash in PR description)
- Domain spec(s): [`docs/specs/economy.md`](../specs/economy.md), [`docs/specs/hud.md`](../specs/hud.md), [`docs/specs/audio.md`](../specs/audio.md), [`docs/specs/save-data.md`](../specs/save-data.md), [`docs/specs/fish-behavior.md`](../specs/fish-behavior.md), [`docs/specs/tank-scene.md`](../specs/tank-scene.md), [`docs/specs/render-loop.md`](../specs/render-loop.md)
- Follow-ups: open PR for #62; Phase 4 docs belong to Phase 4 issues
