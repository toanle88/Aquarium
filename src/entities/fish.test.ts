import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

import { FISH_DEFS } from '@/data/fish-catalog.ts';
import { activateFeedingPellet, createFeedingPelletState } from '@/systems/index.ts';

import { FishEntity, FishMeshFactory, PROTOTYPE_FISH_COUNT, createPrototypeFish } from './fish.ts';
import type { FishReducedMotionQueryLike } from './fish.ts';

class FakeReducedMotionQuery implements FishReducedMotionQueryLike {
  matches = false;
  #listeners = new Set<(event: { matches: boolean }) => void>();

  addEventListener(_type: 'change', listener: (event: { matches: boolean }) => void): void {
    this.#listeners.add(listener);
  }

  removeEventListener(_type: 'change', listener: (event: { matches: boolean }) => void): void {
    this.#listeners.delete(listener);
  }

  setMatches(matches: boolean): void {
    this.matches = matches;
    for (const listener of this.#listeners) {
      listener({ matches });
    }
  }

  get listenerCount(): number {
    return this.#listeners.size;
  }
}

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
    expect(fish[0].object.position.x).toBeLessThan(0);
    expect(fish[1].object.position.x).toBeGreaterThan(0);
    for (const entity of fish) {
      entity.dispose();
    }
  });

  it('moves inside body-aware bounds and smoothly turns toward velocity', () => {
    const fish = new FishEntity(
      FISH_DEFS[0],
      new FishMeshFactory(),
      { x: 0, y: 2, z: 0 },
      () => 0.99,
    );
    const start = fish.object.position.clone();

    fish.update(0.05);

    expect(fish.object.position.distanceTo(start)).toBeGreaterThan(0);
    expect(fish.object.position.x).toBeGreaterThanOrEqual(-2.95);
    expect(fish.object.position.x).toBeLessThanOrEqual(2.95);
    expect(fish.object.position.y).toBeGreaterThanOrEqual(1.32);
    expect(fish.object.position.y).toBeLessThanOrEqual(4.68);
    expect(fish.object.position.z).toBeGreaterThanOrEqual(-1.8);
    expect(fish.object.position.z).toBeLessThanOrEqual(1.8);
    expect(fish.object.quaternion.angleTo(new THREE.Quaternion())).toBeGreaterThan(0);
    expect((fish.object.getObjectByName('fish-tail') as THREE.Mesh).rotation.y).not.toBe(0);
    expect((fish.object.getObjectByName('fish-body') as THREE.Mesh).rotation.y).not.toBe(0);
    fish.dispose();
  });

  it('reads reduced motion live, calms movement and wag, and removes the listener', () => {
    const query = new FakeReducedMotionQuery();
    const fish = new FishEntity(
      FISH_DEFS[0],
      new FishMeshFactory(),
      { x: 0, y: 2, z: 0 },
      () => 0.99,
      { reducedMotionQuery: query },
    );
    const normal = new FishEntity(
      FISH_DEFS[0],
      new FishMeshFactory(),
      { x: 0, y: 2, z: 0 },
      () => 0.99,
    );

    expect(query.listenerCount).toBe(1);
    expect(fish.isReducedMotion).toBe(false);
    normal.update(0.05);
    const normalDistance = normal.object.position.distanceTo(new THREE.Vector3(0, 2, 0));
    const normalWag = Math.abs(
      (normal.object.getObjectByName('fish-tail') as THREE.Mesh).rotation.y,
    );

    query.setMatches(true);
    expect(fish.isReducedMotion).toBe(true);
    fish.update(0.05);
    const calmDistance = fish.object.position.distanceTo(new THREE.Vector3(0, 2, 0));
    const calmWag = Math.abs((fish.object.getObjectByName('fish-tail') as THREE.Mesh).rotation.y);
    expect(calmDistance).toBeLessThan(normalDistance);
    expect(calmWag).toBeLessThan(normalWag);

    fish.dispose();
    normal.dispose();
    expect(query.listenerCount).toBe(0);
  });

  it('does not update after disposal', () => {
    const fish = new FishEntity(FISH_DEFS[0]);
    const position = fish.object.position.clone();
    fish.dispose();

    fish.update(0.05);

    expect(fish.object.position).toEqual(position);
  });

  it('wakes to seek a claimed pellet and resets positive feeding state after eating', () => {
    const fish = new FishEntity(
      FISH_DEFS[0],
      new FishMeshFactory(),
      { x: 0, y: 2, z: 0 },
      () => 0.5,
      { id: 'fish-test' },
    );
    const pellet = createFeedingPelletState(1);
    activateFeedingPellet(pellet, 2, 2, 0);
    pellet.claimedFishId = fish.id;
    fish.setSleeping(true);
    fish.setFeedingPellet(pellet);

    fish.update(0.05);

    expect(fish.isSleeping).toBe(false);
    expect(fish.object.position.x).toBeGreaterThan(0);
    expect(fish.feedingState.x).toBe(fish.object.position.x);

    fish.completeFeeding();

    expect(fish.feedingPellet).toBeNull();
    expect(fish.hasHungerCue).toBe(false);
    expect(fish.fedCount).toBe(1);
    fish.dispose();
  });
});
