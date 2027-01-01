import { SAFE_SURFACE_Y } from '@/core/constants.ts';
import { clampDeltaSeconds } from '@/core/render-loop.ts';

/**
 * Idle pearl economy (issue #57, Phase 3): pure generation, lifecycle,
 * and tap-hit rules for the pooled pearl bubbles. Rendering/interaction
 * wiring lives in `src/entities/pearls.ts`; these functions are the
 * Vitest-covered math (repo rule: never unit-test Three.js rendering).
 * Tuning numbers are recorded in docs/specs/economy.md.
 */

/** Fixed cap for the reusable pearl pool (like the pellet pool, #40). */
export const PEARL_POOL_SIZE = 12;
/** A pearl auto-collects ("floats into the wallet") after this long. */
export const PEARL_AUTO_COLLECT_DELAY_SECONDS = 12;
/** Gentle upward drift of a floating pearl, world units per second. */
export const PEARL_RISE_SPEED = 0.35;
/** Rise-speed factor under `prefers-reduced-motion` (calmer, still alive). */
export const PEARL_REDUCED_MOTION_RISE_SCALE = 0.25;
/** Kid-proof tap forgiveness: a tap ray passing within this distance of
 *  a pearl centre counts as tapping the pearl (world units). */
export const PEARL_TAP_RADIUS = 0.6;
/** Happy Tank multiplier floor: no placed decorations (Phase 3 baseline,
 *  now the minimum of the live Phase 4 formula in
 *  `happyTankMultiplierForPlacedCount` — see docs/specs/economy.md). */
export const HAPPY_TANK_BASE_MULTIPLIER = 1;
/** Bonus multiplier granted per confirmed placed decoration (#74).
 *  Inventory and preview/ghost items never count — only decorations
 *  confirmed into the save raise the tank. */
export const HAPPY_TANK_MULTIPLIER_PER_PLACED_DECORATION = 0.25;
/** Happy Tank multiplier cap (#74), aligned with the HUD's 3-heart
 *  meter: `happyTankHeartsForMultiplier` rounds the multiplier, so
 *  ×3 fills every heart and nothing beyond it is earnable. */
export const HAPPY_TANK_MAX_MULTIPLIER = 3;

/**
 * Live Happy Tank multiplier for a count of confirmed placed
 * decorations: `min(3, 1 + 0.25 × count)` — never below ×1, so
 * storing a decoration removes only its bonus and can never claw
 * back pearls already banked (zero-stress). With the HUD meter
 * rounding the multiplier to hearts: 0 placed → ×1 (1 heart),
 * 2 placed → ×1.5 (2 hearts), 6 placed → ×2.5 (3 hearts), and the
 * cap is reached at 8 placed. Invalid (non-finite/negative) counts
 * fall back to the ×1 floor; fractional counts floor to whole
 * decorations.
 */
export function happyTankMultiplierForPlacedCount(placedCount: number): number {
  if (!Number.isFinite(placedCount) || placedCount <= 0) {
    return HAPPY_TANK_BASE_MULTIPLIER;
  }
  const bonus = HAPPY_TANK_MULTIPLIER_PER_PLACED_DECORATION * Math.floor(placedCount);
  return Math.min(HAPPY_TANK_MAX_MULTIPLIER, HAPPY_TANK_BASE_MULTIPLIER + bonus);
}

/** One pooled pearl's pure state (no Three.js objects in systems/). */
export interface PearlState {
  id: number;
  active: boolean;
  x: number;
  y: number;
  z: number;
  ageSeconds: number;
}

/** Fractional generation credit: whole pearls spawn, remainders persist. */
export interface PearlEconomyState {
  /** Earned-but-not-yet-spawned pearls (fractional). Never negative. */
  credit: number;
}

/** Plain 3D point/vector surface (Three.js vectors satisfy it). */
export interface PearlPoint {
  x: number;
  y: number;
  z: number;
}

export function createPearlState(id: number): PearlState {
  return { id, active: false, x: 0, y: 0, z: 0, ageSeconds: 0 };
}

export function createPearlEconomyState(): PearlEconomyState {
  return { credit: 0 };
}

/** Activate a pooled pearl at a validated safe-volume spawn point. */
export function activatePearl(pearl: PearlState, x: number, y: number, z: number): void {
  pearl.active = true;
  pearl.x = x;
  pearl.y = y;
  pearl.z = z;
  pearl.ageSeconds = 0;
}

/** Return a pearl to its pool (collected by tap or auto-collect). */
export function releasePearl(pearl: PearlState): void {
  pearl.active = false;
  pearl.ageSeconds = 0;
}

/**
 * Advance one active pearl: rise gently (clamped at the safe surface)
 * and age it. Returns true when it has reached the auto-collect delay
 * and should be collected. Inactive pearls never advance; invalid
 * speeds/delays fall back to the recorded defaults.
 */
export function advancePearl(
  pearl: PearlState,
  deltaSeconds: number,
  riseSpeed: number = PEARL_RISE_SPEED,
  autoCollectDelaySeconds: number = PEARL_AUTO_COLLECT_DELAY_SECONDS,
): boolean {
  if (!pearl.active) {
    return false;
  }
  const step = clampDeltaSeconds(deltaSeconds);
  const safeRise = Number.isFinite(riseSpeed) && riseSpeed >= 0 ? riseSpeed : PEARL_RISE_SPEED;
  const safeDelay =
    Number.isFinite(autoCollectDelaySeconds) && autoCollectDelaySeconds >= 0
      ? autoCollectDelaySeconds
      : PEARL_AUTO_COLLECT_DELAY_SECONDS;
  pearl.ageSeconds += step;
  pearl.y += safeRise * step;
  if (pearl.y > SAFE_SURFACE_Y) {
    pearl.y = SAFE_SURFACE_Y;
  }
  return pearl.ageSeconds >= safeDelay;
}

function safeNonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * Advance generation by one frame and return how many whole pearls the
 * caller may spawn now (bounded by free pool slots).
 *
 * Credit accrues fractionally at
 * `earnRatePerMinute × multiplier` pearls per minute — no partial
 * pearls ever spawn. While the pool is full the credit is clamped to
 * one pending pearl: excess is calmly discarded so a freed slot never
 * bursts and credit never grows unbounded (the pool is already full
 * of waiting pearls; this is a bonus, never a penalty). Invalid
 * (non-finite/negative) rates or multipliers contribute nothing, and
 * `dt` is clamped like every other system, so a hidden tab or a long
 * stall can never mint a burst of pearls.
 */
export function advancePearlGeneration(
  state: PearlEconomyState,
  earnRatePerMinute: number,
  multiplier: number,
  deltaSeconds: number,
  activePearlCount: number,
  poolSize: number = PEARL_POOL_SIZE,
): number {
  if (!Number.isFinite(state.credit) || state.credit < 0) {
    state.credit = 0;
  }
  const step = clampDeltaSeconds(deltaSeconds);
  state.credit += (safeNonNegative(earnRatePerMinute) * safeNonNegative(multiplier) * step) / 60;

  const safePoolSize = Number.isFinite(poolSize) && poolSize > 0 ? poolSize : PEARL_POOL_SIZE;
  const safeActiveCount =
    Number.isFinite(activePearlCount) && activePearlCount > 0 ? activePearlCount : 0;
  const freeSlots = Math.max(0, Math.floor(safePoolSize - safeActiveCount));
  const spawned = Math.min(Math.floor(state.credit), freeSlots);
  state.credit -= spawned;
  if (safeActiveCount + spawned >= safePoolSize) {
    state.credit = Math.min(state.credit, 1);
  }
  return spawned;
}

/** Sum per-fish earn rates; invalid (non-finite/negative) rates count 0. */
export function totalEarnRatePerMinute(
  definitions: readonly { earnRatePerMinute: number }[],
): number {
  let total = 0;
  for (const definition of definitions) {
    total += safeNonNegative(definition.earnRatePerMinute);
  }
  return total;
}

/**
 * Find the pearl a tap ray grazes: the active pearl whose centre comes
 * closest to the ray, provided that closest approach is within
 * `tapRadius` (and in front of the ray origin). Returns the pool index
 * or -1 on a miss. Pure math over plain points — the entity layer pays
 * the Three.js raycast and passes the ray's origin/direction here.
 */
export function findPearlAtTap(
  pearls: readonly PearlState[],
  origin: PearlPoint,
  direction: PearlPoint,
  tapRadius: number = PEARL_TAP_RADIUS,
): number {
  const length = Math.sqrt(
    direction.x * direction.x + direction.y * direction.y + direction.z * direction.z,
  );
  if (!Number.isFinite(length) || length === 0) {
    return -1;
  }
  const dirX = direction.x / length;
  const dirY = direction.y / length;
  const dirZ = direction.z / length;
  const safeRadius = Number.isFinite(tapRadius) && tapRadius >= 0 ? tapRadius : PEARL_TAP_RADIUS;
  const maxDistanceSquared = safeRadius * safeRadius;
  let bestIndex = -1;
  let bestDistanceSquared = Number.POSITIVE_INFINITY;
  for (let index = 0; index < pearls.length; index += 1) {
    const pearl = pearls[index];
    if (!pearl.active) {
      continue;
    }
    const offsetX = pearl.x - origin.x;
    const offsetY = pearl.y - origin.y;
    const offsetZ = pearl.z - origin.z;
    const along = offsetX * dirX + offsetY * dirY + offsetZ * dirZ;
    if (along < 0) {
      continue;
    }
    const closestX = origin.x + dirX * along;
    const closestY = origin.y + dirY * along;
    const closestZ = origin.z + dirZ * along;
    const dx = pearl.x - closestX;
    const dy = pearl.y - closestY;
    const dz = pearl.z - closestZ;
    const distanceSquared = dx * dx + dy * dy + dz * dz;
    if (distanceSquared <= maxDistanceSquared && distanceSquared < bestDistanceSquared) {
      bestIndex = index;
      bestDistanceSquared = distanceSquared;
    }
  }
  return bestIndex;
}
