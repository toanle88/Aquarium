import { describe, expect, it } from 'vitest';

import {
  SAFE_FLOOR_Y,
  SAFE_HALF_DEPTH,
  SAFE_HALF_WIDTH,
  SAFE_MARGIN,
  SAFE_SURFACE_Y,
  TANK_DEPTH,
  TANK_FLOOR_Y,
  TANK_HEIGHT,
  TANK_WIDTH,
} from './constants.ts';

describe('tank constants', () => {
  it('defines positive tank dimensions', () => {
    expect(TANK_WIDTH).toBeGreaterThan(0);
    expect(TANK_HEIGHT).toBeGreaterThan(0);
    expect(TANK_DEPTH).toBeGreaterThan(0);
  });

  it('places the floor at y = 0, per the placement contract', () => {
    expect(TANK_FLOOR_Y).toBe(0);
  });

  it('keeps the safe region strictly inside the tank', () => {
    expect(SAFE_MARGIN).toBeGreaterThan(0);
    expect(SAFE_HALF_WIDTH).toBeGreaterThan(0);
    expect(SAFE_HALF_WIDTH).toBeLessThan(TANK_WIDTH / 2);
    expect(SAFE_HALF_DEPTH).toBeGreaterThan(0);
    expect(SAFE_HALF_DEPTH).toBeLessThan(TANK_DEPTH / 2);
    expect(SAFE_FLOOR_Y).toBeGreaterThan(TANK_FLOOR_Y);
    expect(SAFE_SURFACE_Y).toBeLessThan(TANK_HEIGHT);
    expect(SAFE_SURFACE_Y).toBeGreaterThan(SAFE_FLOOR_Y);
  });

  it('derives safe bounds by shrinking each dimension by the margin', () => {
    expect(SAFE_HALF_WIDTH).toBeCloseTo(TANK_WIDTH / 2 - SAFE_MARGIN);
    expect(SAFE_HALF_DEPTH).toBeCloseTo(TANK_DEPTH / 2 - SAFE_MARGIN);
    expect(SAFE_FLOOR_Y).toBeCloseTo(TANK_FLOOR_Y + SAFE_MARGIN);
    expect(SAFE_SURFACE_Y).toBeCloseTo(TANK_HEIGHT - SAFE_MARGIN);
  });
});
