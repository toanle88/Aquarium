import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { FISH_DEFS } from '@/data/fish-catalog.ts';
import {
  PEARL_POOL_SIZE,
  PEARL_REDUCED_MOTION_RISE_SCALE,
  PEARL_RISE_SPEED,
} from '@/systems/index.ts';

import { FishEntity, FishMeshFactory } from './fish.ts';
import type { FishReducedMotionQueryLike } from './fish.ts';
import { PearlPool } from './pearls.ts';

const STEP_SECONDS = 0.05;

function makeFish(definitionIndex: number, x: number, y: number, z: number): FishEntity {
  return new FishEntity(FISH_DEFS[definitionIndex], new FishMeshFactory(), { x, y, z }, () => 0.5);
}

/** The starter tank: clownfish (2/min) + neon tetra (1/min). */
function makeStarterFish(): FishEntity[] {
  return [makeFish(0, -1, 2, 0), makeFish(1, 1, 2.5, 0)];
}

function stepPool(pool: PearlPool, steps: number): void {
  for (let index = 0; index < steps; index += 1) {
    pool.update(STEP_SECONDS);
  }
}

/** Step until a pearl is active (bounded); returns the step count used. */
function stepUntilPearl(pool: PearlPool, maxSteps: number): number {
  for (let step = 1; step <= maxSteps; step += 1) {
    pool.update(STEP_SECONDS);
    if (pool.activePearlCount > 0) {
      return step;
    }
  }
  return -1;
}

function visiblePearl(pool: PearlPool): THREE.Object3D | undefined {
  return pool.object.children.find((child) => child.name.startsWith('pearl-') && child.visible);
}

const RECT = { left: 0, top: 0, width: 800, height: 600 };

function screenPoint(
  camera: THREE.Camera,
  x: number,
  y: number,
  z: number,
): { clientX: number; clientY: number } {
  const projected = new THREE.Vector3(x, y, z).project(camera);
  return {
    clientX: RECT.left + ((projected.x + 1) / 2) * RECT.width,
    clientY: RECT.top + ((1 - projected.y) / 2) * RECT.height,
  };
}

describe('pearl pool', () => {
  it('spawns at the starter-tank rate and auto-collects exactly once after the delay', () => {
    const fish = makeStarterFish();
    const collected: number[] = [];
    const pool = new PearlPool(fish, {
      random: () => 0.5,
      onCollect: (count) => collected.push(count),
    });

    // 3 pearls/minute combined: the first pearl appears after ~20 s (400 steps).
    const spawnStep = stepUntilPearl(pool, 500);
    expect(spawnStep).toBeGreaterThanOrEqual(395);
    expect(spawnStep).toBeLessThanOrEqual(405);
    expect(collected).toEqual([]);

    // It then floats untouched until the 12 s auto-collect fires exactly once.
    let collectStep = -1;
    for (let step = 1; step <= 400; step += 1) {
      pool.update(STEP_SECONDS);
      if (collected.length > 0) {
        collectStep = step;
        break;
      }
    }
    expect(collectStep).toBeGreaterThanOrEqual(235);
    expect(collectStep).toBeLessThanOrEqual(245);
    expect(collected).toEqual([1]);
    expect(pool.activePearlCount).toBe(0);

    // No double-award: further frames stay calm (next pearl is ~20 s away).
    stepPool(pool, 60);
    expect(collected).toEqual([1]);

    pool.dispose();
    for (const starterFish of fish) {
      starterFish.dispose();
    }
  });

  it('keeps generating pearls at the same rate while every fish sleeps (#61 REQ-3)', () => {
    const fish = makeStarterFish();
    for (const starterFish of fish) {
      starterFish.setSleeping(true);
    }
    expect(fish.every((starterFish) => starterFish.isSleeping)).toBe(true);

    const collected: number[] = [];
    const pool = new PearlPool(fish, {
      random: () => 0.5,
      onCollect: (count) => collected.push(count),
    });

    // Night is never a penalty (#57/#59): with all fish asleep the
    // first pearl still appears in the same ~20 s window (400 steps
    // at 0.05 s), and generation does not wake the fish.
    const spawnStep = stepUntilPearl(pool, 500);
    expect(spawnStep).toBeGreaterThanOrEqual(395);
    expect(spawnStep).toBeLessThanOrEqual(405);
    expect(fish.every((starterFish) => starterFish.isSleeping)).toBe(true);
    expect(collected).toEqual([]);

    pool.dispose();
    for (const starterFish of fish) {
      starterFish.dispose();
    }
  });

  it('collects by tap at the pearl screen point, and a miss leaves the pearl for feeding', () => {
    const fish = makeStarterFish();
    const collected: number[] = [];
    const pool = new PearlPool(fish, {
      random: () => 0.5,
      onCollect: (count) => collected.push(count),
    });
    expect(stepUntilPearl(pool, 500)).toBeGreaterThan(0);

    const camera = new THREE.PerspectiveCamera(55, RECT.width / RECT.height, 0.1, 100);
    camera.position.set(0, 2, 14);
    camera.lookAt(0, 2, 0);
    camera.updateMatrixWorld(true);

    // A tap far from the pearl misses: the caller falls through to feeding.
    expect(pool.tryCollectAtTap(20, 20, RECT, camera)).toBe(false);
    expect(pool.activePearlCount).toBe(1);
    expect(collected).toEqual([]);

    // A tap on the pearl collects it exactly once; the caller must not feed.
    const pearl = visiblePearl(pool);
    expect(pearl).toBeDefined();
    const { clientX, clientY } = screenPoint(
      camera,
      pearl!.position.x,
      pearl!.position.y,
      pearl!.position.z,
    );
    expect(pool.tryCollectAtTap(clientX, clientY, RECT, camera)).toBe(true);
    expect(collected).toEqual([1]);
    expect(pool.activePearlCount).toBe(0);

    // Tapping the same spot again now misses (nothing left to collect).
    expect(pool.tryCollectAtTap(clientX, clientY, RECT, camera)).toBe(false);
    expect(collected).toEqual([1]);

    pool.dispose();
    for (const starterFish of fish) {
      starterFish.dispose();
    }
  });

  it('reads the live Happy Tank multiplier every frame (#74)', () => {
    const fish = makeStarterFish();
    let multiplier = 1;
    const pool = new PearlPool(fish, {
      random: () => 0.5,
      getHappyTankMultiplier: () => multiplier,
    });

    // 10 s at ×1: half a pearl of credit, nothing spawned yet.
    stepPool(pool, 200);
    expect(pool.activePearlCount).toBe(0);

    // The tank gets happier mid-run: at ×3 (9/min) the remaining half
    // pearl lands after ~3.3 s instead of ~10 s at the old pace.
    multiplier = 3;
    const extraSteps = stepUntilPearl(pool, 200);
    expect(extraSteps).toBeGreaterThanOrEqual(55);
    expect(extraSteps).toBeLessThanOrEqual(85);

    pool.dispose();
    for (const starterFish of fish) {
      starterFish.dispose();
    }
  });

  it('falls back to ×1 when the multiplier getter throws (#74)', () => {
    const fish = makeStarterFish();
    const pool = new PearlPool(fish, {
      random: () => 0.5,
      getHappyTankMultiplier: () => {
        throw new Error('bonus source unavailable');
      },
    });

    // Starter rate at the ×1 fallback: first pearl after ~20 s (400 steps).
    const spawnStep = stepUntilPearl(pool, 500);
    expect(spawnStep).toBeGreaterThanOrEqual(395);
    expect(spawnStep).toBeLessThanOrEqual(405);

    pool.dispose();
    for (const starterFish of fish) {
      starterFish.dispose();
    }
  });

  it('clamps an out-of-range multiplier getter into the ×1–×3 formula range (#74 rework)', () => {
    const fish = makeStarterFish();
    const pool = new PearlPool(fish, {
      random: () => 0.5,
      getHappyTankMultiplier: () => 999,
    });

    // Capped at ×3: 3/min × 3 = 9/min → first pearl after ~6.7 s (~133 steps),
    // never the ~3 steps an uncapped ×999 would produce.
    const spawnStep = stepUntilPearl(pool, 300);
    expect(spawnStep).toBeGreaterThanOrEqual(128);
    expect(spawnStep).toBeLessThanOrEqual(140);

    pool.dispose();
    for (const starterFish of fish) {
      starterFish.dispose();
    }
  });

  it('caps active pearls at the fixed pool size without growing the scene graph', () => {
    // 36 clownfish = 72 pearls/minute of demand against a 12 s lifetime:
    // uncapped demand would exceed the pool, so the cap must bind.
    const fish = Array.from({ length: 36 }, (_, index) =>
      makeFish(0, -3 + (index % 7), 2 + (index % 3), 0),
    );
    const pool = new PearlPool(fish, { random: () => 0.5 });
    const childCount = pool.object.children.length;
    expect(childCount).toBe(PEARL_POOL_SIZE);

    let maxActive = 0;
    for (let step = 0; step < 800; step += 1) {
      pool.update(STEP_SECONDS);
      maxActive = Math.max(maxActive, pool.activePearlCount);
      expect(pool.object.children.length).toBe(childCount);
    }

    expect(maxActive).toBe(PEARL_POOL_SIZE);
    pool.dispose();
    for (const manyFish of fish) {
      manyFish.dispose();
    }
  });

  it('rises slower under prefers-reduced-motion', () => {
    const fish = makeStarterFish();
    const query: FishReducedMotionQueryLike = {
      matches: true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    };
    const pool = new PearlPool(fish, { random: () => 0.5, reducedMotionQuery: query });
    expect(stepUntilPearl(pool, 500)).toBeGreaterThan(0);

    const pearl = visiblePearl(pool);
    expect(pearl).toBeDefined();
    const startY = pearl!.position.y;

    stepPool(pool, 20); // 1 simulated second
    const expectedRise = PEARL_RISE_SPEED * PEARL_REDUCED_MOTION_RISE_SCALE;
    expect(pearl!.position.y).toBeCloseTo(startY + expectedRise, 6);
    expect(pearl!.position.y - startY).toBeLessThan(PEARL_RISE_SPEED * 0.5);

    pool.dispose();
    for (const starterFish of fish) {
      starterFish.dispose();
    }
  });

  it('is idempotent on disposal and rejects later taps and updates', () => {
    const fish = makeStarterFish();
    const collected: number[] = [];
    const pool = new PearlPool(fish, {
      random: () => 0.5,
      onCollect: (count) => collected.push(count),
    });
    expect(stepUntilPearl(pool, 500)).toBeGreaterThan(0);

    pool.dispose();
    pool.dispose();
    expect(pool.isDisposed).toBe(true);

    const camera = new THREE.PerspectiveCamera(55, RECT.width / RECT.height, 0.1, 100);
    camera.position.set(0, 2, 14);
    camera.lookAt(0, 2, 0);
    camera.updateMatrixWorld(true);
    const pearl = visiblePearl(pool);
    const { clientX, clientY } = screenPoint(
      camera,
      pearl!.position.x,
      pearl!.position.y,
      pearl!.position.z,
    );
    expect(pool.tryCollectAtTap(clientX, clientY, RECT, camera)).toBe(false);

    stepPool(pool, 300);
    expect(collected).toEqual([]);

    for (const starterFish of fish) {
      starterFish.dispose();
    }
  });
});
