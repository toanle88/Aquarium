import { describe, expect, it } from 'vitest';

import { FEED_PELLET_POOL_SIZE, FEED_PELLETS_PER_TAP } from '@/systems/index.ts';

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

  it('is idempotent on disposal and rejects later drops', () => {
    const pool = new FoodPelletPool();
    pool.dispose();
    pool.dispose();

    expect(pool.isDisposed).toBe(true);
    expect(pool.drop(0, 6, 0)).toBe(0);
  });
});
