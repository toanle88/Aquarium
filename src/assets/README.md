# Imported assets (`src/assets/`)

Convention (issue #4, recorded per `docs/ARCHITECTURE.md`):

- **Small assets imported from code** (small textures, models, audio
  snippets) go in `src/assets/` and are imported through Vite so they are
  fingerprinted and bundled.
- **Large files served as-is** (big `.glb` models, large textures/audio)
  go in `public/` at the repo root and are referenced by URL, never
  imported.
- Mockups in `docs/concepts/` are reference only — never import them here
  or copy them to `public/`.
- **Branding exception:** the logo and icons (`public/logo.png`,
  `public/favicon.ico`, `public/apple-touch-icon.png`,
  `public/icons/icon-*.png`) live in `public/` despite being small,
  because they need stable root URLs (browsers/PWA), not fingerprinted
  bundle names. They are downscaled exports of the 1024px master;
  the editable Blender source is `assets-src/little-reef-logo.blend`
  (authoring source only, never served).
- Budgets, naming, and compression (512 KiB per `.glb`/texture, 256 KiB
  per audio clip, kebab-case kind prefixes like `fish-clownfish.glb` /
  `tex-sand-1024.webp` / `sfx-bubble-pop.ogg`) and the mandatory
  `THREE.LoadingManager` failure fallback are binding:
  see [`docs/standards/threejs.md`](../../docs/standards/threejs.md).
