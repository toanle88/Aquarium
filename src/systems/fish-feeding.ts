import { SAFE_FLOOR_Y } from '@/core/constants.ts';
import { clampDeltaSeconds } from '@/core/render-loop.ts';

/** Maximum number of pellets one tap may request from the pool. */
export const FEED_PELLETS_PER_TAP = 3;
/** Fixed cap for the reusable pellet pool. */
export const FEED_PELLET_POOL_SIZE = 18;
/** Fixed cap for reusable celebration particles. */
export const FEED_PARTICLE_POOL_SIZE = 24;
/** Slow, calming descent in world units per second. */
export const FEED_PELLET_SINK_SPEED = 0.42;
/** Fish may claim pellets within this 3D distance. */
export const FEED_SEEK_RADIUS = 3.5;
/** Fish eat a claimed pellet when they reach this 3D distance. */
export const FEED_EAT_RADIUS = 0.72;

export interface FeedingPelletState {
  id: number;
  active: boolean;
  x: number;
  y: number;
  z: number;
  ageSeconds: number;
  claimedFishId: string | null;
}

export interface FeedingFishState {
  id: string;
  x: number;
  y: number;
  z: number;
}

export function createFeedingPelletState(id: number): FeedingPelletState {
  return {
    id,
    active: false,
    x: 0,
    y: SAFE_FLOOR_Y,
    z: 0,
    ageSeconds: 0,
    claimedFishId: null,
  };
}

/** Activate a pooled pellet at a previously validated spawn point. */
export function activateFeedingPellet(
  pellet: FeedingPelletState,
  x: number,
  y: number,
  z: number,
): void {
  pellet.active = true;
  pellet.x = x;
  pellet.y = y;
  pellet.z = z;
  pellet.ageSeconds = 0;
  pellet.claimedFishId = null;
}

/** Return a pellet to its pool without allocating or retaining a fish id. */
export function releaseFeedingPellet(pellet: FeedingPelletState): void {
  pellet.active = false;
  pellet.ageSeconds = 0;
  pellet.claimedFishId = null;
}

/** Advance one active pellet. Returns true when it reaches the safe floor. */
export function advanceFeedingPellet(
  pellet: FeedingPelletState,
  deltaSeconds: number,
  floorY = SAFE_FLOOR_Y,
): boolean {
  if (!pellet.active) {
    return false;
  }
  const step = clampDeltaSeconds(deltaSeconds);
  pellet.ageSeconds += step;
  pellet.y -= FEED_PELLET_SINK_SPEED * step;
  if (pellet.y <= floorY) {
    pellet.y = floorY;
    return true;
  }
  return false;
}

function distanceSquared(fish: FeedingFishState, pellet: FeedingPelletState): number {
  const dx = fish.x - pellet.x;
  const dy = fish.y - pellet.y;
  const dz = fish.z - pellet.z;
  return dx * dx + dy * dy + dz * dz;
}

/** Find the nearest active, unclaimed pellet without creating an array. */
export function findNearestAvailablePellet(
  fish: FeedingFishState,
  pellets: readonly FeedingPelletState[],
  seekRadius = FEED_SEEK_RADIUS,
): number {
  const maxDistanceSquared = seekRadius * seekRadius;
  let nearestIndex = -1;
  let nearestDistanceSquared = maxDistanceSquared;
  for (let index = 0; index < pellets.length; index += 1) {
    const pellet = pellets[index];
    if (!pellet.active || pellet.claimedFishId !== null) {
      continue;
    }
    const currentDistanceSquared = distanceSquared(fish, pellet);
    if (currentDistanceSquared <= nearestDistanceSquared) {
      nearestIndex = index;
      nearestDistanceSquared = currentDistanceSquared;
    }
  }
  return nearestIndex;
}

/** Claim only an active, unclaimed pellet; repeated claims are harmless. */
export function claimFeedingPellet(pellet: FeedingPelletState, fishId: string): boolean {
  if (!pellet.active || pellet.claimedFishId !== null) {
    return pellet.claimedFishId === fishId;
  }
  pellet.claimedFishId = fishId;
  return true;
}

export function isWithinFeedingEatRadius(
  fish: FeedingFishState,
  pellet: FeedingPelletState,
  eatRadius = FEED_EAT_RADIUS,
): boolean {
  return (
    pellet.active &&
    pellet.claimedFishId === fish.id &&
    distanceSquared(fish, pellet) <= eatRadius * eatRadius
  );
}

/** Complete a claimed eat and release the pellet for reuse. */
export function completeFeedingEat(pellet: FeedingPelletState, fishId: string): boolean {
  if (!pellet.active || pellet.claimedFishId !== fishId) {
    return false;
  }
  releaseFeedingPellet(pellet);
  return true;
}
