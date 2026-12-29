# Coding Standards (per technology)

Coding standards split **by technology**, so an agent or contributor loads
only the standard relevant to the code they are touching. Cross-cutting
rules live in this file; technology-specific rules live in their own file —
link here instead of repeating rules across files.

## Cross-cutting rules (all technologies)

- Machine-enforced style lives in config (`tsconfig`, ESLint, Prettier,
  `.editorconfig`) — those files are the truth; link to them, never copy
  their values into these docs.
- No stray `console.log` in shipped code; user-facing failures get friendly,
  non-punishing fallbacks.
- Test pure logic with Vitest; do not unit-test rendering (see
  [`ROADMAP.md`](../../ROADMAP.md), Phase 0 testing).
- Changing a standard: update it in the same PR as the code/config change
  and bump its metadata header (convention: [`../README.md`](../README.md)).

## Per-technology standards

Created with the Phase 0 scaffold/toolchain work (issues #2/#3), not before
the tooling exists:

| File | Scope | Read it when touching |
| --- | --- | --- |
| [`typescript.md`](./typescript.md) | Strict TS, `import type`, `@/` alias, TS 6 pin rationale | Any TypeScript code |
| [`threejs.md`](./threejs.md) | `LoadingManager` asset pipeline with failure fallback, size budgets, naming/compression; Entity lifecycle/`dispose()` (see also [`render-loop.md`](../specs/render-loop.md)) | `core/`, `world/`, entities/systems using Three.js, any asset under `src/assets/`/`public/` |
| [`dom-ui.md`](./dom-ui.md) | DOM overlay UI, ≥48px touch targets, `aria-label`s, `prefers-reduced-motion`, no trackers/external fonts/CDNs | `ui/` overlay code |
| [`web-audio.md`](./web-audio.md) | Gesture-only `AudioContext` creation/resume, master mute, no autoplay, suspend on tab-hide, disposal, procedural-only sounds | Audio code (#60) |
| [`toolchain.md`](./toolchain.md) | pnpm, Node pinning, standard scripts, ESLint/Prettier | Build/config/CI files |

**Standards ≠ domain specs.** These files say *how* to use a technology
correctly; `docs/specs/<domain>.md` files say *what the game rules are*
(e.g. economy, save data). Keep game rules out of standards files.
