// Demo entity (issue #7): the smallest possible Entity proving the
// lifecycle contract — `update(dt)` spins its mesh, `dispose()`
// removes it from the scene graph and releases its GPU resources.
// It owns no listeners; the loop-level visibility listener is detached
// by RenderLoop.dispose(). Real fish/decorations arrive in Phases 2/4
// and follow this same contract.

import * as THREE from 'three';

import { disposeObject3D } from '../core/entity.ts';
import type { Entity } from '../core/entity.ts';

export interface DemoEntityOptions {
  /** Multiplier for spin speed; 0 freezes motion (reduced-motion). */
  spinScale?: number;
}

export class DemoEntity implements Entity {
  readonly object = new THREE.Group();
  readonly #mesh: THREE.Mesh;
  readonly #spinScale: number;
  #disposed = false;

  constructor(options: DemoEntityOptions = {}) {
    this.#spinScale = options.spinScale ?? 1;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial({ color: 0x2a9d8f });
    this.#mesh = new THREE.Mesh(geometry, material);
    this.#mesh.position.set(0, 1.5, 0);
    this.object.add(this.#mesh);
  }

  get isDisposed(): boolean {
    return this.#disposed;
  }

  update(dt: number): void {
    if (this.#disposed) {
      return;
    }
    this.#mesh.rotation.y += dt * this.#spinScale;
    this.#mesh.rotation.x += dt * 0.5 * this.#spinScale;
  }

  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    this.object.parent?.remove(this.object);
    disposeObject3D(this.object);
    this.object.clear();
  }
}
