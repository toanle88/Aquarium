import { describe, expect, it } from 'vitest';

import {
  HUNGER_INTERVAL_SECONDS,
  HUNGER_SLOWED_SPEED_SCALE,
  advanceFishHunger,
  createFishHungerState,
  fishHungerSpeedScale,
  resetFishHunger,
} from './fish-hunger.ts';

/** Advance hunger in render-loop-sized steps (dt is clamped to 0.05). */
function advanceSeconds(state: ReturnType<typeof createFishHungerState>, seconds: number): void {
  const steps = Math.round(seconds / 0.05);
  for (let index = 0; index < steps; index += 1) {
    advanceFishHunger(state, 0.05);
  }
}

describe('prototype hunger cue rules', () => {
  it('records numeric prototype tuning instead of "a long time"', () => {
    expect(HUNGER_INTERVAL_SECONDS).toBe(45);
    expect(HUNGER_SLOWED_SPEED_SCALE).toBe(0.55);
    expect(HUNGER_SLOWED_SPEED_SCALE).toBeGreaterThan(0);
    expect(HUNGER_SLOWED_SPEED_SCALE).toBeLessThan(1);
  });

  it('starts fed with no cue and full wander speed', () => {
    const state = createFishHungerState();
    expect(state.secondsSinceFed).toBe(0);
    expect(state.hasHungerCue).toBe(false);
    expect(fishHungerSpeedScale(state)).toBe(1);
  });

  it('shows no cue below the interval and slows wandering at the interval', () => {
    const state = createFishHungerState();

    advanceSeconds(state, HUNGER_INTERVAL_SECONDS - 0.05);
    expect(state.hasHungerCue).toBe(false);
    expect(fishHungerSpeedScale(state)).toBe(1);

    advanceFishHunger(state, 0.05);
    expect(state.secondsSinceFed).toBeGreaterThanOrEqual(HUNGER_INTERVAL_SECONDS - 0.001);
    expect(state.hasHungerCue).toBe(true);
    expect(fishHungerSpeedScale(state)).toBe(HUNGER_SLOWED_SPEED_SCALE);
  });

  it('never slows a hungry fish that is seeking claimed food', () => {
    const state = createFishHungerState();
    advanceSeconds(state, HUNGER_INTERVAL_SECONDS);
    expect(state.hasHungerCue).toBe(true);
    expect(fishHungerSpeedScale(state, true)).toBe(1);
    expect(fishHungerSpeedScale(state, false)).toBe(HUNGER_SLOWED_SPEED_SCALE);
  });

  it('resetting on eat clears the timer, cue, and slowing', () => {
    const state = createFishHungerState();
    advanceSeconds(state, HUNGER_INTERVAL_SECONDS + 5);
    expect(state.hasHungerCue).toBe(true);

    resetFishHunger(state);

    expect(state.secondsSinceFed).toBe(0);
    expect(state.hasHungerCue).toBe(false);
    expect(fishHungerSpeedScale(state)).toBe(1);
  });

  it('clamps frame steps and ignores non-finite or negative deltas', () => {
    const state = createFishHungerState();

    advanceFishHunger(state, 1000);
    expect(state.secondsSinceFed).toBe(0.05);

    advanceFishHunger(state, Number.NaN);
    advanceFishHunger(state, Number.POSITIVE_INFINITY);
    advanceFishHunger(state, -5);
    expect(state.secondsSinceFed).toBe(0.05);
    expect(state.hasHungerCue).toBe(false);
  });
});
