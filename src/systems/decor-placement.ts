import { SAFE_HALF_DEPTH, SAFE_HALF_WIDTH, TANK_FLOOR_Y } from '@/core/constants.ts';
import { getDecorDef } from '@/data/decor-catalog.ts';
import type { DecorInventory, SavedDecoration } from '@/types/index.ts';

/**
 * Pure decoration placement rules (issue #74, Phase 4): floor bounds,
 * circular overlap, the single 45° rotation step, and inventory count
 * transitions. No Three.js, no DOM — the placement controller (#75)
 * and the `TankStore` mutators (#72) consume these functions, and
 * Vitest covers the math (repo rule: never unit-test rendering).
 * Tuning numbers are recorded in docs/specs/aquascaping.md.
 */

/** Minimal catalog surface the placement rules need from a `DecorDef`. */
export interface DecorPlacementDefLike {
  collisionRadius: number;
  defaultScale: number;
}

/** Resolves a saved decoration `type` to its catalog footprint def. */
export type DecorDefResolver = (type: string) => DecorPlacementDefLike | undefined;

/** Centre-position limits for a decoration footprint on the tank floor. */
export interface DecorPlacementBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** The one rotation step used everywhere in decorate mode (preview and
 *  placed items alike): 45° in radians, superseding the old 45°/90° split. */
export const DECOR_ROTATION_STEP_RADIANS = Math.PI / 4;

const TWO_PI = Math.PI * 2;

/** A throwing custom resolver degrades to "unknown type" — the pure
 *  validator never throws out to callers (#74 rework). */
function safeResolveDef(
  resolveDef: DecorDefResolver,
  type: string,
): DecorPlacementDefLike | undefined {
  try {
    return resolveDef(type);
  } catch {
    return undefined;
  }
}

function hasUsableRadius(
  definition: DecorPlacementDefLike | undefined,
): definition is DecorPlacementDefLike {
  return (
    definition !== undefined &&
    definition !== null &&
    Number.isFinite(definition.collisionRadius) &&
    definition.collisionRadius > 0
  );
}

/** The scale the footprint math uses: an explicit positive finite scale
 *  wins; otherwise the def default (then 1) — the same fallback
 *  `DecorEntity` applies to malformed saved scales (#73). */
function effectiveScale(definition: DecorPlacementDefLike, scale?: number): number {
  if (scale !== undefined && Number.isFinite(scale) && scale > 0) {
    return scale;
  }
  return Number.isFinite(definition.defaultScale) && definition.defaultScale > 0
    ? definition.defaultScale
    : 1;
}

/**
 * Scaled circular footprint radius: `collisionRadius × scale`. An
 * unusable def/radius contributes 0 here (callers that must fail
 * closed — the validator — check the radius separately).
 */
export function scaledDecorCollisionRadius(
  definition: DecorPlacementDefLike,
  scale?: number,
): number {
  if (
    definition === undefined ||
    definition === null ||
    !Number.isFinite(definition.collisionRadius) ||
    definition.collisionRadius < 0
  ) {
    return 0;
  }
  return definition.collisionRadius * effectiveScale(definition, scale);
}

/**
 * Floor-bounds clamp region for an item's centre: the safe rectangle
 * shrunk by the scaled collision radius on every side, i.e.
 * `±(SAFE_HALF_WIDTH − r)` / `±(SAFE_HALF_DEPTH − r)`. A footprint
 * inside this region lies entirely within the safe rect and can never
 * cross the glass. Oversized items (scaled radius beyond a safe half
 * extent) collapse their centre range to 0 — calmly pinned, though
 * such an item is still never a *valid* placement (see
 * `isDecorPositionWithinBounds`).
 */
export function getDecorPlacementBounds(
  definition: DecorPlacementDefLike,
  scale?: number,
): DecorPlacementBounds {
  const radius = scaledDecorCollisionRadius(definition, scale);
  const maxX = Math.max(0, SAFE_HALF_WIDTH - radius);
  const maxZ = Math.max(0, SAFE_HALF_DEPTH - radius);
  return { minX: 0 - maxX, maxX, minZ: 0 - maxZ, maxZ };
}

/**
 * Clamp a floor position into the item's placement bounds, pinning
 * `y` to the tank floor so decorations never float. Non-finite
 * coordinates fall back to the centre (0) on that axis. Writes into
 * `out` (a fresh object only when the caller supplies none) so the
 * #75 drag path can reuse one object without per-frame allocations.
 */
export function clampDecorPosition(
  definition: DecorPlacementDefLike,
  scale: number | undefined,
  position: { x: number; y: number; z: number },
  out: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 },
): { x: number; y: number; z: number } {
  // Bounds computed inline (no bounds object) so a reused `out` on
  // the #75 drag path truly allocates nothing.
  const radius = scaledDecorCollisionRadius(definition, scale);
  const maxX = Math.max(0, SAFE_HALF_WIDTH - radius);
  const maxZ = Math.max(0, SAFE_HALF_DEPTH - radius);
  out.x = Number.isFinite(position?.x) ? Math.min(Math.max(position.x, 0 - maxX), maxX) : 0;
  out.y = TANK_FLOOR_Y;
  out.z = Number.isFinite(position?.z) ? Math.min(Math.max(position.z, 0 - maxZ), maxZ) : 0;
  return out;
}

/**
 * True when a footprint centred at `position` lies entirely within
 * the safe floor rectangle (equivalently: the centre is inside the
 * clamped bounds computed *without* the oversized-collapse). An
 * oversized item therefore has no valid position anywhere.
 */
export function isDecorPositionWithinBounds(
  definition: DecorPlacementDefLike,
  scale: number | undefined,
  position: { x: number; y: number; z: number },
): boolean {
  if (!hasUsableRadius(definition)) {
    return false;
  }
  if (!Number.isFinite(position?.x) || !Number.isFinite(position?.z)) {
    return false;
  }
  const radius = scaledDecorCollisionRadius(definition, scale);
  return (
    Math.abs(position.x) <= SAFE_HALF_WIDTH - radius &&
    Math.abs(position.z) <= SAFE_HALF_DEPTH - radius
  );
}

/**
 * Circular overlap between two scaled footprints on the floor plane
 * (rotation is irrelevant for circles). Touching footprints — centre
 * distance exactly equal to the sum of the scaled radii — are VALID
 * (not overlapping). Fails closed: an unusable radius or a
 * non-finite position on either side counts as overlapping, because
 * disjointness cannot be proven.
 */
export function doDecorFootprintsOverlap(
  candidate: SavedDecoration,
  candidateDef: DecorPlacementDefLike | undefined,
  existing: SavedDecoration,
  existingDef: DecorPlacementDefLike | undefined,
): boolean {
  if (!hasUsableRadius(candidateDef) || !hasUsableRadius(existingDef)) {
    return true;
  }
  if (
    !Number.isFinite(candidate.position?.x) ||
    !Number.isFinite(candidate.position?.z) ||
    !Number.isFinite(existing.position?.x) ||
    !Number.isFinite(existing.position?.z)
  ) {
    return true;
  }
  const radiusSum =
    scaledDecorCollisionRadius(candidateDef, candidate.scale) +
    scaledDecorCollisionRadius(existingDef, existing.scale);
  const dx = candidate.position.x - existing.position.x;
  const dz = candidate.position.z - existing.position.z;
  return dx * dx + dz * dz < radiusSum * radiusSum;
}

/**
 * Full pure placement validity for one candidate against the confirmed
 * placed decorations: known catalog `type`, usable footprint radius,
 * finite position/rotation and a positive finite scale, footprint
 * fully inside the safe floor rect, and no overlap with any existing
 * item. The candidate itself is excluded by `id` (the moved item
 * never blocks itself), and existing records whose `type` has no
 * catalog entry are inert — #73 keeps them in the save for spawning
 * only, so they neither block placement nor grant bonuses.
 */
export function isValidDecorPlacement(
  candidate: SavedDecoration,
  existing: readonly SavedDecoration[],
  resolveDef: DecorDefResolver = getDecorDef,
): boolean {
  if (
    candidate === undefined ||
    candidate === null ||
    typeof candidate.id !== 'string' ||
    candidate.id.length === 0 ||
    typeof candidate.type !== 'string' ||
    candidate.type.length === 0
  ) {
    return false;
  }
  if (
    !Number.isFinite(candidate.position?.x) ||
    !Number.isFinite(candidate.position?.y) ||
    !Number.isFinite(candidate.position?.z) ||
    !Number.isFinite(candidate.rotationY) ||
    !Number.isFinite(candidate.scale) ||
    candidate.scale <= 0
  ) {
    return false;
  }
  const candidateDef = safeResolveDef(resolveDef, candidate.type);
  if (!hasUsableRadius(candidateDef)) {
    return false;
  }
  if (!isDecorPositionWithinBounds(candidateDef, candidate.scale, candidate.position)) {
    return false;
  }
  // Fail closed on malformed collections instead of throwing: a
  // placement that cannot be proven valid is simply invalid. (The
  // store always passes cloned validated arrays; this guards direct
  // callers such as the future #75 controller.)
  if (!Array.isArray(existing)) {
    return false;
  }
  for (const item of existing) {
    if (item === undefined || item === null || typeof item !== 'object') {
      return false;
    }
    if (item.id === candidate.id) {
      continue;
    }
    const existingDef = safeResolveDef(resolveDef, item.type);
    if (existingDef === undefined || existingDef === null) {
      continue;
    }
    if (doDecorFootprintsOverlap(candidate, candidateDef, item, existingDef)) {
      return false;
    }
  }
  return true;
}

/** Structural mirror of the store's validator context (#72). */
export interface DecorPlacementValidationContext {
  candidate: SavedDecoration;
  existing: readonly SavedDecoration[];
  mode: 'place' | 'move';
}

/**
 * Validate a store-style placement context. `mode` is informational:
 * self-exclusion by `id` covers moves whether or not the caller
 * already filtered the moved item out of `existing` (the store
 * does), and preview candidates simply use a fresh id.
 */
export function validateDecorPlacementContext(
  context: DecorPlacementValidationContext,
  resolveDef: DecorDefResolver = getDecorDef,
): boolean {
  if (context === undefined || context === null) {
    return false;
  }
  // Pass `existing` through untouched: isValidDecorPlacement's
  // Array.isArray guard fails closed on a malformed (null/non-array)
  // collection instead of this wrapper silently substituting [].
  return isValidDecorPlacement(context.candidate, context.existing, resolveDef);
}

/**
 * Normalise a Y rotation into `[0, 2π)` — the range persisted in
 * saves. Already-canonical values pass through bit-exact (so a
 * stored `Math.PI / 4` never drifts); non-finite values fall back
 * to 0 (facing the viewer) instead of throwing.
 */
export function normalizeDecorRotationY(rotationY: number): number {
  if (!Number.isFinite(rotationY)) {
    return 0;
  }
  if (rotationY >= 0 && rotationY < TWO_PI) {
    return rotationY === 0 ? 0 : rotationY;
  }
  return ((rotationY % TWO_PI) + TWO_PI) % TWO_PI;
}

/**
 * Rotate by whole 45° steps from a normalised base and return the
 * normalised result. Fractional step counts truncate toward zero;
 * a non-finite step count means "no rotation". Arbitrary saved
 * angles keep their offset — stepping never snaps.
 */
export function rotateDecorY(rotationY: number, steps: number = 1): number {
  const safeSteps = Number.isFinite(steps) ? Math.trunc(steps) : 0;
  return normalizeDecorRotationY(
    normalizeDecorRotationY(rotationY) + safeSteps * DECOR_ROTATION_STEP_RADIANS,
  );
}

const FORBIDDEN_INVENTORY_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isUsableInventoryKey(type: string): boolean {
  return typeof type === 'string' && type.length > 0 && !FORBIDDEN_INVENTORY_KEYS.has(type);
}

function ownInventoryCount(
  inventory: DecorInventory,
  type: string,
): { present: boolean; count: number } {
  if (inventory === undefined || inventory === null || typeof inventory !== 'object') {
    return { present: false, count: 0 };
  }
  if (!Object.prototype.hasOwnProperty.call(inventory, type)) {
    return { present: false, count: 0 };
  }
  const count = inventory[type];
  return { present: true, count: typeof count === 'number' ? count : Number.NaN };
}

/**
 * Pure inventory rule: an item can be placed only when the inventory
 * *owns* its key with a safe-integer count of at least 1. Inherited
 * keys (`toString`, …), forbidden keys, and malformed counts never
 * count — placing must be impossible, never a prototype accident.
 */
export function canPlaceDecorFromInventory(inventory: DecorInventory, type: string): boolean {
  if (!isUsableInventoryKey(type)) {
    return false;
  }
  const { present, count } = ownInventoryCount(inventory, type);
  return present && Number.isSafeInteger(count) && count >= 1;
}

/**
 * Pure inventory transition for placing: returns a NEW inventory
 * with `type` decremented by 1, or `null` when the item cannot be
 * placed (see `canPlaceDecorFromInventory`). The input is never
 * mutated.
 */
export function decorInventoryAfterPlacing(
  inventory: DecorInventory,
  type: string,
): DecorInventory | null {
  if (!canPlaceDecorFromInventory(inventory, type)) {
    return null;
  }
  const { count } = ownInventoryCount(inventory, type);
  return { ...inventory, [type]: count - 1 };
}

/**
 * Pure inventory transition for storing a placed item back: returns
 * a NEW inventory with `type` incremented by 1 (a missing key starts
 * at 1, mirroring the store), or `null` for an unusable key or a
 * count that would leave the safe-integer range. Storing is always
 * reversible — there is no destroy/delete transition.
 */
export function decorInventoryAfterStoring(
  inventory: DecorInventory,
  type: string,
): DecorInventory | null {
  if (!isUsableInventoryKey(type)) {
    return null;
  }
  if (inventory === undefined || inventory === null || typeof inventory !== 'object') {
    return null;
  }
  const { present, count } = ownInventoryCount(inventory, type);
  const current = present ? count : 0;
  if (!Number.isSafeInteger(current) || current < 0 || !Number.isSafeInteger(current + 1)) {
    return null;
  }
  return { ...inventory, [type]: current + 1 };
}
