import * as THREE from 'three';

import { SAFE_HALF_DEPTH, SAFE_HALF_WIDTH, TANK_HEIGHT } from '@/core/constants.ts';

/** Output of the safe interior tap calculation. */
export interface FeedTapTarget {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Minimal viewport rectangle surface used by the pointer path. */
export interface FeedViewportRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

function safeCoordinate(value: number, min: number, max: number): number {
  return Number.isFinite(value) ? Math.min(Math.max(value, min), max) : 0;
}

/** Clamp an interior plane hit to the fish-safe horizontal feeding bounds. */
export function clampFeedTapTarget(out: THREE.Vector3): FeedTapTarget {
  out.x = safeCoordinate(out.x, -SAFE_HALF_WIDTH, SAFE_HALF_WIDTH);
  out.y = TANK_HEIGHT;
  out.z = safeCoordinate(out.z, -SAFE_HALF_DEPTH, SAFE_HALF_DEPTH);
  return out;
}

/**
 * Converts a canvas tap into a spawn point without reading depth from the
 * front glass. The ray is intersected with the tank's centre plane `z = 0`,
 * then its x/z coordinates are clamped and y is set to the water surface.
 */
export class FeedTapTargetCalculator {
  readonly #raycaster = new THREE.Raycaster();
  readonly #ndc = new THREE.Vector2();
  readonly #centrePlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  readonly #intersection = new THREE.Vector3();

  /** Write the target into `out`; returns false for invalid/no intersections. */
  calculate(
    clientX: number,
    clientY: number,
    rect: FeedViewportRect,
    camera: THREE.Camera,
    out: THREE.Vector3,
  ): boolean {
    if (
      !Number.isFinite(clientX) ||
      !Number.isFinite(clientY) ||
      !Number.isFinite(rect.left) ||
      !Number.isFinite(rect.top) ||
      !Number.isFinite(rect.width) ||
      !Number.isFinite(rect.height) ||
      rect.width <= 0 ||
      rect.height <= 0
    ) {
      return false;
    }
    this.#ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((clientY - rect.top) / rect.height) * 2,
    );
    this.#raycaster.setFromCamera(this.#ndc, camera);
    if (!this.#raycaster.ray.intersectPlane(this.#centrePlane, this.#intersection)) {
      return false;
    }
    out.copy(this.#intersection);
    clampFeedTapTarget(out);
    return true;
  }
}
