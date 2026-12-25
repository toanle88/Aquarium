---
status: current
last_verified: 2026-12-25
verified_at_commit: 416519a
source_files:
  - src/core/asset-loading.ts
  - src/core/entity.ts
  - src/assets/README.md
---

# Three.js Standard

How to use Three.js in Little Reef (per-technology standard; game rules
live in [`docs/specs/`](../specs/README.md), layout/dependency rules in
[`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)). The frame loop and
`Entity` lifecycle contract are specified in
[`docs/specs/render-loop.md`](../specs/render-loop.md). This file adds
the asset pipeline from issue #9.

## Asset pipeline

- **All runtime asset loads go through `createAssetLoading()`**
  (`src/core/asset-loading.ts`), which wraps a
  `THREE.LoadingManager`. Pass its `manager` to every loader
  (e.g. `GLTFLoader`, `TextureLoader`, `AudioLoader`) — never load with
  a bare/default manager, so progress and failures are tracked in one
  place.
- **Failure fallback is mandatory and zero-stress.** If an item fails,
  `createAssetLoading` records its URL in `failedUrls`, calls the
  caller's `onError` hook, and its `settled` promise still resolves
  (degraded, never rejects/hangs) once the batch finishes. The caller
  swaps a simple placeholder (primitive mesh / flat color / silence)
  for each failed URL and the game continues — a missing fish model
  must never block the tank, show an error to a child, or lose
  progress. Await `settled` only after queueing loads through the
  manager.
- **No runtime external assets:** no CDN-hosted models/textures/fonts;
  everything is bundled by Vite or served from `public/` (privacy
  invariant in [`dom-ui.md`](./dom-ui.md)).
- **Dispose what you load:** geometries/materials/textures created from
  loaded assets are released by the owning entity's `dispose()` (see
  `disposeObject3D` in `src/core/entity.ts`); a placeheld asset that
  later loads must replace — not leak alongside — the placeholder.

### Where assets live

| Kind | Location | Rule |
| --- | --- | --- |
| Small textures/models/audio imported from code | `src/assets/` | Vite fingerprints/bundles them; import, never URL-guess |
| Large `.glb`/textures/audio served as-is | `public/` | Reference by URL (respect Vite `base`); never import |
| Concept mockups | `docs/concepts/` | Reference only — never import or copy to `public/` |

See [`src/assets/README.md`](../../src/assets/README.md).

### Size budgets (per asset, hard targets)

The 60 FPS tablet target starts with the download: keep the initial
load small and every asset cheap to decode on a mid-range iPad.
Exceeding a budget needs a stated reason in the PR.

| Asset | Budget | Notes |
| --- | --- | --- |
| `.glb` model (fish/decor) | ≤ 512 KiB | Low-poly, shared materials; hero pieces ≤ 1 MiB with justification |
| Texture | ≤ 512 KiB, ≤ 1024×1024 | One texture per material where possible |
| Audio clip | ≤ 256 KiB | Short SFX only; prefer procedural Web Audio (Phase 3) |
| All assets for first paint | ≤ 2 MiB total | Everything else lazy-loads after the tank is playable |

### Naming & compression conventions

- **Names:** lowercase kebab-case with a kind prefix —
  `fish-clownfish.glb`, `decor-castle.glb`, `tex-sand-1024.webp`,
  `sfx-bubble-pop.ogg`. No spaces, no version suffixes (Vite hashing
  and `public/` cache-busting handle versions).
- **Models:** `.glb` (binary glTF) only; apply Draco or Meshopt
  compression, merge static geometry, and reuse materials instead of
  per-mesh duplicates.
- **Textures:** WebP preferred (KTX2/Basis when a loader is added);
  PNG only for tiny UI/alpha-critical images. No uncompressed `.bmp`/TIFF.
- **Audio:** Ogg Vorbis (`.ogg`) preferred, AAC (`.m4a`) as fallback;
  no WAV except sub-second UI sounds with justification.
