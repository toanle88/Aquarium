---
status: done
feature: idle-economy-pearls
roadmap_ref: "Phase 3, https://github.com/toanle88/Aquarium/issues/57 (parent #55)"
last_verified: 2026-12-28
verified_at_commit: 2d18aac
source_files:
  - src/systems/economy.ts
  - src/entities/pearls.ts
  - src/main.ts
---

# Feature: Idle Economy — Pooled Pearl Bubbles

## Goal

Fish generate collectible pearl bubbles from their
`FishDef.earnRatePerMinute` (issue #57, Phase 3 of #55, blocked-until-now
by the #56 save/store wiring). Pure generation/lifecycle rules live in
`systems/` (Vitest-covered); a fixed-cap pooled pearl presentation lives
in `entities/`; `main.ts` wires collection into `TankStore.addPearls(1)`
and gives pearl taps raycast priority over tap-to-feed. Kids tap pearls —
or let them auto-collect — with no punishment anywhere.

## Acceptance criteria

- [x] REQ-1: Pure economy rules in `systems/economy.ts` — fractional
  credit accumulates from summed `earnRatePerMinute` × Happy Tank
  multiplier; whole pearls only (no partial pearls); a full pool clamps
  pending credit to one pearl (no burst spawning, no unbounded credit).
- [x] REQ-2: Numeric tuning recorded in the new economy spec (not "a few
  seconds"): starter tank (2 + 1 /min) = one pearl per 20 s at the ×1
  no-decor Happy Tank baseline; auto-collect delay 12 s; pearl pool cap
  12; rise speed 0.35 u/s (×0.25 under reduced motion); tap radius
  0.6 world units. Phase 4 connects decoration count to the multiplier.
- [x] REQ-3: Pooled pearl presentation in `entities/pearls.ts` — fixed
  pool created once (shared geometry/material), no per-frame
  allocations, `dispose()` frees GPU resources and listeners; pearls
  spawn in the safe water volume near a contributing fish and rise
  gently, respecting `prefers-reduced-motion`.
- [x] REQ-4: Tap priority — a `GestureArbiter` tap (never a camera drag)
  raycast within the tap radius of a pearl collects it (+1 pearl) and
  drops **no** food; a miss feeds exactly as in Phase 2. Auto-collect
  after the recorded delay awards the same +1.
- [x] REQ-5: No accrual while hidden/offline — generation advances only
  from render-loop frame `dt` (clamped ≤ 0.05 s), so a hidden tab earns
  nothing and resumes without a burst. Sleeping fish still generate
  (night is never a penalty). Collected pearls increment the persisted
  pearl balance only; coins are unchanged (pearl→coin is Phase 5).
- [x] REQ-6: Living spec `docs/specs/economy.md`, `docs/README.md`
  index row, `docs/ARCHITECTURE.md` current-state, ROADMAP Phase 3
  economy checkbox, and `CHANGELOG.md` `[Unreleased]` updated; spec
  frontmatter metadata bumped.
- NFRs: zero-stress (positive-only, pool-full is calm, never a penalty),
  `localStorage`-only via the existing `TankStore` (no new persistence),
  no new dependencies, no trackers/CDNs/external assets (procedural
  pearl mesh — no Blender raster needed), pure logic Vitest-covered
  (rendering not unit-tested), kid-tap forgiving radius.

Out of scope: HUD counters (#58), Day/Night toggle wiring/theme
application/`?night` removal (#59), Web Audio (#60), shop/coin spending
and any pearl→coin award (Phase 5), decoration-driven multiplier
(Phase 4), offline earnings, per-fish stats/levels (Phase 6 candidate).

## Context

- Baseline commit (`P1_BASE` for the first phase): `2d18aac`
- Branch / PR / issue: `feat/57-idle-economy-pearls` /
  https://github.com/toanle88/Aquarium/issues/57 (parent #55)

## Plan

### Phase 1: Idle economy — pure rules, pooled pearls, tap priority

- [ ] `P1-T1` Persist this feature plan — deliverable:
  `docs/features/idle-economy-pearls.md`; verify: frontmatter present,
  `git diff --check`; commit:
  `docs(features): persist idle economy pearls plan [P1-T1]`
- [x] `P1-T2` Add pure pearl economy rules in `systems/` —
  deliverable: `src/systems/economy.ts` (tuning constants, pearl state
  advance/auto-collect, fractional generation with pool-full credit
  clamp, ray-tap finder, earn-rate sum), `src/systems/index.ts`
  re-exports; verify: `pnpm typecheck` + `pnpm lint`; commit:
  `feat(systems): add pure pearl economy rules [P1-T2]`
- [x] `P1-T3` Cover the economy rules with pure-logic tests —
  deliverable: `src/systems/economy.test.ts` (fractional accumulation
  with no partial pearls, 20 s starter-tank pearl, ×2 multiplier,
  pool-full clamp/no-burst, invalid-input and oversized-dt calm
  no-ops, rise + surface clamp + auto-collect timing, tap hit/miss/
  behind/nearest/inactive, earn-rate sum); verify:
  `pnpm test src/systems/economy.test.ts`; commit:
  `test(systems): cover pearl economy generation and collection rules [P1-T3]`
- [x] `P1-T4` Add pooled pearl presentation in `entities/` —
  deliverable: `src/entities/pearls.ts` (`PearlPool`: fixed pool,
  shared procedural geometry/material, generation near contributing
  fish, rise/auto-collect, `tryCollectAtTap` raycast priority,
  reduced-motion live query, idempotent `dispose()`),
  `src/entities/index.ts` re-exports; verify: `pnpm typecheck` +
  `pnpm lint`; commit:
  `feat(entities): add pooled pearl bubbles [P1-T4]`
- [x] `P1-T5` Cover the pearl pool with entity tests — deliverable:
  `src/entities/pearls.test.ts` (update-driven spawn at the starter
  rate, auto-collect awards once, tap collect via projected screen
  point + miss leaves the pearl, pool cap + constant child count under
  many fish, reduced-motion slower rise, dispose inertness); verify:
  `pnpm test src/entities/pearls.test.ts`; commit:
  `test(entities): cover pearl pool spawn collect and cap [P1-T5]`
- [x] `P1-T6` Wire pearls into `main.ts` — deliverable: `src/main.ts`
  (`PearlPool` from loaded fish with `onCollect` →
  `tankStore.addPearls(1)`, pearl tap checked **before** feed drop,
  pool registered on the render loop so pagehide disposal still runs
  after the store flush); verify: `pnpm lint`, `pnpm typecheck`,
  `pnpm test`, `pnpm build`; commit:
  `feat(main): wire pearl economy with tap priority over feeding [P1-T6]`
- [x] `P1-T7` Update living specs and roadmap — deliverable:
  `docs/specs/economy.md` (new), `docs/README.md` index row,
  `docs/ARCHITECTURE.md` current-state/source files, `ROADMAP.md`
  Phase 3 economy box ticked, `CHANGELOG.md` `[Unreleased]` entry;
  verify: links/frontmatter, `git diff --check`, `pnpm format`;
  commit: `docs(economy): document idle pearl economy and tick roadmap [P1-T7]`
- [x] `P1-T8` Run all five quality gates and record completion
  (rework loops as needed) — deliverable: gate report + Completion in
  this file, `status: done`; verify: `pnpm lint && pnpm typecheck &&
  pnpm test && pnpm build` on `2d18aac..HEAD`; commit:
  `docs(features): complete idle economy pearls after quality gates [P1-T8]`

## Decisions and changes

| Date | Change | Reason | Impact (tasks / specs / gates) |
| --- | --- | --- | --- |
| 2026-12-28 | Single phase (no Phase 2 / CONTINUE split) | Issue #57 is one cohesive sub-issue milestone: pure rules without the pooled presentation and `main.ts` wiring are dead code, and the wiring needs both (same call as #56) | P1 only |
| 2026-12-28 | Tuning: pool 12, auto-collect 12 s, rise 0.35 u/s (×0.25 reduced-motion), tap radius 0.6u, one pearl per 20 s for the starter tank at ×1 | Issue requires recorded numbers, not "a few seconds"; starter rates (2+1/min) yield a calm but visible pearl cadence; 12-deep pool + 12 s life cannot burst at starter rates and caps future shop growth | REQ-1–REQ-4, P1-T2/T3, economy spec |
| 2026-12-28 | Pending generation credit clamped to 1 pearl while the pool is full | Prevents burst spawning when a slot frees and unbounded invisible credit; excess is calmly discarded (positive-only bonus, never a penalty — the pool is already full of waiting pearls) | REQ-1, P1-T2/T3 |
| 2026-12-28 | Tap hit = tap ray passes within 0.6 world units of the pearl centre (nearest such pearl), decided by a pure systems finder fed by the entity's raycaster | Kid-proof forgiveness without invisible oversized hit meshes; pure math stays Vitest-covered while Three.js raycasting stays in `entities/` | REQ-4, P1-T2/T4/T5 |
| 2026-12-28 | Procedural sphere pearl (shared geometry/material, like Phase 2 pellets); no Blender raster asset | Issue makes Blender art conditional ("if rendered raster art is wanted"); a glossy procedural sphere meets the budgets with zero asset risk and keeps the DataTexture-style fallback story unnecessary | REQ-3, P1-T4, economy spec |
| 2026-12-28 | Sleeping fish generate pearls (pool never reads sleeping state); each collected pearl = +1 persisted pearl; coins untouched | Issue default ("night is never a penalty") and Phase 5 owns any pearl→coin decision | REQ-5, P1-T4/T6, economy spec |

## Spec updates

- [x] `docs/specs/economy.md` created for implemented behavior; metadata (`last_verified`, `verified_at_commit`, `source_files`) set — delivery record stays in this file, behavior rules in the spec

## Quality gates

<!-- Append one report per cycle; latest cycle last. Full gate rules: .agents/skills/build-feature/SKILL.md Step 4. -->

| Gate | Status | Evidence / Findings |
| --- | --- | --- |
| 1. Requirement Check | PASS | Issue #57 (fetched via `gh`) mapped REQ-1–REQ-6 to `src/systems/economy.ts` (fractional credit, whole pearls only, ×1 baseline, pool-full clamp to 1 pending pearl), `src/entities/pearls.ts` (12-pool, safe-volume spawn near contributing fish, rise/auto-collect, reduced-motion), and `src/main.ts` (pearl tap before feed drop; hit collects +1 via `TankStore.addPearls`, miss feeds as Phase 2). Tuning recorded in `docs/specs/economy.md` (starter pearl ≈20 s, auto-collect 12 s, pool 12, rise 0.35 u/s ×0.25 reduced-motion, tap radius 0.6u); hidden/offline = frame-dt only with clamped steps (no accrual, no burst); sleeping fish generate (pool never reads sleeping state); coins untouched. Conditional Blender route not taken (procedural sphere, decision logged). Ticked tasks P1-T1–P1-T7 ↔ commits `100f120`, `746f51a`, `1682b0a`, `e0a4591` (+ `f993a86` mesh-sync fix), `75a73e2`, `779ef67`, `47b7c07` in `2d18aac..HEAD`. No scope creep: `package.json`/`pnpm-lock.yaml` diff = 0 lines; no HUD/audio/shop code. |
| 2. Test Quality Check | PASS | Fresh `pnpm test` exit 0: 21 files, 230 tests passed (baseline 207 + 18 economy + 5 pearl pool). `economy.test.ts` asserts fractional accumulation/no partial pearls, ≈20 s starter-tank first pearl and ×2-multiplier pace (bounded step windows, float-safe), pool-full credit clamp with single-pending no-burst release, free-slot bound, invalid rate/multiplier/dt no-ops, oversized-dt clamp (hidden-tab burst guard), rise/surface-clamp/auto-collect timing, reduced-motion rise, tap hit/forgiveness-boundary/miss/behind/zero-direction/inactive/nearest-wins, earn-rate sum. `pearls.test.ts` asserts update-driven spawn then exactly-once auto-collect, tap collect via projected screen point + miss-then-hit + re-tap miss, cap binds at 12 with constant child count (36 fish), reduced-motion slower mesh rise, dispose inertness. The reduced-motion test caught a real mesh-sync bug during development (fixed in `f993a86`). No `.skip`/suppressions in diff (grep clean); clocks/timers untouched, randomness injected — deterministic. Rendering not unit-tested, per repo rule. |
| 3. Standard Quality Check | PASS | Fresh `pnpm format`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` all exit 0 on `2d18aac..HEAD`; `git diff --check` clean. Environment runs Node v22.22.1 vs the repo `>=24` engines pin (pre-existing warning; all commands still executed). Build shows only the pre-existing three.js >500 kB chunk warning. Dependency direction preserved (`systems/` → core constants/clamp only; `entities/pearls.ts` → systems/core/same-layer fish types, collector injected as a callback from `main.ts` — no concrete store import, no DOM). Plan ticked per task in its own commit; decisions logged with dates; `docs/specs/economy.md` + ARCHITECTURE/README/ROADMAP/CHANGELOG updated with bumped metadata (`verified_at_commit: 779ef67` = last code commit). |
| 4. Security Review | PASS | No issues found. No new dependencies (manifest/lockfile diff = 0); `src/` diff grep clean for fetch/XHR/eval/innerHTML/URLs/console/secrets. Persistence stays `localStorage`-only through the existing `TankStore.addPearls(1)` mutator — no new storage, network, trackers, CDNs, or fonts. All external-ish inputs validated fail-soft: tap coordinates/rect finiteness, generation rates/multipliers, clamped `dt`, and random rolls. Collection releases the pearl before notifying and isolates a throwing collector, so awards happen exactly once and a bad listener can never crash play. No real-money surface; coins untouched. |
| 5. Code Review | PASS | `safe-check` assessment: changes are additive except `main.ts`'s tap handler, which prepends the pearl check — the miss path into the untouched Phase 2 feed logic is identical, and no existing signature changed (new exports only), so the 207 baseline tests stay green (230 total). No per-frame allocations added (constant 12-slot loops, earn sum cached at construction, reused raycaster/NDC fields; the store's clone runs only on rare collect events). `dispose()` frees shared geometry/material and removes the reduced-motion listener, idempotent; pagehide still flushes the store before loop disposal (existing ordering). Non-blocking notes: the generous 0.6u tap radius intentionally captures near-pearl feed taps per the issue's priority rule — tap feel/pearl look get manual playtest at the Phase 3 verification gate (#61); `centeredUnit01` doc says [0,1) though the clamp permits 1 (index is min-guarded). |

## Completion

- Status: done
- Key commits: `100f120` [P1-T1], `746f51a` [P1-T2], `1682b0a` [P1-T3],
  `e0a4591` [P1-T4] + `f993a86` [P1-T4 fix], `75a73e2` [P1-T5],
  `779ef67` [P1-T6], `47b7c07` [P1-T7], final gate record = this
  commit [P1-T8]
- Domain spec(s): `docs/specs/economy.md` (new)
- Follow-ups: #58 HUD subscribes to pearl balance via store events; #59
  Day/Night toggle (sleeping fish keep generating); Phase 4 raises the
  Happy Tank multiplier from decorations; Phase 5 decides pearl→coin.
  Manual browser playtest of tap feel/pearl look belongs to the Phase 3
  verification gate (#61).
