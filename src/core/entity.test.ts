// Tests for disposeObject3D (issue #7): traversal must release
// geometries, materials (including material arrays), and textures over
// the whole subtree. Real Three.js objects are used only as data
// holders — nothing renders, per ROADMAP's "do not unit-test Three.js
// rendering" rule.
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

import { disposeObject3D } from './entity.ts';

describe('disposeObject3D', () => {
  it('disposes geometry, material, and its texture for mesh nodes', () => {
    const geometry = new THREE.BoxGeometry();
    const texture = new THREE.Texture();
    const material = new THREE.MeshBasicMaterial({ map: texture });
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');
    const textureDispose = vi.spyOn(texture, 'dispose');

    const root = new THREE.Group();
    root.add(new THREE.Mesh(geometry, material));
    disposeObject3D(root);

    expect(geometryDispose).toHaveBeenCalledTimes(1);
    expect(materialDispose).toHaveBeenCalledTimes(1);
    expect(textureDispose).toHaveBeenCalledTimes(1);
  });

  it('traverses nested children and material arrays', () => {
    const geoA = new THREE.BoxGeometry();
    const geoB = new THREE.SphereGeometry();
    const matA1 = new THREE.MeshBasicMaterial();
    const matA2 = new THREE.MeshBasicMaterial();
    const matB = new THREE.MeshBasicMaterial();
    const spies = [geoA, geoB, matA1, matA2, matB].map((resource) => vi.spyOn(resource, 'dispose'));

    const deep = new THREE.Group();
    deep.add(new THREE.Mesh(geoB, matB));
    const root = new THREE.Group();
    root.add(new THREE.Mesh(geoA, [matA1, matA2]));
    root.add(deep);

    disposeObject3D(root);

    for (const spy of spies) {
      expect(spy).toHaveBeenCalledTimes(1);
    }
  });

  it('is harmless on an empty group', () => {
    expect(() => disposeObject3D(new THREE.Group())).not.toThrow();
  });
});
