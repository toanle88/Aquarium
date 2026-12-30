# 3D Cozy Aquarium Game — Requirements & Roadmap

## 1. Project Overview
* **Title (Working):** Little Reef / Cozy Tank 3D
* **Genre:** Relaxing / Idle Simulation & Aquascaping
* **Platform:** Web Browser (Desktop, Laptop, Tablet / iPad)
* **Target Audience:** Young children (Primary player) & Parents (Creator/Co-player)
* **Core Pillars:**
  1. **Zero-Stress Cozy Vibe:** No fish death, no harsh penalties, calming visuals and sounds.
  2. **Tactile & Intuitive UI:** Icon-driven, large touch targets, minimal reading required.
  3. **Creative Expression:** Easy 3-layer 3D aquascaping (rocks, driftwood, swaying plants).
  4. **Playable Early:** Modular architecture designed to be playable and testable by kids from Milestone 1–2.
* **Design Concepts:** UI mockups in [`docs/concepts/`](./docs/concepts/README.md) are the visual reference for this roadmap. They are reference only (not runtime assets) and include candidate features — labelled below as *concept-derived* — that must be approved in the Phase 0 concept decision before being scheduled.

---

## 2. Tech Stack & Architecture
* **Language:** TypeScript
* **3D Engine:** Three.js (lightweight, strong community, built-in `OrbitControls` and `Raycaster`)
* **Build Tool:** Vite (fast HMR and optimized bundling)
* **Styling / UI Overlay:** HTML5 / CSS3 (or Tailwind CSS) layered over the WebGL `<canvas>`
* **Audio:** Web Audio API (lightweight procedural bubbles, splashes, and chime effects)
* **Persistence:** Browser `localStorage` (JSON serialization of tank state)

---

## 3. Functional Requirements

### 3.1. 3D Tank Environment & Camera
* **Tank Container:** Translucent glass box with soft borders on a plinth/base trim, a water surface at the tank top (`y = TANK_HEIGHT`), subtle sand bed, a warm room backdrop outside the tank, and top-down warm lighting. (Phase 1 decisions; the concept's above-water headroom/rim is mockup styling, not adopted.)
* **Atmosphere:**
  * Animated underwater light ripples (*caustics*) projected onto the sand.
  * Continuous rising air bubble particles.
  * **Day / Night Lighting Toggle:** Soft, dim "Night Lamp" mode suitable for bedtime viewing. *(Concept-derived, `03_night_mode.png`): add a calm bedtime state — fish slow down / sleep with a small "Zzz" indicator and a gentle bedtime message — without punishing the player for using it.*
* **Kid-Proof Camera:**
  * `OrbitControls` constrained to the front/side arc (preventing the camera from flipping under the tank or zooming into infinity).
  * `touch-action: none` on the canvas to stop accidental browser scrolling or pinch-zooming on tablets.

### 3.2. Fish Behavior & Interaction
* **Visual Style:** Stylized / Low-Poly, rounded proportions, big expressive eyes.
* **Swimming Logic:**
  * Smooth autonomous wandering within tank bounding box (with wall-avoidance margin).
  * Procedural tail/body wagging using a sinusoidal (`sin`) wave over time (no complex rigging required initially).
* **Child-Friendly Interactions:**
  * **Tap to Feed:** Clicking/tapping the tank (exact raycast target defined in Phase 2 — the edge-on water surface alone is unreliable from the allowed camera arc) drops slow-sinking food pellets. Nearby fish swim toward pellets, eat them, and emit heart/star particles.
  * **Tap the Glass:** Gentle tap causes nearby fish to playfully dart away and return curiously.
  * **Hunger State (Non-Punishing):** If unfed for a long time, fish simply swim slower and show a cute food-bubble icon. No fish ever dies or gets sick.
* **Customization:** Ability to assign custom nicknames to individual fish.
* **Per-fish stats (concept-derived, candidate):** Track simple, positive-only stats per fish (e.g. times fed, happiness stars) to power a future Collection album (`05_collection_album.png`). Numbers only ever go up — no hunger/health penalties.

### 3.3. Aquascaping (3-Layer Decoration System)
To keep placement simple and visually appealing, the tank floor is conceptually divided into **3 layers**:
1. **Foreground:** Low grass tufts, smooth pebbles.
2. **Midground:** Hero rocks, driftwood, caves, playful castles.
3. **Background:** Tall stem plants that sway gently with a simulated water current.

* **Placement Mechanics:**
  * Raycast pointer/touch directly onto the floor plane (`y = 0`) so objects never float.
  * Ghost preview mesh: **Green** when valid, **Red** when overlapping another item.
  * Simple circular radius collision detection around each object's base.
  * Click/hold placed items to **Move**, **Rotate (45°/90°)**, or **Store** back into inventory.
  * **Inventory model (concept-derived, `04_decor_mode.png`):** Decorations are owned in an inventory with counts. Placing decrements the count, storing returns it; items with `x0` prompt to buy more. Until the shop exists (Phase 5), Phase 4 grants a small starter inventory.
  * **Confirm-before-place flow (concept-derived):** Dragging/previewing shows a floor footprint highlight plus Place/Cancel actions, and rotation can be adjusted during preview (tap-to-rotate 45°) before confirming — the ghost preview stays non-destructive until confirmed.

### 3.4. Idle Economy & Progression
* **Currency:** Pearls / Coins generated periodically by happy fish. *(Concept-derived, `01_main_tank.png` / `02_shop.png`: keep the two currencies distinct in the HUD — **Coins** are the main spendable currency (shop prices, species earn rates shown in the shop detail), **Pearls** are the collectible bubbles kids pop and save. Guardrail: **no real-money purchases / no "buy pearls" prompts** in this kids' open-source game unless that decision is explicitly revisited in Phase 0.)*
* **Auto-Collect:** Kids can pop pearl bubbles by tapping them, *or* pearls automatically float into the wallet after a few seconds.
* **Aquascape Bonus ("Happy Tank" Score):** Placing more plants, rocks, and driftwood increases the tank's happiness multiplier, speeding up pearl generation. *(Concept frames this as a top-center happiness meter; keep it positive-only — a "Happy Tank" bonus, never a health/sickness penalty.)*
* **Progression:** Fast early unlocks (new fish species and decorations available within the first 5–10 minutes of play).
* **Tank levels (concept-derived, candidate):** The concepts show a tank level badge (e.g. "Level 3") with species/decorations locked behind levels (e.g. unlock at Level 4/5). If approved in Phase 0, levels grant XP for feeding, decorating, and discovering species, gate only *new* unlocks, and never decrease or punish. Candidate for Phase 6 — decide after the Milestone 1 playtest.

### 3.5. UI & UX Requirements
* **Minimal Text, Large Icons:** Primary bottom dock with clear icons: *Feed*, *Shop (Fish)*, *Decorate*, *Day/Night*, *Mute/Unmute*.
  *(Concept layout, `01_main_tank.png`: level badge + coin/pearl counters top-left, Happy Tank meter top-center, Day/Night + Mute + Settings top-right, and a bottom dock of Feed / Shop / Decorate / Collection / Photo. Collection, Photo, and Settings are candidate features — see Phase 6.)*
* **Visual Feedback:** Clear active-mode indicator (e.g., highlighted button when in Feeding or Decorating mode).
* **Audio Controls:** Always-accessible, large mute button.
* **UI language (concept-derived decision):** The concept mockups use Vietnamese labels, while this roadmap is written in English with an icon-first approach for pre-readers. The Phase 0 concept decision must pick the primary UI language (and whether a settings/language toggle for parents is in scope) before HUD copy is built in Phase 3.

### 3.6. Non-Functional Requirements
* **Performance:** Smooth 60 FPS on modern laptops and mid-range tablets (iPad).
* **Persistence:** Auto-save tank state to `localStorage` on every purchase, placement, rename, or periodically (every 30 seconds).
* **Responsive Layout:** Adapts cleanly to both landscape desktop monitors and tablet viewports.

---

## 4. Data Schema Draft (`localStorage`)

```json
{
  "version": 1,
  "coins": 120,
  "pearls": 45,
  "theme": "day",
  "muted": false,
  "fish": [
    {
      "id": "fish_01",
      "species": "clownfish",
      "name": "Nemo",
      "size": 1.0,
      "happiness": 100
    }
  ],
  "decorations": [
    {
      "id": "dec_01",
      "type": "rock_cluster",
      "position": { "x": 0.5, "y": 0, "z": -0.8 },
      "rotationY": 1.57,
      "scale": 1.1
    }
  ],
  "lastSavedAt": "2026-12-25T09:23:00Z"
}
```

Concept-derived save fields (tank `level`/`xp`, decor inventory counts, per-fish stats such as times fed) are **candidates, not yet in this draft** — add them to `SaveData` only for features approved in the Phase 0 concept decision, so the v1 schema stays minimal (see the save-data contract in Phase 0).

---

## 5. Development Roadmap
### Phase 0: Project Architecture & Code Standards (Session 0)
- [x] Initialize Git repository on `main`, pushed to GitHub (`toanle88/Aquarium`), with MIT license and open-source standards (`.gitignore`, `.editorconfig`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, GitHub templates).
- [x] Scaffold Vite + TypeScript + Three.js template.
- [x] **Toolchain:** Pin Node version (`.nvmrc` + `engines` in `package.json`), use pnpm only and commit `pnpm-lock.yaml`; add `.vscode/extensions.json` (ESLint, Prettier, EditorConfig); define standard scripts (`dev`, `build`, `preview`, `lint`, `typecheck`, `test`, `format`).
- [x] **TypeScript:** Enable `strict: true` plus `noUnusedLocals` / `noUnusedParameters`; enforce `import type` for type-only imports; decide on a path alias (e.g. `@/`) configured in both `tsconfig` and Vite.
- [x] **Lint/format:** Set up ESLint (flat config + `typescript-eslint`) and Prettier rules; optionally add `lint-staged` + pre-commit hook.
- [x] **CI:** GitHub Actions workflow on pull requests running `lint` + `typecheck` + `test` + `build`; protect `main` in GitHub settings (require PR, no direct pushes).
- [x] **Folder structure** under `src/`: `core/` (render loop, events), `entities/`, `systems/`, `world/` (tank, camera, lighting), `data/` (static catalogs), `state/` (store, persistence, migrations), `ui/` (DOM overlay), `types/` (shared types only), `assets/` (imported assets); decide `src/assets/` vs `public/` convention for larger `.glb` / texture / audio files (Vite serves `public/` as-is). Co-locate non-shared types with their module instead of putting everything in `types/`.
- [x] **Architecture rules:** Document dependency direction in `docs/ARCHITECTURE.md` — `types/` and `data/` depend on nothing, `entities/`/`systems/` depend on `core/`, `state/` emits events that entities/UI subscribe to, and entities never import DOM UI directly.
- [x] **Constants & types:** Define shared tank constants (`TANK_WIDTH`, `TANK_HEIGHT`, `TANK_DEPTH`, `SAFE_MARGIN`) separate from tunable/catalog values in `data/`; define core interfaces with static definitions kept distinct from runtime entities (`FishDef` / `DecorDef` catalogs vs live `Fish` / decoration instances) and `SaveData`.
- [x] **Save-data contract** (defined now, implemented in Phase 3): schema `version` field, migration path for older saves, corrupt-save fallback to a fresh tank, and unique-ID strategy (`crypto.randomUUID()`).
- [x] **Render loop robustness:** Clamped `delta` time (e.g. max 0.05s), `resize` handling, capped `pixelRatio` (`Math.min(devicePixelRatio, 2)`) for iPad performance, pause on `visibilitychange`, WebGL-unavailable fallback message, and a target-browser / WebGL2 support matrix.
- [x] **Entity lifecycle & performance:** Define the `Entity` contract (`update(dt)` / `dispose()`) where `dispose()` releases geometries, materials, textures, listeners, and the RAF loop; rule: no per-frame allocations in the hot loop (reuse temp objects) and pool frequent particles/pellets.
- [x] **Asset pipeline:** Use `THREE.LoadingManager` with a failure fallback; set a size budget and naming/compression conventions for `.glb`, textures, and audio. (Done in #9 — `src/core/asset-loading.ts`, budgets/conventions in `docs/standards/threejs.md`.)
- [x] **Testing:** Vitest for pure logic only (save migration/validation, collision detection, economy math, fish steering); do not unit-test Three.js rendering.
- [x] **Accessibility & privacy (kids' app):** `aria-label` on all icon-only buttons, minimum ~48px touch targets, respect `prefers-reduced-motion`, and no trackers, analytics, or runtime external fonts/CDNs. (Done in #9 — `docs/standards/dom-ui.md`.)
- [x] **Deploy target:** Decide GitHub Pages vs Vercel/Netlify now, since it affects the Vite `base` path configuration. (Decided in #9: GitHub Pages, Vite `base: '/Aquarium/'` + deploy workflow — see `docs/specs/concept-decisions.md`.)
- [x] **Concept decisions (from `docs/concepts/`):** Before HUD/copy work, decide and record: (1) primary UI language — Vietnamese concept labels vs. English/icon-first (and whether a parent language toggle is in scope); (2) currency model — Coins vs. Pearls shown in the HUD, confirming no real-money purchases; (3) which concept-only features are in scope vs. dropped or deferred to the candidate Phase 6: tank levels/XP unlocks, Collection album, Photo snapshot, shop Upgrades tab, achievements, and a parent Settings menu (incl. reset-tank safety). (Decided in #9: English icon-first, no toggle; Coins spendable + Pearls collectible, no IAP; all concept features deferred to candidate Phase 6 — recorded in `docs/specs/concept-decisions.md`.)
- [x] **Docs:** Lightweight `docs/ARCHITECTURE.md` (folder structure, dependency rules, save schema) and `CHANGELOG.md` following Keep a Changelog.

### Phase 1: Foundation & Glass Tank (Sessions 1–2)
*Visual reference: the tank container, sand, waterline, and room backdrop in `docs/concepts/ui/01_main_tank.png` (the HUD, fish, and decor in the mockup are later phases). Out of scope here: the day/night toggle (Phase 3) and fish (Phase 2).*
* [x] **Tank scene in `world/`:** move scene/camera/lights out of `src/main.ts` into `world/` and remove the `DemoEntity` placeholder. Build the translucent glass box (with a plinth/base trim under it, per the concept), a water-surface plane at `y = TANK_HEIGHT` (the constants define the surface as the tank top — the concept's above-water headroom/rim is mockup styling, not adopted), and the sand floor at `y = 0` sized from the tank constants (its speckled texture is procedural or an asset within the budgets in `docs/standards/threejs.md`). Backgrounds are twofold: a warm room backdrop outside the tank and a teal-blue water gradient inside it.
* [x] **Lighting rig:** day-only warm top-down lighting built in `world/` and exposed so Phase 3 can dim it for night mode without a rewrite; decide the shadow policy up front (shadows are costly on iPad — prefer none or blob shadows). (Done in #21 — `src/world/lighting.ts` `TankLightingRig` with day/night presets via `setMode`; shadow policy: no shadow maps, blob shadows preferred later — see `docs/specs/tank-scene.md`.)
* [x] **Kid-proof camera:** configure constrained `OrbitControls` — target at the water-volume centre `(0, TANK_HEIGHT / 2, 0)`, polar/azimuth limits keeping the front/side arc, `minDistance`/`maxDistance`, `enablePan: false`, damping updated per frame — and disable browser touch scrolling (`touch-action: none`, already in `style.css`). `minDistance` must keep the camera **outside the glass at every allowed azimuth** (the camera never enters the tank/water; an azimuth-aware limit is acceptable if the simple scalar bound — half-width — proves too restrictive, with the chosen numbers recorded in the spec). Frame the tank from the tank constants, leaving top/bottom margin for the Phase 3 HUD: fit the whole tank in landscape, fit by width in portrait (sides may crop slightly rather than shrinking the tank). (Done in #22 — `src/world/camera.ts` `TankCameraRig`: azimuth ±60°, polar 55°–90°, direction-aware exit-distance + 0.6 margin minimum re-asserted every frame, aspect fit with 1.12 HUD headroom, reduced-motion damping off — see `docs/specs/tank-scene.md`.)
* [x] **Gesture arbitration:** decide the tap-vs-drag rule now (e.g. a tap threshold, and modes enabling/disabling controls) so `OrbitControls` does not swallow Phase 2 tap-to-feed and Phase 4 decor taps. (Done in #23 — `src/world/gestures.ts` `GestureArbiter`: tap = single-pointer press within 16 CSS px drift and 600 ms; `view` mode leaves `OrbitControls` enabled, `interact` mode disables it so feed/decor gestures are never swallowed; second pointer/`pointercancel`/mode-switch cancels a pending tap — see `docs/specs/tank-scene.md`.)
* [x] **Atmosphere:** add rising bubble particles (pooled — no per-frame allocations) and basic caustics animation on the sand only (procedural `DataTexture` in `src/world/atmosphere.ts`, within the size budgets in `docs/standards/threejs.md`). Bubbles, caustics, and camera damping respect `prefers-reduced-motion`. (Done in #24 — `TankAtmosphere` is delegated by `TankScene.update()` and shares the live media query with the camera rig; see `docs/specs/tank-scene.md`.)
* [x] **Definition of done:** camera cannot flip under or behind the tank and never enters the glass, even at closest zoom; no page scroll/pinch-zoom on tablet; both backgrounds hold up at maximum camera azimuth (no visible backdrop edges from any allowed angle); landscape + portrait framing verified per the fit rule above; resize and tab-hide produce no errors; WebGL fallback still works; smooth 60 FPS target on a mid-range iPad; `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass. Verification record: [`docs/features/phase1-verification.md`](docs/features/phase1-verification.md) (automated and manual checks passed).
* [x] **Docs:** add a living spec for the tank scene (e.g. `docs/specs/tank-scene.md`) plus its row in the `docs/README.md` index, update `docs/ARCHITECTURE.md` (`world/` placeholder → implemented) and the Phase 1 wiring note in `docs/specs/render-loop.md`, add a `CHANGELOG.md` `[Unreleased]` entry, and tick these boxes in the same PR. (Done in #26.)

### Phase 2: Living Fish Prototype (Sessions 3–4)
*Visual reference: the stylized fish in `docs/concepts/ui/01_main_tank.png` (day) and `docs/concepts/ui/03_night_mode.png` (sleeping, "Zzz"). Out of scope here: the HUD and Feed button, audio, pearls/coins, persistence, and nicknames (Phases 3/5); Tap the Glass (Phase 5); levels/Collection/Photo (candidate Phase 6, deferred by the Phase 0 concept decision in [`docs/specs/concept-decisions.md`](./docs/specs/concept-decisions.md)). Prototype fish are spawned in code only — not read from or written to `SaveData` — until Phase 3 wires the save and starter tank contents, so the Phase 3 loader must not spawn duplicates of them.*
* [x] **Fish meshes in `entities/`, catalog in `data/`:** create 1–2 stylized fish meshes (rounded proportions, big expressive eyes per §3.2) and spawn exactly 2 live prototype fish instances from them (one per mesh if two meshes are made; record the count in the fish spec so the definition-of-done FPS check below has a fixed number), as live runtime entities implementing the `Entity` contract (`update(dt)`/`dispose()`), built from a static definition rather than hard-coding species values in the entity class. Decide and record in the fish spec whether procedural primitives or lightweight `.glb` models are used: procedural is preferred unless a `.glb` is chosen, in which case loads go through `createAssetLoading()` with a mandatory primitive placeholder fallback (a failed model never blocks the tank), assets live in `src/assets/` or `public/` per `docs/standards/threejs.md`, and the ≤512 KiB per-model budget applies. Decide and record whether the prototype species are real `FishDef` catalog entries (with provisional price/earn values, balanced in Phase 5) or temporary prototype-only definitions; either way their `species` ids must be stable and match what Phase 3's starter tank will save. Share geometries/materials across fish instances where possible and dispose only what each entity owns.
* [x] **Autonomous swimming in `systems/` + `entities/`:** implement pure steering/eat-decision logic in `systems/` (Vitest-covered, no rendering) with the fish mesh applying it in `entities/`. Fish wander to reselected targets using the clamped `dt` from the render loop, face their velocity smoothly, and stay inside the safe water volume derived from the shared constants (`SAFE_HALF_WIDTH`/`SAFE_HALF_DEPTH`/`SAFE_FLOOR_Y`/`SAFE_SURFACE_Y` in `src/core/constants.ts`) — accounting for the fish body's extent, not just its centre — with soft wall avoidance plus a hard clamp so no fish ever leaves the tank or crosses the glass. Define maximum speed/turn rate and whether fish softly separate from each other; no schooling behaviour in this phase.
* [x] **Sinusoidal wag:** animate tail/body wag with a `sin` wave over time (no rigging required for procedural meshes; for `.glb`, wag the named body/tail nodes), with amplitude/frequency tied to swim speed so faster fish wag faster. Define the reduced-motion policy here (e.g. dampened amplitude and slower, smoother movement when `prefers-reduced-motion: reduce` matches — the fish keep swimming, but calmer), consistent with the Phase 1 camera/atmosphere policy. (Done in #39 — `src/systems/fish-wag.ts` and `FishEntity` apply speed-responsive wag with live reduced-motion scaling; see `docs/specs/fish-behavior.md`.)
* [x] **Tap to Feed:** subscribe to `GestureArbiter` taps (Phase 1: tap = press within 16 CSS px / 600 ms) and drop a small number of slow-sinking food pellets. The tap ray intersects the interior centre plane `z = 0`, never front-glass depth; x/z are clamped to safe bounds and pellets spawn at `y = TANK_HEIGHT`. The prototype remains in `view` mode (drag still orbits; a drag never feeds). Fixed-cap pellet and heart/star pools sink, release on eat/expiry, enforce one claimant per pellet, steer nearby fish in 3D, emit pooled celebrations, wake sleeping fish, and reset the positive hunger cue without per-frame allocations. The Phase 3 Feed button/`interact` mode will replace only the trigger wiring. (Done in #40 — see [`docs/specs/fish-behavior.md`](./docs/specs/fish-behavior.md).)
* [x] **Hunger cue (prototype, in-memory only):** if a fish goes unfed for a long prototype interval, it swims slower and shows a cute food-bubble indicator (in-world sprite, never DOM UI from an entity); eating resets it. The fish spec must record the numeric hunger interval and the slowed-speed factor (tuned in playtest, not left as "a long time"). Positive-only and never a penalty (§3.2); persisting fed state is Phase 3 save work, not this phase. (Done in #41 — 45 s interval, 0.55 slowed wander factor, pooled per-fish sprite, seeking food never slowed; see `docs/specs/fish-behavior.md`.)
* [x] **Fish-side night/sleeping state:** add a calm sleeping state to the fish themselves — an API Phase 3's toggle will drive (e.g. a speed/wag scale plus a small pooled in-world "Zzz" sprite following the fish, presentation from `03_night_mode.png`) — exercised in this phase only via a temporary dev trigger. The "Night Lamp" lighting preset already exists (`TankLightingRig.setMode('night')`, Phase 1); the toggle UI, bedtime message, and persisted `theme` are Phase 3. Sleeping fish still drift slowly and wake to feed (above); night dimming is never a punishment. (Done in #42 — 0.4 sleeping activity factor for speed/wag, pooled per-fish Zzz sprite, wake-to-feed, temporary `?night` dev trigger; see [`docs/specs/fish-behavior.md`](./docs/specs/fish-behavior.md).)
* [x] **Definition of done:** fish never clip through glass, floor, or surface at any allowed camera azimuth/polar extreme and at closest zoom; feeding works reliably in landscape and portrait and never fires on a camera drag; rapid tap spam cannot exceed pellet/particle pool caps or drop the frame rate; resize and tab-hide produce no errors (dt stays clamped, no fish/pellet jumps); WebGL2 fallback and reduced-motion behaviour still hold; smooth 60 FPS target on a mid-range iPad with the prototype fish count; `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass. Automated coverage is pure logic only (steering bounds, seek/eat decisions, pellet claim/expiry, sleeping speed factor) — rendering is verified manually, as in Phase 1. Verification record: [`docs/features/phase2-verification.md`](docs/features/phase2-verification.md) (automated, agent browser, and owner-confirmed manual checks passed; #43).
* [x] *Milestone 1:* First playtest with your kid! (Observe how they interact with feeding and camera.) Record structured notes — unaided discovery of feeding, tap accuracy vs. accidental camera drags, pellet visibility, fish speed/calmness, and any confusion at the glass — and feed them into the candidate Phase 6 decision; store the notes with the Phase 2 verification record. (Owner-confirmed passed 2026-12-27; no blocking issue reported for the candidate Phase 6 decision — see verification record.)
* [x] **Docs:** the living fish behavior spec, docs index, architecture map, Phase 2 render-loop wiring note, changelog, tap-target/reduced-motion decisions, and roadmap state are current. (Done in #44 — see [`docs/specs/fish-behavior.md`](./docs/specs/fish-behavior.md).)

### Phase 3: Audio, Pearls & Idle Loop (Sessions 5–6)
*Visual reference: the HUD layout in `docs/concepts/ui/01_main_tank.png` and night presentation in `03_night_mode.png` (mockups are inspiration only; the Phase 0 decision in [`docs/specs/concept-decisions.md`](./docs/specs/concept-decisions.md) governs copy and scope). Out of scope here: the shop and coin spending (Phase 5), aquascaping and the decor-driven Happy Tank multiplier (Phase 4 — the meter ships at its no-decor baseline), nicknames and Tap the Glass (Phase 5), and levels/Collection/Photo/Settings (candidate Phase 6). Suggested order: save/store wiring first, then the pure economy rules, then HUD, night mode, audio, and pearl presentation.*
* [x] **Save/store wiring in `state/` (against the existing Phase 0 contract, which must not be redefined):** load via `loadSaveData` and persist via fail-soft `saveToStorage` (`docs/specs/save-data.md`); auto-save immediately on currency collection, `theme`/`muted` changes, and periodically (~30 s, debounced/dirty-only — never per frame), plus on `pagehide`/`visibilitychange`-hidden **before** loop disposal. Respect the contract's guards: a corrupt or future-version save falls back to a fresh tank and is **never auto-overwritten on load** (only explicit new play writes), and a failed save never crashes or punishes play. Seed the starter tank only when there is no usable save (two Phase 2 species — `clownfish` + `neon-tetra` — with `FishDef.defaultSize`, default display names, and `generateSaveId()` IDs persisted so reloads never re-seed or duplicate); loading replaces the code-spawned prototype fish in `main.ts` rather than adding to them, and `FoodPelletPool` is rebuilt from the loaded fish. Record the `SavedFish` → `FishEntity` mapping in the fish/save specs: `SavedFish` carries no position or fed state, so fish legitimately respawn at spawn positions with hunger reset on reload (persisting those would need a v2 migration — out of scope unless explicitly decided), and an unknown `species` id in a save is skipped or placeholder-spawned without crashing or dropping the whole save. (Implemented in #56 — `TankStore` in `src/state/tank-store.ts` with explicit load outcomes and blocked writes for corrupt/future saves; starter tank replaces prototype spawning in `main.ts`; see [`docs/specs/save-data.md`](./docs/specs/save-data.md).)
* [x] **Idle economy in `systems/` (pure, Vitest-covered) + pooled pearl presentation in `entities/`:** fish generate collectible **pearl** bubbles from their `FishDef.earnRatePerMinute` (the spendable-coin balance is persisted but unchanged in this phase — any pearl→coin award is a Phase 5 decision, recorded in the economy spec, not improvised here). The spec must record numeric tuning, not "a few seconds": spawn interval derived from the earn rate (fractional rates accumulate — no partial pearls), auto-collect delay (§3.4 fallback), fixed pearl pool cap, and how the Happy Tank multiplier applies (with no decorations yet it is the ×1 baseline Phase 4 will raise). Pearls spawn in the safe water volume, are tap-collectable with **raycast priority over tap-to-feed** (a pearl hit collects the pearl and drops no food; a miss feeds as in Phase 2), and auto-collect after the recorded delay. No accrual while the tab is hidden or offline in this phase: the render loop pauses on hide with clamped `dt` (`docs/specs/render-loop.md`), so earnings happen only while the tank is open and running — state this explicitly rather than letting it be accidental. Pool pearls like pellets (no per-frame allocations, capped tap spam), respect `prefers-reduced-motion` for pearl motion, and decide/record whether sleeping fish generate pearls (default: generation continues; night is never a penalty). If a rendered raster image is wanted for pearls or HUD art beyond simple inline SVG, author it in Blender (the `assets-src/little-reef-logo.blend` precedent): the `.blend` stays in `assets-src/` as the never-served editable source, exports land in `src/assets/` or `public/` per `src/assets/README.md` within the size budgets in `docs/standards/threejs.md`, and a procedural `DataTexture` fallback (as with the Phase 2 hunger/Zzz sprites) still applies if an asset fails to load. (Implemented in #57 — pure pearl economy rules in `src/systems/economy.ts`, pooled procedural pearls in `src/entities/pearls.ts` with tap priority over feeding wired in `src/main.ts`; tuning recorded in [`docs/specs/economy.md`](./docs/specs/economy.md). No raster/Blender pearl art was needed.)
* [x] **Minimal icon-based HUD in `ui/`** following the concept layout (`01_main_tank.png`): coin + pearl counters top-left, Happy Tank meter top-center (baseline/no-decor state until Phase 4), Day/Night toggle + Mute top-right, and the bottom dock (Feed; Shop and Decorate as disabled placeholders until Phases 5/4, with `aria-disabled` and no dead focusable actions). No Collection/Photo dock buttons, level badge, or Settings — deferred by the Phase 0 concept decision. Kid-proof rules from `docs/standards/dom-ui.md` are binding: real `<button>`s, ≥48px targets, `aria-label` on icon-only buttons, `aria-pressed` on the Feed/Day-Night/Mute toggles, visible focus, inline SVG icons (no external fonts/CDNs), and counters that do not spam assistive tech (no per-change `aria-live`). The overlay container is `pointer-events: none` with `pointer-events: auto` only on controls, so HUD chrome never blocks canvas taps behind it. The Feed toggle switches `GestureArbiter` to `interact` mode (Phase 1) so feeding taps never orbit the camera, and **tapping Feed again exits to `view` mode** so the camera is never locked; the active state is visibly highlighted. Landscape + portrait layouts keep the tank centre unobstructed (the Phase 1 camera already reserves 1.12× HUD headroom). (Implemented in #58 — `TankHud` in `src/ui/hud.ts` with pure derivations in `src/ui/hud-model.ts`, store-event driven counters/toggles, Feed ↔ `GestureArbiter` modes wired in `main.ts`; Day/Night + Mute persist via the store, their scene/audio effects are #59/#60 — see [`docs/specs/hud.md`](./docs/specs/hud.md).)
* [x] **Bedtime/night mode:** the Day/Night toggle dims lighting via the existing `TankLightingRig.setMode('night')` (Phase 1), drives the Phase 2 fish sleeping state (`FishEntity.setSleeping`) on all loaded fish from the same toggle, shows a gentle bedtime message (short English copy, `aria-live="polite"`, dismissed on return to day), and persists `theme`. Apply the saved `theme` (and `muted`) **before the first frame** so a night tank never flashes day first, and remove the temporary `?night` dev trigger in `main.ts` — the toggle replaces it. Sleeping fish still wake to feed and generate pearls (above); night is never a punishment. (Implemented in #59 — `applyTheme` in `main.ts` drives lighting + sleeping from the persisted `theme` before the first frame and on every store theme change; bedtime message in `TankHud` (`aria-live="polite"`, pure rule `bedtimeMessageForTheme`); `?night` removed; see [`docs/specs/hud.md`](./docs/specs/hud.md).)
* [x] **Web Audio sound effects + Mute toggle:** first create the planned `docs/standards/web-audio.md` standard (browser-autoplay-safe `AudioContext` creation/resume on first user gesture only — never on load — master mute, no autoplay, suspend on tab-hide), then implement procedural Web Audio sounds (no audio asset files in this phase; §§2/3.4) for a recorded event map — water plop on feed drop, happy chime on eat/collect, soft pop on pearl collect, quiet UI tap — wired through `main.ts`/`state/` events so entities never import audio or DOM UI (record the chosen layer in `docs/ARCHITECTURE.md`). Muted state comes from the persisted save `muted`, applies immediately via a master gain (no dangling voices), is capped against tap-spam voice stacking, and the context/nodes are disposed on `pagehide` per the Entity lifecycle rules. (Implemented in #60 — `docs/standards/web-audio.md` created; pure event map + tap-spam `SoundGate` and gesture-only `TankAudio` engine in new `src/audio/` layer (only `main.ts` imports it, recorded in `docs/ARCHITECTURE.md`); eat sounds via a `FoodPelletPool.onEat` callback so entities never import audio; see [`docs/specs/audio.md`](./docs/specs/audio.md).)
* [x] **Definition of done:** reload restores coins, pearls, fish, `theme`, and `muted` exactly (no duplicated starter fish, no lost tank); corrupt/future saves fall back calmly without being overwritten; pearls spawn at the recorded rate, collect by tap (never by a camera drag) and auto-collect, and pearl/feed taps never conflict; rapid pearl/feed tap spam cannot exceed pool caps or drop the frame rate; Feed toggles camera lock on **and off**; night mode persists across reload with no day-flash and sleeping fish still wake to feed; no sound plays before a user gesture or while muted/hidden, and mute persists; resize, tab-hide/show, and portrait/landscape produce no errors or economy jumps; reduced-motion behaviour holds for HUD and pearls; WebGL2 fallback still works; smooth 60 FPS target on a mid-range iPad with a full pearl pool; `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass. Automated coverage is pure logic only (economy spawn/accumulate/collect/auto-collect math, Happy Tank baseline multiplier, starter-seed/save-load integration, mute gating) — rendering, audio audibility, and tap feel are verified manually, as in Phases 1–2, with a verification record under `docs/features/`. (Verified in #61 — automated evidence plus owner-confirmed manual checks passed 2026-12-30; verification record: [`docs/features/phase3-verification.md`](docs/features/phase3-verification.md).)
* [x] **Docs:** add a living economy spec (and HUD/audio rules, or a combined UI spec) plus `docs/standards/web-audio.md`, update the `docs/specs/save-data.md` wiring section (Phase 3 now implemented), the fish-behavior spec (starter-tank loading replaces prototype spawning; `?night` trigger removed), the tank-scene/render-loop wiring notes, `docs/ARCHITECTURE.md` (`ui/`/`state/` placeholder → implemented; audio layer), the `docs/README.md` index, and a `CHANGELOG.md` `[Unreleased]` entry; tick these boxes in the same PRs. (Done in #62 — living specs [`docs/specs/economy.md`](./docs/specs/economy.md), [`docs/specs/hud.md`](./docs/specs/hud.md) and [`docs/specs/audio.md`](./docs/specs/audio.md) plus [`docs/standards/web-audio.md`](./docs/standards/web-audio.md), re-verified against the integrated #56–#61 code with metadata/index dates repaired; delivery record: [`docs/features/phase3-docs-sweep.md`](./docs/features/phase3-docs-sweep.md).)

### Phase 4: 3D Aquascaping System (Sessions 7–9)
* [ ] Create initial decoration assets (2 rocks, 1 driftwood, 2 swaying plants).
* [ ] Add a decor **inventory with counts** and a small starter inventory (until the Phase 5 shop exists); placing/removing items updates counts *(concept-derived, `04_decor_mode.png`)*.
* [ ] Implement floor raycasting, green/red ghost preview, and circular overlap check.
* [ ] Add the non-destructive **confirm-before-place** flow: floor footprint highlight, tap-to-rotate (45°) during preview, Place/Cancel actions, and a Done action to exit decorate mode.
* [ ] Add Move, Rotate (90°), and Store/Remove actions for placed items.
* [ ] Connect decoration count to the "Happy Tank" pearl multiplier.

### Phase 5: Content Expansion & Polish (Sessions 10+)
* [ ] Add a simple visual shop to buy new fish (Clownfish, Neon Tetra, Goldfish, Guppy) *(concept-derived layout, `02_shop.png`: category tabs, a featured-item detail panel with large preview, price, and earn rate, plus Owned / Buy states; level-locked states belong to candidate Phase 6 levels, deferred by the Phase 0 concept decision)*.
* [ ] Give each fish species catalog data for the shop/collection: price, pearl/coin earn rate, and a short kid-friendly fun fact. (Unlock levels are candidate Phase 6 — add them only if levels are approved after Milestone 1.)
* [ ] Add fish nickname feature.
* [ ] Add **Tap the Glass** playful reaction.
* [ ] Polish mobile/tablet responsiveness, particle effects, and overall visual warmth.

### Phase 6 (Candidate): Collection, Photo, Levels & More — Sessions 10+, decide after Milestone 1 playtest
*Only schedule the items below that the Phase 0 concept decision approves; the rest stays dropped/backlog. Validate demand with playtesting before building meta-systems.*
* [ ] **Collection album** *(concept-derived, `05_collection_album.png`): species progress (e.g. 5/12), owned/locked silhouette slots, selected-fish detail (nickname, times-fed/happiness stats, fun fact), Rename, and "View in tank" (highlight/focus that fish). Tabs for decorations/achievements only if those systems exist.
* [ ] **Photo snapshot:** a Photo dock button that renders the current frame and saves/downloads a tank picture for families (note the `preserveDrawingBuffer` perf trade-off — render on demand just for capture instead of keeping it on).
* [ ] **Tank levels & XP unlocks:** XP from feeding, decorating, and discovering species gates new fish/decorations; levels never decrease and never punish.
* [ ] **Shop Upgrades tab** *(concept-derived, `02_shop.png`): simple, kid-legible upgrades only (e.g. bigger pearl bubbles, extra decor slot) — evaluate carefully so the economy stays zero-stress.*
* [ ] **Achievements** *(concept-derived tab in `05_collection_album.png`): gentle milestones ("first castle placed") with celebratory feedback, no penalties for missing them.*
* [ ] **Parent Settings:** sound on/off, reduced-motion respect, UI language (if decided), and a guarded reset-tank action (confirm dialog, ideally behind a parent gate so kids cannot wipe a tank by accident).
