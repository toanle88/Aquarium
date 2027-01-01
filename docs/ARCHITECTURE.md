---
status: current
last_verified: 2026-12-31
verified_at_commit: 7accd7d
source_files:
  - src/main.ts
  - docs/specs/aquascaping.md
  - src/state/tank-store.ts
  - src/state/tank-store.test.ts
  - src/core/constants.ts
  - src/core/render-loop.ts
  - src/core/entity.ts
  - src/core/webgl.ts
  - src/world/tank-scene.ts
  - src/world/tank-scene.test.ts
  - src/world/lighting.ts
  - src/world/lighting.test.ts
  - src/world/camera.ts
  - src/world/camera.test.ts
  - src/world/gestures.ts
  - src/world/gestures.test.ts
  - src/world/atmosphere.ts
  - src/world/atmosphere.test.ts
  - src/world/index.ts
  - src/world/feed-target.ts
  - src/world/feed-target.test.ts
  - src/types/save.ts
  - src/state/save-data.ts
  - src/types/catalog.ts
  - src/data/fish-catalog.ts
  - src/data/decor-catalog.ts
  - src/entities/fish.ts
  - src/entities/decor.ts
  - src/entities/food-pellets.ts
  - src/entities/food-pellets.test.ts
  - src/entities/pearls.ts
  - src/systems/decor-sway.ts
  - src/systems/decor-placement.ts
  - src/systems/economy.ts
  - src/systems/fish-steering.ts
  - src/systems/fish-feeding.ts
  - src/systems/fish-feeding.test.ts
  - src/ui/hud.ts
  - src/ui/hud-model.ts
  - src/ui/hud-model.test.ts
  - src/audio/sound-events.ts
  - src/audio/tank-audio.ts
  - src/style.css
  - vite.config.ts
  - tsconfig.json
  - index.html
---

# Architecture — Little Reef

This doc is the answer to two questions before you create any new file:
**where does it belong, and what may it import?** If a change would break a
rule here, update this doc in the same PR (and say why) — do not silently
add a cross-layer shortcut.

Related truth, in reading order: [`AGENTS.md`](../AGENTS.md) (hard
invariants) → [`ROADMAP.md`](../ROADMAP.md) (planned intent) →
[`docs/specs/`](./specs/README.md) (implemented behaviour) →
[`docs/standards/`](./standards/README.md) (how to use each technology,
e.g. [`typescript.md`](./standards/typescript.md)).

## Current state vs. planned layout

`main.ts` (composition root: it creates the renderer/canvas and wires
the loop, resize, and visibility handling) and `style.css` exist, plus
the folder structure, tank constants, and core types from #4: every
folder below now exists, with `core/constants.ts`, `types/`
(`SaveData`, `FishDef`, `DecorDef`), and typed catalogs in
`data/` carrying fish content, while `systems/` carries the
implemented pure fish rules (#38–#42) and `ui/` carries the
implemented minimal HUD (#58: `TankHud` DOM overlay + pure
`hud-model.ts`, store-event driven — see
[`docs/specs/hud.md`](./specs/hud.md)), while `state/` carries the implemented
save-data contract core (#6, pure logic) plus the Phase 3
`TankStore` wiring (#56: load outcomes, starter seeding, fail-soft
auto-save, change events — `main.ts` now spawns fish from the loaded
save). The render loop + `Entity` lifecycle (#7,
[`docs/specs/render-loop.md`](./specs/render-loop.md)) fills `core/`
(`render-loop.ts`, `entity.ts`, `webgl.ts`). The tank scene (#20–#24,
[`docs/specs/tank-scene.md`](./specs/tank-scene.md)) fills `world/` with the
implemented `tank-scene.ts`, `lighting.ts`, `camera.ts`, `gestures.ts`, and
`atmosphere.ts` modules (glass box, plinth, water surface, sand, backdrops,
constrained camera, day/night lights (driven by the #59 toggle),
pooled bubbles, and sand caustics). The Phase 0 demo entity was removed once the tank scene landed.
Catalog-backed procedural fish entities now live in `entities/` (#37) against
the same contract; the pure Phase 2 fish rules live in `systems/`
(autonomous steering #38, sinusoidal wag #39, tap-to-feed decisions #40,
hunger cue #41, sleeping state #42) — see
[`docs/specs/fish-behavior.md`](./specs/fish-behavior.md). The fixed-cap
food/celebration pool (`entities/food-pellets.ts`, #40) is likewise
implemented, as is the pooled pearl economy (#57: pure generation/
lifecycle/tap rules in `systems/economy.ts`, fixed-cap presentation in
`entities/pearls.ts`, collection wired to `TankStore.addPearls` in
`main.ts` — see [`docs/specs/economy.md`](./specs/economy.md)); the
HUD (#58) renders counters/toggles from `TankStore` events with Feed
driving `GestureArbiter` modes, and bedtime/night mode (#59) applies
the persisted `theme` (Night Lamp lighting + sleeping fish + bedtime
message) in `main.ts` before the first frame and on theme changes —
see [`docs/specs/hud.md`](./specs/hud.md)); procedural Web Audio SFX
(#60: pure event map/gate in `audio/sound-events.ts`, lazy
gesture-only `TankAudio` engine in `audio/tank-audio.ts`, wired only
in `main.ts` — see [`docs/specs/audio.md`](./specs/audio.md)); only
later-phase systems
(decor, shop) remain placeholders.

## Folder map

```text
src/
  main.ts        Composition root. Wires layers together; may import all.
  style.css      Global styles for the shell/canvas (exists today).
  core/          Render loop, event bus, shared constants
                             (`constants.ts`: TANK_WIDTH/HEIGHT/DEPTH,
                             SAFE_MARGIN; `render-loop.ts`, `entity.ts`,
                             `webgl.ts` from #7 — see
                             specs/render-loop.md).
  entities/      Live runtime objects (prototype fish, the fixed-cap food /
                             celebration pool, and the pooled pearls are
                             implemented in `fish.ts`, `food-pellets.ts`, and
                             `pearls.ts`, and decor in `decor.ts` (#73);
                             lifecycle contract in core/).
  systems/       Pure behaviour rules over entities
                             (`fish-steering.ts`, `fish-wag.ts`, and
                             `fish-feeding.ts`, `fish-hunger.ts`, and `fish-sleep.ts` with tests from #38/#39/#40/#41/#42;
                             pearl economy in `economy.ts` (#57, live Happy Tank formula #74); decor sway in `decor-sway.ts` (#73);
                             placement bounds/overlap/rotation/inventory rules in `decor-placement.ts` (#74)).
  world/         The tank itself: glass box, plinth, water surface,
                             sand, backdrops, constrained camera, day
                             lights, atmosphere, and safe interior feed-tap
                             targeting (`feed-target.ts`).
  data/          Static catalogs: FishDef, DecorDef, prices,
                             unlocks, fun facts. Data only, no behaviour;
                             fish entries now live in `fish-catalog.ts`.
  state/         Save store + persistence + migrations. Emits
                             events; never renders. Contract core in
                             `save-data.ts` (#6); runtime `TankStore`
                             wiring in `tank-store.ts` (#56).
  ui/            DOM overlay on top of the canvas (HUD + dock
                             implemented in hud.ts (#58); shop/decor
                             panels arrive in Phases 5/4).
  audio/         Procedural Web Audio SFX (#60): pure event map +
                             voice gate (`sound-events.ts`) and the
                             lazy gesture-only engine
                             (`tank-audio.ts`). Only `main.ts`
                             imports it; nothing else may.
  types/         Shared types only (SaveData, catalog-def
                             shapes, event contracts). Co-locate
                             non-shared types with their module instead
                             of putting everything here.
  assets/        Imported assets bundled by Vite (small
                             textures/models/audio imported from code);
                             see src/assets/README.md.
src/**/*.test.ts Vitest unit tests, co-located with the pure-logic
                 module they cover. Rendering is not unit-tested.
public/          Large files Vite serves as-is (e.g. big .glb/textures/
                 audio); reference them by URL, never import them.
                 Also holds branding that must keep stable root URLs:
                 `logo.png` (1024px master), `favicon.ico` (16/32/48),
                 `apple-touch-icon.png` (180), and `icons/icon-192.png` +
                 `icons/icon-512.png` (PWA). Generated by downscaling the
                 master; do not hand-edit the resized copies.
assets-src/      Editable authoring sources for shipped assets (e.g.
                 `little-reef-logo.blend`, the Blender source of
                 `public/logo.png`). Never bundled or served; the
                 rendered output in `public/` is what ships.
```

Asset rule: small/imported assets go in `src/assets/`; large files that
should be copied verbatim go in `public/`. Loads go through
`createAssetLoading()` (`src/core/asset-loading.ts`); budgets, naming,
and compression conventions are in
[`docs/standards/threejs.md`](./standards/threejs.md). Mockups in
[`docs/concepts/`](./concepts/README.md) are reference only — never import
them into `src/` or copy them to `public/`.

Catalog vs. runtime: a `FishDef`/`DecorDef` in `data/` is a static
definition (species, price, earn rate, size); a live fish/decoration in
`entities/` is a runtime instance referencing its def. Never store live
Three.js objects in `data/`, and never hard-code catalog values (prices,
sizes) inside entity classes.

## Dependency rules

Dependency direction is one-way. An arrow `A → B` means "A may import B".

- `types/` depends on **nothing** (no imports from any other `src/`
  layer, and no Three.js/DOM/store singletons): plain types only.
  `data/` depends only on the `types/` foundation (catalog entries are
  typed `FishDef`/`DecorDef`); it imports no other layer and holds no
  Three.js/DOM/store singletons. They are plain types and plain data.
- `core/` depends only on `types/` (plus Three.js/browser APIs). It owns
  the render loop, the event bus, and shared constants other layers need.
- `entities/` and `systems/` depend on `core/`, `types/`, and `data/`.
  They may use Three.js for their own meshes/geometry.
- `world/` depends on `core/`, `types/`, and `data/`. It builds the tank
  scene; it does not own game rules or UI.
- `state/` depends on `types/` and `data/` (schema + defs it validates
  against) plus the pure placement rules in `systems/decor-placement.ts`
  (#74: inventory transitions + rotation normalisation consumed by the
  decor mutators; `systems/` never imports concrete `state/`, so no
  cycle). Full placement validity still arrives via the injected
  `validateDecorPlacement` callback wired in `main.ts`. It persists to
  `localStorage`, runs migrations, and **emits events**; entities and UI
  subscribe to those events (through the event contracts in
  `types/`/`core/`, so `state/` never cycles back into them).
- `ui/` depends on `state/`, `types/`, `data/`, and `core/` event types.
  It may use the DOM freely. It must not reach into entity internals —
  it talks to the world through `state/` events and public entity APIs.
- **Entities never import DOM UI directly** — not `ui/` modules, not
  `document` HUD elements. If a fish needs to tell the player something,
  it emits an event (or mutates `state/`); `ui/` decides how to show it.
- `audio/` depends only on its own pure module plus browser Web Audio
  APIs at its edge (like `core/`). **Only `main.ts` imports `audio/`** —
  entities/systems/world/ui/state never import it; sounds reach the
  engine through composition-root callbacks and store subscriptions
  (e.g. `FoodPelletPool.onEat`, #60).
- `main.ts` is the only composition root: it may import every layer to
  wire loop, world, entities, systems, state, and UI together. Nothing
  else wires layers together.

| Importer ↓ may import → | types | data | core | state | world | entities | systems | ui | DOM |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `types/` | — | | | | | | | | |
| `data/` | ✓ (types only) | — | | | | | | | |
| `core/` | ✓ | | — | | | | | | ✓* |
| `audio/` | ✓ (own types) | | | | | | | | ✓* |
| `state/` | ✓ | ✓ | event types only | — | | | ✓ pure rules (#74) | | `localStorage` only |
| `world/` | ✓ | ✓ | ✓ | | — | | via `main.ts` wiring | | |
| `entities/` | ✓ | ✓ | ✓ | event contracts only | types/constants only | same layer | | **never** | |
| `systems/` | ✓ | ✓ | ✓ | event contracts only | types/constants only | public entity APIs | same layer | **never** | |
| `ui/` | ✓ | ✓ | event types | ✓ | | public APIs only | | — | ✓ |
| `main.ts` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

\* `core/` and `audio/` touch browser APIs only at the edges they own
(canvas sizing, `visibilitychange`, the RAF loop; Web Audio contexts/
nodes) — never HUD/DOM-overlay markup, which belongs to `ui/`. "Event contracts only" means subscribing to typed
events, not importing the concrete store implementation into game logic.

When in doubt, the test is: _could this file be unit-tested in Node with
only its imports mocked at the `state/`/`core/` boundary?_ If it needs a
DOM element or a Three.js scene to test pure rules, the rules belong in
`systems/` (pure, Vitest-covered) and the rendering in `entities/`/`world/`.

## Where does a new file belong?

| You are adding… | Put it in | Because |
| --- | --- | --- |
| A shared type used by 2+ layers (`SaveData`, a def shape, an event payload) | `types/` | Shared types only; single-use types stay with their module |
| A species/decor catalog entry, price, earn rate, fun fact | `data/` | Static definitions; no behaviour, no Three.js objects |
| A live fish/decor/food object with a mesh and `update(dt)` | `entities/` | Runtime instances; must implement the entity lifecycle in #7 |
| A steering/economy/collision/feeding rule (pure math over state) | `systems/` (+ co-located `*.test.ts`) | Pure logic is exactly what Vitest covers |
| Tank box, sand, camera, lights, bubbles, caustics | `world/` | The scene environment, not a game rule |
| Render loop, resize/visibility handling, event bus, cross-layer constants | `core/` | Low-level plumbing everything else may depend on |
| Saving/loading/migrating the tank; "what changed" announcements | `state/` | Owns `localStorage` and emits the events others subscribe to |
| A HUD counter, dock button, shop/decor panel, dialog | `ui/` | DOM overlay only; ≥48px targets, `aria-label`s (see AGENTS.md) |
| A procedural sound, voice cap, or audio lifecycle rule | `audio/` | Gesture-only context + master mute; only `main.ts` wires it (see [`web-audio.md`](./standards/web-audio.md)) |
| A new fish mesh behaviour (tail wag) | `entities/` (visual) with timing constants from its def in `data/` | Rendering in entities, tuning data in catalogs |
| A rename/feed action triggered from a button | `ui/` emits the intent; `state/`/`systems/` apply it; `entities/` react | UI never mutates entity internals directly |

Worked examples:

- _"Clownfish costs 50 coins and earns 2/min"_ → fields on the clownfish
  `FishDef` in `data/`. _"A clownfish instance exists at position X with
  name Nemo"_ → a `Fish` entity instance created from that def.
- _"Fish steer away from walls"_ → pure steering math in `systems/`
  (unit-tested); the fish mesh applying that velocity lives in `entities/`.
- _"Pearl count went up, refresh the counter"_ → `state/` emits an event;
  the `ui/` counter subscribes. Neither the economy system nor the fish
  entity touches the counter's DOM node.

## Event flow

```text
ui/ (tap Feed) ──intent──▶ state/ ──event──▶ entities/ react (turn, swim)
     ▲                         │
     └────── event ────────────┘   (state emits; ui/ + entities subscribe)
systems/ read/write state and entity APIs; they never touch the DOM.
main.ts wires loop ⇄ core ⇄ {world, entities, systems, state, ui}.
```

## Save schema (summary)

The binding contract is [`docs/specs/save-data.md`](./specs/save-data.md)
(schema `version`, step-by-step migration, corrupt-save fallback to a
fresh tank, `crypto.randomUUID()` IDs, storage key) — this section is a
summary, not a second copy of the rules. In short: one JSON object in
browser `localStorage` holding `version`, `coins`, `pearls`, `theme`,
`muted`, `fish[]` (id/species/name/size/happiness), `decorations[]`
(id/type/position/rotationY/scale), and `lastSavedAt`. Auto-save is
implemented by `TankStore` in `src/state/tank-store.ts` (#56):
immediately on currency/`theme`/`muted` changes, dirty-only every
~30 s, and on tab-hide/`pagehide` before loop disposal — against the
contract core in `src/state/save-data.ts`. Pearl collection (#57) saves
immediately via `addPearls`; purchase/placement/rename triggers arrive
with their phases via the same mutators. Concept
candidate fields (tank level/XP, decor inventory counts, per-fish
fed-stats) are added to the schema only when approved in the Phase 0
concept decision — keep `SaveData` minimal until then. Nothing is
persisted anywhere except `localStorage` (no trackers/analytics).

## Performance rules (#7)

Binding rules for the hot loop; the loop mechanics they support are
specified in [`docs/specs/render-loop.md`](./specs/render-loop.md)
(clamped `dt` ≤ 0.05s, `pixelRatio` capped at 2, pause on tab-hide,
WebGL2 fallback + support matrix).

- **No per-frame allocations in the hot loop.** `update(dt)` and the
  frame callback must not `new` objects (vectors, colors, arrays,
  closures) per frame. Hold reusable temp objects (`THREE.Vector3`,
  `THREE.Color`, …) as instance fields and write into them
  (`temp.copy(...)`, `.set(...)`). Bound callbacks are created once
  (e.g. in constructors), never inline per frame.
- Fish steering keeps numeric position/velocity/target state and uses the
  reusable scratch vectors/quaternion held by each `FishEntity`; target
  randomization happens only when a target is reselected.
- **Pool frequent short-lived objects.** Particles and food pellets
  spawn/die constantly — keep a pool (arrays/stacks of reusable
  instances with `acquire`/`release`) in `systems/`/`entities/` rather
  than constructing and disposing meshes/geometries per spawn. Pooling
  itself lands with the systems that need it (Phases 1–2); the rule for
  writing those systems is binding now.
- **Dispose GPU resources.** Every entity/system that creates
  geometries, materials, or textures releases them in `dispose()`
  (see `disposeObject3D` in `src/core/entity.ts`), removes listeners,
  and unregisters from the loop on unmount (`pagehide` in `main.ts`).
- **Cap pixel ratio** at `Math.min(devicePixelRatio, 2)` via
  `applyResize` — never render at native augmented resolutions on iPad.

## Hard invariants this layout protects

Zero-stress for kids, no real-money purchases, icon-first UI with ≥48px
touch targets and `aria-label`s, `prefers-reduced-motion`, no runtime
external fonts/CDNs, 60 FPS on mid-range tablets (cap `pixelRatio`, no
per-frame allocations in the hot loop, `dispose()` GPU resources and
listeners). The full list is in [`AGENTS.md`](../AGENTS.md); per-technology
detail is in [`docs/standards/`](./standards/README.md). This doc decides
*where code goes and what it may import*; those docs decide *how the code
behaves*.

## Adding a feature (checklist)

1. Pick the layer from the table above; create the folder/file there
   (creating a planned folder is fine — say so in the PR).
2. Check the import matrix before adding any import; if a needed import
   is forbidden, route the communication through a `state/` event or a
   `types/` contract instead of adding the exception.
3. Pure rules → `systems/`/`state/`/`data/` with a co-located Vitest
   test (pure logic only; never unit-test Three.js rendering).
4. If behaviour changes, update the relevant `docs/specs/<domain>.md`
   and tick the `ROADMAP.md` checkbox in the same PR; if *this* doc's
   rules change, update this doc in the same PR.
5. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
