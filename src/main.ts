import * as THREE from 'three';
import './style.css';

const MAX_PIXEL_RATIO = 2;
const CLEAR_COLOR = 0xd8f0f6;

function init(): void {
  const canvas = document.querySelector<HTMLCanvasElement>('#aquarium');

  if (!canvas) {
    return;
  }

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch {
    const message = document.createElement('p');
    message.className = 'webgl-fallback';
    message.textContent =
      'WebGL is unavailable in this browser. Please try a newer browser or device.';
    canvas.replaceWith(message);
    return;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(CLEAR_COLOR);

  const camera = new THREE.PerspectiveCamera(
    50,
    window.innerWidth / (window.innerHeight || 1),
    0.1,
    100,
  );
  camera.position.set(0, 1.5, 5);

  function handleResize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight || 1;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  }

  window.addEventListener('resize', handleResize);
  handleResize();
}

init();
