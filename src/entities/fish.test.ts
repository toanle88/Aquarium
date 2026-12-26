import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

import { FISH_DEFS } from '@/data/fish-catalog.ts';

import { FishEntity, FishMeshFactory, PROTOTYPE_FISH_COUNT, createPrototypeFish } from './fish.ts';

describe('prototype fish catalog and entities', () => {
  it('has two stable real definitions with distinct procedural styles', () => {
    expect(FISH_DEFS).toHaveLength(PROTOTYPE_FISH_COUNT);
    expect(FISH_DEFS.map((definition) => definition.id)).toEqual(['clownfish', 'neon-tetra']);
    expect(new Set(FISH_DEFS.map((definition) => definition.meshStyle)).size).toBe(2);
    expect(FISH_DEFS.every((definition) => definition.priceCoins > 0)).toBe(true);
    expect(FISH_DEFS.every((definition) => definition.earnRatePerMinute > 0)).toBe(true);
  });

  it('builds rounded fish with large expressive eyes from catalog data', () => {
    const fish = new FishEntity(FISH_DEFS[0]);
    expect(fish).toBeInstanceOf(FishEntity);
    expect(fish.definition).toBe(FISH_DEFS[0]);
    expect(fish.definition.swim.maxSpeed).toBeGreaterThan(0);
    expect(fish.definition.swim.maxTurnRate).toBeGreaterThan(0);
    expect(fish.object.children.map((child) => child.name)).toEqual([
      'fish-body',
      'fish-tail',
      'fish-eye-0',
      'fish-pupil-0',
      'fish-eye-1',
      'fish-pupil-1',
    ]);
    expect((fish.object.getObjectByName('fish-eye-0') as THREE.Mesh).geometry).toBeInstanceOf(
      THREE.SphereGeometry,
    );
    fish.dispose();
  });

  it('shares resources and releases them after the final entity is disposed', () => {
    const factory = new FishMeshFactory();
    const first = new FishEntity(FISH_DEFS[0], factory);
    const second = new FishEntity(FISH_DEFS[0], factory);
    const geometry = (first.object.getObjectByName('fish-body') as THREE.Mesh).geometry;
    const material = (first.object.getObjectByName('fish-body') as THREE.Mesh)
      .material as THREE.Material;
    const geometryDispose = vi.spyOn(geometry, 'dispose');
    const materialDispose = vi.spyOn(material, 'dispose');

    first.dispose();
    expect(geometryDispose).not.toHaveBeenCalled();
    expect(materialDispose).not.toHaveBeenCalled();

    second.dispose();
    expect(geometryDispose).toHaveBeenCalledTimes(1);
    expect(materialDispose).toHaveBeenCalledTimes(1);
    second.dispose();
    expect(geometryDispose).toHaveBeenCalledTimes(1);
    expect(materialDispose).toHaveBeenCalledTimes(1);
  });

  it('creates exactly two code-spawned prototype entities', () => {
    const fish = createPrototypeFish();
    expect(fish).toHaveLength(PROTOTYPE_FISH_COUNT);
    expect(fish.map((entity) => entity.definition.id)).toEqual(['clownfish', 'neon-tetra']);
    for (const entity of fish) {
      entity.dispose();
    }
  });
});
