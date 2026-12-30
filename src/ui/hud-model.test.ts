import { describe, expect, it } from 'vitest';

import {
  BEDTIME_MESSAGE,
  HAPPY_TANK_BASELINE_HEARTS,
  HAPPY_TANK_MAX_HEARTS,
  bedtimeMessageForTheme,
  feedGestureMode,
  formatHudCounter,
  happyTankHeartsForMultiplier,
  isMutedPressed,
  isNightThemePressed,
  nextTheme,
  sleepingForTheme,
} from './hud-model.ts';

describe('formatHudCounter', () => {
  it('formats zero and small counters plainly', () => {
    expect(formatHudCounter(0)).toBe('0');
    expect(formatHudCounter(7)).toBe('7');
    expect(formatHudCounter(999)).toBe('999');
  });

  it('groups thousands with commas', () => {
    expect(formatHudCounter(1000)).toBe('1,000');
    expect(formatHudCounter(1234567)).toBe('1,234,567');
    expect(formatHudCounter(1000000)).toBe('1,000,000');
  });

  it('floors fractional values (counters are whole numbers)', () => {
    expect(formatHudCounter(12.9)).toBe('12');
    expect(formatHudCounter(0.5)).toBe('0');
  });

  it('shows 0 for unusable values instead of garbage', () => {
    expect(formatHudCounter(-3)).toBe('0');
    expect(formatHudCounter(Number.NaN)).toBe('0');
    expect(formatHudCounter(Number.POSITIVE_INFINITY)).toBe('0');
  });
});

describe('happyTankHeartsForMultiplier', () => {
  it('fills one heart at the ×1 no-decor baseline', () => {
    expect(HAPPY_TANK_BASELINE_HEARTS).toBe(1);
    expect(happyTankHeartsForMultiplier(1)).toBe(1);
  });

  it('rounds to the nearest heart and caps at the max', () => {
    expect(happyTankHeartsForMultiplier(1.4)).toBe(1);
    expect(happyTankHeartsForMultiplier(1.5)).toBe(2);
    expect(happyTankHeartsForMultiplier(2)).toBe(2);
    expect(happyTankHeartsForMultiplier(3)).toBe(HAPPY_TANK_MAX_HEARTS);
    expect(happyTankHeartsForMultiplier(99)).toBe(HAPPY_TANK_MAX_HEARTS);
  });

  it('fills no hearts for zero or invalid multipliers', () => {
    expect(happyTankHeartsForMultiplier(0)).toBe(0);
    expect(happyTankHeartsForMultiplier(-2)).toBe(0);
    expect(happyTankHeartsForMultiplier(Number.NaN)).toBe(0);
    expect(happyTankHeartsForMultiplier(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('honours a custom max and falls back for an invalid one', () => {
    expect(happyTankHeartsForMultiplier(9, 5)).toBe(5);
    expect(happyTankHeartsForMultiplier(9, 0)).toBe(HAPPY_TANK_MAX_HEARTS);
    expect(happyTankHeartsForMultiplier(9, Number.NaN)).toBe(HAPPY_TANK_MAX_HEARTS);
  });
});

describe('toggle derivations', () => {
  it('maps the Feed toggle to gesture modes (on locks the camera, off frees it)', () => {
    expect(feedGestureMode(true)).toBe('interact');
    expect(feedGestureMode(false)).toBe('view');
  });

  it('presses Day/Night only in the night theme', () => {
    expect(isNightThemePressed('night')).toBe(true);
    expect(isNightThemePressed('day')).toBe(false);
  });

  it('presses Mute exactly when muted', () => {
    expect(isMutedPressed(true)).toBe(true);
    expect(isMutedPressed(false)).toBe(false);
  });
});

describe('bedtime/night derivations (#59)', () => {
  it('shows the gentle bedtime message only at night', () => {
    expect(bedtimeMessageForTheme('night')).toBe(BEDTIME_MESSAGE);
    expect(BEDTIME_MESSAGE.length).toBeGreaterThan(0);
    expect(BEDTIME_MESSAGE.length).toBeLessThanOrEqual(60);
  });

  it('dismisses the bedtime message on return to day', () => {
    expect(bedtimeMessageForTheme('day')).toBeNull();
  });

  it('toggles day ↔ night exactly', () => {
    expect(nextTheme('day')).toBe('night');
    expect(nextTheme('night')).toBe('day');
    expect(nextTheme(nextTheme('day'))).toBe('day');
    expect(nextTheme(nextTheme('night'))).toBe('night');
  });

  it('sleeps the fish exactly in the night theme', () => {
    expect(sleepingForTheme('night')).toBe(true);
    expect(sleepingForTheme('day')).toBe(false);
    // Sleeping mirrors the Day/Night pressed state (same toggle).
    expect(sleepingForTheme('night')).toBe(isNightThemePressed('night'));
    expect(sleepingForTheme('day')).toBe(isNightThemePressed('day'));
  });
});
