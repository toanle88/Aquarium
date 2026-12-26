// Tank atmosphere (issue #24, Phase 1): a fixed pool of rising bubbles and
// a sand-only procedural caustics overlay. The entity is event-driven by the
// render loop and owns every mesh, material, texture, and media-query listener
// it creates.

import * as THREE from 'three';

import {
  SAFE_HALF_DEPTH,
  SAFE_HALF_WIDTH,
  SAFE_FLOOR_Y,
  SAFE_SURFACE_Y,
  TANK_DEPTH,
  TANK_FLOOR_Y,
  TANK_WIDTH,
} from '../core/constants.ts';
import { disposeObject3D } from '../core/entity.ts';
import type { Entity } from '../core/entity.ts';

/** Fixed pool size: enough atmosphere without per-spawn mesh churn. */
export const BUBBLE_POOL_SIZE = 24;
export const BUBBLE_MIN_SPEED = 0.16;
export const BUBBLE_MAX_SPEED = 0.34;
export const BUBBLE_RADIUS = 0.07;
export const CAUSTICS_TEXTURE_SIZE = 128;

/** Structural `matchMedia('(prefers-reduced-motion: reduce)')` surface. */
export interface AtmosphereReducedMotionQueryLike {
  readonly matches: boolean;
  addEventListener(type: 'change', listener: (event: { matches: boolean }) => void): void;
  removeEventListener(type: 'change', listener: (event: { matches: boolean }) => void): void;
}

export interface BubbleState {
  x: number;
  y: number;
  z: number;
  speed: number;
}

/** Advance one pooled bubble and wrap it back into the safe water volume. */
export function advanceBubble(
  bubble: BubbleState,
  deltaSeconds: number,
  floorY: number = SAFE_FLOOR_Y,
  surfaceY: number = SAFE_SURFACE_Y,
): void {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
    return;
  }
  const span = surfaceY - floorY;
  if (!Number.isFinite(span) || span <= 0 || !Number.isFinite(bubble.speed)) {
    return;
  }
  bubble.y += bubble.speed * deltaSeconds;
  if (bubble.y >= surfaceY) {
    bubble.y = floorY + ((bubble.y - surfaceY) % span);
  }
}

/** Deterministic initial positions for the fixed bubble pool. */
export function createBubbleStates(
  count: number = BUBBLE_POOL_SIZE,
  seed: number = 0x41_71_24,
): BubbleState[] {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const bubbles: BubbleState[] = [];
  let state = seed >>> 0;
  const next = (): number => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
  for (let index = 0; index < safeCount; index += 1) {
    bubbles.push({
      x: (next() * 2 - 1) * SAFE_HALF_WIDTH,
      y: SAFE_FLOOR_Y + next() * (SAFE_SURFACE_Y - SAFE_FLOOR_Y),
      z: (next() * 2 - 1) * SAFE_HALF_DEPTH,
      speed: BUBBLE_MIN_SPEED + next() * (BUBBLE_MAX_SPEED - BUBBLE_MIN_SPEED),
    });
  }
  return bubbles;
}

/** Procedural, low-resolution caustics pattern; no DOM canvas or asset load. */
export function createCausticsTexture(): THREE.DataTexture {
  const size = CAUSTICS_TEXTURE_SIZE;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const v = y / size;
      const wave =
        Math.sin((u * 7.5 + v * 2.2) * Math.PI * 2) +
        Math.sin((v * 8.5 - u * 1.7) * Math.PI * 2) +
        Math.sin((u + v) * Math.PI * 11);
      const intensity = Math.max(0, Math.min(255, Math.round(92 + wave * 28)));
      const offset = (y * size + x) * 4;
      data[offset] = 255;
      data[offset + 1] = 246;
      data[offset + 2] = 184;
      data[offset + 3] = intensity;
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export interface TankAtmosphereOptions {
  reducedMotionQuery?: AtmosphereReducedMotionQueryLike;
  initialReducedMotion?: boolean;
}

/** Pooled bubbles and a sand-only caustics plane. */
export class TankAtmosphere implements Entity {
  readonly group = new THREE.Group();
  readonly #bubbles: BubbleState[];
  readonly #bubbleMeshes: THREE.Mesh[] = [];
  readonly #causticsTexture: THREE.DataTexture;
  readonly #causticsMaterial: THREE.MeshBasicMaterial;
  readonly #reducedMotionQuery: AtmosphereReducedMotionQueryLike | undefined;
  #reducedMotion: boolean;
  #disposed = false;

  readonly #handleReducedMotionChange = (event: { matches: boolean }): void => {
    this.#reducedMotion = event.matches;
    this.#applyMotionVisibility();
  };

  constructor(options: TankAtmosphereOptions = {}) {
    this.group.name = 'tank-atmosphere';
    this.#bubbles = createBubbleStates();
    this.#reducedMotion =
      options.reducedMotionQuery?.matches ?? options.initialReducedMotion ?? false;
    this.#reducedMotionQuery = options.reducedMotionQuery;

    const bubbleGeometry = new THREE.SphereGeometry(BUBBLE_RADIUS, 8, 6);
    const bubbleMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    for (const bubble of this.#bubbles) {
      const mesh = new THREE.Mesh(bubbleGeometry, bubbleMaterial);
      mesh.name = 'air-bubble';
      mesh.position.set(bubble.x, bubble.y, bubble.z);
      mesh.renderOrder = 1;
      this.#bubbleMeshes.push(mesh);
      this.group.add(mesh);
    }

    this.#causticsTexture = createCausticsTexture();
    this.#causticsMaterial = new THREE.MeshBasicMaterial({
      map: this.#causticsTexture,
      color: 0xfff2b8,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const caustics = new THREE.Mesh(
      new THREE.PlaneGeometry(TANK_WIDTH, TANK_DEPTH),
      this.#causticsMaterial,
    );
    caustics.name = 'sand-caustics';
    caustics.rotation.x = -Math.PI / 2;
    caustics.position.y = TANK_FLOOR_Y + 0.006;
    caustics.renderOrder = 1;
    this.group.add(caustics);

    this.#reducedMotionQuery?.addEventListener('change', this.#handleReducedMotionChange);
    this.#applyMotionVisibility();
  }

  get isDisposed(): boolean {
    return this.#disposed;
  }

  get isReducedMotion(): boolean {
    return this.#reducedMotion;
  }

  get bubbleCount(): number {
    return this.#bubbleMeshes.length;
  }

  get bubblesVisible(): boolean {
    return this.#bubbleMeshes[0]?.visible ?? false;
  }

  get causticsOffsetX(): number {
    return this.#causticsTexture.offset.x;
  }

  update(deltaSeconds: number): void {
    if (this.#disposed || this.#reducedMotion) {
      return;
    }
    for (let index = 0; index < this.#bubbles.length; index += 1) {
      const bubble = this.#bubbles[index];
      advanceBubble(bubble, deltaSeconds);
      this.#bubbleMeshes[index].position.y = bubble.y;
    }
    if (Number.isFinite(deltaSeconds) && deltaSeconds > 0) {
      this.#causticsTexture.offset.x = (this.#causticsTexture.offset.x + deltaSeconds * 0.035) % 1;
      this.#causticsTexture.offset.y =
        (this.#causticsTexture.offset.y - deltaSeconds * 0.02 + 1) % 1;
    }
  }

  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    this.#reducedMotionQuery?.removeEventListener('change', this.#handleReducedMotionChange);
    disposeObject3D(this.group);
    this.group.parent?.remove(this.group);
    this.group.clear();
  }

  readonly #applyMotionVisibility = (): void => {
    const visible = !this.#reducedMotion;
    for (const mesh of this.#bubbleMeshes) {
      mesh.visible = visible;
    }
  };
}
