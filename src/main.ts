import * as THREE from 'three';

import {
  RenderLoop,
  WEBGL_FALLBACK_MESSAGE,
  applyResize,
  isWebGL2Available,
} from './core/index.ts';
import { TankAudio } from './audio/index.ts';
import {
  FoodPelletPool,
  PearlPool,
  createDecorEntitiesFromSave,
  createFishEntitiesFromSave,
} from './entities/index.ts';
import { TankStore } from './state/index.ts';
import type { SaveStorage } from './state/index.ts';
import { getDecorDef } from './data/decor-catalog.ts';
import { happyTankMultiplierForPlacedCount, isValidDecorPlacement } from './systems/index.ts';
import type { SaveData, TankTheme } from './types/index.ts';
import { TankHud, nextTheme, sleepingForTheme } from './ui/index.ts';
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
  // Placement validity (#74): the pure systems/ bounds + overlap
  // rules plug into the #72 validator hook, so place/move mutators
  // never trust the UI layer — invalid placements are calm no-ops.
  const tankStore = new TankStore(tankStorage, {
    validateDecorPlacement: ({ candidate, existing }) => isValidDecorPlacement(candidate, existing),
  });
  // Live Happy Tank multiplier (#74): a cached scalar derived from
  // the store snapshot, refreshed on decorations/new-play events
  // below. PearlPool and the HUD meter read this cache — never a
  // per-frame getSave() clone. Only confirmed placed decorations
  // with a catalog entry count (unknown retained records spawn no
  // mesh and grant no bonus, #73); inventory/preview items never do.
  function placedDecorCount(save: SaveData): number {
    return save.decorations.filter((decor) => getDecorDef(decor.type) !== undefined).length;
  }
  let liveHappyTankMultiplier = happyTankMultiplierForPlacedCount(
    placedDecorCount(tankStore.getSave()),
  );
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
  // Saved decorations spawn the same way (#73): placed records become
  // live decor through the shared factory, unknown types are skipped
  // for spawning but stay in the save, and `y` is pinned to the floor
  // by the entity so nothing can float. The starter tank starts with
  // inventory only, so this is empty until the player decorates (#75).
  const { decorations: loadedDecor } = createDecorEntitiesFromSave(
    tankStore.getSave().decorations,
    reducedMotionQuery,
  );
  for (const decor of loadedDecor) {
    tank.object.add(decor.object);
  }
  // Bedtime/night mode (#59): one application point for the saved
  // theme — the Night Lamp lighting preset plus the fish-side sleeping
  // state on every loaded fish. Sleeping fish still wake to feed
  // (FishEntity.setFeedingPellet clears sleeping, #42) and still
  // generate pearls (#57): night is never a punishment.
  function applyTheme(theme: TankTheme): void {
    tank.lighting.setMode(theme);
    const sleeping = sleepingForTheme(theme);
    for (const fish of loadedFish) {
      fish.setSleeping(sleeping);
    }
  }
  // Apply the saved theme NOW — the store already loaded synchronously
  // above and the render loop has not started, so a saved night tank
  // never flashes day first. (The saved `muted` likewise renders in
  // the HUD below before the first frame — and presets the audio
  // master gain below — but no AudioContext may be created on load.)
  applyTheme(tankStore.getSave().theme);
  // Procedural Web Audio SFX (#60): created with NO AudioContext —
  // the engine constructs/resumes it only from the first user
  // gesture (pointerdown/keydown handlers below, never on load).
  // The initial mute comes from the loaded save; later `muted`
  // changes arrive via the store subscription further down. Entities
  // never import audio: eat/collect/feed sounds reach the engine
  // only through these composition-root callbacks.
  const tankAudio = new TankAudio({ muted: tankStore.getSave().muted });
  const foodPellets = new FoodPelletPool(loadedFish, {
    onEat: () => {
      tankAudio.play('eat');
    },
  });
  tank.scene.add(foodPellets.object);
  // Idle pearl economy (#57): pooled pearl bubbles generated by the
  // loaded fish at the live Happy Tank multiplier (#74, cached
  // above). Collecting one — tap or auto-collect — banks +1 pearl
  // through the store's immediate-save mutator. Coins stay untouched
  // this phase (any pearl→coin award is a Phase 5 decision).
  const pearlPool = new PearlPool(loadedFish, {
    reducedMotionQuery,
    getHappyTankMultiplier: () => liveHappyTankMultiplier,
    onCollect: () => {
      tankStore.addPearls(1);
      tankAudio.play('pearl-collect');
    },
  });
  tank.scene.add(pearlPool.object);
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
      // Pearl taps take priority over feeding (#57): collecting a
      // pearl drops no food; a miss feeds exactly as in Phase 2.
      if (pearlPool.tryCollectAtTap(clientX, clientY, rect, camera)) {
        return;
      }
      if (feedTapTarget.calculate(clientX, clientY, rect, camera, feedSpawn)) {
        if (foodPellets.drop(feedSpawn.x, feedSpawn.y, feedSpawn.z) > 0) {
          tankAudio.play('feed-drop');
        }
      }
    },
  });

  // Minimal icon HUD (#58): created after the store load so the first
  // render already shows the saved counters/theme/muted (no flash of
  // wrong values). Counters and toggle pressed states follow TankStore
  // `changed` events (initial snapshot via getSave()); intents return
  // through callbacks — Feed drives the GestureArbiter mode (interact
  // locks the camera off while feeding, view restores it), Day/Night
  // and Mute persist through the store mutators; their scene effect
  // (#59) and audio effect (#60) are wired below. The Happy Tank meter
  // shows the live multiplier from the cached snapshot value (#74),
  // refreshed on every decorations change below.
  const hud = new TankHud(document.body, {
    happyTankMultiplier: liveHappyTankMultiplier,
    callbacks: {
      onFeedModeChange: (mode) => {
        gestureArbiter.setMode(mode);
        tankAudio.play('ui-tap');
      },
      onToggleDayNight: () => {
        tankStore.setTheme(nextTheme(tankStore.getSave().theme));
        tankAudio.play('ui-tap');
      },
      onToggleMute: () => {
        tankStore.setMuted(!tankStore.getSave().muted);
        // Runs after the store applies the new flag (and the audio
        // subscription below has applied it to the master gain), so
        // muting ON ends sound at once and unmuting answers with a tap.
        tankAudio.play('ui-tap');
      },
    },
  });
  hud.updateFromSave(tankStore.getSave());
  const unsubscribeHud = tankStore.subscribe((event) => {
    if (event.type === 'changed') {
      hud.updateFromSave(event.save);
      // Live Happy Tank (#74): confirmed placed decorations changed
      // (place/move/store/new-play) — refresh the cached multiplier
      // both PearlPool and this subscription's meter read. Storing
      // lowers the bonus only; banked pearls are never touched.
      if (event.reason === 'decorations' || event.reason === 'new-play') {
        liveHappyTankMultiplier = happyTankMultiplierForPlacedCount(placedDecorCount(event.save));
        hud.setHappyTankMultiplier(liveHappyTankMultiplier);
      }
    }
  });
  // Night effects follow the store theme (#59): any theme change —
  // the Day/Night toggle above or a future caller — re-applies the
  // Night Lamp preset + sleeping state, so scene, HUD pressed state,
  // and bedtime message can never disagree. (Currency changes carry
  // an unchanged theme; re-applying would also needlessly re-sleep a
  // fish that woke to feed, so only theme/new-play events apply.)
  const unsubscribeTheme = tankStore.subscribe((event) => {
    if (event.type === 'changed' && (event.reason === 'theme' || event.reason === 'new-play')) {
      applyTheme(event.save.theme);
    }
  });
  // Persisted mute → audio (#60): every `muted` change applies to the
  // master gain immediately (initial value came from getSave() above).
  const unsubscribeAudio = tankStore.subscribe((event) => {
    if (event.type === 'changed' && event.reason === 'muted') {
      tankAudio.setMuted(event.save.muted);
    }
  });
  // Gesture-only AudioContext unlock (#60): pointerdown/keydown are
  // the browser-recognized user gestures; the first one creates and
  // resumes the context, later ones resume it after a tab-hide
  // suspend. Nothing here runs on load, so the tank always starts
  // silent until the player interacts (autoplay policy).
  function handleAudioUnlock(): void {
    void tankAudio.unlock();
  }
  window.addEventListener('pointerdown', handleAudioUnlock, { passive: true });
  window.addEventListener('keydown', handleAudioUnlock);

  const loop = new RenderLoop({
    onFrame: () => {
      renderer.render(scene, camera);
    },
  });
  for (const fish of loadedFish) {
    loop.addEntity(fish);
  }
  for (const decor of loadedDecor) {
    loop.addEntity(decor);
  }
  loop.addEntity(foodPellets);
  loop.addEntity(pearlPool);
  loop.addEntity(tank);
  loop.addEntity(cameraRig);
  // Auto-save on tab-hide (#56): registered BEFORE the loop's pause
  // listener so the flush always runs first. The store's own ~30 s
  // dirty-only periodic save runs from its constructor timer;
  // immediate saves happen inside the store's currency/theme/muted
  // mutators (pearls call `addPearls` here, #57; the HUD's Day/Night +
  // Mute toggles call `setTheme`/`setMuted` through its callbacks, #58;
  // theme changes additionally drive applyTheme above (#59), and
  // `muted` changes additionally drive the audio master gain (#60)).
  function handleVisibilityChange(): void {
    if (document.hidden) {
      tankStore.flush();
      // Suspend audio on tab-hide (#60); only the next user gesture
      // resumes it — visibility returning alone never does.
      void tankAudio.suspend();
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
    window.removeEventListener('pointerdown', handleAudioUnlock);
    window.removeEventListener('keydown', handleAudioUnlock);
    window.removeEventListener('resize', handleResize);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    // Flush pending auto-save BEFORE loop disposal (#56 ordering rule),
    // then dispose the store (stops its periodic timer), the tank scene
    // (GPU resources), and the camera rig (OrbitControls listeners);
    // nothing leaks on unmount.
    tankStore.flush();
    unsubscribeHud();
    unsubscribeTheme();
    unsubscribeAudio();
    hud.dispose();
    // Close the AudioContext and stop its nodes (#60 lifecycle rule).
    tankAudio.dispose();
    gestureArbiter.dispose();
    loop.dispose();
    tankStore.dispose();
    renderer.dispose();
  }
  window.addEventListener('pagehide', handlePageHide);

  loop.start();
}

init();
