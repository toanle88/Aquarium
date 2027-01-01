# Docs Index — Source of Truth

This folder is the living source of truth for **implemented** behavior:
business rules, invariants, and decisions, written so humans and AI agents
can quickly understand what is true *now* and where it lives in code.

| Doc | Tense | Meaning |
| --- | --- | --- |
| [`ROADMAP.md`](../ROADMAP.md) (repo root) | Future | Requirements and phased plan — what is *intended*, not necessarily built |
| `docs/specs/<domain>.md` | Present | Living specs — business rules/invariants for *implemented* features, each mapped to its source files |
| `docs/features/<slug>.md` | Delivery | Persisted feature plans — how a feature was delivered (plan, tasks, decisions, gates); links to the domain spec(s) it updated |
| `docs/bugs/<slug>.md` | Repair | Persisted bug records — symptom, reproduction, root cause, fix tasks, gates; links to the domain spec(s) it corrected |
| [`concepts/`](./concepts/README.md) | Inspiration | UI mockups — visual reference only, never runtime assets or proof of behavior |

Agents: start at [`AGENTS.md`](../AGENTS.md), which defines reading order and
conflict rules.

## Living-doc metadata (required header)

Every living/reference doc starts with YAML frontmatter:

```markdown
---
status: current            # current | draft | reference | stale
last_verified: 2026-12-25  # date the doc was last checked against code
verified_at_commit: bbbb2e0
source_files:
  - src/state/
  - src/systems/economy.ts
---
```

- `status: current` — verified against code at `verified_at_commit`.
- `status: draft` — work in progress; not yet verified.
- `status: reference` — inspiration/background (e.g. `concepts/`), not behavior truth.
- `status: stale` — known to lag the code; verify before relying on it.

**Staleness check:** a doc may be stale if its source files changed after
verification:

```bash
git log --oneline <verified_at_commit>..HEAD -- <source_files...>
```

Any output means: re-verify the doc against current code before trusting it.

**Update rule:** change behavior/business logic → update the doc in the same
PR and bump `last_verified` + `verified_at_commit`. One doc per *domain*
(not per source file); keep function-level detail in code, intent in docs.

## Index

| Document | Status | Last verified | Covers |
| --- | --- | --- | --- |
| [`concepts/README.md`](./concepts/README.md) | reference | 2026-12-25 | UI mockups: main tank, shop, night mode, decor mode, collection album |
| [`features/README.md`](./features/README.md) | current | 2026-12-25 | Persisted feature plans (template + lifecycle); delivery records linking to domain specs |
| [`bugs/README.md`](./bugs/README.md) | current | 2026-12-25 | Persisted bug records (template + lifecycle); repair records linking to domain specs |
| [`standards/README.md`](./standards/README.md) | draft | — | Per-technology coding standards index (TypeScript, Three.js, DOM UI, Web Audio, toolchain) |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | current | 2026-12-31 | Folder map (current vs. planned), dependency rules, layering, save schema summary (Phase 0 issue #5; Phase 3 store wiring #56; HUD #58; Web Audio #60; decor placement rules #74) |
| [`specs/save-data.md`](./specs/save-data.md) | current | 2027-01-01 | Save-data contract: v2 schema (`decorInventory` + v1→v2 starter migration, #72), corrupt fallback, validation, IDs (Phase 0 issue #6); `TankStore` wiring — load outcomes, starter seeding, auto-save triggers, decor mutators consuming pure placement rules (#56, #72, #74) |
| [`specs/render-loop.md`](./specs/render-loop.md) | current | 2026-12-30 | Render loop (clamped dt, resize/pixel-ratio cap, visibility pause), Entity lifecycle, WebGL2 fallback + support matrix, Phase 1/2 wiring (Phase 0 issue #7; docs sweeps #26/#44; Phase 3 save flush ordering #56) |
| [`specs/tank-scene.md`](./specs/tank-scene.md) | current | 2026-12-30 | Tank scene: glass box/plinth, water surface, procedural sand, room + water-gradient backdrops, kid-proof camera, gesture arbitration, lighting rig, pooled bubbles, sand-only caustics, reduced-motion policy (Phase 1 issues #20/#21/#22/#23/#24/#26) |
| [`specs/fish-behavior.md`](./specs/fish-behavior.md) | current | 2026-12-30 | Fish catalog, procedural prototype meshes, autonomous steering, speed-responsive wag, reduced-motion policy, safe-volume bounds, pooled tap-to-feed, prototype hunger cue, fish-side night/sleeping state, lifecycle/resource ownership (Phase 2 issues #37/#38/#39/#40/#41/#42; docs sweep #44), and save-loaded spawning replacing prototype spawns (#56) |
| [`specs/economy.md`](./specs/economy.md) | current | 2026-12-31 | Idle pearl economy: earn-rate generation with fractional credit (live Happy Tank multiplier `min(3, 1 + 0.25 × placed)`, #74), fixed 12-pearl pool, tap-priority + 12 s auto-collect at +1 pearl each, no hidden/offline accrual, sleeping fish still generate (Phase 3 issue #57; Phase 4 #74) |
| [`specs/hud.md`](./specs/hud.md) | current | 2026-12-30 | Minimal icon HUD: coin/pearl counters, Happy Tank meter (×1 baseline), Day/Night + Mute toggles, Feed toggle ↔ gesture modes, disabled Shop/Decorate placeholders, pointer-events/focus/reduced-motion rules (Phase 3 issue #58; audible mute #60) |
| [`specs/audio.md`](./specs/audio.md) | current | 2026-12-30 | Web Audio SFX: recorded event map (plop/chime/pop/tap), gesture-only context lifecycle, persisted-mute master gain, tap-spam voice caps, tab-hide suspend + pagehide disposal (Phase 3 issue #60) |
| [`standards/web-audio.md`](./standards/web-audio.md) | current | 2026-12-30 | Web Audio technology rules: lazy gesture-only AudioContext, resume-on-gesture, suspend on tab-hide, master mute, procedural-only, fail-soft (Phase 3 issue #60) |
| [`specs/aquascaping.md`](./specs/aquascaping.md) | current | 2027-01-01 | Aquascaping: five-item decor catalog (all 3 layers), procedural meshes + reference-counted factory, blob-shadow grounding, sinusoidal plant sway + reduced-motion/night policy, spawn-from-save rules (Phase 4 issue #73), pure placement rules — floor bounds, circular overlap, 45° rotation step/normalisation, inventory transitions (#74; save/inventory contract in `save-data.md` #72) |
| [`specs/concept-decisions.md`](./specs/concept-decisions.md) | current | 2026-12-25 | Phase 0 concept decisions: English icon-first UI, Coins+Pearls/no-IAP, concept features deferred to Phase 6, GitHub Pages deploy (issue #9) |
| [`standards/threejs.md`](./standards/threejs.md) | current | 2026-12-25 | Asset pipeline (`LoadingManager` failure fallback), size budgets, naming/compression for `.glb`/`textures`/audio (issue #9) |
| [`standards/dom-ui.md`](./standards/dom-ui.md) | current | 2026-12-25 | Accessibility/privacy for DOM UI: `aria-label`s, ≥48px targets, reduced motion, no trackers/external fonts (issue #9) |
| `specs/<domain>.md` *(created per-feature as code lands)* | — | — | Candidates: progression (levels/XP, Phase 6) |
