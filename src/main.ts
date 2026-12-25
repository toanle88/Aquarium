import * as THREE from 'three';

import {
  RenderLoop,
  WEBGL_FALLBACK_MESSAGE,
  applyResize,
  isWebGL2Available,
} from './core/index.ts';
import { DemoEntity } from './entities/index.ts';
import './style.css';

const CLEAR_COLOR = 0xd8f0f6;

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

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(CLEAR_COLOR);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 1.5, 5);
  camera.lookAt(0, 1.5, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 1.2));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
  keyLight.position.set(2, 4, 3);
  scene.add(keyLight);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const demoEntity = new DemoEntity({ spinScale: reducedMotion ? 0 : 1 });
  scene.add(demoEntity.object);

  const loop = new RenderLoop({
    onFrame: () => {
      renderer.render(scene, camera);
    },
  });
  loop.addEntity(demoEntity);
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
    // Disposes the demo entity (GPU resources) and detaches the
    // visibility listener; nothing leaks on unmount.
    loop.dispose();
    renderer.dispose();
  }
  window.addEventListener('pagehide', handlePageHide);

  loop.start();
}

init();
