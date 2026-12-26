// Kid-proof camera math + rig (issue #22, Phase 1). Pure helpers first:
// target/arc constants, direction-aware outside-glass distance, and
// aspect framing derived from the tank constants. The OrbitControls
// rig (`TankCameraRig`, below the pure helpers) consumes them per
// frame. Limits recorded in docs/specs/tank-scene.md.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { SAFE_MARGIN, TANK_DEPTH, TANK_HEIGHT, TANK_WIDTH } from '../core/constants.ts';
import type { Entity } from '../core/entity.ts';

/** Vertical field of view (degrees) of the tank camera (matches TankScene). */
export const CAMERA_FOV_DEGREES = 50;

/** Azimuth arc (degrees from the front, +z): front-side only, never behind. */
export const CAMERA_MIN_AZIMUTH_DEGREES = -60;
export const CAMERA_MAX_AZIMUTH_DEGREES = 60;

/**
 * Polar arc (degrees from +y): 55° keeps the view from going near
 * top-down; 90° (level with the target) means the camera can never
 * dip below the water-volume centre, so it cannot flip under the tank.
 */
export const CAMERA_MIN_POLAR_DEGREES = 55;
export const CAMERA_MAX_POLAR_DEGREES = 90;

/** Starting view: straight from the front, slightly above centre. */
export const CAMERA_START_AZIMUTH_DEGREES = 0;
export const CAMERA_START_POLAR_DEGREES = 82;

/**
 * How far (world units) the camera must stay past the glass surface
 * along its view ray. Reuses SAFE_MARGIN so "keep this far from the
 * glass" is one number across the codebase.
 */
export const CAMERA_GLASS_MARGIN = SAFE_MARGIN;

/** Framing headroom so the framed tank is not flush with the screen
 *  edges — the Phase 3 HUD (dock/counters) overlays the canvas. */
export const CAMERA_FIT_MARGIN = 1.12;

/** Zoom-out bound as a multiple of the fit distance for the aspect. */
export const CAMERA_MAX_DISTANCE_MULTIPLIER = 1.45;

// Visual fit box: glass plus plinth/base trim from tank-scene.ts
// (base slab is TANK_WIDTH + 1.2 wide, its underside at y = -0.68).
export const CAMERA_FIT_HALF_WIDTH = (TANK_WIDTH + 1.2) / 2;
export const CAMERA_FIT_HALF_DEPTH = (TANK_DEPTH + 1.2) / 2;
const CAMERA_FIT_BOTTOM_Y = -0.68;
const CAMERA_FIT_HALF_HEIGHT = (TANK_HEIGHT - CAMERA_FIT_BOTTOM_Y) / 2;
const CAMERA_FIT_CENTRE_OFFSET_Y = (TANK_HEIGHT + CAMERA_FIT_BOTTOM_Y) / 2 - TANK_HEIGHT / 2;

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Write the orbit target — the water-volume centre — into `out`. */
export function tankCameraTarget(out: THREE.Vector3): THREE.Vector3 {
  return out.set(0, TANK_HEIGHT / 2, 0);
}

function safeMargin(margin: number): number {
  return Number.isFinite(margin) && margin >= 0 ? margin : CAMERA_GLASS_MARGIN;
}

/**
 * Distance from the target (tank centre) to where a ray in `direction`
 * exits the glass box. `direction` need not be normalised; a zero or
 * non-finite direction has no exit (Infinity). This is the
 * direction-aware quantity a scalar minDistance cannot express: a
 * ray aimed at a corner stays "inside" until the corner distance
 * (≈6.55), so any scalar bound below that can still sit inside the
 * glass at diagonal azimuths.
 */
export function glassExitDistance(direction: THREE.Vector3): number {
  return glassExitDistanceFromComponents(direction.x, direction.y, direction.z);
}

/** Scalar core of `glassExitDistance` — allocation-free, so the
 *  per-frame clamp can call it directly without a scratch vector. */
function glassExitDistanceFromComponents(dx: number, dy: number, dz: number): number {
  const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (!Number.isFinite(length) || length <= 0) {
    return Infinity;
  }
  const nx = Math.abs(dx) / length;
  const ny = Math.abs(dy) / length;
  const nz = Math.abs(dz) / length;
  const exitX = nx > 0 ? TANK_WIDTH / 2 / nx : Infinity;
  const exitY = ny > 0 ? TANK_HEIGHT / 2 / ny : Infinity;
  const exitZ = nz > 0 ? TANK_DEPTH / 2 / nz : Infinity;
  return Math.min(exitX, exitY, exitZ);
}

function minimumOutsideGlassDistanceFromComponents(
  dx: number,
  dy: number,
  dz: number,
  margin: number,
): number {
  const exit = glassExitDistanceFromComponents(dx, dy, dz);
  return Number.isFinite(exit) ? exit + safeMargin(margin) : exit;
}

/** Minimum camera distance along `direction` that keeps the camera
 *  outside the glass: exit distance plus the glass margin. */
export function minimumOutsideGlassDistance(
  direction: THREE.Vector3,
  margin: number = CAMERA_GLASS_MARGIN,
): number {
  const exit = glassExitDistance(direction);
  return Number.isFinite(exit) ? exit + safeMargin(margin) : exit;
}

/**
 * True when `position` is at least the outside-glass minimum along its
 * direction from `target` (default margin: CAMERA_GLASS_MARGIN).
 */
export function isCameraOutsideGlass(
  position: THREE.Vector3,
  target: THREE.Vector3,
  margin: number = CAMERA_GLASS_MARGIN,
): boolean {
  const dx = position.x - target.x;
  const dy = position.y - target.y;
  const dz = position.z - target.z;
  const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (!Number.isFinite(length) || length <= 0) {
    return false;
  }
  const exit = glassExitDistanceFromComponents(dx, dy, dz) + safeMargin(margin);
  // Epsilon absorbs float rounding when a camera was pushed to
  // exactly the minimum distance along its ray.
  return length + 1e-6 >= exit;
}

function safeAspect(aspect: number): number {
  return Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
}

function safeFovDegrees(fovDegrees: number): number {
  return Number.isFinite(fovDegrees) && fovDegrees > 5 && fovDegrees < 170
    ? fovDegrees
    : CAMERA_FOV_DEGREES;
}

/**
 * Smallest camera distance at which the whole visual tank box (glass +
 * plinth) fits the frustum from the given azimuth/polar (degrees;
 * defaults to the starting view), times CAMERA_FIT_MARGIN. Landscape
 * aspects are height-limited (whole tank visible); portrait aspects
 * are width-limited (fit by width). Pure scalar corner projection —
 * allocation-free, safe to call on resize.
 */
export function fitCameraDistance(
  aspect: number,
  fovDegrees: number = CAMERA_FOV_DEGREES,
  azimuthDegrees: number = CAMERA_START_AZIMUTH_DEGREES,
  polarDegrees: number = CAMERA_START_POLAR_DEGREES,
): number {
  const tanHalfY = Math.tan(toRadians(safeFovDegrees(fovDegrees)) / 2);
  const tanHalfX = tanHalfY * safeAspect(aspect);
  const azimuth = toRadians(
    Number.isFinite(azimuthDegrees) ? azimuthDegrees : CAMERA_START_AZIMUTH_DEGREES,
  );
  const polar = toRadians(
    Number.isFinite(polarDegrees) ? polarDegrees : CAMERA_START_POLAR_DEGREES,
  );
  const sinAz = Math.sin(azimuth);
  const cosAz = Math.cos(azimuth);
  const sinPol = Math.sin(polar);
  const cosPol = Math.cos(polar);
  // Screen-right for this azimuth (OrbitControls convention).
  const rightX = cosAz;
  const rightZ = -sinAz;
  // Unit vector from target to camera.
  const dirX = sinPol * sinAz;
  const dirY = cosPol;
  const dirZ = sinPol * cosAz;
  // Screen-up = dir × right (right.y = 0; both unit/perpendicular).
  const upX = dirY * rightZ;
  const upY = dirZ * rightX - dirX * rightZ;
  const upZ = -dirY * rightX;
  let required = 0;
  for (let ix = 0; ix < 2; ix += 1) {
    const sx = ix === 0 ? -1 : 1;
    for (let iy = 0; iy < 2; iy += 1) {
      const sy = iy === 0 ? -1 : 1;
      for (let iz = 0; iz < 2; iz += 1) {
        const sz = iz === 0 ? -1 : 1;
        const cx = sx * CAMERA_FIT_HALF_WIDTH;
        const cy = sy * CAMERA_FIT_HALF_HEIGHT + CAMERA_FIT_CENTRE_OFFSET_Y;
        const cz = sz * CAMERA_FIT_HALF_DEPTH;
        const screenX = cx * rightX + cz * rightZ;
        const screenY = cx * upX + cy * upY + cz * upZ;
        const toward = cx * dirX + cy * dirY + cz * dirZ;
        const neededX = toward + (Math.abs(screenX) * CAMERA_FIT_MARGIN) / tanHalfX;
        const neededY = toward + (Math.abs(screenY) * CAMERA_FIT_MARGIN) / tanHalfY;
        required = Math.max(required, neededX, neededY);
      }
    }
  }
  return required;
}

/** Finite zoom-out bound for an aspect: a multiple of its fit distance. */
export function maxCameraDistanceForAspect(
  aspect: number,
  fovDegrees: number = CAMERA_FOV_DEGREES,
): number {
  return fitCameraDistance(aspect, fovDegrees) * CAMERA_MAX_DISTANCE_MULTIPLIER;
}

/**
 * Write the starting camera position for `aspect` into `out`: start
 * azimuth/polar from the target at the fit distance. Allocation-free.
 */
export function cameraStartPosition(
  aspect: number,
  fovDegrees: number,
  target: THREE.Vector3,
  out: THREE.Vector3,
): THREE.Vector3 {
  const azimuth = toRadians(CAMERA_START_AZIMUTH_DEGREES);
  const polar = toRadians(CAMERA_START_POLAR_DEGREES);
  const distance = fitCameraDistance(aspect, fovDegrees);
  return out.set(
    target.x + distance * Math.sin(polar) * Math.sin(azimuth),
    target.y + distance * Math.cos(polar),
    target.z + distance * Math.sin(polar) * Math.cos(azimuth),
  );
}

/** Push `position` out along its direction from `target` until it
 *  satisfies the outside-glass minimum. Returns true if it moved. */
export function ensureCameraOutsideGlass(
  position: THREE.Vector3,
  target: THREE.Vector3,
  margin: number = CAMERA_GLASS_MARGIN,
): boolean {
  const dx = position.x - target.x;
  const dy = position.y - target.y;
  const dz = position.z - target.z;
  const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const minDistance = minimumOutsideGlassDistanceFromComponents(dx, dy, dz, margin);
  if (!Number.isFinite(length) || length <= 0 || !Number.isFinite(minDistance)) {
    // Degenerate direction: park the camera at the start direction.
    const polar = toRadians(CAMERA_START_POLAR_DEGREES);
    const fallback = Number.isFinite(minDistance) ? minDistance : TANK_WIDTH;
    position.set(
      target.x,
      target.y + fallback * Math.cos(polar),
      target.z + fallback * Math.sin(polar),
    );
    return true;
  }
  if (length >= minDistance) {
    return false;
  }
  const scale = minDistance / length;
  position.set(target.x + dx * scale, target.y + dy * scale, target.z + dz * scale);
  return true;
}

/** Push `position` out to the fit distance for `aspect` if it is
 *  closer (e.g. after resizing landscape → portrait). Returns true
 *  if it moved. Never pulls the camera in. */
export function ensureCameraFitDistance(
  position: THREE.Vector3,
  target: THREE.Vector3,
  aspect: number,
  fovDegrees: number = CAMERA_FOV_DEGREES,
): boolean {
  const dx = position.x - target.x;
  const dy = position.y - target.y;
  const dz = position.z - target.z;
  const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
  // Fit from the camera's current orientation (clamped to the arc, so
  // a resize pushes out just enough for the view the kid actually has).
  const azimuthDeg =
    length > 0
      ? Math.max(
          CAMERA_MIN_AZIMUTH_DEGREES,
          Math.min(CAMERA_MAX_AZIMUTH_DEGREES, (Math.atan2(dx, dz) * 180) / Math.PI),
        )
      : CAMERA_START_AZIMUTH_DEGREES;
  const polarDeg =
    length > 0
      ? Math.max(
          CAMERA_MIN_POLAR_DEGREES,
          Math.min(
            CAMERA_MAX_POLAR_DEGREES,
            (Math.acos(Math.max(-1, Math.min(1, dy / length))) * 180) / Math.PI,
          ),
        )
      : CAMERA_START_POLAR_DEGREES;
  const fit = fitCameraDistance(aspect, fovDegrees, azimuthDeg, polarDeg);
  if (!Number.isFinite(length) || length <= 0) {
    cameraStartPosition(aspect, fovDegrees, target, position);
    return true;
  }
  if (length >= fit) {
    return false;
  }
  const scale = fit / length;
  position.set(target.x + dx * scale, target.y + dy * scale, target.z + dz * scale);
  return true;
}

/** Structural `matchMedia('(prefers-reduced-motion: reduce)')` surface. */
export interface ReducedMotionQueryLike {
  readonly matches: boolean;
  addEventListener(type: 'change', listener: (event: { matches: boolean }) => void): void;
  removeEventListener(type: 'change', listener: (event: { matches: boolean }) => void): void;
}

export interface TankCameraRigOptions {
  /** Initial viewport aspect (width / height); defaults to the camera's. */
  aspect?: number;
  /** Reduced-motion query; live-updates damping on change. */
  reducedMotionQuery?: ReducedMotionQueryLike;
  /** One-shot reduced-motion flag when no query is supplied. */
  initialReducedMotion?: boolean;
}

/**
 * Constrained OrbitControls rig for the tank camera (#22). Implements
 * `Entity`: the render loop calls `update()` every frame (damping
 * applied before render), and `dispose()` removes every listener
 * OrbitControls attached. The per-frame minimum distance is
 * direction-aware — recomputed from the current camera direction as
 * glass-exit + CAMERA_GLASS_MARGIN — and re-asserted after
 * `controls.update()` so no frame can render from inside the glass.
 */
export class TankCameraRig implements Entity {
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  /** Orbit target: the water-volume centre. */
  readonly target: THREE.Vector3 = tankCameraTarget(new THREE.Vector3());
  readonly #scratch = new THREE.Vector3();
  readonly #reducedMotionQuery: ReducedMotionQueryLike | undefined;
  #aspect: number;
  #disposed = false;

  readonly #handleReducedMotionChange = (event: { matches: boolean }): void => {
    this.controls.enableDamping = !event.matches;
  };

  constructor(
    camera: THREE.PerspectiveCamera,
    domElement: HTMLElement,
    options: TankCameraRigOptions = {},
  ) {
    this.camera = camera;
    this.camera.fov = CAMERA_FOV_DEGREES;
    this.#aspect = safeAspect(options.aspect ?? camera.aspect);
    this.camera.aspect = this.#aspect;
    this.camera.updateProjectionMatrix();

    this.controls = new OrbitControls(camera, domElement);
    this.controls.target.copy(this.target);
    this.controls.enablePan = false;
    this.controls.minAzimuthAngle = toRadians(CAMERA_MIN_AZIMUTH_DEGREES);
    this.controls.maxAzimuthAngle = toRadians(CAMERA_MAX_AZIMUTH_DEGREES);
    this.controls.minPolarAngle = toRadians(CAMERA_MIN_POLAR_DEGREES);
    this.controls.maxPolarAngle = toRadians(CAMERA_MAX_POLAR_DEGREES);
    this.controls.maxDistance = maxCameraDistanceForAspect(this.#aspect);
    this.#syncMinimumDistance();

    const reduced = options.reducedMotionQuery?.matches ?? options.initialReducedMotion;
    this.controls.enableDamping = !reduced;
    this.#reducedMotionQuery = options.reducedMotionQuery;
    this.#reducedMotionQuery?.addEventListener('change', this.#handleReducedMotionChange);

    this.frameTank(this.#aspect);
  }

  get isDisposed(): boolean {
    return this.#disposed;
  }

  /** Current viewport aspect last applied to the rig. */
  get aspect(): number {
    return this.#aspect;
  }

  /** Recompute the direction-aware minimum distance from the current
   *  camera direction (scratch vector reused — no allocation). */
  readonly #syncMinimumDistance = (): void => {
    this.#scratch.copy(this.camera.position).sub(this.target);
    if (this.#scratch.lengthSq() > 0) {
      this.controls.minDistance = minimumOutsideGlassDistance(this.#scratch);
    }
  };

  /** Frame the whole tank for `aspect` from the starting view. */
  frameTank(aspect: number = this.#aspect): void {
    if (this.#disposed) {
      return;
    }
    this.#aspect = safeAspect(aspect);
    this.camera.aspect = this.#aspect;
    this.camera.fov = CAMERA_FOV_DEGREES;
    this.camera.updateProjectionMatrix();
    this.controls.maxDistance = maxCameraDistanceForAspect(this.#aspect);
    cameraStartPosition(this.#aspect, CAMERA_FOV_DEGREES, this.target, this.camera.position);
    this.camera.lookAt(this.target);
    this.#syncMinimumDistance();
    this.controls.update();
  }

  /** Apply a new viewport aspect (resize): update projection and the
   *  zoom-out bound, and push the camera out to the new fit distance
   *  along its current direction if the narrower aspect no longer
   *  fits. The next `update()` enforces all bounds before render. */
  setViewportAspect(aspect: number): void {
    if (this.#disposed) {
      return;
    }
    this.#aspect = safeAspect(aspect);
    this.camera.aspect = this.#aspect;
    this.camera.updateProjectionMatrix();
    this.controls.maxDistance = maxCameraDistanceForAspect(this.#aspect);
    ensureCameraFitDistance(this.camera.position, this.target, this.#aspect, CAMERA_FOV_DEGREES);
  }

  /** Enable/disable damping explicitly (Phase 1 reduced-motion path
   *  when no live media query is supplied). */
  setReducedMotion(reduced: boolean): void {
    if (this.#disposed) {
      return;
    }
    this.controls.enableDamping = !reduced;
  }

  update(): void {
    if (this.#disposed) {
      return;
    }
    this.#syncMinimumDistance();
    this.controls.update();
    ensureCameraOutsideGlass(this.camera.position, this.target);
  }

  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    this.#reducedMotionQuery?.removeEventListener('change', this.#handleReducedMotionChange);
    this.controls.dispose();
  }
}
