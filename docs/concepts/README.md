---
status: reference
last_verified: 2026-12-25
verified_at_commit: bbbb2e0
source_files:
  - docs/concepts/ui/*.png
---

# Design Concepts

Reference mockups for **Little Reef** — visual direction for screens and
interactions described in
[`ROADMAP.md`](../../ROADMAP.md).

> **Concept/reference only.** These images are not runtime assets: do not
> import them from `src/` or copy them into `public/`. Recreate the layouts in
> code (HTML/CSS overlay over the Three.js canvas). Text rendered inside the
> images is illustrative Vietnamese UI copy and may be imperfect — final
> language and copy are an implementation decision (see the roadmap's
> minimal-text, icon-driven UI requirements).

## UI concepts

Source files: `01_main_tank.png` … `05_collection_album.png`
(1344×756 PNG, added 2026-12-25).

| File | Screen | Key elements |
| --- | --- | --- |
| [`ui/01_main_tank.png`](./ui/01_main_tank.png) | Main tank (day) | Level badge, coin/pearl counters, happiness bar, day/night + sound + settings buttons, bottom dock (Feed, Shop, Decorate, Collection, Photo), decor tray with prices |
| [`ui/02_shop.png`](./ui/02_shop.png) | Shop | Tabs (fish, plants, decor, upgrades), featured fish with price/earn rate, owned vs. Buy states, level-locked items |
| [`ui/03_night_mode.png`](./ui/03_night_mode.png) | Night / bedtime mode | Dimmed "night lamp" lighting, sleeping fish, calm bedtime message |
| [`ui/04_decor_mode.png`](./ui/04_decor_mode.png) | Decorate mode | Drag-to-place castle with validity footprint on the tank floor, rotate ring, Place/Cancel and Done actions, decor inventory with counts |
| [`ui/05_collection_album.png`](./ui/05_collection_album.png) | Collection album | Selected fish detail (nickname, stats, rename / view-in-tank), collection grid with owned/locked slots and progress, tabs (fish, decor, achievements) |
