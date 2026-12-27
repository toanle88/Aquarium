import { describe, expect, it } from 'vitest';

import { FISH_DEFS } from '@/data/fish-catalog.ts';
import {
  FEED_PARTICLE_POOL_SIZE,
  FEED_PELLET_POOL_SIZE,
  FEED_PELLETS_PER_TAP,
} from '@/systems/index.ts';

import { FishEntity, FishMeshFactory } from './fish.ts';
import { FoodPelletPool } from './food-pellets.ts';

describe('food pellet pool', () => {
  it('caps rapid tap drops at the fixed pellet pool size', () => {
    const pool = new FoodPelletPool();

    for (let index = 0; index < FEED_PELLET_POOL_SIZE; index += FEED_PELLETS_PER_TAP) {
      expect(pool.drop(0, 6, 0)).toBe(FEED_PELLETS_PER_TAP);
    }

    expect(pool.activePelletCount).toBe(FEED_PELLET_POOL_SIZE);
    expect(pool.drop(0, 6, 0)).toBe(0);
    pool.dispose();
  });

  it('caps rapid-eat celebrations at the fixed particle pool without growing it (#43)', () => {
    const fish = new FishEntity(
      FISH_DEFS[0],
      new FishMeshFactory(),
      { x: 0, y: 2, z: 0 },
      () => 0.5,
    );
    const pool = new FoodPelletPool([fish]);
    const childCount = pool.object.children.length;
    const visibleHearts = (): number =>
      pool.object.children.filter((child) => child.name.startsWith('feed-heart-') && child.visible)
        .length;

    // dt = 0 freezes sinking and particle ageing, so every celebration
    // stays alive and the cap itself (not expiry) bounds the visible count.
    // Each pair of updates claims then eats one pellet at the fish.
    let eats = 0;
    // Bounded so a feeding regression fails the assertions below instead
    // of hanging the suite.
    for (
      let attempts = 0;
      attempts < 200 && fish.fedCount < FEED_PARTICLE_POOL_SIZE + 6;
      attempts += 1
    ) {
      if (pool.activePelletCount === 0) {
        pool.drop(fish.object.position.x, fish.object.position.y, fish.object.position.z);
      }
      pool.update(0);
      pool.update(0);
      eats = fish.fedCount;
      expect(pool.object.children.length).toBe(childCount);
    }

    expect(eats).toBe(FEED_PARTICLE_POOL_SIZE + 6);
    expect(visibleHearts()).toBe(FEED_PARTICLE_POOL_SIZE);
    pool.dispose();
    fish.dispose();
  });

  it('is idempotent on disposal and rejects later drops', () => {
    const pool = new FoodPelletPool();
    pool.dispose();
    pool.dispose();

    expect(pool.isDisposed).toBe(true);
    expect(pool.drop(0, 6, 0)).toBe(0);
  });
});
