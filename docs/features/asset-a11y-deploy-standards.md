---
status: done
feature: asset-a11y-deploy-standards
roadmap_ref: "Phase 0, https://github.com/toanle88/Aquarium/issues/9"
last_verified: 2026-12-25
verified_at_commit: 10c26eb
source_files:
  - src/core/asset-loading.ts
  - vite.config.ts
  - .github/workflows/deploy.yml
---

# Feature: Asset Pipeline, Accessibility/Privacy Standards, Deploy Target

## Goal

Set the asset, accessibility/privacy, and hosting standards for this kids'
web game before content production starts, and record the Phase 0 concept
decisions from `docs/concepts/` before any HUD/copy work (issue #9).
Owner-confirmed decisions (2026-12-25): deploy = GitHub Pages; primary UI
language = English, icon-first, no parent language toggle in scope;
currency = Coins (spendable) + Pearls (collectible), no real-money
purchases; concept-only features (tank levels/XP, Collection, Photo, shop
Upgrades tab, achievements, parent Settings) all deferred to candidate
Phase 6, none in scope for Phases 1–5.

## Acceptance criteria

- [x] REQ-1: Asset pipeline standard written where contributors find it:
  `THREE.LoadingManager` with failure fallback (a `core/` helper +
  tests), and size budgets plus naming/compression conventions for
  `.glb`, textures, and audio in `docs/standards/threejs.md` and
  `src/assets/README.md`.
- [x] REQ-2: Accessibility/privacy standards documented in
  `docs/standards/dom-ui.md`: `aria-label` on icon-only buttons,
  ≥48px touch targets, `prefers-reduced-motion`, no trackers/analytics
  or runtime external fonts/CDNs, `localStorage`-only persistence.
- [x] REQ-3: Deploy target decided (GitHub Pages) and Vite `base`
  matches it (`/Aquarium/` for the project site), with a GitHub Pages
  deploy workflow.
- [x] REQ-4: Concept decisions recorded (language, currency/no-IAP,
  Phase 6 deferral, deploy) in `docs/specs/concept-decisions.md` and
  reflected in the standards/roadmap docs.
- [x] REQ-5: Roadmap Phase 0 asset-pipeline, accessibility/privacy,
  deploy-target, and concept-decision checkboxes ticked.
- NFRs: Zero-stress/kid-proof (asset failures degrade to a placeholder,
  never a crash or blocker for kids); no trackers/analytics or runtime
  external fonts/CDNs; 60 FPS tablet target (asset budgets, compressed
  formats, `dispose()` of loaded GPU resources); Vitest covers only the
  pure loading-manager fallback logic — never Three.js rendering.

Out of scope: Actual game assets/models/audio (Phases 1–5 content);
HUD implementation (Phase 3); economy implementation of Coins/Pearls
(Phase 3/5); any Phase 6 candidate feature named above; a parent
language toggle.

## Context

- Baseline commit (`P1_BASE` for Phase 1): `10c26eb`
- Branch / PR / issue: `feat/asset-a11y-deploy-standards` / #9
  (https://github.com/toanle88/Aquarium/issues/9, Phase 0)

## Plan

### Phase 1: Asset/a11y standards, deploy config, concept decisions

- [ ] `P1-T1` Persist this feature plan — deliverable:
  `docs/features/asset-a11y-deploy-standards.md`; verify:
  `git diff --check` + frontmatter present; commit:
  `docs(features): persist asset a11y deploy standards plan [P1-T1]`
- [x] `P1-T2` Asset loading helper with failure fallback —
  deliverables: `src/core/asset-loading.ts` (`THREE.LoadingManager`
  factory recording failed URLs, invoking caller error/load hooks, and
  a settle promise that resolves degraded instead of hanging/rejecting),
  `src/core/index.ts` exports; verify: `pnpm typecheck` + `pnpm lint`;
  commit: `feat(core): add asset loading manager with failure fallback [P1-T2]`
- [x] `P1-T3` Cover asset-loading fallback with tests — deliverable:
  `src/core/asset-loading.test.ts` (load success, per-item error
  recorded + hook called, settle resolves degraded with failed URLs,
  progress hook); verify: `pnpm test`; commit:
  `test(core): cover asset loading fallback [P1-T3]`
- [x] `P1-T4` GitHub Pages deploy config — deliverables: `base:
  '/Aquarium/'` in `vite.config.ts`, `.github/workflows/deploy.yml`
  (build + `actions/deploy-pages`, minimal permissions); verify:
  `pnpm build` asset URLs prefixed `/Aquarium/`; commit:
  `feat(deploy): set GitHub Pages base and deploy workflow [P1-T4]`
- [x] `P1-T5` Standards, concept-decision spec, roadmap ticks —
  deliverables: `docs/standards/threejs.md` (asset pipeline/budgets),
  `docs/standards/dom-ui.md` (a11y/privacy), `docs/specs/concept-decisions.md`,
  updates to `docs/standards/README.md`, `docs/README.md`,
  `docs/ARCHITECTURE.md` (asset-rule link), `src/assets/README.md`,
  `ROADMAP.md` ticks, `CHANGELOG.md`; verify: `git diff --check` +
  links/frontmatter; commit:
  `docs(standards): document asset a11y deploy and concept decisions [P1-T5]`

### Rework

- [x] `P1-R1` Settle before invoking `onLoad` hook — deliverables:
  `src/core/asset-loading.ts`, `src/core/asset-loading.test.ts`; verify:
  `pnpm test`; commit: `fix(core): settle asset load before onLoad hook [P1-R1]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-25 | Single Phase 1 for all of #9; decisions confirmed by owner before planning (GitHub Pages; English icon-first, no toggle; Coins+Pearls, no IAP; all concept features deferred to candidate Phase 6) | One cohesive Phase 0 standards delivery, mirroring #7's single-phase shape | P1-T1..T5; one gate cycle |

## Spec updates

- [x] `docs/specs/concept-decisions.md` created for the recorded Phase 0
  decisions; metadata (`last_verified`, `verified_at_commit`,
  `source_files`) set. Technology standards land in
  `docs/standards/threejs.md` / `docs/standards/dom-ui.md` (how-to, not
  domain behavior).

## Quality gates

<!-- Append one report per cycle; latest cycle last. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
Scope: `10c26eb..HEAD` (Phase 1, all of #9, incl. rework P1-R1).
Commands on Node v24.15.0: `pnpm lint`, `pnpm typecheck`,
`pnpm exec prettier --check .`, `pnpm test`, `pnpm build` all exit 0;
`dist/index.html` asset URLs prefixed `/Aquarium/`.

| 1. Requirement Check | PASS | REQ-1 `docs/standards/threejs.md` budgets/naming + `src/core/asset-loading.ts` fallback helper; REQ-2 `docs/standards/dom-ui.md` (aria-label, 48px, reduced motion, no trackers/CDN); REQ-3 `vite.config.ts` base `/Aquarium/` + `deploy.yml`, build assets verified prefixed `/Aquarium/assets/...`; REQ-4 `docs/specs/concept-decisions.md` (owner-confirmed 2026-12-25); REQ-5 ROADMAP lines 135/137/138/139 ticked. Ticked tasks map 1:1 to commits `5f4580c..dbfbd78`. No scope creep. |
| 2. Test Quality Check | PASS | `pnpm test`: 6 files, 66 tests passed (5 new in `asset-loading.test.ts`: success, degraded-resolve on error, failure order, progress hook, settle-before-throwing-hook). Real `THREE.LoadingManager` driven via itemStart/itemError/itemEnd; no skips, no rendering tests. |
| 3. Standard Quality Check | PASS | `pnpm lint`, `pnpm typecheck`, `pnpm exec prettier --check .`, `pnpm build` all exit 0 on Node v24.15.0 (only pre-existing >500kB chunk-size warning). Frontmatter present on all new docs; relative-link check: no broken links; plan ticked per task, spec/standards/roadmap updated same phase. |
| 4. Security Review | PASS | Diff scanned for innerHTML/eval/secrets/console/analytics/URLs/skips: no matches beyond prose prohibitions and the standard `id-token: write` OIDC permission in `deploy.yml` (no persisted credentials). No deps added (`package.json`/`pnpm-lock.yaml` untouched); no trackers/external assets/network calls; localStorage untouched. No Critical/High/Medium. Safe-check: additive loader + docs; only behavior change is Vite `base` (dev/preview now serve under `/Aquarium/`, documented in config comment) — existing tests/main untouched. |
| 5. Code Review | PASS | Diff reviewed `10c26eb..HEAD` (15 files): settle-before-hook edge found and fixed in P1-R1 with regression test; no per-frame allocations (loader setup only), no listeners/GPU resources to leak in helper, `dispose()` duty documented in standard. No blocking issues remaining. |

## Completion

- Status: done — Phase 1 (final phase) passed all five quality gates (above)
- Key commits: P1-T1 `5f4580c`, P1-T2 `36a9b8f`, P1-T3 `91965b6`,
  P1-T4 `416519a`, P1-T5 `0080885`, P1-R1 `dbfbd78`, completion gate
  record (this commit)
- Domain spec(s): `docs/specs/concept-decisions.md`
- Follow-ups: one-time GitHub Pages source setting (Settings → Pages →
  "GitHub Actions") before the first deploy; actual assets and
  HUD/economy implementation in Phases 1–5
