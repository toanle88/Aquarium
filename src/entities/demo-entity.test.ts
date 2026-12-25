// Tests for DemoEntity (#7 acceptance: updates and disposes without
// leaking). Three.js objects are data holders only — no rendering.
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

import { DemoEntity } from './demo-entity.ts';

describe('DemoEntity', () => {
  it('update(dt) spins the mesh', () => {
    const entity = new DemoEntity();
    const mesh = entity.object.children[0] as THREE.Mesh;
    entity.update(0.5);
    expect(mesh.rotation.y).toBeCloseTo(0.5);
    expect(mesh.rotation.x).toBeCloseTo(0.25);
    entity.dispose();
  });

  it('dispose() removes from parent, releases GPU resources, idempotent', () => {
    const entity = new DemoEntity();
    const mesh = entity.object.children[0] as THREE.Mesh;
    const geometryDispose = vi.spyOn(mesh.geometry, 'dispose');
    const materialDispose = vi.spyOn(mesh.material as THREE.Material, 'dispose');

    const scene = new THREE.Scene();
    scene.add(entity.object);

    entity.dispose();
    entity.dispose(); // second call: no-op

    expect(entity.isDisposed).toBe(true);
    expect(entity.object.parent).toBeNull();
    expect(scene.children).toHaveLength(0);
    expect(entity.object.children).toHaveLength(0);
    expect(geometryDispose).toHaveBeenCalledTimes(1);
    expect(materialDispose).toHaveBeenCalledTimes(1);
  });

  it('update() after dispose() is a no-op', () => {
    const entity = new DemoEntity();
    const mesh = entity.object.children[0] as THREE.Mesh;
    entity.dispose();
    // Mesh reference survives for assertion; rotation must not move.
    entity.update(1);
    expect(mesh.rotation.y).toBe(0);
  });

  it('spinScale 0 freezes motion (reduced-motion path)', () => {
    const entity = new DemoEntity({ spinScale: 0 });
    const mesh = entity.object.children[0] as THREE.Mesh;
    entity.update(1);
    expect(mesh.rotation.y).toBe(0);
    entity.dispose();
  });
});
