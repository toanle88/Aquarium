import * as THREE from 'three';

import {
  RenderLoop,
  WEBGL_FALLBACK_MESSAGE,
  applyResize,
  isWebGL2Available,
} from './core/index.ts';
import { TankScene } from './world/index.ts';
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
  const tank = new TankScene();
  const { scene, camera } = tank;

  const loop = new RenderLoop({
    onFrame: () => {
      renderer.render(scene, camera);
    },
  });
  loop.addEntity(tank);
  loop.attachVisibility(document);

  function handleResize(): void {
    applyResize(
      renderer,
      camera,
      window.innerWidth,
      window.innerHeight || 1,
      window.devicePixelRatio,
    );
  }

  window.addEventListener('resize', handleResize);
  handleResize();

  function handlePageHide(): void {
    window.removeEventListener('resize', handleResize);
    // Disposes the tank scene (GPU resources) and detaches the
    // visibility listener; nothing leaks on unmount.
    loop.dispose();
    renderer.dispose();
  }
  window.addEventListener('pagehide', handlePageHide);

  loop.start();
}

init();
