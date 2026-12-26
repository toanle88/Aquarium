import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { SAFE_HALF_DEPTH, SAFE_HALF_WIDTH, TANK_HEIGHT } from '@/core/constants.ts';

import { FeedTapTargetCalculator, clampFeedTapTarget } from './feed-target.ts';

describe('feed tap target', () => {
  it('clamps x/z to the safe bounds and always places food at the water surface', () => {
    const target = new THREE.Vector3(100, -4, -100);

    clampFeedTapTarget(target);

    expect(target.x).toBe(SAFE_HALF_WIDTH);
    expect(target.y).toBe(TANK_HEIGHT);
    expect(target.z).toBe(-SAFE_HALF_DEPTH);
  });

  it('intersects the tap ray with the interior centre plane instead of front glass depth', () => {
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 3, 14);
    camera.lookAt(0, 3, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const calculator = new FeedTapTargetCalculator();
    const target = new THREE.Vector3();

    expect(
      calculator.calculate(50, 50, { left: 0, top: 0, width: 100, height: 100 }, camera, target),
    ).toBe(true);
    expect(target.x).toBeCloseTo(0);
    expect(target.z).toBeCloseTo(0);
    expect(target.y).toBe(TANK_HEIGHT);
  });

  it('rejects invalid viewport geometry without mutating the output', () => {
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    const calculator = new FeedTapTargetCalculator();
    const target = new THREE.Vector3(1, 2, 3);

    expect(
      calculator.calculate(10, 10, { left: 0, top: 0, width: 0, height: 100 }, camera, target),
    ).toBe(false);
    expect(target).toEqual(new THREE.Vector3(1, 2, 3));
  });
});
