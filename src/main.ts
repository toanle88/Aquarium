import * as THREE from 'three';

import {
  RenderLoop,
  WEBGL_FALLBACK_MESSAGE,
  applyResize,
  isWebGL2Available,
} from './core/index.ts';
import { FoodPelletPool, createFishEntitiesFromSave } from './entities/index.ts';
import { TankStore } from './state/index.ts';
import type { SaveStorage } from './state/index.ts';
import {
  FeedTapTargetCalculator,
  GestureArbiter,
  TankCameraRig,
  TankScene,
} from './world/index.ts';
import './style.css';

/** Calm, kid/parent-friendly message instead of a crash (issue #7). */
function showWebGLFallback(canvas: HTMLCanvasElement): void {
  const message = document.createElement('p');
  message.className = 'webgl-fallback';
  message.setAttribute('role', 'alert');
  message.textContent = WEBGL_FALLBACK_MESSAGE;
  canvas.replaceWith(message);
}

function init(): void {
  const canvas = document.querySelector<HTMLCanvasElement>('#aquarium');

  if (!canvas) {
    return;
  }

  if (!isWebGL2Available()) {
    showWebGLFallback(canvas);
    return;
  }

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch {
    showWebGLFallback(canvas);
    return;
  }

  // Scene, camera, and lights are built in world/ (#20); main.ts is only
  // the composition root wiring renderer + loop + resize + visibility.
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const tank = new TankScene({ reducedMotionQuery });
  // Save/store wiring (#56): load the tank through TankStore before the
  // first frame (seeding + persisting the starter tank only when there
  // is no save; corrupt/future saves fall back in memory with writes
  // blocked — see docs/specs/save-data.md). Storage access itself can
  // throw in locked-down contexts; the store absorbs that fail-soft.
  const tankStorage: SaveStorage = {
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => {
      window.localStorage.setItem(key, value);
    },
  };
  const tankStore = new TankStore(tankStorage);
  // Loaded fish REPLACE the Phase 2 code-spawned prototypes (no
  // duplicates). Unknown saved species are skipped for spawning but
  // stay in the store snapshot. Fish entities are registered before
  // the tank so pagehide disposes their shared GPU handles before
  // TankScene traverses its remaining scene resources.
  const { fish: loadedFish } = createFishEntitiesFromSave(
    tankStore.getSave().fish,
    reducedMotionQuery,
  );
  for (const fish of loadedFish) {
    tank.object.add(fish.object);
  }
  // Temporary Phase 2 dev trigger (#42, removed by the Phase 3 Day/Night
  // toggle in #59): `?night` in the URL pairs the existing Night Lamp
  // preset with the fish-side sleeping state on the loaded fish.
  if (new URLSearchParams(window.location.search).has('night')) {
    tank.lighting.setMode('night');
    for (const fish of loadedFish) {
      fish.setSleeping(true);
    }
  }
  const foodPellets = new FoodPelletPool(loadedFish);
  tank.scene.add(foodPellets.object);
  const { scene, camera } = tank;

  // Kid-proof constrained OrbitControls rig (#22): front-side arc,
  // pan off, direction-aware outside-glass minimum distance, aspect
  // framing, and reduced-motion damping. Registered on the loop so
  // damping/`controls.update()` runs before every render.
  const cameraRig = new TankCameraRig(camera, canvas, {
    aspect: window.innerWidth / (window.innerHeight || 1),
    reducedMotionQuery,
  });

  // Gesture arbitration (#23): tap-vs-drag rule + view/interact mode
  // gating of OrbitControls. Default `view` mode leaves the camera
  // untouched; Phase 2 (tap-to-feed) and Phase 3/4 will subscribe taps
  // and switch to `interact` mode so controls cannot swallow them.
  // Event-driven (no per-frame work), so it is not a loop Entity;
  // disposed explicitly on pagehide below.
  const feedTapTarget = new FeedTapTargetCalculator();
  const feedSpawn = new THREE.Vector3();
  const gestureArbiter = new GestureArbiter(canvas, {
    controls: cameraRig.controls,
    onTap: ({ clientX, clientY }) => {
      const rect = canvas.getBoundingClientRect();
      if (feedTapTarget.calculate(clientX, clientY, rect, camera, feedSpawn)) {
        foodPellets.drop(feedSpawn.x, feedSpawn.y, feedSpawn.z);
      }
    },
  });

  const loop = new RenderLoop({
    onFrame: () => {
      renderer.render(scene, camera);
    },
  });
  for (const fish of loadedFish) {
    loop.addEntity(fish);
  }
  loop.addEntity(foodPellets);
  loop.addEntity(tank);
  loop.addEntity(cameraRig);
  // Auto-save on tab-hide (#56): registered BEFORE the loop's pause
  // listener so the flush always runs first. The store's own ~30 s
  // dirty-only periodic save runs from its constructor timer;
  // immediate saves happen inside the store's currency/theme/muted
  // mutators (their callers — pearls/HUD/night/audio — land in
  // #57–#60 and subscribe through the store's public API).
  function handleVisibilityChange(): void {
    if (document.hidden) {
      tankStore.flush();
    }
  }
  document.addEventListener('visibilitychange', handleVisibilityChange);
  loop.attachVisibility(document);

  function handleResize(): void {
    applyResize(
      renderer,
      camera,
      window.innerWidth,
      window.innerHeight || 1,
      window.devicePixelRatio,
    );
    // Re-fit for the new aspect (e.g. rotating a tablet to portrait
    // pushes the camera out to the width-fit distance).
    cameraRig.setViewportAspect(window.innerWidth / (window.innerHeight || 1));
  }

  window.addEventListener('resize', handleResize);
  handleResize();

  function handlePageHide(): void {
    window.removeEventListener('resize', handleResize);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    // Flush pending auto-save BEFORE loop disposal (#56 ordering rule),
    // then dispose the store (stops its periodic timer), the tank scene
    // (GPU resources), and the camera rig (OrbitControls listeners);
    // nothing leaks on unmount.
    tankStore.flush();
    gestureArbiter.dispose();
    loop.dispose();
    tankStore.dispose();
    renderer.dispose();
  }
  window.addEventListener('pagehide', handlePageHide);

  loop.start();
}

init();
