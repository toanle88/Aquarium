import { describe, expect, it } from 'vitest';

import { FISH_DEFS } from '@/data/fish-catalog.ts';

import {
  FISH_REDUCED_MOTION_AMPLITUDE_SCALE,
  FISH_REDUCED_MOTION_FREQUENCY_SCALE,
  FISH_REDUCED_MOTION_SPEED_SCALE,
  FISH_WAG_MAX_AMPLITUDE_RADIANS,
  FISH_WAG_MAX_FREQUENCY_HZ,
  FISH_WAG_MIN_FREQUENCY_HZ,
  fishMotionSpeedScale,
  fishWagAmplitude,
  fishWagAngle,
  fishWagFrequency,
} from './fish-wag.ts';

const maxSpeed = FISH_DEFS[0].swim.maxSpeed;

describe('fish wag policy', () => {
  it('ties amplitude and frequency to the current swim speed', () => {
    const slowFrequency = fishWagFrequency(maxSpeed * 0.25, maxSpeed, false);
    const fastFrequency = fishWagFrequency(maxSpeed, maxSpeed, false);

    expect(slowFrequency).toBeGreaterThanOrEqual(FISH_WAG_MIN_FREQUENCY_HZ);
    expect(fastFrequency).toBe(FISH_WAG_MAX_FREQUENCY_HZ);
    expect(fastFrequency).toBeGreaterThan(slowFrequency);
    expect(fishWagAmplitude(maxSpeed * 0.5, maxSpeed, false)).toBe(
      FISH_WAG_MAX_AMPLITUDE_RADIANS * 0.5,
    );
    expect(fishWagAmplitude(0, maxSpeed, false)).toBe(0);
  });

  it('measurably calms cadence and amplitude under reduced motion', () => {
    const speed = maxSpeed * 0.8;
    expect(fishMotionSpeedScale(true)).toBe(FISH_REDUCED_MOTION_SPEED_SCALE);
    expect(fishWagFrequency(speed, maxSpeed, true)).toBe(
      fishWagFrequency(speed, maxSpeed, false) * FISH_REDUCED_MOTION_FREQUENCY_SCALE,
    );
    expect(fishWagAmplitude(speed, maxSpeed, true)).toBe(
      fishWagAmplitude(speed, maxSpeed, false) * FISH_REDUCED_MOTION_AMPLITUDE_SCALE,
    );
  });

  it('keeps the angle finite for invalid time and clamps invalid speed inputs', () => {
    expect(fishWagAngle(Number.NaN, maxSpeed, maxSpeed, false)).toBe(0);
    expect(fishWagFrequency(Number.POSITIVE_INFINITY, maxSpeed, false)).toBe(
      FISH_WAG_MIN_FREQUENCY_HZ,
    );
    expect(fishWagAmplitude(-1, maxSpeed, false)).toBe(0);
    expect(fishWagAngle(0.25, maxSpeed, maxSpeed, false)).toBeCloseTo(
      Math.sin(0.25 * FISH_WAG_MAX_FREQUENCY_HZ * Math.PI * 2) * FISH_WAG_MAX_AMPLITUDE_RADIANS,
    );
  });
});
