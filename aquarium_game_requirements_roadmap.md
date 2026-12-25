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
* **Tank Container:** Translucent glass box with soft borders, subtle sand bed, and top-down warm lighting.
* **Atmosphere:**
  * Animated underwater light ripples (*caustics*) projected onto the sand.
  * Continuous rising air bubble particles.
  * **Day / Night Lighting Toggle:** Soft, dim "Night Lamp" mode suitable for bedtime viewing.
* **Kid-Proof Camera:**
  * `OrbitControls` constrained to the front/side arc (preventing the camera from flipping under the tank or zooming into infinity).
  * `touch-action: none` on the canvas to stop accidental browser scrolling or pinch-zooming on tablets.

### 3.2. Fish Behavior & Interaction
* **Visual Style:** Stylized / Low-Poly, rounded proportions, big expressive eyes.
* **Swimming Logic:**
  * Smooth autonomous wandering within tank bounding box (with wall-avoidance margin).
  * Procedural tail/body wagging using a sinusoidal (`sin`) wave over time (no complex rigging required initially).
* **Child-Friendly Interactions:**
  * **Tap to Feed:** Clicking/tapping the water surface drops slow-sinking food pellets. Nearby fish swim toward pellets, eat them, and emit heart/star particles.
  * **Tap the Glass:** Gentle tap causes nearby fish to playfully dart away and return curiously.
  * **Hunger State (Non-Punishing):** If unfed for a long time, fish simply swim slower and show a cute food-bubble icon. No fish ever dies or gets sick.
* **Customization:** Ability to assign custom nicknames to individual fish.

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

### 3.4. Idle Economy & Progression
* **Currency:** Pearls / Coins generated periodically by happy fish.
* **Auto-Collect:** Kids can pop pearl bubbles by tapping them, *or* pearls automatically float into the wallet after a few seconds.
* **Aquascape Bonus ("Happy Tank" Score):** Placing more plants, rocks, and driftwood increases the tank's happiness multiplier, speeding up pearl generation.
* **Progression:** Fast early unlocks (new fish species and decorations available within the first 5–10 minutes of play).

### 3.5. UI & UX Requirements
* **Minimal Text, Large Icons:** Primary bottom dock with clear icons: *Feed*, *Shop (Fish)*, *Decorate*, *Day/Night*, *Mute/Unmute*.
* **Visual Feedback:** Clear active-mode indicator (e.g., highlighted button when in Feeding or Decorating mode).
* **Audio Controls:** Always-accessible, large mute button.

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

---

## 5. Development Roadmap
### Phase 0: Project Architecture & Code Standards (Session 0)
- [x] Initialize Git repository on `main`, pushed to GitHub (`toanle88/Aquarium`), with MIT license and open-source standards (`.gitignore`, `.editorconfig`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, GitHub templates).
- [ ] Scaffold Vite + TypeScript + Three.js template.
- [ ] **Toolchain:** Pin Node version (`.nvmrc` + `engines` in `package.json`), use npm only and commit `package-lock.json`; add `.vscode/extensions.json` (ESLint, Prettier, EditorConfig); define standard scripts (`dev`, `build`, `preview`, `lint`, `typecheck`, `test`, `format`).
- [ ] **TypeScript:** Enable `strict: true` plus `noUnusedLocals` / `noUnusedParameters`; enforce `import type` for type-only imports; decide on a path alias (e.g. `@/`) configured in both `tsconfig` and Vite.
- [ ] **Lint/format:** Set up ESLint (flat config + `typescript-eslint`) and Prettier rules; optionally add `lint-staged` + pre-commit hook.
- [ ] **CI:** GitHub Actions workflow on pull requests running `lint` + `typecheck` + `test` + `build`; protect `main` in GitHub settings (require PR, no direct pushes).
- [ ] **Folder structure** under `src/`: `core/` (render loop, events), `entities/`, `systems/`, `world/` (tank, camera, lighting), `data/` (static catalogs), `state/` (store, persistence, migrations), `ui/` (DOM overlay), `types/` (shared types only), `assets/` (imported assets); decide `src/assets/` vs `public/` convention for larger `.glb` / texture / audio files (Vite serves `public/` as-is). Co-locate non-shared types with their module instead of putting everything in `types/`.
- [ ] **Architecture rules:** Document dependency direction in `docs/ARCHITECTURE.md` — `types/` and `data/` depend on nothing, `entities/`/`systems/` depend on `core/`, `state/` emits events that entities/UI subscribe to, and entities never import DOM UI directly.
- [ ] **Constants & types:** Define shared tank constants (`TANK_WIDTH`, `TANK_HEIGHT`, `TANK_DEPTH`, `SAFE_MARGIN`) separate from tunable/catalog values in `data/`; define core interfaces with static definitions kept distinct from runtime entities (`FishDef` / `DecorDef` catalogs vs live `Fish` / decoration instances) and `SaveData`.
- [ ] **Save-data contract** (defined now, implemented in Phase 3): schema `version` field, migration path for older saves, corrupt-save fallback to a fresh tank, and unique-ID strategy (`crypto.randomUUID()`).
- [ ] **Render loop robustness:** Clamped `delta` time (e.g. max 0.05s), `resize` handling, capped `pixelRatio` (`Math.min(devicePixelRatio, 2)`) for iPad performance, pause on `visibilitychange`, WebGL-unavailable fallback message, and a target-browser / WebGL2 support matrix.
- [ ] **Entity lifecycle & performance:** Define the `Entity` contract (`update(dt)` / `dispose()`) where `dispose()` releases geometries, materials, textures, listeners, and the RAF loop; rule: no per-frame allocations in the hot loop (reuse temp objects) and pool frequent particles/pellets.
- [ ] **Asset pipeline:** Use `THREE.LoadingManager` with a failure fallback; set a size budget and naming/compression conventions for `.glb`, textures, and audio.
- [ ] **Testing:** Vitest for pure logic only (save migration/validation, collision detection, economy math, fish steering); do not unit-test Three.js rendering.
- [ ] **Accessibility & privacy (kids' app):** `aria-label` on all icon-only buttons, minimum ~48px touch targets, respect `prefers-reduced-motion`, and no trackers, analytics, or runtime external fonts/CDNs.
- [ ] **Deploy target:** Decide GitHub Pages vs Vercel/Netlify now, since it affects the Vite `base` path configuration.
- [ ] **Docs:** Lightweight `docs/ARCHITECTURE.md` (folder structure, dependency rules, save schema) and `CHANGELOG.md` following Keep a Changelog.

### Phase 1: Foundation & Glass Tank (Sessions 1–2)
* [ ] Build the 3D tank box, sand floor, background gradient, and top-down lighting.
* [ ] Configure constrained `OrbitControls` and disable browser touch scrolling.
* [ ] Add rising bubble particles and basic caustics texture animation.

### Phase 2: Living Fish Prototype (Sessions 3–4)
* [ ] Create 1–2 stylized fish meshes (or load lightweight `.glb` models).
* [ ] Implement autonomous 3D swimming with soft tank-wall avoidance.
* [ ] Add sinusoidal tail/body wag animation.
* [ ] Implement **Tap to Feed** (sinking pellets, fish seek-and-eat behavior, heart particles).
* [ ] *Milestone 1:* First playtest with your kid! (Observe how they interact with feeding and camera.)

### Phase 3: Audio, Pearls & Idle Loop (Sessions 5–6)
* [ ] Add Web Audio API sound effects (water plop, bubbles, happy chime) + Mute toggle.
* [ ] Implement pearl/coin spawning from fish (tap to collect + auto-collect fallback).
* [ ] Build the minimal icon-based HUD (coins display, Feed mode toggle, Day/Night toggle).
* [ ] Implement `localStorage` auto-save and load system.

### Phase 4: 3D Aquascaping System (Sessions 7–9)
* [ ] Create initial decoration assets (2 rocks, 1 driftwood, 2 swaying plants).
* [ ] Implement floor raycasting, green/red ghost preview, and circular overlap check.
* [ ] Add Move, Rotate (90°), and Store/Remove actions for placed items.
* [ ] Connect decoration count to the "Happy Tank" pearl multiplier.

### Phase 5: Content Expansion & Polish (Sessions 10+)
* [ ] Add a simple visual shop to buy new fish (Clownfish, Neon Tetra, Goldfish, Guppy).
* [ ] Add fish nickname feature.
* [ ] Add **Tap the Glass** playful reaction.
* [ ] Polish mobile/tablet responsiveness, particle effects, and overall visual warmth.