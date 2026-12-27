import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

import { FISH_DEFS } from '@/data/fish-catalog.ts';
import {
  HUNGER_INTERVAL_SECONDS,
  activateFeedingPellet,
  createFeedingPelletState,
} from '@/systems/index.ts';

import {
  FishEntity,
  FishMeshFactory,
  PROTOTYPE_FISH_COUNT,
  createFoodBubbleTexture,
  createPrototypeFish,
  createSleepZzzTexture,
} from './fish.ts';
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

/** Drive a fish through `count` render-loop-sized frames (dt = 0.05). */
function driveFrames(fish: FishEntity, count: number): void {
  for (let index = 0; index < count; index += 1) {
    fish.update(0.05);
  }
}

/** Distance travelled over one more frame, from a warmed-up velocity. */
function measureStepDistance(fish: FishEntity): number {
  const start = fish.object.position.clone();
  fish.update(0.05);
  return fish.object.position.distanceTo(start);
}

function makeFish(options: { reducedMotionQuery?: FakeReducedMotionQuery } = {}): FishEntity {
  return new FishEntity(FISH_DEFS[0], new FishMeshFactory(), { x: 0, y: 2, z: 0 }, () => 0.5, {
    reducedMotionQuery: options.reducedMotionQuery,
  });
}

function hungerIndicator(fish: FishEntity): THREE.Sprite {
  return fish.object.getObjectByName('fish-hunger-indicator') as THREE.Sprite;
}

function sleepIndicator(fish: FishEntity): THREE.Sprite {
  return fish.object.getObjectByName('fish-sleep-indicator') as THREE.Sprite;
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
      'fish-hunger-indicator',
      'fish-sleep-indicator',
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

  it('shows the pooled food-bubble sprite and slows wandering after the hunger interval', () => {
    const fish = makeFish();
    const indicator = hungerIndicator(fish);
    expect(indicator.visible).toBe(false);
    expect(fish.hasHungerCue).toBe(false);

    driveFrames(fish, Math.round(HUNGER_INTERVAL_SECONDS / 0.05));

    expect(fish.hungerSecondsSinceFed).toBeGreaterThanOrEqual(HUNGER_INTERVAL_SECONDS - 0.001);
    expect(fish.hasHungerCue).toBe(true);
    expect(indicator.visible).toBe(true);
    // Same preallocated sprite instance is reused (pooled with the fish).
    expect(hungerIndicator(fish)).toBe(indicator);

    const hungryStep = measureStepDistance(fish);
    const normal = makeFish();
    driveFrames(normal, 20);
    const normalStep = measureStepDistance(normal);
    expect(hungryStep).toBeGreaterThan(0);
    expect(hungryStep).toBeLessThan(normalStep * 0.75);

    fish.dispose();
    normal.dispose();
  });

  it('does not slow a hungry fish seeking food, and eating resets the cue and sprite', () => {
    const fish = makeFish();
    driveFrames(fish, Math.round(HUNGER_INTERVAL_SECONDS / 0.05));
    expect(fish.hasHungerCue).toBe(true);
    const wanderStep = measureStepDistance(fish);

    const pellet = createFeedingPelletState(1);
    const towardCentreX =
      fish.feedingState.x >= 0 ? fish.feedingState.x - 2 : fish.feedingState.x + 2;
    activateFeedingPellet(pellet, towardCentreX, fish.feedingState.y, fish.feedingState.z);
    pellet.claimedFishId = fish.id;
    fish.setFeedingPellet(pellet);
    const seekingStep = measureStepDistance(fish);
    expect(seekingStep).toBeGreaterThan(wanderStep * 1.35);

    fish.completeFeeding();
    expect(fish.hasHungerCue).toBe(false);
    expect(fish.hungerSecondsSinceFed).toBe(0);
    expect(hungerIndicator(fish).visible).toBe(false);
    expect(fish.fedCount).toBe(1);
    fish.dispose();
  });

  it('keeps the hunger indicator still under reduced motion and bobbing otherwise', () => {
    const worldHeight = (fish: FishEntity): number => {
      fish.object.updateMatrixWorld(true);
      const worldPosition = new THREE.Vector3();
      hungerIndicator(fish).getWorldPosition(worldPosition);
      return worldPosition.y - fish.object.position.y;
    };

    const query = new FakeReducedMotionQuery();
    query.setMatches(true);
    const reduced = makeFish({ reducedMotionQuery: query });
    driveFrames(reduced, Math.round(HUNGER_INTERVAL_SECONDS / 0.05));
    expect(reduced.hasHungerCue).toBe(true);
    const reducedHeights: number[] = [];
    for (let index = 0; index < 10; index += 1) {
      reduced.update(0.05);
      reducedHeights.push(worldHeight(reduced));
    }
    expect(Math.max(...reducedHeights) - Math.min(...reducedHeights)).toBeLessThan(0.001);

    const normal = makeFish();
    driveFrames(normal, Math.round(HUNGER_INTERVAL_SECONDS / 0.05));
    const normalHeights: number[] = [];
    for (let index = 0; index < 40; index += 1) {
      normal.update(0.05);
      normalHeights.push(worldHeight(normal));
    }
    expect(Math.max(...normalHeights) - Math.min(...normalHeights)).toBeGreaterThan(0.02);

    reduced.dispose();
    normal.dispose();
  });

  it('disposes the hunger indicator material and texture exactly once', () => {
    const fish = makeFish();
    const indicator = hungerIndicator(fish);
    const materialDispose = vi.spyOn(indicator.material as THREE.SpriteMaterial, 'dispose');
    const textureDispose = vi.spyOn(
      (indicator.material as THREE.SpriteMaterial).map as THREE.DataTexture,
      'dispose',
    );

    fish.dispose();
    fish.dispose();

    expect(materialDispose).toHaveBeenCalledTimes(1);
    expect(textureDispose).toHaveBeenCalledTimes(1);
    expect(fish.object.getObjectByName('fish-hunger-indicator')).toBeUndefined();
  });

  it('shows the pooled Zzz sprite, drifts slower with calmer wag while sleeping, and waking restores activity', () => {
    const maxTailWag = (fish: FishEntity): number => {
      let maximum = 0;
      for (let index = 0; index < 40; index += 1) {
        fish.update(0.05);
        maximum = Math.max(
          maximum,
          Math.abs((fish.object.getObjectByName('fish-tail') as THREE.Mesh).rotation.y),
        );
      }
      return maximum;
    };

    const normal = makeFish();
    driveFrames(normal, 20);
    const normalWag = maxTailWag(normal);
    const normalStep = measureStepDistance(normal);

    const sleeping = makeFish();
    const indicator = sleepIndicator(sleeping);
    expect(sleeping.isSleeping).toBe(false);
    expect(indicator.visible).toBe(false);

    sleeping.setSleeping(true);
    expect(sleeping.isSleeping).toBe(true);
    expect(indicator.visible).toBe(true);
    driveFrames(sleeping, 20);
    // Same preallocated sprite instance is reused (pooled with the fish).
    expect(sleepIndicator(sleeping)).toBe(indicator);
    expect(indicator.visible).toBe(true);

    const sleepingWag = maxTailWag(sleeping);
    const sleepingStep = measureStepDistance(sleeping);
    expect(sleepingStep).toBeGreaterThan(0);
    expect(sleepingStep).toBeLessThan(normalStep * 0.75);
    expect(sleepingWag).toBeLessThan(normalWag * 0.75);

    sleeping.setSleeping(false);
    expect(sleeping.isSleeping).toBe(false);
    expect(indicator.visible).toBe(false);
    driveFrames(sleeping, 20);
    const wokeStep = measureStepDistance(sleeping);
    expect(wokeStep).toBeGreaterThan(sleepingStep * 1.35);

    normal.dispose();
    sleeping.dispose();
  });

  it('wakes a sleeping fish to feed, hides Zzz, and never slows seeking food', () => {
    const fish = makeFish();
    driveFrames(fish, 20);
    fish.setSleeping(true);
    expect(sleepIndicator(fish).visible).toBe(true);
    const sleepingStep = measureStepDistance(fish);

    const pellet = createFeedingPelletState(1);
    const towardCentreX =
      fish.feedingState.x >= 0 ? fish.feedingState.x - 2 : fish.feedingState.x + 2;
    activateFeedingPellet(pellet, towardCentreX, fish.feedingState.y, fish.feedingState.z);
    pellet.claimedFishId = fish.id;
    fish.setFeedingPellet(pellet);

    expect(fish.isSleeping).toBe(false);
    expect(sleepIndicator(fish).visible).toBe(false);
    const seekingStep = measureStepDistance(fish);
    expect(seekingStep).toBeGreaterThan(sleepingStep * 1.35);

    fish.completeFeeding();
    expect(fish.isSleeping).toBe(false);
    expect(sleepIndicator(fish).visible).toBe(false);
    expect(fish.fedCount).toBe(1);
    fish.dispose();
  });

  it('keeps the Zzz indicator still under reduced motion and bobbing otherwise', () => {
    const worldHeight = (fish: FishEntity): number => {
      fish.object.updateMatrixWorld(true);
      const worldPosition = new THREE.Vector3();
      sleepIndicator(fish).getWorldPosition(worldPosition);
      return worldPosition.y - fish.object.position.y;
    };

    const query = new FakeReducedMotionQuery();
    query.setMatches(true);
    const reduced = makeFish({ reducedMotionQuery: query });
    reduced.setSleeping(true);
    const reducedHeights: number[] = [];
    for (let index = 0; index < 10; index += 1) {
      reduced.update(0.05);
      reducedHeights.push(worldHeight(reduced));
    }
    expect(reduced.isSleeping).toBe(true);
    expect(sleepIndicator(reduced).visible).toBe(true);
    expect(Math.max(...reducedHeights) - Math.min(...reducedHeights)).toBeLessThan(0.001);

    const normal = makeFish();
    normal.setSleeping(true);
    const normalHeights: number[] = [];
    for (let index = 0; index < 40; index += 1) {
      normal.update(0.05);
      normalHeights.push(worldHeight(normal));
    }
    expect(Math.max(...normalHeights) - Math.min(...normalHeights)).toBeGreaterThan(0.02);

    reduced.dispose();
    normal.dispose();
  });

  it('disposes the Zzz indicator material and texture exactly once', () => {
    const fish = makeFish();
    const indicator = sleepIndicator(fish);
    const materialDispose = vi.spyOn(indicator.material as THREE.SpriteMaterial, 'dispose');
    const textureDispose = vi.spyOn(
      (indicator.material as THREE.SpriteMaterial).map as THREE.DataTexture,
      'dispose',
    );

    fish.dispose();
    fish.dispose();

    expect(materialDispose).toHaveBeenCalledTimes(1);
    expect(textureDispose).toHaveBeenCalledTimes(1);
    expect(fish.object.getObjectByName('fish-sleep-indicator')).toBeUndefined();
  });

  it('builds a 64x64 Zzz texture with opaque glyph pixels on transparency', () => {
    const texture = createSleepZzzTexture();
    const data = texture.image.data as Uint8Array;
    expect(texture.image.width).toBe(64);
    expect(texture.image.height).toBe(64);
    expect(data[3]).toBe(0);
    let opaquePixels = 0;
    let hasGlyphPixel = false;
    for (let index = 0; index < data.length; index += 4) {
      if (data[index + 3] === 255) {
        opaquePixels += 1;
      }
      if (data[index] === 214 && data[index + 1] === 228 && data[index + 2] === 255) {
        hasGlyphPixel = true;
      }
    }
    expect(hasGlyphPixel).toBe(true);
    expect(opaquePixels).toBeGreaterThan(100);
    texture.dispose();
  });

  it('builds a 64x64 food-bubble texture with a pellet on transparency', () => {
    const texture = createFoodBubbleTexture();
    const data = texture.image.data as Uint8Array;
    expect(texture.image.width).toBe(64);
    expect(texture.image.height).toBe(64);
    expect(data[3]).toBe(0);
    let hasPelletPixel = false;
    for (let index = 0; index < data.length; index += 4) {
      if (data[index] === 244 && data[index + 1] === 195 && data[index + 2] === 106) {
        hasPelletPixel = true;
        break;
      }
    }
    expect(hasPelletPixel).toBe(true);
    texture.dispose();
  });
});
