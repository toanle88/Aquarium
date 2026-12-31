import { describe, expect, it } from 'vitest';

import type { DecorSwayProfile } from '@/types/index.ts';

import {
  DECOR_SWAY_REDUCED_MOTION_AMPLITUDE_SCALE,
  DECOR_SWAY_REDUCED_MOTION_FREQUENCY_SCALE,
  decorSwayAmplitude,
  decorSwayAngle,
  decorSwayFrequency,
} from './decor-sway.ts';

const PROFILE: DecorSwayProfile = { amplitudeRadians: 0.12, frequencyHz: 0.5 };

describe('decor sway policy', () => {
  it('never sways static items without a profile', () => {
    expect(decorSwayAngle(1.25, 0.7, undefined, false)).toBe(0);
    expect(decorSwayAngle(1.25, 0.7, undefined, true)).toBe(0);
  });

  it('sways sinusoidally between -amplitude and +amplitude', () => {
    // 0.5 Hz: peaks at t=0.5s (sin π/2), zeroes at t=1s (sin π).
    expect(decorSwayAngle(0.5, 0, PROFILE, false)).toBeCloseTo(0.12);
    expect(decorSwayAngle(1, 0, PROFILE, false)).toBeCloseTo(0);
    expect(decorSwayAngle(1.5, 0, PROFILE, false)).toBeCloseTo(-0.12);
    for (let step = 0; step <= 40; step += 1) {
      const angle = decorSwayAngle(step * 0.05, 0.3, PROFILE, false);
      expect(Math.abs(angle)).toBeLessThanOrEqual(0.12 + Number.EPSILON);
    }
  });

  it('offsets plants from each other via the per-instance phase', () => {
    const first = decorSwayAngle(0.25, 0, PROFILE, false);
    const second = decorSwayAngle(0.25, Math.PI, PROFILE, false);
    expect(first).toBeCloseTo(-second);
    expect(first).not.toBeCloseTo(0);
  });

  it('dampens amplitude and frequency under reduced motion (fish-wag factors)', () => {
    expect(decorSwayAmplitude(PROFILE, false)).toBe(0.12);
    expect(decorSwayAmplitude(PROFILE, true)).toBeCloseTo(
      0.12 * DECOR_SWAY_REDUCED_MOTION_AMPLITUDE_SCALE,
    );
    expect(decorSwayFrequency(PROFILE, false)).toBe(0.5);
    expect(decorSwayFrequency(PROFILE, true)).toBeCloseTo(
      0.5 * DECOR_SWAY_REDUCED_MOTION_FREQUENCY_SCALE,
    );
    expect(Math.abs(decorSwayAngle(0.5, 0, PROFILE, true))).toBeLessThanOrEqual(
      0.12 * DECOR_SWAY_REDUCED_MOTION_AMPLITUDE_SCALE + Number.EPSILON,
    );
  });

  it('sanitizes invalid profiles and non-finite time/phase to calm zeros', () => {
    const invalid: DecorSwayProfile = { amplitudeRadians: Number.NaN, frequencyHz: -1 };
    expect(decorSwayAmplitude(invalid, false)).toBe(0);
    expect(decorSwayFrequency(invalid, false)).toBe(0);
    expect(decorSwayAngle(0.5, 0, invalid, false)).toBe(0);
    expect(decorSwayAngle(Number.NaN, Number.POSITIVE_INFINITY, PROFILE, false)).toBe(0);
  });
});
