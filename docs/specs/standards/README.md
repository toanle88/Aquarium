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
  [`ROADMAP.md`](../../../ROADMAP.md), Phase 0 testing).
- Changing a standard: update it in the same PR as the code/config change
  and bump its metadata header (convention: [`../../README.md`](../../README.md)).

## Per-technology standards

Created with the Phase 0 scaffold/toolchain work (issues #2/#3), not before
the tooling exists:

| File | Scope | Read it when touching |
| --- | --- | --- |
| `typescript.md` *(planned)* | Strict TS, `import type`, no explicit `any`, naming (`FishDef` catalog vs `Fish` runtime), readonly/shared data | Any TypeScript code |
| `threejs.md` *(planned)* | Entity lifecycle/`dispose()`, pooling & no per-frame allocations, geometry/material reuse, raycasting/camera, asset budgets | `core/`, `world/`, entities/systems using Three.js |
| `dom-ui.md` *(planned)* | DOM overlay UI, ≥48px touch targets, `aria-label`s, responsive layout, reduced motion | `ui/` overlay code |
| `web-audio.md` *(planned, Phase 3)* | AudioContext resume on user gesture, master mute, no autoplay | Audio code |
| `toolchain.md` *(planned)* | pnpm, Vite config/base path, standard scripts, CI checks | Build/config/CI files |

No `react.md`: React is not in the current stack (HTML/CSS overlay over the
canvas). Create one only if a UI framework is actually adopted — its first
rule must be the Three.js boundary (scene/canvas owned outside framework
state, mounted with disposal).

**Standards ≠ domain specs.** These files say *how* to use a technology
correctly; `docs/specs/<domain>.md` files say *what the game rules are*
(e.g. economy, save data). Keep game rules out of standards files.
