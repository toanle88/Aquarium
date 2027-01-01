import { describe, expect, it } from 'vitest';

import { SAFE_SURFACE_Y } from '@/core/constants.ts';

import {
  HAPPY_TANK_BASE_MULTIPLIER,
  HAPPY_TANK_MAX_MULTIPLIER,
  HAPPY_TANK_MULTIPLIER_PER_PLACED_DECORATION,
  PEARL_AUTO_COLLECT_DELAY_SECONDS,
  PEARL_POOL_SIZE,
  PEARL_REDUCED_MOTION_RISE_SCALE,
  PEARL_RISE_SPEED,
  PEARL_TAP_RADIUS,
  activatePearl,
  advancePearl,
  advancePearlGeneration,
  createPearlEconomyState,
  createPearlState,
  findPearlAtTap,
  happyTankMultiplierForPlacedCount,
  releasePearl,
  totalEarnRatePerMinute,
} from './economy.ts';
import type { PearlEconomyState, PearlState } from './economy.ts';

const STEP_SECONDS = 0.05;

/** Run generation frames; returns total pearls spawned and steps used. */
function runGeneration(
  state: PearlEconomyState,
  earnRatePerMinute: number,
  multiplier: number,
  steps: number,
  activePearlCount = 0,
): number {
  let spawned = 0;
  for (let index = 0; index < steps; index += 1) {
    spawned += advancePearlGeneration(
      state,
      earnRatePerMinute,
      multiplier,
      STEP_SECONDS,
      activePearlCount,
    );
  }
  return spawned;
}

/** Step until the first pearl spawns (bounded); returns 1-based step. */
function stepsToFirstPearl(
  state: PearlEconomyState,
  earnRatePerMinute: number,
  multiplier: number,
): number {
  for (let step = 1; step <= 100_000; step += 1) {
    if (advancePearlGeneration(state, earnRatePerMinute, multiplier, STEP_SECONDS, 0) > 0) {
      return step;
    }
  }
  return -1;
}

describe('happy tank multiplier formula (#74)', () => {
  it('records the live tuning: +0.25 per placed decoration, capped at the 3-heart maximum', () => {
    expect(HAPPY_TANK_MULTIPLIER_PER_PLACED_DECORATION).toBe(0.25);
    // The cap equals the HUD meter maximum (3 hearts; the meter rounds).
    expect(HAPPY_TANK_MAX_MULTIPLIER).toBe(3);
    expect(HAPPY_TANK_BASE_MULTIPLIER).toBe(1);
    expect(HAPPY_TANK_MAX_MULTIPLIER).toBeGreaterThan(HAPPY_TANK_BASE_MULTIPLIER);
  });

  it('grants a quarter bonus per confirmed placed decoration up to the cap', () => {
    expect(happyTankMultiplierForPlacedCount(0)).toBe(1);
    expect(happyTankMultiplierForPlacedCount(1)).toBe(1.25);
    expect(happyTankMultiplierForPlacedCount(2)).toBe(1.5);
    expect(happyTankMultiplierForPlacedCount(4)).toBe(2);
    expect(happyTankMultiplierForPlacedCount(6)).toBe(2.5);
    expect(happyTankMultiplierForPlacedCount(7)).toBe(2.75);
    // Cap reached at 8 placed; the full 9-item starter set cannot exceed it.
    expect(happyTankMultiplierForPlacedCount(8)).toBe(3);
    expect(happyTankMultiplierForPlacedCount(9)).toBe(3);
    expect(happyTankMultiplierForPlacedCount(100)).toBe(3);
  });

  it('aligns with the rounded 3-heart meter thresholds (1 heart at ×1, 2 at ×1.5, 3 at ×2.5)', () => {
    // happyTankHeartsForMultiplier (ui/hud-model.ts) rounds the multiplier:
    // these are the placed counts where the meter visibly fills.
    expect(Math.round(happyTankMultiplierForPlacedCount(0))).toBe(1);
    expect(Math.round(happyTankMultiplierForPlacedCount(1))).toBe(1);
    expect(Math.round(happyTankMultiplierForPlacedCount(2))).toBe(2);
    expect(Math.round(happyTankMultiplierForPlacedCount(6))).toBe(3);
    expect(Math.round(happyTankMultiplierForPlacedCount(8))).toBe(3);
  });

  it('never drops below ×1 for invalid counts and floors fractional counts', () => {
    expect(happyTankMultiplierForPlacedCount(-3)).toBe(1);
    expect(happyTankMultiplierForPlacedCount(Number.NaN)).toBe(1);
    expect(happyTankMultiplierForPlacedCount(Number.POSITIVE_INFINITY)).toBe(1);
    expect(happyTankMultiplierForPlacedCount(2.9)).toBe(1.5);
  });

  it('speeds generation by the live multiplier (6 placed: starter tank ×2.5)', () => {
    const state = createPearlEconomyState();
    const multiplier = happyTankMultiplierForPlacedCount(6);
    const steps = stepsToFirstPearl(state, 3, multiplier);

    // 3/min × 2.5 = 7.5/min → first pearl after ~8 s (160 steps), vs ~20 s at ×1.
    expect(steps).toBeGreaterThanOrEqual(155);
    expect(steps).toBeLessThanOrEqual(165);
  });
});

describe('pearl generation rules', () => {
  it('accumulates fractional credit and spawns no partial pearls', () => {
    const state = createPearlEconomyState();

    // 1 pearl/minute: after 30 s only half a pearl of credit exists.
    expect(runGeneration(state, 1, 1, 600)).toBe(0);
    expect(state.credit).toBeCloseTo(0.5, 10);

    // The second 30 s completes exactly one whole pearl.
    expect(runGeneration(state, 1, 1, 600)).toBe(1);
    expect(state.credit).toBeCloseTo(0, 10);
  });

  it('spawns the starter tank first pearl after about 20 seconds (2 + 1 per minute, x1)', () => {
    const state = createPearlEconomyState();
    const steps = stepsToFirstPearl(
      state,
      totalEarnRatePerMinute([{ earnRatePerMinute: 2 }, { earnRatePerMinute: 1 }]),
      HAPPY_TANK_BASE_MULTIPLIER,
    );

    // 400 steps of 0.05 s = 20 s; float accumulation allows a few steps slack.
    expect(steps).toBeGreaterThanOrEqual(395);
    expect(steps).toBeLessThanOrEqual(405);
  });

  it('doubles the spawn pace at multiplier 2', () => {
    const state = createPearlEconomyState();
    const steps = stepsToFirstPearl(state, 1, 2);

    // ~30 s at double rate (600 steps), half the multiplier-1 wait.
    expect(steps).toBeGreaterThanOrEqual(595);
    expect(steps).toBeLessThanOrEqual(605);
  });

  it('clamps pending credit to one pearl while the pool is full, so freeing a slot never bursts', () => {
    const state = createPearlEconomyState();

    // A fast tank (1 pearl/second) with a permanently full pool, a simulated minute.
    expect(runGeneration(state, 60, 1, 1200, PEARL_POOL_SIZE)).toBe(0);
    expect(state.credit).toBeLessThanOrEqual(1);

    // One slot frees: exactly the single pending pearl spawns, no burst.
    expect(advancePearlGeneration(state, 60, 1, STEP_SECONDS, PEARL_POOL_SIZE - 1)).toBe(1);
    expect(state.credit).toBeLessThan(1);
  });

  it('never spawns beyond the free pool slots', () => {
    const state = createPearlEconomyState();
    state.credit = 5;

    // Only two slots free: at most two pearls spawn this frame.
    expect(advancePearlGeneration(state, 0, 1, STEP_SECONDS, PEARL_POOL_SIZE - 2)).toBe(2);
  });

  it('treats invalid rates, multipliers, and deltas as calm no-ops', () => {
    const state = createPearlEconomyState();

    expect(advancePearlGeneration(state, Number.NaN, 1, STEP_SECONDS, 0)).toBe(0);
    expect(advancePearlGeneration(state, -3, 1, STEP_SECONDS, 0)).toBe(0);
    expect(advancePearlGeneration(state, 3, Number.NaN, STEP_SECONDS, 0)).toBe(0);
    expect(advancePearlGeneration(state, 3, -1, STEP_SECONDS, 0)).toBe(0);
    expect(advancePearlGeneration(state, 3, 1, -1, 0)).toBe(0);
    expect(advancePearlGeneration(state, 3, 1, Number.NaN, 0)).toBe(0);
    expect(state.credit).toBe(0);
  });

  it('clamps oversized deltas so returning from a hidden tab mints no burst', () => {
    const state = createPearlEconomyState();

    // One hour handed over in a single call still steps only the 0.05 s cap.
    expect(advancePearlGeneration(state, 60, 1, 3600, 0)).toBe(0);
    expect(state.credit).toBeCloseTo((60 * 0.05) / 60, 10);
  });

  it('sums earn rates, ignoring invalid entries', () => {
    expect(
      totalEarnRatePerMinute([
        { earnRatePerMinute: 2 },
        { earnRatePerMinute: 1 },
        { earnRatePerMinute: Number.NaN },
        { earnRatePerMinute: -5 },
        { earnRatePerMinute: Number.POSITIVE_INFINITY },
      ]),
    ).toBe(3);
    expect(totalEarnRatePerMinute([])).toBe(0);
  });

  it('keeps the recorded tuning constants positive and at the x1 baseline', () => {
    expect(HAPPY_TANK_BASE_MULTIPLIER).toBe(1);
    expect(PEARL_POOL_SIZE).toBeGreaterThan(0);
    expect(PEARL_AUTO_COLLECT_DELAY_SECONDS).toBeGreaterThan(0);
    expect(PEARL_RISE_SPEED).toBeGreaterThan(0);
    expect(PEARL_REDUCED_MOTION_RISE_SCALE).toBeGreaterThan(0);
    expect(PEARL_REDUCED_MOTION_RISE_SCALE).toBeLessThan(1);
    expect(PEARL_TAP_RADIUS).toBeGreaterThan(0);
  });
});

describe('pearl lifecycle rules', () => {
  it('activates and releases pooled pearls', () => {
    const pearl = createPearlState(1);
    expect(pearl.active).toBe(false);

    activatePearl(pearl, 1, 2, 3);
    expect(pearl).toMatchObject({ active: true, x: 1, y: 2, z: 3, ageSeconds: 0 });

    pearl.ageSeconds = 4;
    releasePearl(pearl);
    expect(pearl).toMatchObject({ active: false, ageSeconds: 0 });
  });

  it('rises gently, clamps at the safe surface, and signals auto-collect at the delay', () => {
    const pearl = createPearlState(0);
    activatePearl(pearl, 0, 3, 0);

    let autoCollectStep = -1;
    for (let step = 1; step <= 400; step += 1) {
      if (advancePearl(pearl, STEP_SECONDS)) {
        autoCollectStep = step;
        break;
      }
      // Before the delay elapses it must still be waiting to be tapped.
      expect(pearl.ageSeconds).toBeLessThan(PEARL_AUTO_COLLECT_DELAY_SECONDS + STEP_SECONDS);
    }

    // ~12 s of 0.05 s steps (240), with float-accumulation slack.
    expect(autoCollectStep).toBeGreaterThanOrEqual(238);
    expect(autoCollectStep).toBeLessThanOrEqual(245);
    expect(pearl.y).toBe(SAFE_SURFACE_Y);
    expect(pearl.y).toBeLessThanOrEqual(SAFE_SURFACE_Y);
  });

  it('rises slower at the reduced-motion speed', () => {
    const calm = createPearlState(0);
    const lively = createPearlState(1);
    activatePearl(calm, 0, 2, 0);
    activatePearl(lively, 0, 2, 0);

    advancePearl(calm, STEP_SECONDS, PEARL_RISE_SPEED * PEARL_REDUCED_MOTION_RISE_SCALE);
    advancePearl(lively, STEP_SECONDS);

    expect(calm.y).toBeCloseTo(
      2 + PEARL_RISE_SPEED * PEARL_REDUCED_MOTION_RISE_SCALE * STEP_SECONDS,
      10,
    );
    expect(lively.y).toBeCloseTo(2 + PEARL_RISE_SPEED * STEP_SECONDS, 10);
    expect(calm.y).toBeLessThan(lively.y);
  });

  it('does not advance inactive pearls', () => {
    const pearl = createPearlState(0);
    expect(advancePearl(pearl, STEP_SECONDS)).toBe(false);
    expect(pearl.ageSeconds).toBe(0);
  });
});

describe('pearl tap finder', () => {
  const origin = { x: 0, y: 2, z: -5 };
  const forward = { x: 0, y: 0, z: 1 };

  function activePearl(id: number, x: number, y: number, z: number): PearlState {
    const pearl = createPearlState(id);
    activatePearl(pearl, x, y, z);
    return pearl;
  }

  it('hits a pearl the tap ray passes through', () => {
    expect(findPearlAtTap([activePearl(0, 0, 2, 0)], origin, forward)).toBe(0);
  });

  it('forgives taps within the radius and misses beyond it', () => {
    const pearls = [activePearl(0, 0, 2, 0)];
    expect(findPearlAtTap(pearls, { x: PEARL_TAP_RADIUS - 0.01, y: 2, z: -5 }, forward)).toBe(0);
    expect(findPearlAtTap(pearls, { x: PEARL_TAP_RADIUS + 0.1, y: 2, z: -5 }, forward)).toBe(-1);
  });

  it('misses pearls behind the ray origin and with a zero direction', () => {
    const pearls = [activePearl(0, 0, 2, 0)];
    expect(findPearlAtTap(pearls, { x: 0, y: 2, z: 5 }, forward)).toBe(-1);
    expect(findPearlAtTap(pearls, origin, { x: 0, y: 0, z: 0 })).toBe(-1);
  });

  it('ignores inactive pearls', () => {
    const pearl = activePearl(0, 0, 2, 0);
    releasePearl(pearl);
    expect(findPearlAtTap([pearl], origin, forward)).toBe(-1);
  });

  it('picks the pearl grazed closest, regardless of pool order, and normalizes direction', () => {
    const far = activePearl(0, 0.5, 2, 0);
    const near = activePearl(1, 0.1, 2, 1);
    expect(findPearlAtTap([far, near], origin, forward)).toBe(1);
    expect(findPearlAtTap([near, far], origin, { x: 0, y: 0, z: 5 })).toBe(0);
  });
});
