import {
  SAFE_FLOOR_Y,
  SAFE_HALF_DEPTH,
  SAFE_HALF_WIDTH,
  SAFE_SURFACE_Y,
} from '@/core/constants.ts';
import { clampDeltaSeconds } from '@/core/render-loop.ts';
import type { FishSwimProfile } from '@/types/index.ts';

const EPSILON = 0.000001;

/** The centre-position limits after accounting for the rendered body. */
export interface FishMovementBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

/** Mutable numeric state reused by the steering hot loop. */
export interface FishSteeringState {
  x: number;
  y: number;
  z: number;
  velocityX: number;
  velocityY: number;
  velocityZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetAgeSeconds: number;
}

/** A reusable external point that temporarily overrides wandering. */
export interface FishSteeringTarget {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface FishSteeringTuning {
  targetReachDistance: number;
  targetLifetimeSeconds: number;
  wallAvoidanceDistance: number;
  wallAvoidanceStrength: number;
}

export const DEFAULT_FISH_STEERING_TUNING: Readonly<FishSteeringTuning> = {
  targetReachDistance: 0.35,
  targetLifetimeSeconds: 8,
  wallAvoidanceDistance: 1.25,
  wallAvoidanceStrength: 1.5,
};

/**
 * Derive centre-position bounds from the shared safe volume and a fish's
 * conservative half-extents. This is called at spawn time, not per frame.
 */
export function getFishMovementBounds(
  bodyExtent: FishSwimProfile['bodyExtent'],
): FishMovementBounds {
  return {
    minX: -SAFE_HALF_WIDTH + bodyExtent.x,
    maxX: SAFE_HALF_WIDTH - bodyExtent.x,
    minY: SAFE_FLOOR_Y + bodyExtent.y,
    maxY: SAFE_SURFACE_Y - bodyExtent.y,
    minZ: -SAFE_HALF_DEPTH + bodyExtent.z,
    maxZ: SAFE_HALF_DEPTH - bodyExtent.z,
  };
}

function randomBetween(min: number, max: number, random: () => number): number {
  const sample = random();
  const normalized = Number.isFinite(sample) ? Math.min(Math.max(sample, 0), 0.999999) : 0.5;
  return min + (max - min) * normalized;
}

/** Select a new in-bounds wander target without allocating. */
export function reselectWanderTarget(
  state: FishSteeringState,
  bounds: FishMovementBounds,
  random: () => number,
): void {
  state.targetX = randomBetween(bounds.minX, bounds.maxX, random);
  state.targetY = randomBetween(bounds.minY, bounds.maxY, random);
  state.targetZ = randomBetween(bounds.minZ, bounds.maxZ, random);
  state.targetAgeSeconds = 0;
}

export function createFishSteeringState(
  x: number,
  y: number,
  z: number,
  bounds: FishMovementBounds,
  random: () => number = Math.random,
): FishSteeringState {
  const state: FishSteeringState = {
    x: Math.min(Math.max(x, bounds.minX), bounds.maxX),
    y: Math.min(Math.max(y, bounds.minY), bounds.maxY),
    z: Math.min(Math.max(z, bounds.minZ), bounds.maxZ),
    velocityX: 0,
    velocityY: 0,
    velocityZ: 0,
    targetX: 0,
    targetY: 0,
    targetZ: 0,
    targetAgeSeconds: 0,
  };
  reselectWanderTarget(state, bounds, random);
  return state;
}

function wallAvoidance(
  position: number,
  min: number,
  max: number,
  distance: number,
  strength: number,
): number {
  const fromMin = position - min;
  const fromMax = max - position;
  let force = 0;
  if (fromMin < distance) {
    force += ((distance - fromMin) / distance) * strength;
  }
  if (fromMax < distance) {
    force -= ((distance - fromMax) / distance) * strength;
  }
  return force;
}

/**
 * Advance one fish's pure steering state. `dt` is defensively clamped even
 * though RenderLoop already supplies a clamped value. No objects or arrays
 * are created by this function.
 */
export function updateFishSteering(
  state: FishSteeringState,
  dt: number,
  bounds: FishMovementBounds,
  profile: FishSwimProfile,
  tuning: FishSteeringTuning = DEFAULT_FISH_STEERING_TUNING,
  random: () => number = Math.random,
  speedScale = 1,
  externalTarget?: FishSteeringTarget,
): void {
  const step = clampDeltaSeconds(dt);
  const safeSpeedScale = Number.isFinite(speedScale) ? Math.min(Math.max(speedScale, 0), 1) : 1;
  const maxSpeed = profile.maxSpeed * safeSpeedScale;
  state.targetAgeSeconds += step;

  const targetX = externalTarget?.x ?? state.targetX;
  const targetY = externalTarget?.y ?? state.targetY;
  const targetZ = externalTarget?.z ?? state.targetZ;
  const targetDeltaX = targetX - state.x;
  const targetDeltaY = targetY - state.y;
  const targetDeltaZ = targetZ - state.z;
  const targetDistanceSquared =
    targetDeltaX * targetDeltaX + targetDeltaY * targetDeltaY + targetDeltaZ * targetDeltaZ;
  if (
    externalTarget === undefined &&
    (targetDistanceSquared <= tuning.targetReachDistance * tuning.targetReachDistance ||
      state.targetAgeSeconds >= tuning.targetLifetimeSeconds)
  ) {
    reselectWanderTarget(state, bounds, random);
  }

  const nextTargetX = externalTarget?.x ?? state.targetX;
  const nextTargetY = externalTarget?.y ?? state.targetY;
  const nextTargetZ = externalTarget?.z ?? state.targetZ;
  const nextTargetDeltaX = nextTargetX - state.x;
  const nextTargetDeltaY = nextTargetY - state.y;
  const nextTargetDeltaZ = nextTargetZ - state.z;
  const nextTargetDistance = Math.sqrt(
    nextTargetDeltaX * nextTargetDeltaX +
      nextTargetDeltaY * nextTargetDeltaY +
      nextTargetDeltaZ * nextTargetDeltaZ,
  );

  let desiredX = 0;
  let desiredY = 0;
  let desiredZ = 0;
  if (nextTargetDistance > EPSILON) {
    desiredX = (nextTargetDeltaX / nextTargetDistance) * maxSpeed;
    desiredY = (nextTargetDeltaY / nextTargetDistance) * maxSpeed;
    desiredZ = (nextTargetDeltaZ / nextTargetDistance) * maxSpeed;
  }

  const wallDistance = Math.max(tuning.wallAvoidanceDistance, EPSILON);
  desiredX += wallAvoidance(
    state.x,
    bounds.minX,
    bounds.maxX,
    wallDistance,
    tuning.wallAvoidanceStrength,
  );
  desiredY += wallAvoidance(
    state.y,
    bounds.minY,
    bounds.maxY,
    wallDistance,
    tuning.wallAvoidanceStrength,
  );
  desiredZ += wallAvoidance(
    state.z,
    bounds.minZ,
    bounds.maxZ,
    wallDistance,
    tuning.wallAvoidanceStrength,
  );

  const desiredLength = Math.sqrt(desiredX * desiredX + desiredY * desiredY + desiredZ * desiredZ);
  if (desiredLength > maxSpeed) {
    const desiredScale = maxSpeed / desiredLength;
    desiredX *= desiredScale;
    desiredY *= desiredScale;
    desiredZ *= desiredScale;
  }

  const currentSpeed = Math.sqrt(
    state.velocityX * state.velocityX +
      state.velocityY * state.velocityY +
      state.velocityZ * state.velocityZ,
  );
  const desiredSpeed = Math.sqrt(desiredX * desiredX + desiredY * desiredY + desiredZ * desiredZ);
  if (desiredSpeed <= EPSILON) {
    state.velocityX = 0;
    state.velocityY = 0;
    state.velocityZ = 0;
  } else if (currentSpeed <= EPSILON || step <= 0) {
    state.velocityX = desiredX;
    state.velocityY = desiredY;
    state.velocityZ = desiredZ;
  } else {
    const currentDirectionX = state.velocityX / currentSpeed;
    const currentDirectionY = state.velocityY / currentSpeed;
    const currentDirectionZ = state.velocityZ / currentSpeed;
    const desiredDirectionX = desiredX / desiredSpeed;
    const desiredDirectionY = desiredY / desiredSpeed;
    const desiredDirectionZ = desiredZ / desiredSpeed;
    const dot = Math.min(
      Math.max(
        currentDirectionX * desiredDirectionX +
          currentDirectionY * desiredDirectionY +
          currentDirectionZ * desiredDirectionZ,
        -1,
      ),
      1,
    );
    const angle = Math.acos(dot);
    const blend = angle <= EPSILON ? 1 : Math.min(1, (profile.maxTurnRate * step) / angle);
    let directionX = currentDirectionX + (desiredDirectionX - currentDirectionX) * blend;
    let directionY = currentDirectionY + (desiredDirectionY - currentDirectionY) * blend;
    let directionZ = currentDirectionZ + (desiredDirectionZ - currentDirectionZ) * blend;
    const directionLength = Math.sqrt(
      directionX * directionX + directionY * directionY + directionZ * directionZ,
    );
    if (directionLength > EPSILON) {
      directionX /= directionLength;
      directionY /= directionLength;
      directionZ /= directionLength;
    }
    state.velocityX = directionX * desiredSpeed;
    state.velocityY = directionY * desiredSpeed;
    state.velocityZ = directionZ * desiredSpeed;
  }

  state.x += state.velocityX * step;
  state.y += state.velocityY * step;
  state.z += state.velocityZ * step;

  const clampedX = Math.min(Math.max(state.x, bounds.minX), bounds.maxX);
  const clampedY = Math.min(Math.max(state.y, bounds.minY), bounds.maxY);
  const clampedZ = Math.min(Math.max(state.z, bounds.minZ), bounds.maxZ);
  if (clampedX !== state.x) {
    state.velocityX = 0;
  }
  if (clampedY !== state.y) {
    state.velocityY = 0;
  }
  if (clampedZ !== state.z) {
    state.velocityZ = 0;
  }
  state.x = clampedX;
  state.y = clampedY;
  state.z = clampedZ;
}
