// Pure motion/configuration tests for the atmosphere pool (#24). These tests
// do not render Three.js objects or exercise browser/GPU behavior.
import { describe, expect, it } from 'vitest';

import {
  SAFE_FLOOR_Y,
  SAFE_HALF_DEPTH,
  SAFE_HALF_WIDTH,
  SAFE_SURFACE_Y,
} from '../core/constants.ts';
import {
  BUBBLE_MAX_SPEED,
  BUBBLE_MIN_SPEED,
  advanceBubble,
  createBubbleStates,
} from './atmosphere.ts';

describe('createBubbleStates', () => {
  it('creates a deterministic pool inside the safe tank volume', () => {
    const first = createBubbleStates(4, 123);
    const second = createBubbleStates(4, 123);

    expect(first).toEqual(second);
    for (const bubble of first) {
      expect(bubble.x).toBeGreaterThanOrEqual(-SAFE_HALF_WIDTH);
      expect(bubble.x).toBeLessThanOrEqual(SAFE_HALF_WIDTH);
      expect(bubble.y).toBeGreaterThanOrEqual(SAFE_FLOOR_Y);
      expect(bubble.y).toBeLessThanOrEqual(SAFE_SURFACE_Y);
      expect(bubble.z).toBeGreaterThanOrEqual(-SAFE_HALF_DEPTH);
      expect(bubble.z).toBeLessThanOrEqual(SAFE_HALF_DEPTH);
      expect(bubble.speed).toBeGreaterThanOrEqual(BUBBLE_MIN_SPEED);
      expect(bubble.speed).toBeLessThanOrEqual(BUBBLE_MAX_SPEED);
    }
  });

  it('sanitizes an invalid count to an empty pool', () => {
    expect(createBubbleStates(Number.NaN)).toEqual([]);
    expect(createBubbleStates(-2)).toEqual([]);
  });
});

describe('advanceBubble', () => {
  it('advances without allocating a replacement and wraps at the surface', () => {
    const bubble = { x: 1, y: SAFE_SURFACE_Y - 0.01, z: -1, speed: 0.2 };
    const sameBubble = bubble;

    advanceBubble(bubble, 0.1);

    expect(bubble).toBe(sameBubble);
    expect(bubble.y).toBeCloseTo(SAFE_FLOOR_Y + 0.01, 8);
  });

  it('ignores invalid or non-positive time', () => {
    const bubble = { x: 0, y: 2, z: 0, speed: 0.2 };

    advanceBubble(bubble, 0);
    expect(bubble.y).toBe(2);
    advanceBubble(bubble, Number.NaN);
    expect(bubble.y).toBe(2);
  });
});
