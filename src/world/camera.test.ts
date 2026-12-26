// Pure-math tests for the kid-proof camera helpers (#22): arc limits,
// direction-aware outside-glass distance, and aspect framing. Vector
// math on data holders only — no rendering, no DOM.
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

import { TANK_DEPTH, TANK_HEIGHT, TANK_WIDTH } from '../core/constants.ts';
import {
  CAMERA_FOV_DEGREES,
  CAMERA_GLASS_MARGIN,
  CAMERA_MAX_AZIMUTH_DEGREES,
  CAMERA_MAX_DISTANCE_MULTIPLIER,
  CAMERA_MAX_POLAR_DEGREES,
  CAMERA_MIN_AZIMUTH_DEGREES,
  CAMERA_MIN_POLAR_DEGREES,
  cameraStartPosition,
  ensureCameraFitDistance,
  ensureCameraOutsideGlass,
  fitCameraDistance,
  glassExitDistance,
  isCameraOutsideGlass,
  maxCameraDistanceForAspect,
  TankCameraRig,
  minimumOutsideGlassDistance,
  tankCameraTarget,
} from './camera.ts';
import type { ReducedMotionQueryLike } from './camera.ts';

const target = tankCameraTarget(new THREE.Vector3());
/** Point at `distance` from the target along azimuth/polar (degrees). */
function pointAt(azimuthDeg: number, polarDeg: number, distance: number): THREE.Vector3 {
  const az = (azimuthDeg * Math.PI) / 180;
  const pol = (polarDeg * Math.PI) / 180;
  return new THREE.Vector3(
    target.x + distance * Math.sin(pol) * Math.sin(az),
    target.y + distance * Math.cos(pol),
    target.z + distance * Math.sin(pol) * Math.cos(az),
  );
}

describe('kid-proof camera constants and target', () => {
  it('targets the water-volume centre', () => {
    expect(target.x).toBe(0);
    expect(target.y).toBe(TANK_HEIGHT / 2);
    expect(target.z).toBe(0);
  });

  it('keeps a front-side arc: ±60° azimuth, 55°–90° polar', () => {
    expect(CAMERA_MIN_AZIMUTH_DEGREES).toBe(-60);
    expect(CAMERA_MAX_AZIMUTH_DEGREES).toBe(60);
    expect(CAMERA_MIN_POLAR_DEGREES).toBe(55);
    expect(CAMERA_MAX_POLAR_DEGREES).toBe(90);
  });
});

describe('glassExitDistance / minimumOutsideGlassDistance', () => {
  it('exits through the nearest face along each axis', () => {
    expect(glassExitDistance(new THREE.Vector3(0, 0, 1))).toBeCloseTo(TANK_DEPTH / 2);
    expect(glassExitDistance(new THREE.Vector3(0, 1, 0))).toBeCloseTo(TANK_HEIGHT / 2);
    expect(glassExitDistance(new THREE.Vector3(1, 0, 0))).toBeCloseTo(TANK_WIDTH / 2);
    // Direction need not be normalised.
    expect(glassExitDistance(new THREE.Vector3(0, 0, 7))).toBeCloseTo(TANK_DEPTH / 2);
  });

  it('reaches the corner distance along a corner ray', () => {
    const exit = glassExitDistance(
      new THREE.Vector3(TANK_WIDTH / 2, TANK_HEIGHT / 2, TANK_DEPTH / 2),
    );
    expect(exit).toBeCloseTo(Math.sqrt(5 * 5 + 3 * 3 + 3 * 3));
  });

  it('has no exit for a zero direction', () => {
    expect(glassExitDistance(new THREE.Vector3())).toBe(Infinity);
    expect(minimumOutsideGlassDistance(new THREE.Vector3())).toBe(Infinity);
  });

  it('adds the glass margin to the exit distance', () => {
    expect(minimumOutsideGlassDistance(new THREE.Vector3(0, 0, 1))).toBeCloseTo(
      TANK_DEPTH / 2 + CAMERA_GLASS_MARGIN,
    );
    expect(minimumOutsideGlassDistance(new THREE.Vector3(0, 0, 1), 0)).toBeCloseTo(TANK_DEPTH / 2);
  });

  it('a scalar half-width bound still sits inside the glass on a corner ray', () => {
    // Documents why the bound is direction-aware: at distance 5 (the
    // scalar half-width) toward a corner the camera is inside the box.
    const corner = pointAt(0, 90, 5);
    const diagonal = new THREE.Vector3(5, 3, 3).normalize();
    const onRay = target.clone().add(diagonal.multiplyScalar(5));
    expect(isCameraOutsideGlass(onRay, target, 0)).toBe(false);
    expect(isCameraOutsideGlass(corner, target, 0)).toBe(true);
  });
});

describe('isCameraOutsideGlass', () => {
  it('is false inside the margin and true beyond it, straight ahead', () => {
    expect(isCameraOutsideGlass(pointAt(0, 90, 3.5), target)).toBe(false);
    expect(isCameraOutsideGlass(pointAt(0, 90, 3.6), target)).toBe(true);
    expect(isCameraOutsideGlass(pointAt(0, 90, 12), target)).toBe(true);
  });

  it('holds at every allowed arc extreme after ensureCameraOutsideGlass', () => {
    for (let az = CAMERA_MIN_AZIMUTH_DEGREES; az <= CAMERA_MAX_AZIMUTH_DEGREES; az += 20) {
      for (let pol = CAMERA_MIN_POLAR_DEGREES; pol <= CAMERA_MAX_POLAR_DEGREES; pol += 7) {
        // Closest-zoom attempt: just past the front face.
        const attempted = pointAt(az, pol, TANK_DEPTH / 2 + 0.1);
        ensureCameraOutsideGlass(attempted, target);
        expect(isCameraOutsideGlass(attempted, target)).toBe(true);
      }
    }
  });

  it('ensureCameraOutsideGlass parks a degenerate (on-target) camera outside', () => {
    const position = target.clone();
    expect(ensureCameraOutsideGlass(position, target)).toBe(true);
    expect(isCameraOutsideGlass(position, target)).toBe(true);
  });

  it('ensureCameraOutsideGlass leaves a valid position untouched', () => {
    const position = pointAt(30, 70, 14);
    const before = position.clone();
    expect(ensureCameraOutsideGlass(position, target)).toBe(false);
    expect(position.equals(before)).toBe(true);
  });
});

describe('fitCameraDistance / framing', () => {
  it('is finite, positive, and farther for narrower aspects', () => {
    const landscape = fitCameraDistance(16 / 9);
    const square = fitCameraDistance(1);
    const portrait = fitCameraDistance(3 / 4);
    const phone = fitCameraDistance(1 / 2);
    for (const d of [landscape, square, portrait, phone]) {
      expect(Number.isFinite(d)).toBe(true);
      expect(d).toBeGreaterThan(0);
    }
    expect(landscape).toBeLessThan(square);
    expect(square).toBeLessThan(portrait);
    expect(portrait).toBeLessThan(phone);
  });

  it('falls back safely for degenerate aspect/fov inputs', () => {
    expect(fitCameraDistance(Number.NaN)).toBeCloseTo(fitCameraDistance(1));
    expect(fitCameraDistance(0)).toBeCloseTo(fitCameraDistance(1));
    expect(fitCameraDistance(1, Number.NaN)).toBeCloseTo(fitCameraDistance(1, CAMERA_FOV_DEGREES));
  });

  it('max distance is a finite multiple of the fit distance', () => {
    expect(maxCameraDistanceForAspect(16 / 9)).toBeCloseTo(
      fitCameraDistance(16 / 9) * CAMERA_MAX_DISTANCE_MULTIPLIER,
    );
    expect(maxCameraDistanceForAspect(1 / 2)).toBeGreaterThan(fitCameraDistance(1 / 2));
  });

  it('frames the whole visual tank box inside the frustum at arc extremes', () => {
    const halfW = (TANK_WIDTH + 1.2) / 2;
    const halfD = (TANK_DEPTH + 1.2) / 2;
    const bottom = -0.68;
    const halfH = (TANK_HEIGHT - bottom) / 2;
    const centreY = (TANK_HEIGHT + bottom) / 2;
    for (const aspect of [16 / 9, 1, 3 / 4, 1 / 2]) {
      for (const az of [CAMERA_MIN_AZIMUTH_DEGREES, 0, CAMERA_MAX_AZIMUTH_DEGREES]) {
        for (const pol of [CAMERA_MIN_POLAR_DEGREES, 82, CAMERA_MAX_POLAR_DEGREES]) {
          const fit = fitCameraDistance(aspect, CAMERA_FOV_DEGREES, az, pol);
          const camera = new THREE.PerspectiveCamera(CAMERA_FOV_DEGREES, aspect, 0.1, 500);
          camera.position.copy(pointAt(az, pol, fit));
          camera.lookAt(target);
          camera.updateMatrixWorld(true);
          camera.updateProjectionMatrix();
          for (const sx of [-1, 1]) {
            for (const sy of [-1, 1]) {
              for (const sz of [-1, 1]) {
                const corner = new THREE.Vector3(sx * halfW, centreY + sy * halfH, sz * halfD);
                const projected = corner.clone().project(camera);
                expect(Math.abs(projected.x)).toBeLessThanOrEqual(1);
                expect(Math.abs(projected.y)).toBeLessThanOrEqual(1);
                expect(projected.z).toBeLessThan(1);
              }
            }
          }
        }
      }
    }
  });

  it('start position is at the fit distance, outside the glass', () => {
    for (const aspect of [16 / 9, 1 / 2]) {
      const position = cameraStartPosition(aspect, CAMERA_FOV_DEGREES, target, new THREE.Vector3());
      expect(position.distanceTo(target)).toBeCloseTo(fitCameraDistance(aspect));
      expect(isCameraOutsideGlass(position, target)).toBe(true);
    }
  });

  it('ensureCameraFitDistance pushes a too-close camera out, never pulls in', () => {
    const close = pointAt(0, 82, 4);
    expect(ensureCameraFitDistance(close, target, 1 / 2)).toBe(true);
    expect(close.distanceTo(target)).toBeCloseTo(fitCameraDistance(1 / 2));

    const far = pointAt(0, 82, fitCameraDistance(1 / 2) + 5);
    const before = far.clone();
    expect(ensureCameraFitDistance(far, target, 1 / 2)).toBe(false);
    expect(far.equals(before)).toBe(true);
  });
});

// --- TankCameraRig (structure only; fake DOM element, no rendering) ---

function fakeDomElement(): HTMLElement {
  const element = {
    style: {},
    clientHeight: 600,
    ownerDocument: {
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    getBoundingClientRect: () => ({
      width: 800,
      height: 600,
      left: 0,
      top: 0,
      right: 800,
      bottom: 600,
      x: 0,
      y: 0,
    }),
  };
  return element as unknown as HTMLElement;
}

function fakeReducedMotionQuery(initial: boolean) {
  let listener: ((event: { matches: boolean }) => void) | undefined;
  const query = {
    matches: initial,
    addEventListener: vi.fn((_type: 'change', cb: (e: { matches: boolean }) => void) => {
      listener = cb;
    }),
    removeEventListener: vi.fn((_type: 'change', _cb: (e: { matches: boolean }) => void) => {
      listener = undefined;
    }),
    fire(matches: boolean): void {
      query.matches = matches;
      listener?.({ matches });
    },
  };
  return query;
}

function makeRig(options: ConstructorParameters<typeof TankCameraRig>[2] = {}) {
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
  const rig = new TankCameraRig(camera, fakeDomElement(), options);
  return { camera, rig };
}

describe('TankCameraRig', () => {
  it('constrains OrbitControls to the kid-proof arc with pan off', () => {
    const { rig } = makeRig({ aspect: 16 / 9 });
    expect(rig.target.y).toBe(TANK_HEIGHT / 2);
    expect(rig.controls.target.equals(rig.target)).toBe(true);
    expect(rig.controls.enablePan).toBe(false);
    expect(rig.controls.minAzimuthAngle).toBeCloseTo((-60 * Math.PI) / 180);
    expect(rig.controls.maxAzimuthAngle).toBeCloseTo((60 * Math.PI) / 180);
    expect(rig.controls.minPolarAngle).toBeCloseTo((55 * Math.PI) / 180);
    expect(rig.controls.maxPolarAngle).toBeCloseTo((90 * Math.PI) / 180);
    expect(rig.controls.maxDistance).toBeCloseTo(maxCameraDistanceForAspect(16 / 9));
    expect(Number.isFinite(rig.controls.maxDistance)).toBe(true);
    rig.dispose();
  });

  it('frames the tank for the initial aspect, outside the glass', () => {
    const { camera, rig } = makeRig({ aspect: 3 / 4 });
    expect(camera.aspect).toBeCloseTo(3 / 4);
    expect(camera.position.distanceTo(rig.target)).toBeCloseTo(fitCameraDistance(3 / 4));
    expect(isCameraOutsideGlass(camera.position, rig.target)).toBe(true);
    rig.dispose();
  });

  it('sets a direction-aware minDistance for the start view', () => {
    const { rig } = makeRig({ aspect: 16 / 9 });
    // Start view azimuth 0°, polar 82°: exit ≈3.03 + 0.6 margin.
    expect(rig.controls.minDistance).toBeCloseTo(
      minimumOutsideGlassDistance(
        new THREE.Vector3(0, Math.cos((82 * Math.PI) / 180), Math.sin((82 * Math.PI) / 180)),
      ),
    );
    rig.dispose();
  });

  it('update() pushes a camera that ended up inside the glass back out', () => {
    const { camera, rig } = makeRig({ aspect: 16 / 9 });
    camera.position.set(rig.target.x, rig.target.y, rig.target.z + 1);
    rig.update();
    expect(isCameraOutsideGlass(camera.position, rig.target)).toBe(true);
    rig.dispose();
  });

  it('setViewportAspect() pushes the camera out when the aspect narrows', () => {
    const { camera, rig } = makeRig({ aspect: 16 / 9 });
    rig.setViewportAspect(1 / 2);
    rig.update();
    expect(camera.aspect).toBeCloseTo(1 / 2);
    expect(camera.position.distanceTo(rig.target)).toBeGreaterThanOrEqual(
      fitCameraDistance(1 / 2) - 1e-6,
    );
    expect(rig.controls.maxDistance).toBeCloseTo(maxCameraDistanceForAspect(1 / 2));
    rig.dispose();
  });

  it('disables damping for reduced motion and follows live changes', () => {
    const query = fakeReducedMotionQuery(true);
    const asQuery: ReducedMotionQueryLike = query;
    const { rig } = makeRig({ aspect: 1, reducedMotionQuery: asQuery });
    expect(rig.controls.enableDamping).toBe(false);
    query.fire(false);
    expect(rig.controls.enableDamping).toBe(true);
    query.fire(true);
    expect(rig.controls.enableDamping).toBe(false);
    rig.dispose();
  });

  it('setReducedMotion toggles damping without a media query', () => {
    const { rig } = makeRig({ aspect: 1, initialReducedMotion: true });
    expect(rig.controls.enableDamping).toBe(false);
    rig.setReducedMotion(false);
    expect(rig.controls.enableDamping).toBe(true);
    rig.dispose();
  });

  it('dispose() is idempotent, unsubscribes the query, update() becomes a no-op', () => {
    const query = fakeReducedMotionQuery(false);
    const asQuery: ReducedMotionQueryLike = query;
    const { camera, rig } = makeRig({ aspect: 1, reducedMotionQuery: asQuery });
    const controlsDispose = vi.spyOn(rig.controls, 'dispose');
    rig.dispose();
    rig.dispose();
    expect(rig.isDisposed).toBe(true);
    expect(controlsDispose).toHaveBeenCalledTimes(1);
    expect(query.removeEventListener).toHaveBeenCalledTimes(1);
    camera.position.set(rig.target.x, rig.target.y, rig.target.z + 1);
    expect(() => rig.update()).not.toThrow();
    // No clamp after dispose: the inside position is left alone.
    expect(isCameraOutsideGlass(camera.position, rig.target)).toBe(false);
  });
});
