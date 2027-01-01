import { describe, expect, it } from 'vitest';

import { SAFE_HALF_DEPTH, SAFE_HALF_WIDTH, TANK_FLOOR_Y } from '@/core/constants.ts';
import { DECOR_DEFS, getDecorDef } from '@/data/decor-catalog.ts';
import type { DecorDef, SavedDecoration } from '@/types/index.ts';

import {
  DECOR_ROTATION_STEP_RADIANS,
  canPlaceDecorFromInventory,
  clampDecorPosition,
  decorInventoryAfterPlacing,
  decorInventoryAfterStoring,
  doDecorFootprintsOverlap,
  getDecorPlacementBounds,
  isDecorPositionWithinBounds,
  isValidDecorPlacement,
  normalizeDecorRotationY,
  rotateDecorY,
  scaledDecorCollisionRadius,
  validateDecorPlacementContext,
} from './decor-placement.ts';
import type { DecorPlacementDefLike } from './decor-placement.ts';

function savedDecoration(overrides: Partial<SavedDecoration> = {}): SavedDecoration {
  return {
    id: 'dec-candidate',
    type: 'pebble-cluster',
    position: { x: 0, y: TANK_FLOOR_Y, z: 0 },
    rotationY: 0,
    scale: 1,
    ...overrides,
  };
}

function defWith(collisionRadius: number, defaultScale = 1): DecorPlacementDefLike {
  return { collisionRadius, defaultScale };
}

function mustGetDef(id: string): DecorDef {
  const definition = getDecorDef(id);
  expect(definition, `catalog def ${id}`).toBeDefined();
  return definition!;
}

describe('scaled collision radius', () => {
  it('scales the catalog radius and falls back to defaultScale for invalid scales', () => {
    const mossRock = mustGetDef('moss-rock');

    expect(scaledDecorCollisionRadius(mossRock, 2)).toBeCloseTo(1.8, 10);
    expect(scaledDecorCollisionRadius(mossRock, 1)).toBe(0.9);
    expect(scaledDecorCollisionRadius(mossRock, Number.NaN)).toBe(0.9);
    expect(scaledDecorCollisionRadius(mossRock, 0)).toBe(0.9);
    expect(scaledDecorCollisionRadius(defWith(0.5, 2), undefined)).toBe(1);
    expect(scaledDecorCollisionRadius(defWith(0.5, Number.NaN), undefined)).toBe(0.5);
  });

  it('treats unusable radii as 0 for the radius math', () => {
    expect(scaledDecorCollisionRadius(defWith(Number.NaN))).toBe(0);
    expect(scaledDecorCollisionRadius(defWith(-1))).toBe(0);
    expect(scaledDecorCollisionRadius(undefined as unknown as DecorPlacementDefLike)).toBe(0);
  });
});

describe('floor bounds and clamping', () => {
  it('shrinks the safe rect by the scaled radius (numeric scale-1 bounds for the catalog)', () => {
    // SAFE_HALF_WIDTH = 4.4 and SAFE_HALF_DEPTH = 2.4 (10×6 tank, 0.6 margin).
    expect(SAFE_HALF_WIDTH).toBeCloseTo(4.4, 10);
    expect(SAFE_HALF_DEPTH).toBeCloseTo(2.4, 10);

    const expected: Record<string, [number, number]> = {
      'pebble-cluster': [3.8, 1.8],
      'moss-rock': [3.5, 1.5],
      driftwood: [3.4, 1.4],
      'grass-tuft': [3.98, 1.98],
      'stem-plant': [3.95, 1.95],
    };
    expect(DECOR_DEFS.map((definition) => definition.id).sort()).toEqual(
      Object.keys(expected).sort(),
    );
    for (const definition of DECOR_DEFS) {
      const bounds = getDecorPlacementBounds(definition, 1);
      const [maxX, maxZ] = expected[definition.id]!;
      expect(bounds.maxX).toBeCloseTo(maxX, 10);
      expect(bounds.maxZ).toBeCloseTo(maxZ, 10);
      expect(bounds.minX).toBeCloseTo(-maxX, 10);
      expect(bounds.minZ).toBeCloseTo(-maxZ, 10);
      // The whole footprint (centre + radius) stays inside the safe rect.
      expect(bounds.maxX + definition.collisionRadius).toBeLessThanOrEqual(SAFE_HALF_WIDTH + 1e-9);
      expect(bounds.maxZ + definition.collisionRadius).toBeLessThanOrEqual(SAFE_HALF_DEPTH + 1e-9);
    }
  });

  it('scales the clamp region with the item scale', () => {
    const pebble = mustGetDef('pebble-cluster');
    const bounds = getDecorPlacementBounds(pebble, 2);

    // Scaled radius 1.2: maxX = 4.4 − 1.2, maxZ = 2.4 − 1.2.
    expect(bounds.maxX).toBeCloseTo(3.2, 10);
    expect(bounds.maxZ).toBeCloseTo(1.2, 10);
  });

  it('clamps positions into bounds, pins y to the floor, and reuses the out object', () => {
    const driftwood = mustGetDef('driftwood');
    const out = { x: 0, y: 99, z: 0 };

    const clamped = clampDecorPosition(driftwood, 1, { x: 99, y: 5, z: -99 }, out);
    expect(clamped).toBe(out);
    expect(out.x).toBeCloseTo(3.4, 10);
    expect(out.y).toBe(TANK_FLOOR_Y);
    expect(out.z).toBeCloseTo(-1.4, 10);

    // Inside positions pass through untouched (except the floor pin).
    expect(clampDecorPosition(driftwood, 1, { x: 1, y: 3, z: -1 })).toEqual({
      x: 1,
      y: TANK_FLOOR_Y,
      z: -1,
    });
  });

  it('falls back to the centre per axis for non-finite input', () => {
    const driftwood = mustGetDef('driftwood');
    expect(
      clampDecorPosition(driftwood, 1, { x: Number.NaN, y: 0, z: Number.POSITIVE_INFINITY }),
    ).toEqual({ x: 0, y: TANK_FLOOR_Y, z: 0 });
  });

  it('pins oversized items to the centre when clamping, but never calls them within bounds', () => {
    const mossRock = mustGetDef('moss-rock');

    // Scaled radius 9 exceeds both safe half extents: centre collapses to 0.
    expect(getDecorPlacementBounds(mossRock, 10)).toEqual({ minX: 0, maxX: 0, minZ: 0, maxZ: 0 });
    expect(clampDecorPosition(mossRock, 10, { x: 2, y: 0, z: 2 })).toEqual({
      x: 0,
      y: TANK_FLOOR_Y,
      z: 0,
    });
    expect(isDecorPositionWithinBounds(mossRock, 10, { x: 0, y: 0, z: 0 })).toBe(false);
  });

  it('accepts boundary centres and rejects centres past the footprint limit', () => {
    const unitDef = defWith(1);
    const maxX = SAFE_HALF_WIDTH - 1;
    const maxZ = SAFE_HALF_DEPTH - 1;

    expect(isDecorPositionWithinBounds(unitDef, 1, { x: maxX, y: 0, z: maxZ })).toBe(true);
    expect(isDecorPositionWithinBounds(unitDef, 1, { x: -maxX, y: 0, z: -maxZ })).toBe(true);
    expect(isDecorPositionWithinBounds(unitDef, 1, { x: maxX + 0.01, y: 0, z: 0 })).toBe(false);
    expect(isDecorPositionWithinBounds(unitDef, 1, { x: 0, y: 0, z: maxZ + 0.01 })).toBe(false);
    expect(isDecorPositionWithinBounds(unitDef, 1, { x: Number.NaN, y: 0, z: 0 })).toBe(false);
    expect(isDecorPositionWithinBounds(defWith(Number.NaN), 1, { x: 0, y: 0, z: 0 })).toBe(false);
  });
});

describe('circular overlap', () => {
  it('treats exactly touching footprints as valid and closer ones as overlapping', () => {
    const half = defWith(0.5);
    const at = (x: number) => savedDecoration({ position: { x, y: 0, z: 0 } });

    // Radii sum to 1: distance 1 touches (valid), 0.99 overlaps.
    expect(doDecorFootprintsOverlap(at(0), half, at(1), half)).toBe(false);
    expect(doDecorFootprintsOverlap(at(0), half, at(0.99), half)).toBe(true);
    expect(doDecorFootprintsOverlap(at(0), half, at(2), half)).toBe(false);
    // Same centre always overlaps for positive radii.
    expect(doDecorFootprintsOverlap(at(0), half, at(0), half)).toBe(true);
  });

  it('uses scaled radii from the catalog defs', () => {
    const mossRock = mustGetDef('moss-rock'); // r 0.9
    const pebble = mustGetDef('pebble-cluster'); // r 0.6
    const candidate = savedDecoration({ type: 'moss-rock' });

    // 0.9 + 0.6 = 1.5 exactly touches.
    const touching = savedDecoration({
      id: 'other',
      position: { x: 1.5, y: 0, z: 0 },
    });
    expect(doDecorFootprintsOverlap(candidate, mossRock, touching, pebble)).toBe(false);

    const closer = savedDecoration({
      id: 'other',
      position: { x: 1.49, y: 0, z: 0 },
    });
    expect(doDecorFootprintsOverlap(candidate, mossRock, closer, pebble)).toBe(true);

    // Scaling the candidate ×2 grows its radius to 1.8, so 1.5 now overlaps.
    const scaledCandidate = savedDecoration({ type: 'moss-rock', scale: 2 });
    expect(doDecorFootprintsOverlap(scaledCandidate, mossRock, touching, pebble)).toBe(true);
  });

  it('fails closed on unusable defs and non-finite positions', () => {
    const half = defWith(0.5);
    const item = savedDecoration();

    expect(doDecorFootprintsOverlap(item, undefined, item, half)).toBe(true);
    expect(doDecorFootprintsOverlap(item, half, item, defWith(Number.NaN))).toBe(true);
    expect(
      doDecorFootprintsOverlap(
        savedDecoration({ position: { x: Number.NaN, y: 0, z: 0 } }),
        half,
        item,
        half,
      ),
    ).toBe(true);
  });
});

describe('placement validator', () => {
  it('accepts a valid placement and one that merely touches an existing item', () => {
    const existing = savedDecoration({ id: 'placed-1', position: { x: 1.5, y: 0, z: 0 } });
    const candidate = savedDecoration({ type: 'moss-rock', position: { x: 0, y: 0, z: 0 } });

    expect(isValidDecorPlacement(candidate, [])).toBe(true);
    // Moss-rock (0.9) + pebble-cluster (0.6) at distance 1.5 touches exactly.
    expect(isValidDecorPlacement(candidate, [existing])).toBe(true);
  });

  it('rejects overlap, out-of-bounds, unknown types, and malformed candidates', () => {
    const existing = savedDecoration({ id: 'placed-1', position: { x: 0.5, y: 0, z: 0 } });
    const overlapping = savedDecoration({ type: 'moss-rock' });
    expect(isValidDecorPlacement(overlapping, [existing])).toBe(false);

    // Pebble radius 0.6: x = 4.0 puts the footprint edge at 4.6, past the safe rect.
    expect(isValidDecorPlacement(savedDecoration({ position: { x: 4, y: 0, z: 0 } }), [])).toBe(
      false,
    );

    expect(isValidDecorPlacement(savedDecoration({ type: 'no-such-decor' }), [])).toBe(false);
    expect(isValidDecorPlacement(savedDecoration({ scale: 0 }), [])).toBe(false);
    expect(isValidDecorPlacement(savedDecoration({ scale: Number.NaN }), [])).toBe(false);
    expect(
      isValidDecorPlacement(savedDecoration({ position: { x: 0, y: Number.NaN, z: 0 } }), []),
    ).toBe(false);
    expect(isValidDecorPlacement(savedDecoration({ rotationY: Number.NaN }), [])).toBe(false);
  });

  it('excludes the moved item itself and ignores unknown-type existing records', () => {
    const self = savedDecoration({ id: 'dec-candidate', position: { x: 0, y: 0, z: 0 } });

    // Same id at the same spot is the item being moved — never an overlap.
    expect(isValidDecorPlacement(self, [self])).toBe(true);
    expect(validateDecorPlacementContext({ candidate: self, existing: [self], mode: 'move' })).toBe(
      true,
    );

    // An unknown-type record (retained in the save, never spawned) is inert.
    const ghost = savedDecoration({
      id: 'ghost-1',
      type: 'future-decor',
      position: { x: 0, y: 0, z: 0 },
    });
    expect(isValidDecorPlacement(self, [ghost])).toBe(true);
  });

  it('fails closed instead of throwing on malformed existing collections (#74 rework)', () => {
    const candidate = savedDecoration();

    expect(isValidDecorPlacement(candidate, null as unknown as SavedDecoration[])).toBe(false);
    expect(isValidDecorPlacement(candidate, [null] as unknown as SavedDecoration[])).toBe(false);
    expect(isValidDecorPlacement(candidate, {} as unknown as SavedDecoration[])).toBe(false);

    // A resolver returning null at runtime is treated like an unknown
    // type for existing items (inert), never a throw.
    const nullResolver = () => null as unknown as DecorPlacementDefLike | undefined;
    expect(
      isValidDecorPlacement(
        candidate,
        [savedDecoration({ id: 'other', type: 'moss-rock' })],
        (type) => (type === candidate.type ? getDecorDef(type) : nullResolver()),
      ),
    ).toBe(true);
  });

  it('fails closed through the context wrapper and never throws on a throwing resolver (#74 rework)', () => {
    const candidate = savedDecoration();

    // Wrapper does not substitute [] for a malformed collection.
    expect(
      validateDecorPlacementContext({
        candidate,
        existing: null as unknown as SavedDecoration[],
        mode: 'place',
      }),
    ).toBe(false);

    // Throwing resolver: unknown candidate → invalid; unknown
    // existing → inert. Neither throws out of the validator.
    const throwingResolver = (type: string): DecorPlacementDefLike | undefined => {
      if (type === 'moss-rock') {
        throw new Error('resolver unavailable');
      }
      return getDecorDef(type);
    };
    expect(isValidDecorPlacement(candidate, [], throwingResolver)).toBe(true);
    expect(
      isValidDecorPlacement(savedDecoration({ type: 'moss-rock' }), [], throwingResolver),
    ).toBe(false);
    expect(
      isValidDecorPlacement(
        candidate,
        [savedDecoration({ id: 'other', type: 'moss-rock', position: { x: 0, y: 0, z: 0 } })],
        throwingResolver,
      ),
    ).toBe(true);
  });

  it('validates store-style contexts for place mode', () => {
    const candidate = savedDecoration({ position: { x: 1, y: 0, z: 1 } });

    expect(validateDecorPlacementContext({ candidate, existing: [], mode: 'place' })).toBe(true);
    expect(
      validateDecorPlacementContext({
        candidate: savedDecoration({ position: { x: 99, y: 0, z: 0 } }),
        existing: [],
        mode: 'place',
      }),
    ).toBe(false);
  });
});

describe('rotation step and normalisation', () => {
  it('uses a single 45 degree step everywhere', () => {
    expect(DECOR_ROTATION_STEP_RADIANS).toBe(Math.PI / 4);
  });

  it('passes canonical angles through bit-exact and wraps the rest into [0, 2π)', () => {
    expect(normalizeDecorRotationY(0)).toBe(0);
    expect(normalizeDecorRotationY(Math.PI / 4)).toBe(Math.PI / 4);
    expect(normalizeDecorRotationY(Math.PI / 2)).toBe(Math.PI / 2);
    expect(normalizeDecorRotationY(1.57)).toBe(1.57);

    expect(normalizeDecorRotationY(Math.PI * 2)).toBe(0);
    expect(normalizeDecorRotationY(-Math.PI / 4)).toBeCloseTo((7 * Math.PI) / 4, 12);
    expect(normalizeDecorRotationY((9 * Math.PI) / 2)).toBeCloseTo(Math.PI / 2, 12);
    expect(normalizeDecorRotationY(-Math.PI * 2)).toBeCloseTo(0, 12);

    const normalized = normalizeDecorRotationY(-100);
    expect(normalized).toBeGreaterThanOrEqual(0);
    expect(normalized).toBeLessThan(Math.PI * 2);
  });

  it('falls back to 0 for non-finite rotations', () => {
    expect(normalizeDecorRotationY(Number.NaN)).toBe(0);
    expect(normalizeDecorRotationY(Number.POSITIVE_INFINITY)).toBe(0);
    expect(normalizeDecorRotationY(Number.NEGATIVE_INFINITY)).toBe(0);
  });

  it('steps by whole 45 degree increments and wraps a full turn', () => {
    expect(rotateDecorY(0)).toBeCloseTo(Math.PI / 4, 12);
    expect(rotateDecorY(Math.PI / 2)).toBeCloseTo((3 * Math.PI) / 4, 12);
    expect(rotateDecorY(0, -1)).toBeCloseTo((7 * Math.PI) / 4, 12);
    expect(rotateDecorY(0, 8)).toBeCloseTo(0, 12);
    expect(rotateDecorY((7 * Math.PI) / 4)).toBeCloseTo(0, 12);
    // Arbitrary saved angles keep their offset (no snapping).
    expect(rotateDecorY(0.3)).toBeCloseTo(0.3 + Math.PI / 4, 12);
    // Fractional steps truncate; non-finite steps do not rotate.
    expect(rotateDecorY(0, 1.9)).toBeCloseTo(Math.PI / 4, 12);
    expect(rotateDecorY(0, Number.NaN)).toBe(0);
    expect(rotateDecorY(Number.NaN, 1)).toBeCloseTo(Math.PI / 4, 12);
  });
});

describe('inventory transitions', () => {
  it('places only with an owned positive safe-integer count', () => {
    expect(canPlaceDecorFromInventory({ 'moss-rock': 2 }, 'moss-rock')).toBe(true);
    expect(canPlaceDecorFromInventory({ 'moss-rock': 0 }, 'moss-rock')).toBe(false);
    expect(canPlaceDecorFromInventory({}, 'moss-rock')).toBe(false);
    expect(canPlaceDecorFromInventory({ 'moss-rock': 1.5 }, 'moss-rock')).toBe(false);
    expect(canPlaceDecorFromInventory({ 'moss-rock': Number.NaN }, 'moss-rock')).toBe(false);
    // Inherited keys never count as owned.
    expect(canPlaceDecorFromInventory({}, 'toString')).toBe(false);
    expect(canPlaceDecorFromInventory({}, '__proto__')).toBe(false);
    expect(canPlaceDecorFromInventory({}, 'constructor')).toBe(false);
    expect(canPlaceDecorFromInventory({}, '')).toBe(false);
  });

  it('decrements into a new inventory without mutating the input', () => {
    const inventory = { 'moss-rock': 2, driftwood: 1 };

    expect(decorInventoryAfterPlacing(inventory, 'moss-rock')).toEqual({
      'moss-rock': 1,
      driftwood: 1,
    });
    expect(inventory).toEqual({ 'moss-rock': 2, driftwood: 1 });

    expect(decorInventoryAfterPlacing({ 'moss-rock': 0 }, 'moss-rock')).toBeNull();
    expect(decorInventoryAfterPlacing({}, 'moss-rock')).toBeNull();
    expect(decorInventoryAfterPlacing({}, '__proto__')).toBeNull();
  });

  it('increments into a new inventory, creating a missing key at 1', () => {
    const inventory = { 'moss-rock': 0 };

    expect(decorInventoryAfterStoring(inventory, 'moss-rock')).toEqual({ 'moss-rock': 1 });
    expect(inventory).toEqual({ 'moss-rock': 0 });
    expect(decorInventoryAfterStoring({}, 'driftwood')).toEqual({ driftwood: 1 });

    expect(decorInventoryAfterStoring({}, '__proto__')).toBeNull();
    expect(
      decorInventoryAfterStoring({ driftwood: Number.MAX_SAFE_INTEGER }, 'driftwood'),
    ).toBeNull();
    expect(decorInventoryAfterStoring({ driftwood: 1.5 }, 'driftwood')).toBeNull();
    expect(decorInventoryAfterStoring({ driftwood: -1 }, 'driftwood')).toBeNull();
  });

  it('never pollutes Object.prototype through inventory keys', () => {
    decorInventoryAfterStoring({}, '__proto__');
    decorInventoryAfterPlacing({}, 'constructor');

    const probe: Record<string, unknown> = {};
    expect(probe['polluted']).toBeUndefined();
    expect(Object.prototype).not.toHaveProperty('polluted');
  });
});
