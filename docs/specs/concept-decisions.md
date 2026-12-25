---
status: current
last_verified: 2026-12-25
verified_at_commit: 416519a
source_files:
  - vite.config.ts
  - .github/workflows/deploy.yml
  - docs/standards/threejs.md
  - docs/standards/dom-ui.md
---

# Concept Decisions (Phase 0)

Present truth for the Phase 0 concept decisions required before HUD/copy
work (issue #9, from the mockups in [`docs/concepts/`](../concepts/README.md)).
Confirmed by the project owner on 2026-12-25. These decisions bind later
phases; changing one means updating this doc (and noting it in the PR)
rather than silently following a mockup — concepts are visual
inspiration only.

## 1. Primary UI language: English, icon-first

- The HUD is **icon-first with minimal English labels**; pre-readers
  navigate by picture, parents by the few short words.
- Vietnamese labels in the concept mockups are illustrative only and
  are not shipped copy.
- A parent language toggle is **not in scope**; if ever needed it
  belongs to the candidate parent Settings feature (decision 3).

## 2. Currency model: Coins + Pearls, no real money

- **Coins** are the main spendable currency (shop prices).
- **Pearls** are the collectible bubbles kids pop/save.
- Both may be shown in the HUD (Phase 3, concept layout) and persist in
  the save (`coins`, `pearls` in [`save-data.md`](./save-data.md)).
- **No real-money purchases and no "buy currency" prompts** — confirming
  the hard invariant in [`AGENTS.md`](../../AGENTS.md). Revisit only via
  an explicit new concept decision.

## 3. Concept-only features: all deferred to candidate Phase 6

None of the following are in scope for Phases 1–5; each is scheduled
only if re-approved after the Milestone 1 playtest (see ROADMAP
Phase 6):

- Tank levels / XP unlocks
- Collection album
- Photo snapshot
- Shop Upgrades tab
- Achievements
- Parent Settings menu (including any reset-tank action, which would
  need a parent gate so kids cannot wipe a tank by accident)

The Phase 3 HUD therefore ships only Feed / Shop (placeholder until
Phase 5) / Decorate / Day-Night / Mute, plus the coin/pearl counters and
Happy Tank meter — no level badge or Collection/Photo dock buttons
unless this decision changes.

## 4. Deploy target: GitHub Pages

- The game deploys to **GitHub Pages** (project site
  `toanle88/Aquarium`), so Vite `base` is `'/Aquarium/'` in
  [`vite.config.ts`](../../vite.config.ts).
- [`deploy.yml`](../../.github/workflows/deploy.yml) builds `dist/` on
  pushes to `main` and publishes via `actions/deploy-pages`. One-time
  setup outside the repo: Settings → Pages → Source: "GitHub Actions".
- Asset standards for what gets deployed live in
  [`threejs.md`](../standards/threejs.md) (pipeline/budgets) and
  [`dom-ui.md`](../standards/dom-ui.md) (accessibility/privacy).
