import { describe, expect, it } from 'vitest';

import { FISH_DEFS } from '@/data/fish-catalog.ts';

import {
  DEFAULT_FISH_STEERING_TUNING,
  createFishSteeringState,
  getFishMovementBounds,
  reselectWanderTarget,
  updateFishSteering,
} from './fish-steering.ts';

const profile = FISH_DEFS[0].swim;
const bounds = getFishMovementBounds({ x: 0.4, y: 0.3, z: 0.2 });

describe('fish steering', () => {
  it('derives centre bounds by subtracting body extent from every safe limit', () => {
    expect(bounds.minX).toBeCloseTo(-4);
    expect(bounds.maxX).toBeCloseTo(4);
    expect(bounds.minY).toBeCloseTo(0.9);
    expect(bounds.maxY).toBeCloseTo(5.1);
    expect(bounds.minZ).toBeCloseTo(-2.2);
    expect(bounds.maxZ).toBeCloseTo(2.2);
  });

  it('reselects targets inside the body-aware volume and resets target age', () => {
    const state = createFishSteeringState(0, 2, 0, bounds, () => 0.25);
    state.targetAgeSeconds = 3;

    reselectWanderTarget(state, bounds, () => 0.75);

    expect(state.targetX).toBeCloseTo(2);
    expect(state.targetY).toBeCloseTo(4.05);
    expect(state.targetZ).toBeCloseTo(1.1);
    expect(state.targetAgeSeconds).toBe(0);
  });

  it('hard-clamps a state beyond every bound and removes outward velocity', () => {
    const state = createFishSteeringState(0, 2, 0, bounds, () => 0.5);
    state.x = bounds.maxX + 2;
    state.y = bounds.minY - 2;
    state.z = bounds.maxZ + 2;
    state.velocityX = 1;
    state.velocityY = -1;
    state.velocityZ = 1;

    updateFishSteering(state, 0, bounds, profile, {
      ...DEFAULT_FISH_STEERING_TUNING,
      wallAvoidanceStrength: 0,
    });

    expect(state.x).toBe(bounds.maxX);
    expect(state.y).toBe(bounds.minY);
    expect(state.z).toBe(bounds.maxZ);
    expect(state.velocityX).toBe(0);
    expect(state.velocityY).toBe(0);
    expect(state.velocityZ).toBe(0);
  });

  it('keeps speed at or below the catalog maximum', () => {
    const state = createFishSteeringState(0, 2, 0, bounds, () => 0.99);

    for (let index = 0; index < 20; index += 1) {
      updateFishSteering(state, 0.05, bounds, profile);
      const speed = Math.sqrt(
        state.velocityX * state.velocityX +
          state.velocityY * state.velocityY +
          state.velocityZ * state.velocityZ,
      );
      expect(speed).toBeLessThanOrEqual(profile.maxSpeed + 0.000001);
    }
  });

  it('limits heading change by the catalog turn rate', () => {
    const wideBounds = {
      minX: -100,
      maxX: 100,
      minY: -100,
      maxY: 100,
      minZ: -100,
      maxZ: 100,
    };
    const state = createFishSteeringState(0, 0, 0, wideBounds, () => 0.5);
    state.velocityX = profile.maxSpeed;
    state.velocityY = 0;
    state.velocityZ = 0;
    state.targetX = 0;
    state.targetY = 100;
    state.targetZ = 0;

    updateFishSteering(state, 0.05, wideBounds, profile, {
      ...DEFAULT_FISH_STEERING_TUNING,
      wallAvoidanceStrength: 0,
    });

    const heading = Math.atan2(state.velocityY, state.velocityX);
    expect(heading).toBeGreaterThan(0);
    expect(heading).toBeLessThanOrEqual(profile.maxTurnRate * 0.05 + 0.000001);
  });

  it('uses the render-loop clamp for invalid or stalled dt values', () => {
    const state = createFishSteeringState(0, 2, 0, bounds, () => 0.9);
    const start = { x: state.x, y: state.y, z: state.z };

    updateFishSteering(state, Number.POSITIVE_INFINITY, bounds, profile);

    expect(state.x).toBe(start.x);
    expect(state.y).toBe(start.y);
    expect(state.z).toBe(start.z);
  });

  it('applies a bounded movement scale without changing the steering contract', () => {
    const normal = createFishSteeringState(0, 2, 0, bounds, () => 0.9);
    const calm = createFishSteeringState(0, 2, 0, bounds, () => 0.9);

    updateFishSteering(normal, 0.05, bounds, profile);
    updateFishSteering(calm, 0.05, bounds, profile, undefined, Math.random, 0.5);

    const normalDistance = Math.hypot(normal.x, normal.y - 2, normal.z);
    const calmDistance = Math.hypot(calm.x, calm.y - 2, calm.z);
    expect(calmDistance).toBeLessThan(normalDistance);
  });

  it('steers toward an external feeding target without replacing the wander target', () => {
    const state = createFishSteeringState(0, 2, 0, bounds, () => 0.9);
    const wanderTarget = { x: state.targetX, y: state.targetY, z: state.targetZ };

    updateFishSteering(
      state,
      0.05,
      bounds,
      profile,
      { ...DEFAULT_FISH_STEERING_TUNING, wallAvoidanceStrength: 0 },
      Math.random,
      1,
      { x: 2, y: 2, z: 0 },
    );

    expect(state.x).toBeGreaterThan(0);
    expect(state.targetX).toBe(wanderTarget.x);
    expect(state.targetY).toBe(wanderTarget.y);
    expect(state.targetZ).toBe(wanderTarget.z);
  });

  it('never leaves the body-aware volume during a long deterministic soak (#43)', () => {
    // Cheap deterministic LCG so failures reproduce exactly.
    const seededRandom = (seed: number): (() => number) => {
      let state = seed >>> 0;
      return () => {
        state = (state * 1664525 + 1013904223) >>> 0;
        return state / 4294967296;
      };
    };

    for (const definition of FISH_DEFS) {
      const ownBounds = getFishMovementBounds(definition.swim.bodyExtent);
      const random = seededRandom(0x2f6e2b1);
      // Start pressed into a corner so the soak stresses the walls first.
      const state = createFishSteeringState(
        ownBounds.minX,
        ownBounds.minY,
        ownBounds.minZ,
        ownBounds,
        random,
      );
      let violation: string | null = null;

      for (let step = 0; step < 4000 && violation === null; step += 1) {
        // Periodically aim at a corner beyond the centre bounds (e.g. a
        // pellet at the safe-volume edge) to hold the fish against a wall.
        const corner =
          step % 500 < 250
            ? { x: ownBounds.maxX + 2, y: ownBounds.maxY + 2, z: ownBounds.maxZ + 2 }
            : { x: ownBounds.minX - 2, y: ownBounds.minY - 2, z: ownBounds.minZ - 2 };
        const externalTarget = step % 500 >= 375 ? corner : undefined;
        updateFishSteering(
          state,
          1 / 60,
          ownBounds,
          definition.swim,
          undefined,
          random,
          1,
          externalTarget,
        );

        const speed = Math.hypot(state.velocityX, state.velocityY, state.velocityZ);
        if (!Number.isFinite(state.x + state.y + state.z + speed)) {
          violation = `${definition.id} step ${step}: non-finite state`;
        } else if (
          state.x < ownBounds.minX ||
          state.x > ownBounds.maxX ||
          state.y < ownBounds.minY ||
          state.y > ownBounds.maxY ||
          state.z < ownBounds.minZ ||
          state.z > ownBounds.maxZ
        ) {
          violation = `${definition.id} step ${step}: (${state.x}, ${state.y}, ${state.z}) outside bounds`;
        } else if (speed > definition.swim.maxSpeed + 0.000001) {
          violation = `${definition.id} step ${step}: speed ${speed} above catalog maximum`;
        }
      }

      expect(violation).toBeNull();
    }
  });
});
