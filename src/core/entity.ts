// Entity lifecycle contract (issue #7). Every live runtime object in
// entities/ (fish, decorations, food, demo) implements this interface so
// the render loop in render-loop.ts can drive it uniformly and teardown
// never leaks listeners or GPU resources.
//
// Contract:
// - `update(dt)` advances the entity by `dt` seconds (already clamped
//   by the loop; entities may assume 0 <= dt <= MAX_DELTA_SECONDS).
// - `dispose()` releases everything the entity owns: geometries,
//   materials, textures, event listeners, timers — and removes its
//   meshes from the scene graph. `dispose()` must be idempotent:
//   calling it twice is a no-op the second time, and `update()` after
//   `dispose()` must be a no-op (the loop also guards this).
// - Entities never touch DOM UI directly (see docs/ARCHITECTURE.md);
//   listeners an entity owns should be on Three.js objects or injected
//   targets it can remove in `dispose()`.

import * as THREE from 'three';

/** A live runtime object driven by the render loop. */
export interface Entity {
  update(dt: number): void;
  dispose(): void;
}

/**
 * Dispose every GPU resource under `root`: geometries, materials, and
 * any textures referenced by those materials, for the whole subtree.
 * Safe to call on plain groups (no meshes) and idempotent in effect —
 * Three.js `dispose()` on an already-disposed resource is harmless,
 * but callers should still guard with their own `disposed` flag so
 * `dispose()` of an entity stays a true no-op the second time.
 *
 * Runs at teardown only, never per-frame, so traversal allocations
 * here do not affect the hot loop.
 */
export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((node) => {
    const withGeometry = node as { geometry?: THREE.BufferGeometry };
    withGeometry.geometry?.dispose();

    const withMaterial = node as {
      material?: THREE.Material | THREE.Material[];
    };
    const material = withMaterial.material;
    if (!material) {
      return;
    }
    const materials = Array.isArray(material) ? material : [material];
    for (const mat of materials) {
      // Release textures in known slots (map, bumpMap, ...) without
      // reflecting over arbitrary material properties.
      for (const value of Object.values(mat)) {
        if (value instanceof THREE.Texture) {
          value.dispose();
        }
      }
      mat.dispose();
    }
  });
}
