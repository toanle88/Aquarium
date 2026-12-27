import { describe, expect, it } from 'vitest';

import { SLEEPING_ACTIVITY_SCALE, fishSleepingActivityScale } from './fish-sleep.ts';

describe('fish sleeping activity policy', () => {
  it('records a calm but non-zero sleeping factor as provisional tuning', () => {
    expect(SLEEPING_ACTIVITY_SCALE).toBeGreaterThan(0);
    expect(SLEEPING_ACTIVITY_SCALE).toBeLessThan(1);
    expect(SLEEPING_ACTIVITY_SCALE).toBe(0.4);
  });

  it('scales activity only while sleeping', () => {
    expect(fishSleepingActivityScale(false)).toBe(1);
    expect(fishSleepingActivityScale(true)).toBe(SLEEPING_ACTIVITY_SCALE);
  });

  it('never slows a fish seeking food, so sleeping fish can wake to feed', () => {
    expect(fishSleepingActivityScale(true, true)).toBe(1);
    expect(fishSleepingActivityScale(false, true)).toBe(1);
  });
});
